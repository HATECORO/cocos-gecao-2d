import { Color, Component, Label, Node, ParticleSystem2D, Sprite, UITransform, Vec2, Vec3, random, randomRange, tween, _decorator } from "cc";
import { ISignal } from "../../Services/EventSystem/ISignal";
import { Signal } from "../../Services/EventSystem/Signal";
import { delay } from "../../Services/Utils/AsyncUtils";
import { CaveDwellingSettings, ItemSettings, PeriodicChestSettings } from "../Data/GameSettings";
import { TranslationData } from "../Data/TranslationData";
import { GameResult } from "../Game";
import { GameModalLauncher } from "../ModalWIndows/GameModalLauncher";
import { Enemy } from "../Unit/Enemy/Enemy";
import { EnemyManager } from "../Unit/Enemy/EnemyManager";
import { Player } from "../Unit/Player/Player";
import { ChestAura } from "./ChestAura";
import { ChestBurstStyle, ChestReward, ChestRewardPresentation, getChestRewardPresentation, rollChestReward } from "./ChestReward";
import { DemonPortal } from "./DemonPortal";
import { Item } from "./Item";
import { ItemSpawner } from "./ItemSpawner";
import { ItemType } from "./ItemType";
import { PickupEffectManager } from "./PickupEffect/PickupEffectManager";

const { ccclass, property } = _decorator;

@ccclass("ItemManager")
export class ItemManager extends Component {
    @property(ItemSpawner) private xpSpawner: ItemSpawner;
    @property(ItemSpawner) private goldSpawner: ItemSpawner;
    @property(ItemSpawner) private healthPotionSpawner: ItemSpawner;
    @property(ItemSpawner) private magnetSpawner: ItemSpawner;
    @property(ItemSpawner) private chestSpawner: ItemSpawner;
    @property(PickupEffectManager) private pickupEffectManager: PickupEffectManager;

    private player: Player;
    private gameResult: GameResult;
    private modalLauncher: GameModalLauncher;
    private enemyManager: EnemyManager;
    private healthPerPotion: number;
    private periodicChestSettings: PeriodicChestSettings;
    private caveDwellingSettings: CaveDwellingSettings;
    private translationData: TranslationData;
    private activePortals: DemonPortal[] = [];

    private pickupEvent = new Signal<ItemType>();

    private itemTypeToAction = new Map<ItemType, () => void>();

    public init(
        enemyManager: EnemyManager,
        player: Player,
        gameResult: GameResult,
        modalLauncher: GameModalLauncher,
        settings: ItemSettings,
        translationData: TranslationData
    ): void {
        this.player = player;
        this.gameResult = gameResult;
        this.modalLauncher = modalLauncher;
        this.enemyManager = enemyManager;
        this.healthPerPotion = settings.healthPerPotion;
        this.periodicChestSettings = settings.periodicChest ?? new PeriodicChestSettings();
        this.caveDwellingSettings = settings.caveDwelling ?? new CaveDwellingSettings();
        this.translationData = translationData;

        enemyManager.EnemyAddedEvent.on(this.addEnemyListeners, this);
        enemyManager.EnemyRemovedEvent.on(this.removeEnemyListeners, this);

        this.xpSpawner.init();
        this.goldSpawner.init();
        this.healthPotionSpawner.init();
        this.magnetSpawner.init();
        this.chestSpawner.init();

        this.pickupEffectManager.init();

        this.itemTypeToAction.set(ItemType.XP, this.addXP.bind(this));
        this.itemTypeToAction.set(ItemType.Gold, this.addGold.bind(this));
        this.itemTypeToAction.set(ItemType.HealthPotion, this.useHealthPotion.bind(this));
        this.itemTypeToAction.set(ItemType.Magnet, this.activateMagnet.bind(this));
    }

    public get PickupEvent(): ISignal<ItemType> {
        return this.pickupEvent;
    }

    public get ChestSpawner(): ItemSpawner {
        return this.chestSpawner;
    }

    public get PeriodicChestSettings(): PeriodicChestSettings {
        return this.periodicChestSettings;
    }

    public get CaveDwellingSettings(): CaveDwellingSettings {
        return this.caveDwellingSettings;
    }

    public gameTick(deltaTime: number): void {
        for (let i = this.activePortals.length - 1; i >= 0; i--) {
            const portal = this.activePortals[i];
            if (!portal?.isValid || portal.IsFinished) {
                this.activePortals.splice(i, 1);
                continue;
            }
            portal.gameTick(deltaTime);
            if (portal.IsFinished) {
                this.activePortals.splice(i, 1);
            }
        }
    }

    public pickupItem(item: Item): void {
        if (!item || item.IsClaimed) return;

        const worldPos = item.node.worldPosition.clone();
        this.pickupEffectManager.showEffect(worldPos);

        if (item.ItemType === ItemType.Chest || item.ItemType === ItemType.CaveDwelling) {
            this.openChest(item, worldPos);
        } else {
            if (!this.itemTypeToAction.has(item.ItemType)) throw new Error("Does not have behaviour set for " + item.ItemType);
            this.itemTypeToAction.get(item.ItemType)();
        }

        this.pickupEvent.trigger(item.ItemType);

        // Cave dwellings stay on the map after granting a chest-like reward.
        if (item.ItemType === ItemType.CaveDwelling) {
            item.claimWithoutRemoving();
            return;
        }

        item.pickup();
    }

    private addXP(): void {
        this.player.Level.addXp(1);
    }

    private addGold(): void {
        this.gameResult.goldCoins++;
    }

    private useHealthPotion(): void {
        this.player.Health.heal(this.healthPerPotion);
    }

    private activateMagnet(): void {
        this.player.Magnet.activate();
    }

    private openChest(item: Item, worldPos: Vec3): void {
        const settings = this.periodicChestSettings;
        const aura = item.getComponent(ChestAura);
        const reward = aura?.Reward ?? rollChestReward(settings);
        const presentation = getChestRewardPresentation(reward);

        this.playChestBurst(worldPos, presentation.burst, item);
        this.showChestRewardText(worldPos, this.resolveRewardText(reward, settings, presentation), presentation);

        switch (reward) {
            case ChestReward.XP:
                this.player.Level.addXp(settings.xpAmount);
                break;
            case ChestReward.Speed:
                this.player.addSpeed(settings.speedBonus);
                break;
            case ChestReward.Damage:
                for (let i = 0; i < Math.max(1, settings.damageBonusSteps); i++) {
                    this.player.Weapon.upgradeWeaponDamage();
                }
                break;
            case ChestReward.LevelUp:
                this.player.Level.forceLevelUp();
                break;
            case ChestReward.EvilSmall:
                this.spawnEvilEnemy(settings.evilSmallEnemyIds);
                break;
            case ChestReward.EvilBoss:
                this.spawnEvilEnemy(settings.evilBossIds);
                break;
            case ChestReward.DemonPortal:
                this.openDemonPortal(worldPos, item);
                break;
            default:
                this.modalLauncher.showChestModal();
                break;
        }
    }

    private openDemonPortal(worldPos: Vec3, _sourceItem: Item): void {
        const portalNode = new Node("DemonPortal");
        this.node.addChild(portalNode);
        portalNode.layer = this.node.layer;

        const portal = portalNode.addComponent(DemonPortal);
        portal.init(worldPos, this.enemyManager, this.player, this.periodicChestSettings);
        this.activePortals.push(portal);
    }

    private resolveRewardText(reward: ChestReward, settings: PeriodicChestSettings, presentation: ChestRewardPresentation): string {
        if (reward === ChestReward.XP) {
            return this.formatText(presentation.textKey, settings.xpAmount);
        }
        return this.getText(presentation.textKey);
    }

    private showChestRewardText(worldPos: Vec3, text: string, presentation: ChestRewardPresentation): void {
        const node = new Node("ChestRewardText");
        this.node.addChild(node);
        node.layer = this.node.layer;

        const transform = node.addComponent(UITransform);
        transform.setContentSize(320, 56);
        transform.setAnchorPoint(0.5, 0.5);

        const label = node.addComponent(Label);
        label.string = text;
        label.useSystemFont = true;
        label.fontFamily = "Arial";
        label.fontSize = presentation.fontSize;
        label.lineHeight = presentation.fontSize + 6;
        label.horizontalAlign = Label.HorizontalAlign.CENTER;
        label.verticalAlign = Label.VerticalAlign.CENTER;
        label.color = presentation.textColor;
        label.enableOutline = true;
        label.outlineColor = presentation.outlineColor;
        label.outlineWidth = 3;

        node.setWorldPosition(worldPos.x, worldPos.y + 40, worldPos.z);
        node.setScale(0.6, 0.6, 1);

        const fadeColor = new Color(presentation.textColor.r, presentation.textColor.g, presentation.textColor.b, 0);
        tween(node)
            .to(0.15, { scale: new Vec3(1.15, 1.15, 1) }, { easing: "backOut" })
            .to(0.1, { scale: new Vec3(1, 1, 1) })
            .by(1.0, { position: new Vec3(0, 78, 0) }, { easing: "sineOut" })
            .start();
        tween(label)
            .delay(0.45)
            .to(0.7, { color: fadeColor })
            .call(() => {
                if (node.isValid) node.destroy();
            })
            .start();
    }

    private playChestBurst(worldPos: Vec3, style: ChestBurstStyle, sourceItem: Item): void {
        const node = new Node("ChestBurst");
        this.node.addChild(node);
        node.layer = this.node.layer;
        node.addComponent(UITransform).setContentSize(8, 8);
        node.setWorldPosition(worldPos.x, worldPos.y + 8, worldPos.z);

        const particles = node.addComponent(ParticleSystem2D);
        particles.custom = true;
        particles.playOnLoad = false;
        particles.positionType = ParticleSystem2D.PositionType.RELATIVE;
        particles.duration = style.duration;
        particles.emissionRate = style.emissionRate;
        particles.totalParticles = style.totalParticles;
        particles.life = style.life;
        particles.lifeVar = style.life * 0.25;
        particles.startSize = style.startSize;
        particles.startSizeVar = style.startSize * 0.3;
        particles.endSize = style.endSize;
        particles.angle = 90;
        particles.angleVar = style.angleVar;
        particles.speed = style.speed;
        particles.speedVar = style.speedVar;
        particles.gravity = new Vec2(0, style.gravityY);
        particles.startColor = style.startColor;
        particles.startColorVar = new Color(30, 20, 20, 40);
        particles.endColor = style.endColor;
        particles.endColorVar = new Color(0, 0, 0, 0);
        particles.emitterMode = ParticleSystem2D.EmitterMode.GRAVITY;

        const sprite = sourceItem.node.getComponentInChildren(Sprite);
        if (sprite?.spriteFrame) {
            particles.spriteFrame = sprite.spriteFrame;
        }

        particles.resetSystem();

        const lifetimeMs = Math.ceil((style.duration + style.life + 0.2) * 1000);
        delay(lifetimeMs).then(() => {
            if (node.isValid) node.destroy();
        });
    }

    private getText(key: string): string {
        return this.translationData?.[key] ?? key;
    }

    private formatText(key: string, value: number | string): string {
        return this.getText(key).replace("{0}", String(value));
    }

    private spawnEvilEnemy(ids: string[]): void {
        if (!ids || ids.length === 0) return;
        const id = ids[Math.floor(random() * ids.length)];
        const offsetX = randomRange(-40, 40);
        const offsetY = randomRange(-40, 40);
        this.enemyManager.spawnEnemy(offsetX, offsetY, id);
    }

    private addEnemyListeners(enemy: Enemy): void {
        enemy.DeathEvent.on(this.trySpawnItems, this);
    }

    private removeEnemyListeners(enemy: Enemy): void {
        enemy.DeathEvent.off(this.trySpawnItems);
    }

    private trySpawnItems(enemy: Enemy): void {
        this.trySpawnXP(enemy);
        this.trySpawnGold(enemy);
        ItemManager.trySpawnOnce(enemy.HealthPotionRewardChance, this.healthPotionSpawner, this.getRandomPosition(enemy));
        ItemManager.trySpawnOnce(enemy.MagnetRewardChance, this.magnetSpawner, this.getRandomPosition(enemy));
        ItemManager.trySpawnOnce(enemy.ChestRewardChance, this.chestSpawner, this.getRandomPosition(enemy));
    }

    private trySpawnXP(enemy: Enemy): void {
        for (let index = 0; index < enemy.XPReward; index++) {
            this.xpSpawner.spawn(this.getRandomPosition(enemy));
        }
    }

    private trySpawnGold(enemy: Enemy): void {
        if (enemy.GoldReward <= 0) return;

        if (enemy.GoldReward < 1) {
            if (random() < enemy.GoldReward) {
                this.goldSpawner.spawn(enemy.node.worldPosition);
            }
        } else {
            for (let i = 0; i < enemy.GoldReward; i++) {
                this.goldSpawner.spawn(this.getRandomPosition(enemy));
            }
        }
    }

    private static trySpawnOnce(chance: number, itemSpawner: ItemSpawner, worldPosition: Vec3): void {
        if (random() < chance) {
            itemSpawner.spawn(worldPosition);
        }
    }

    private getRandomPosition(enemy: Enemy): Vec3 {
        const position: Vec3 = enemy.node.worldPosition;
        position.x += randomRange(-15, 15);
        position.y += randomRange(-15, 15);

        return position;
    }
}

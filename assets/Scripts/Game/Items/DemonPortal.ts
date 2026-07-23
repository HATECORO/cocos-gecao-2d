import {
    Color,
    Component,
    Graphics,
    Node,
    ParticleSystem2D,
    SpriteFrame,
    Texture2D,
    UITransform,
    Vec2,
    Vec3,
    random,
    randomRange,
    _decorator
} from "cc";
import { GameTimer } from "../../Services/GameTimer";
import { PeriodicChestSettings } from "../Data/GameSettings";
import { EnemyManager } from "../Unit/Enemy/EnemyManager";
import { Player } from "../Unit/Player/Player";

const { ccclass } = _decorator;

/** Tall particle gate left behind by a demon-portal chest. */
@ccclass("DemonPortal")
export class DemonPortal extends Component {
    private static softSprite: SpriteFrame | null = null;

    private enemyManager: EnemyManager;
    private player: Player;
    private settings: PeriodicChestSettings;
    private spawnTimer: GameTimer;
    private remaining = 0;
    private age = 0;
    private finished = false;
    private doorGraphics: Graphics | null = null;

    public init(worldPos: Vec3, enemyManager: EnemyManager, player: Player, settings: PeriodicChestSettings): void {
        this.enemyManager = enemyManager;
        this.player = player;
        this.settings = settings;
        this.remaining = Math.max(0.5, settings.demonPortalDuration ?? 6);
        this.spawnTimer = new GameTimer(Math.max(0.05, settings.demonPortalSpawnInterval ?? 0.1));
        this.finished = false;
        this.age = 0;

        this.node.setWorldPosition(worldPos.x, worldPos.y, worldPos.z);
        this.node.setScale(1, 1, 1);
        this.buildGateVisual();
        this.spawnOne();
    }

    public get IsFinished(): boolean {
        return this.finished;
    }

    public gameTick(deltaTime: number): void {
        if (this.finished) return;

        this.age += deltaTime;
        this.pulseDoor();

        this.remaining -= deltaTime;
        if (this.remaining <= 0) {
            this.finished = true;
            this.node.destroy();
            return;
        }

        this.spawnTimer.gameTick(deltaTime);
        if (this.spawnTimer.tryFinishPeriod()) {
            this.spawnOne();
        }
    }

    private spawnOne(): void {
        const smallIds = this.settings.evilSmallEnemyIds ?? ["BasicEnemy"];
        const bossIds = this.settings.evilBossIds ?? ["BasicBoss"];
        const useBoss = random() < (this.settings.demonPortalBossChance ?? 0.1);
        const pool = useBoss ? bossIds : smallIds;
        if (!pool.length) return;

        const id = pool[Math.floor(random() * pool.length)];
        const portalPos = this.node.worldPosition;
        const playerPos = this.player.node.worldPosition;
        // Spawn slightly in front of the gate so they look like they walked out.
        const offsetX = portalPos.x - playerPos.x + randomRange(-14, 14);
        const offsetY = portalPos.y - playerPos.y + randomRange(-6, 18);
        this.enemyManager.spawnEnemy(offsetX, offsetY, id);
    }

    private buildGateVisual(): void {
        const rootTransform = this.node.getComponent(UITransform) ?? this.node.addComponent(UITransform);
        rootTransform.setContentSize(64, 96);
        rootTransform.setAnchorPoint(0.5, 0.5);

        this.drawDoorFrame();
        this.buildDoorColumnParticles();
        this.buildRingParticles();
        this.buildSparkParticles();
    }

    private drawDoorFrame(): void {
        const frameNode = new Node("PortalFrame");
        frameNode.setParent(this.node);
        frameNode.layer = this.node.layer;
        frameNode.setPosition(0, 18, 0);
        frameNode.addComponent(UITransform).setContentSize(48, 80);

        const g = frameNode.addComponent(Graphics);
        this.doorGraphics = g;

        // Dark inner portal fill (vertical oval door).
        g.fillColor = new Color(40, 0, 70, 170);
        g.ellipse(0, 0, 18, 34);
        g.fill();

        // Bright outer rim.
        g.lineWidth = 5;
        g.strokeColor = new Color(190, 90, 255, 255);
        g.ellipse(0, 0, 20, 36);
        g.stroke();

        // Inner glow rim.
        g.lineWidth = 2;
        g.strokeColor = new Color(255, 180, 255, 220);
        g.ellipse(0, 0, 14, 28);
        g.stroke();
    }

    private pulseDoor(): void {
        if (!this.doorGraphics) return;
        const pulse = 0.65 + 0.35 * Math.sin(this.age * 8);
        this.doorGraphics.fillColor = new Color(50, 0, 90, Math.floor(120 + 80 * pulse));
        this.doorGraphics.clear();
        this.doorGraphics.ellipse(0, 0, 18, 34);
        this.doorGraphics.fill();
        this.doorGraphics.lineWidth = 5;
        this.doorGraphics.strokeColor = new Color(190, 90, 255, Math.floor(180 + 75 * pulse));
        this.doorGraphics.ellipse(0, 0, 20, 36);
        this.doorGraphics.stroke();
        this.doorGraphics.lineWidth = 2;
        this.doorGraphics.strokeColor = new Color(255, 200, 255, Math.floor(160 + 90 * pulse));
        this.doorGraphics.ellipse(0, 0, 14, 28);
        this.doorGraphics.stroke();
    }

    /** Dense vertical particle column shaped like a doorway. */
    private buildDoorColumnParticles(): void {
        const particles = this.createParticles("PortalColumn", new Vec3(0, 18, 0));
        particles.duration = -1;
        particles.emissionRate = 70;
        particles.totalParticles = 120;
        particles.life = 0.7;
        particles.lifeVar = 0.25;
        particles.startSize = 16;
        particles.startSizeVar = 6;
        particles.endSize = 4;
        particles.endSizeVar = 2;
        particles.angle = 90;
        particles.angleVar = 25;
        particles.speed = 70;
        particles.speedVar = 30;
        particles.gravity = new Vec2(0, 40);
        particles.sourcePos = new Vec2(0, -28);
        particles.posVar = new Vec2(10, 6);
        particles.startColor = new Color(160, 70, 255, 230);
        particles.startColorVar = new Color(40, 20, 40, 30);
        particles.endColor = new Color(255, 120, 255, 0);
        particles.endColorVar = new Color(0, 0, 0, 0);
        particles.emitterMode = ParticleSystem2D.EmitterMode.GRAVITY;
        particles.dstBlendFactor = 1; // ONE — additive glow
        particles.resetSystem();
    }

    private buildRingParticles(): void {
        const particles = this.createParticles("PortalRing", new Vec3(0, 18, 0));
        particles.duration = -1;
        particles.emissionRate = 40;
        particles.totalParticles = 80;
        particles.life = 0.85;
        particles.lifeVar = 0.2;
        particles.startSize = 10;
        particles.startSizeVar = 4;
        particles.endSize = 2;
        particles.angle = 90;
        particles.angleVar = 360;
        particles.speed = 12;
        particles.speedVar = 6;
        particles.gravity = new Vec2(0, 0);
        particles.startColor = new Color(210, 140, 255, 255);
        particles.endColor = new Color(80, 0, 160, 0);
        particles.emitterMode = ParticleSystem2D.EmitterMode.RADIUS;
        particles.startRadius = 16;
        particles.startRadiusVar = 3;
        particles.endRadius = 28;
        particles.endRadiusVar = 5;
        particles.rotatePerS = 100;
        particles.rotatePerSVar = 40;
        particles.dstBlendFactor = 1;
        particles.resetSystem();
    }

    private buildSparkParticles(): void {
        const particles = this.createParticles("PortalSparks", new Vec3(0, 18, 0));
        particles.duration = -1;
        particles.emissionRate = 28;
        particles.totalParticles = 50;
        particles.life = 0.45;
        particles.lifeVar = 0.15;
        particles.startSize = 7;
        particles.startSizeVar = 3;
        particles.endSize = 1;
        particles.angle = 90;
        particles.angleVar = 180;
        particles.speed = 110;
        particles.speedVar = 50;
        particles.gravity = new Vec2(0, -20);
        particles.startColor = new Color(255, 220, 255, 255);
        particles.endColor = new Color(180, 60, 255, 0);
        particles.emitterMode = ParticleSystem2D.EmitterMode.GRAVITY;
        particles.posVar = new Vec2(8, 20);
        particles.dstBlendFactor = 1;
        particles.resetSystem();
    }

    private createParticles(name: string, localPos: Vec3): ParticleSystem2D {
        const node = new Node(name);
        node.setParent(this.node);
        node.setPosition(localPos);
        node.layer = this.node.layer;
        node.addComponent(UITransform).setContentSize(8, 8);

        const particles = node.addComponent(ParticleSystem2D);
        particles.custom = true;
        particles.playOnLoad = false;
        particles.autoRemoveOnFinish = false;
        particles.positionType = ParticleSystem2D.PositionType.RELATIVE;
        particles.startSpin = 0;
        particles.startSpinVar = 180;
        particles.endSpin = 90;
        particles.endSpinVar = 180;
        particles.spriteFrame = DemonPortal.getSoftSprite();
        particles.srcBlendFactor = 2; // SRC_ALPHA
        particles.dstBlendFactor = 1; // ONE
        return particles;
    }

    /** Tiny white texture so ParticleSystem2D always has a valid spriteFrame. */
    private static getSoftSprite(): SpriteFrame {
        if (DemonPortal.softSprite?.isValid) return DemonPortal.softSprite;

        const size = 8;
        const texture = new Texture2D();
        texture.reset({
            width: size,
            height: size,
            format: Texture2D.PixelFormat.RGBA8888
        });

        const data = new Uint8Array(size * size * 4);
        const center = (size - 1) * 0.5;
        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                const dx = x - center;
                const dy = y - center;
                const t = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / (center + 0.5));
                const i = (y * size + x) * 4;
                data[i] = 255;
                data[i + 1] = 255;
                data[i + 2] = 255;
                data[i + 3] = Math.floor(255 * t * t);
            }
        }
        texture.uploadData(data);

        const frame = new SpriteFrame();
        frame.texture = texture;
        DemonPortal.softSprite = frame;
        return frame;
    }
}

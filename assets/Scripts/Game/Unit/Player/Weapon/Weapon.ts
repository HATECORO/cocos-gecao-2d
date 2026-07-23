import { Animation, AnimationState, Color, Component, Node, ParticleSystem2D, Sprite, UITransform, Vec2, Vec3, _decorator } from "cc";
import { ISignal } from "../../../../Services/EventSystem/ISignal";
import { Signal } from "../../../../Services/EventSystem/Signal";
import { GameTimer } from "../../../../Services/GameTimer";

import { UpgradableCollider } from "./UpgradableCollider";
const { ccclass, property } = _decorator;

@ccclass("Weapon")
export class Weapon extends Component {
    @property(Animation) private weaponAnimation: Animation;
    @property(UpgradableCollider) private upgradableCollider: UpgradableCollider;

    private weaponStrikeEvent = new Signal<Weapon>();

    private strikeTimer: GameTimer;
    private strikeState: AnimationState;
    private damage: number;
    /** 1 = facing left (default swing), -1 = facing right (mirrored swing). */
    private facingSign = 1;
    private swingParticles: ParticleSystem2D = null;

    public init(strikeDelay: number, damage: number): void {
        this.strikeTimer = new GameTimer(strikeDelay);
        this.damage = damage;
        this.node.active = false;

        this.weaponAnimation.on(Animation.EventType.FINISHED, this.endStrike, this);
        this.strikeState = this.weaponAnimation.getState(this.weaponAnimation.clips[0].name);
        this.strikeState.speed = 1;

        this.upgradableCollider.init();
        this.setupSwingParticles();
    }

    public gameTick(deltaTime: number): void {
        this.strikeTimer.gameTick(deltaTime);
        if (this.strikeTimer.tryFinishPeriod()) {
            this.strike();
        }
    }

    /** Keep swing mirrored with player facing. Left keeps original; right flips. */
    public setFacingLeft(isFacingLeft: boolean): void {
        this.facingSign = isFacingLeft ? 1 : -1;
    }

    public get WeaponStrikeEvent(): ISignal<Weapon> {
        return this.weaponStrikeEvent;
    }

    public get Collider(): UpgradableCollider {
        return this.upgradableCollider;
    }

    public get Damage(): number {
        return this.damage;
    }

    public upgradeWeaponDamage(): void {
        this.damage++;
    }
    public upgradeWeaponLength(): void {
        this.upgradableCollider.upgrade();
    }

    private strike(): void {
        this.node.setScale(new Vec3(this.facingSign, 1, 1));
        this.node.active = true;
        this.weaponAnimation.play(this.strikeState.name);
        this.playSwingParticles();
        this.weaponStrikeEvent.trigger(this);
    }

    private endStrike(): void {
        this.stopSwingParticles();
        this.node.active = false;
    }

    private setupSwingParticles(): void {
        const host = this.weaponAnimation.node;
        const particleNode = new Node("SwingParticles");
        particleNode.setParent(host);
        particleNode.setPosition(0, 18, 0);
        particleNode.addComponent(UITransform).setContentSize(8, 8);

        const particles = particleNode.addComponent(ParticleSystem2D);
        particles.custom = true;
        particles.playOnLoad = false;
        particles.duration = 0.2;
        particles.emissionRate = 28;
        particles.totalParticles = 14;
        particles.life = 0.18;
        particles.lifeVar = 0.06;
        particles.startSize = 5;
        particles.startSizeVar = 2;
        particles.endSize = 1;
        particles.endSizeVar = 0;
        particles.speed = 36;
        particles.speedVar = 18;
        particles.angle = 90;
        particles.angleVar = 160;
        particles.gravity = new Vec2(0, -20);
        particles.startColor = new Color(255, 236, 170, 180);
        particles.startColorVar = new Color(30, 20, 10, 40);
        particles.endColor = new Color(255, 170, 70, 0);
        particles.endColorVar = new Color(0, 0, 0, 0);
        particles.positionType = ParticleSystem2D.PositionType.RELATIVE;

        const traceSprite = host.getComponentInChildren(Sprite);
        if (traceSprite?.spriteFrame) {
            particles.spriteFrame = traceSprite.spriteFrame;
        }

        particles.stopSystem();
        this.swingParticles = particles;
    }

    private playSwingParticles(): void {
        if (!this.swingParticles) return;
        this.swingParticles.node.active = true;
        this.swingParticles.resetSystem();
    }

    private stopSwingParticles(): void {
        if (!this.swingParticles) return;
        this.swingParticles.stopSystem();
    }
}

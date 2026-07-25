import { Color, Component, Node, ParticleSystem2D, Sprite, UITransform, Vec2, _decorator } from "cc";
import { CaveDwellingVisual } from "./CaveDwellingVisual";
import { ChestAuraStyle, ChestReward, getChestRewardPresentation } from "./ChestReward";

const { ccclass } = _decorator;

/** Idle aura + lifetime blink/despawn. Style depends on the rolled reward. */
@ccclass("ChestAura")
export class ChestAura extends Component {
    private idleParticles: ParticleSystem2D | null = null;
    private reward: ChestReward = ChestReward.XP;
    private sprite: Sprite | null = null;
    private baseSpriteColor: Color | null = null;
    private auraTint: Color = new Color(255, 255, 255, 255);

    private lifetimeSeconds = 30;
    private blinkSeconds = 5;
    private age = 0;
    private blinkElapsed = 0;
    private isBlinking = false;
    private despawnHandler: (() => void) | null = null;

    public get Reward(): ChestReward {
        return this.reward;
    }

    public ensurePlaying(
        reward: ChestReward,
        lifetimeSeconds: number,
        blinkSeconds: number,
        onDespawn: (() => void) | null
    ): void {
        this.reward = reward;
        // lifetimeSeconds <= 0 means permanent (no blink / despawn), e.g. cave dwellings.
        this.lifetimeSeconds = lifetimeSeconds <= 0 ? 0 : Math.max(1, lifetimeSeconds);
        this.blinkSeconds = Math.max(0.5, blinkSeconds);
        this.despawnHandler = lifetimeSeconds <= 0 ? null : onDespawn;
        this.age = 0;
        this.blinkElapsed = 0;
        this.isBlinking = false;

        const presentation = getChestRewardPresentation(reward);
        this.auraTint = presentation.aura.spriteTint.clone();

        // Misty-mountain dwellings own their sprite tint; only tint classic chest sprites.
        const isMountainDwelling = !!this.getComponent(CaveDwellingVisual);
        if (!isMountainDwelling) {
            this.sprite = this.node.getComponentInChildren(Sprite);
            if (this.sprite && !this.baseSpriteColor) {
                this.baseSpriteColor = this.sprite.color.clone();
            }
            if (this.sprite) {
                this.sprite.color = this.auraTint;
            }
            this.applyIdleStyle(presentation.aura);
            if (this.idleParticles) {
                this.idleParticles.node.active = true;
                this.idleParticles.resetSystem();
            }
        } else if (this.idleParticles) {
            this.idleParticles.node.active = false;
            this.idleParticles.stopSystem();
        }
    }

    /** Dim aura after a permanent point of interest has been claimed. */
    public softenClaimed(): void {
        if (this.sprite) {
            this.sprite.color = new Color(this.auraTint.r, this.auraTint.g, this.auraTint.b, 140);
        }
        if (this.idleParticles) {
            this.idleParticles.emissionRate = Math.max(2, this.idleParticles.emissionRate * 0.35);
        }
    }

    protected update(deltaTime: number): void {
        if (!this.node.active || !this.despawnHandler) return;

        if (this.isBlinking) {
            this.blinkElapsed += deltaTime;
            this.applyBlinkVisual();
            if (this.blinkElapsed >= this.blinkSeconds) {
                const despawn = this.despawnHandler;
                this.despawnHandler = null;
                despawn();
            }
            return;
        }

        this.age += deltaTime;
        if (this.age >= this.lifetimeSeconds) {
            this.isBlinking = true;
            this.blinkElapsed = 0;
        }
    }

    protected onDisable(): void {
        this.idleParticles?.stopSystem();
        this.isBlinking = false;
        this.despawnHandler = null;
        if (this.sprite && this.baseSpriteColor) {
            this.sprite.color = this.baseSpriteColor;
        }
    }

    private applyBlinkVisual(): void {
        if (!this.sprite) return;
        // ~4 flashes per second
        const visible = Math.sin(this.blinkElapsed * Math.PI * 8) >= 0;
        this.sprite.color = new Color(this.auraTint.r, this.auraTint.g, this.auraTint.b, visible ? 255 : 40);
        if (this.idleParticles) {
            this.idleParticles.node.active = visible;
        }
    }

    private applyIdleStyle(style: ChestAuraStyle): void {
        let particleNode = this.node.getChildByName("ChestGlowParticles");
        if (!particleNode) {
            particleNode = new Node("ChestGlowParticles");
            particleNode.setParent(this.node);
            particleNode.setPosition(0, 4, 0);
            particleNode.addComponent(UITransform).setContentSize(8, 8);
            particleNode.layer = this.node.layer;
        }

        let particles = particleNode.getComponent(ParticleSystem2D);
        if (!particles) {
            particles = particleNode.addComponent(ParticleSystem2D);
            particles.custom = true;
            particles.playOnLoad = false;
            particles.positionType = ParticleSystem2D.PositionType.RELATIVE;
            particles.startSpin = 0;
            particles.startSpinVar = 120;
            particles.endSpin = 0;
            particles.endSpinVar = 120;

            const sprite = this.node.getComponentInChildren(Sprite);
            if (sprite?.spriteFrame) {
                particles.spriteFrame = sprite.spriteFrame;
            }
        }

        particles.duration = -1;
        particles.emissionRate = style.emissionRate;
        particles.totalParticles = style.totalParticles;
        particles.life = style.life;
        particles.lifeVar = style.life * 0.3;
        particles.startSize = style.startSize;
        particles.startSizeVar = style.startSize * 0.35;
        particles.endSize = style.endSize;
        particles.endSizeVar = 0.5;
        particles.angle = 90;
        particles.angleVar = 360;
        particles.speed = 10;
        particles.speedVar = 6;
        particles.gravity = new Vec2(0, 6);
        particles.startColor = style.startColor;
        particles.startColorVar = style.startColorVar;
        particles.endColor = style.endColor;
        particles.endColorVar = new Color(0, 0, 0, 0);
        particles.emitterMode = ParticleSystem2D.EmitterMode.RADIUS;
        particles.startRadius = style.startRadius;
        particles.startRadiusVar = 3;
        particles.endRadius = style.endRadius;
        particles.endRadiusVar = 4;
        particles.rotatePerS = style.rotatePerS;
        particles.rotatePerSVar = Math.abs(style.rotatePerS) * 0.4;
        this.idleParticles = particles;
    }
}

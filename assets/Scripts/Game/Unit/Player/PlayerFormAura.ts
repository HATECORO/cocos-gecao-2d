import { Color, Component, Node, ParticleSystem2D, SpriteFrame, Texture2D, UITransform, Vec2, _decorator } from "cc";

const { ccclass } = _decorator;

/** Soft golden light particles around an advanced player form. */
@ccclass("PlayerFormAura")
export class PlayerFormAura extends Component {
    private static softSprite: SpriteFrame | null = null;
    private particles: ParticleSystem2D | null = null;

    public ensurePlaying(): void {
        if (!this.particles) {
            this.buildParticles();
        }
        if (!this.particles) return;
        this.node.active = true;
        this.particles.node.active = true;
        this.particles.resetSystem();
    }

    public stop(): void {
        this.particles?.stopSystem();
        if (this.particles) {
            this.particles.node.active = false;
        }
    }

    protected onDisable(): void {
        this.stop();
    }

    private buildParticles(): void {
        let particleNode = this.node.getChildByName("GoldenFormAura");
        if (!particleNode) {
            particleNode = new Node("GoldenFormAura");
            particleNode.setParent(this.node);
            particleNode.setPosition(0, 8, 0);
            particleNode.layer = this.node.layer;
            particleNode.addComponent(UITransform).setContentSize(8, 8);
        }

        let particles = particleNode.getComponent(ParticleSystem2D);
        if (!particles) {
            particles = particleNode.addComponent(ParticleSystem2D);
        }

        particles.custom = true;
        particles.playOnLoad = false;
        particles.autoRemoveOnFinish = false;
        particles.duration = -1;
        particles.emissionRate = 28;
        particles.totalParticles = 56;
        particles.life = 0.75;
        particles.lifeVar = 0.25;
        particles.startSize = 8;
        particles.startSizeVar = 3;
        particles.endSize = 2;
        particles.endSizeVar = 1;
        particles.angle = 90;
        particles.angleVar = 360;
        particles.speed = 18;
        particles.speedVar = 10;
        particles.gravity = new Vec2(0, 20);
        particles.startSpin = 0;
        particles.startSpinVar = 120;
        particles.endSpin = 60;
        particles.endSpinVar = 120;
        particles.startColor = new Color(255, 230, 120, 230);
        particles.startColorVar = new Color(40, 30, 20, 40);
        particles.endColor = new Color(255, 180, 40, 0);
        particles.endColorVar = new Color(0, 0, 0, 0);
        particles.positionType = ParticleSystem2D.PositionType.RELATIVE;
        particles.emitterMode = ParticleSystem2D.EmitterMode.RADIUS;
        particles.startRadius = 10;
        particles.startRadiusVar = 4;
        particles.endRadius = 26;
        particles.endRadiusVar = 6;
        particles.rotatePerS = 70;
        particles.rotatePerSVar = 30;
        particles.srcBlendFactor = 2;
        particles.dstBlendFactor = 1; // additive glow
        particles.spriteFrame = PlayerFormAura.getSoftSprite();

        this.particles = particles;
    }

    private static getSoftSprite(): SpriteFrame {
        if (PlayerFormAura.softSprite?.isValid) return PlayerFormAura.softSprite;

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
        PlayerFormAura.softSprite = frame;
        return frame;
    }
}

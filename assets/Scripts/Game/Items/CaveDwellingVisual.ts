import {
    Color,
    Component,
    Node,
    ParticleSystem2D,
    Sprite,
    SpriteFrame,
    Texture2D,
    UITransform,
    Vec2,
    _decorator,
    assetManager,
    resources
} from "cc";

const { ccclass } = _decorator;

/** Xianxia misty mountain dwelling (云雾小山), not a literal cave mouth. */
@ccclass("CaveDwellingVisual")
export class CaveDwellingVisual extends Component {
    private static softSprite: SpriteFrame | null = null;
    private static mountainFrame: SpriteFrame | null = null;

    private sprite: Sprite | null = null;
    private particles: ParticleSystem2D | null = null;
    private claimed = false;

    public build(): void {
        let transform = this.getComponent(UITransform);
        if (!transform) {
            transform = this.addComponent(UITransform);
        }
        transform.setContentSize(64, 64);

        let art = this.node.getChildByName("MountainArt");
        if (!art) {
            art = new Node("MountainArt");
            art.setParent(this.node);
            art.layer = this.node.layer;
            art.addComponent(UITransform).setContentSize(64, 64);
        }

        let sprite = art.getComponent(Sprite);
        if (!sprite) {
            sprite = art.addComponent(Sprite);
            sprite.sizeMode = Sprite.SizeMode.CUSTOM;
        }
        this.sprite = sprite;
        const ui = art.getComponent(UITransform);
        ui?.setContentSize(64, 64);

        this.applyFrame(CaveDwellingVisual.mountainFrame);
        this.loadMountainFrame();
        this.ensureMistParticles();
        this.applyClaimedVisual();
    }

    public setClaimed(claimed: boolean): void {
        this.claimed = claimed;
        this.applyClaimedVisual();
        if (this.particles) {
            this.particles.emissionRate = claimed ? 6 : 28;
        }
    }

    private applyClaimedVisual(): void {
        if (!this.sprite) return;
        this.sprite.color = this.claimed ? new Color(170, 170, 170, 200) : Color.WHITE;
    }

    private applyFrame(frame: SpriteFrame | null): void {
        if (!this.sprite || !frame?.isValid) return;
        this.sprite.spriteFrame = frame;
    }

    private loadMountainFrame(): void {
        if (CaveDwellingVisual.mountainFrame?.isValid) {
            this.applyFrame(CaveDwellingVisual.mountainFrame);
            return;
        }

        const tryPaths = ["MapProps/CaveDwelling/spriteFrame", "MapProps/CaveDwelling"];
        const tryNext = (index: number): void => {
            if (index >= tryPaths.length) {
                // Fallback UUID from generated meta (resources/MapProps/CaveDwelling.png).
                assetManager.loadAny({ uuid: "2a8e09f3-250e-4894-acff-47a455071e84@f9941" }, (err, asset) => {
                    if (!err && asset) {
                        CaveDwellingVisual.mountainFrame = asset as SpriteFrame;
                        this.applyFrame(CaveDwellingVisual.mountainFrame);
                    }
                });
                return;
            }

            resources.load(tryPaths[index], SpriteFrame, (err, asset) => {
                if (err || !asset) {
                    tryNext(index + 1);
                    return;
                }
                CaveDwellingVisual.mountainFrame = asset;
                this.applyFrame(asset);
            });
        };

        tryNext(0);
    }

    private ensureMistParticles(): void {
        let particleNode = this.node.getChildByName("MountainMist");
        if (!particleNode) {
            particleNode = new Node("MountainMist");
            particleNode.setParent(this.node);
            particleNode.setPosition(0, 2, 0);
            particleNode.layer = this.node.layer;
            particleNode.addComponent(UITransform).setContentSize(8, 8);
        }

        let particles = particleNode.getComponent(ParticleSystem2D);
        if (!particles) {
            particles = particleNode.addComponent(ParticleSystem2D);
            particles.custom = true;
            particles.playOnLoad = false;
            particles.autoRemoveOnFinish = false;
            particles.positionType = ParticleSystem2D.PositionType.RELATIVE;
            particles.spriteFrame = CaveDwellingVisual.getSoftSprite();
            particles.srcBlendFactor = 2;
            particles.dstBlendFactor = 1;
        }

        particles.duration = -1;
        particles.emissionRate = 28;
        particles.totalParticles = 50;
        particles.life = 1.1;
        particles.lifeVar = 0.35;
        particles.startSize = 12;
        particles.startSizeVar = 5;
        particles.endSize = 4;
        particles.angle = 90;
        particles.angleVar = 40;
        particles.speed = 18;
        particles.speedVar = 10;
        particles.gravity = new Vec2(8, 6);
        particles.startColor = new Color(255, 250, 230, 200);
        particles.startColorVar = new Color(40, 30, 20, 40);
        particles.endColor = new Color(255, 220, 140, 0);
        particles.emitterMode = ParticleSystem2D.EmitterMode.GRAVITY;
        particles.sourcePos = new Vec2(0, -6);
        particles.posVar = new Vec2(18, 8);
        particles.resetSystem();
        this.particles = particles;
    }

    private static getSoftSprite(): SpriteFrame {
        if (CaveDwellingVisual.softSprite?.isValid) return CaveDwellingVisual.softSprite;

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
        CaveDwellingVisual.softSprite = frame;
        return frame;
    }
}

import { Camera, Color, Component, Graphics, Label, Node, ProgressBar, Size, UITransform, Vec3, Widget, _decorator } from "cc";
import { SCREEN_HALF_HEIGHT, SCREEN_HEIGHT, SCREEN_WIDTH } from "../Data/GameConstants";
import { UIButton } from "../../Services/UI/Button/UIButton";
import { getDegreeAngleFromDirection } from "../../Services/Utils/MathUtils";
import { GameResult } from "../Game";
import { ItemManager } from "../Items/ItemManager";
import { ItemType } from "../Items/ItemType";
import { GameModalLauncher } from "../ModalWIndows/GameModalLauncher";
import { Player } from "../Unit/Player/Player";
import { UnitLevel } from "../Unit/UnitLevel";

const { ccclass, property } = _decorator;

@ccclass("GameUI")
export class GameUI extends Component {
    @property(ProgressBar) private xpBar: ProgressBar;
    @property(Label) private timeAliveText: Label;
    @property(Label) private goldLabel: Label;
    @property(UIButton) private pauseBtn: UIButton;

    private playerLevel: UnitLevel;
    private modalLauncher: GameModalLauncher;
    private gameResult: GameResult;
    private player: Player;

    private chestCountdownLabel: Label | null = null;
    private chestCountdownIcon: Node | null = null;
    private chestArrowNode: Node | null = null;
    private caveArrowNode: Node | null = null;
    private hudHalfW = SCREEN_WIDTH / 2;
    private hudHalfH = SCREEN_HALF_HEIGHT;

    public init(player: Player, modalLauncher: GameModalLauncher, itemManager: ItemManager, gameResult: GameResult): void {
        this.player = player;
        this.playerLevel = player.Level;
        this.modalLauncher = modalLauncher;
        this.gameResult = gameResult;

        this.playerLevel.XpAddedEvent.on(this.updateProgressBar, this);
        this.playerLevel.LevelUpEvent.on(this.updateProgressBar, this);

        itemManager.PickupEvent.on(this.tryUpdateGoldLabel, this);

        this.xpBar.progress = 0;

        this.pauseBtn.InteractedEvent.on(this.showPauseWindow, this);
        this.ensureChestHud();
        this.ensureCaveHud();
    }

    /**
     * Keep camera at design height (1280) and place top HUD inside the real visible width.
     * Do NOT raise orthoHeight — that pushes HUD under AppRoot letterbox curtains.
     */
    public layoutHud(camera: Camera): void {
        camera.orthoHeight = SCREEN_HALF_HEIGHT;

        const aspect = Math.max(0.05, camera.camera.aspect);
        const visibleHalfW = SCREEN_HALF_HEIGHT * aspect;
        // Never lay out wider than design; when viewport is narrower, shrink to visible width.
        const halfW = Math.min(SCREEN_WIDTH / 2, visibleHalfW);
        const halfH = SCREEN_HALF_HEIGHT;
        const viewW = halfW * 2;
        const viewH = SCREEN_HEIGHT;
        this.hudHalfW = halfW;
        this.hudHalfH = halfH;

        const rootTransform = this.getComponent(UITransform);
        if (rootTransform) {
            rootTransform.setContentSize(new Size(viewW, viewH));
        }

        const topUI = this.node.getChildByName("TopUI");
        if (!topUI) return;

        this.disableWidget(topUI);
        const topUITransform = topUI.getComponent(UITransform);
        if (topUITransform) {
            topUITransform.setContentSize(new Size(viewW, viewH));
        }

        const sideMargin = 40;
        const edgeMargin = 64; // gold→top and xpBar→bottom use the same inset
        const xpSidePad = 24;

        const xpBarNode = topUI.getChildByName("XpBar");
        if (xpBarNode) {
            this.disableWidget(xpBarNode);
            const xpTransform = xpBarNode.getComponent(UITransform);
            const xpWidth = Math.max(120, viewW - xpSidePad * 2);
            const xpHeight = 32;
            if (xpTransform) {
                // Anchor bottom so edgeMargin is measured from screen bottom to the bar.
                xpTransform.setAnchorPoint(0.5, 0);
                xpTransform.setContentSize(new Size(xpWidth, xpHeight));
            }
            xpBarNode.setPosition(0, -halfH + edgeMargin, 0);
            this.layoutXpBarFill(xpBarNode, xpWidth);
        }

        const gold = topUI.getChildByName("GoldCount");
        if (gold) {
            // GoldCount anchor is (0, 0.5) — position is the left edge.
            gold.setPosition(-halfW + sideMargin, halfH - edgeMargin, 0);
        }

        const pause = topUI.getChildByName("PauseBtn");
        if (pause) {
            // PauseBtn scale is 2 with size 32 → visual half-width 32.
            const pauseHalf = 32;
            pause.setPosition(halfW - sideMargin - pauseHalf, halfH - edgeMargin, 0);
        }

        const timer = topUI.getChildByName("TimeAliveText");
        if (timer) {
            timer.setPosition(0, halfH - edgeMargin, 0);
        }

        this.ensureChestHud();
        if (this.chestCountdownLabel) {
            this.chestCountdownLabel.node.setPosition(28, halfH - edgeMargin - 52, 0);
        }
        if (this.chestCountdownIcon) {
            this.chestCountdownIcon.setPosition(-28, halfH - edgeMargin - 52, 0);
        }
    }

    /** Update chest countdown text and direction arrow toward the active periodic chest. */
    public updateChestHud(secondsUntilSpawn: number, chestWorldPos: Vec3 | null): void {
        this.ensureChestHud();
        if (!this.chestCountdownLabel || !this.chestArrowNode) return;

        if (chestWorldPos) {
            this.chestCountdownLabel.color = new Color(255, 214, 64, 255);
            this.updateDirectionalArrow(this.chestArrowNode, chestWorldPos);
        } else {
            this.chestCountdownLabel.color = new Color(255, 255, 255, 255);
            this.chestArrowNode.active = false;
        }
        this.chestCountdownLabel.string = `${Math.ceil(secondsUntilSpawn)}`;
    }

    /** Teal arrow pointing at the nearest unclaimed cave dwelling. */
    public updateCaveHud(caveWorldPos: Vec3 | null): void {
        this.ensureCaveHud();
        if (!this.caveArrowNode) return;

        if (caveWorldPos) {
            this.updateDirectionalArrow(this.caveArrowNode, caveWorldPos, 78);
        } else {
            this.caveArrowNode.active = false;
        }
    }

    private ensureChestHud(): void {
        const topUI = this.node.getChildByName("TopUI");
        if (!topUI) return;

        if (!this.chestCountdownLabel) {
            let countdownNode = topUI.getChildByName("ChestCountdown");
            if (!countdownNode) {
                countdownNode = new Node("ChestCountdown");
                topUI.addChild(countdownNode);
                countdownNode.layer = topUI.layer;
                const transform = countdownNode.addComponent(UITransform);
                transform.setContentSize(new Size(120, 40));
                transform.setAnchorPoint(0.5, 0.5);
            }

            let label = countdownNode.getComponent(Label);
            if (!label) {
                label = countdownNode.addComponent(Label);
            }
            label.string = "60";
            label.fontSize = 36;
            label.lineHeight = 40;
            label.horizontalAlign = Label.HorizontalAlign.LEFT;
            label.verticalAlign = Label.VerticalAlign.CENTER;
            label.color = new Color(255, 255, 255, 255);
            if (this.timeAliveText?.font) {
                label.font = this.timeAliveText.font;
                label.useSystemFont = false;
            }
            this.chestCountdownLabel = label;
        }

        if (!this.chestCountdownIcon) {
            let iconNode = topUI.getChildByName("ChestCountdownIcon");
            if (!iconNode) {
                iconNode = new Node("ChestCountdownIcon");
                topUI.addChild(iconNode);
                iconNode.layer = topUI.layer;
                const transform = iconNode.addComponent(UITransform);
                transform.setContentSize(new Size(28, 24));
                transform.setAnchorPoint(0.5, 0.5);

                const graphics = iconNode.addComponent(Graphics);
                // Simple chest silhouette for HUD recognition.
                graphics.fillColor = new Color(196, 132, 48, 255);
                graphics.rect(-11, -8, 22, 14);
                graphics.fill();
                graphics.fillColor = new Color(255, 196, 72, 255);
                graphics.rect(-12, 2, 24, 8);
                graphics.fill();
                graphics.fillColor = new Color(255, 230, 120, 255);
                graphics.rect(-2, -4, 4, 10);
                graphics.fill();
            }
            this.chestCountdownIcon = iconNode;
        }

        if (!this.chestArrowNode) {
            let arrowNode = this.node.getChildByName("ChestArrow");
            if (!arrowNode) {
                arrowNode = new Node("ChestArrow");
                this.node.addChild(arrowNode);
                arrowNode.layer = this.node.layer;
                const transform = arrowNode.addComponent(UITransform);
                transform.setContentSize(new Size(40, 40));
                transform.setAnchorPoint(0.5, 0.5);

                const graphics = arrowNode.addComponent(Graphics);
                graphics.fillColor = new Color(255, 214, 64, 255);
                // Arrow pointing up (+Y); rotate with node.angle toward the chest.
                graphics.moveTo(0, 18);
                graphics.lineTo(12, -10);
                graphics.lineTo(4, -10);
                graphics.lineTo(4, -18);
                graphics.lineTo(-4, -18);
                graphics.lineTo(-4, -10);
                graphics.lineTo(-12, -10);
                graphics.close();
                graphics.fill();

                graphics.strokeColor = new Color(40, 20, 0, 220);
                graphics.lineWidth = 2;
                graphics.moveTo(0, 18);
                graphics.lineTo(12, -10);
                graphics.lineTo(4, -10);
                graphics.lineTo(4, -18);
                graphics.lineTo(-4, -18);
                graphics.lineTo(-4, -10);
                graphics.lineTo(-12, -10);
                graphics.close();
                graphics.stroke();
            }
            arrowNode.active = false;
            this.chestArrowNode = arrowNode;
        }
    }

    private ensureCaveHud(): void {
        if (this.caveArrowNode?.isValid) return;

        let arrowNode = this.node.getChildByName("CaveArrow");
        if (!arrowNode) {
            arrowNode = new Node("CaveArrow");
            this.node.addChild(arrowNode);
            arrowNode.layer = this.node.layer;
            const transform = arrowNode.addComponent(UITransform);
            transform.setContentSize(new Size(40, 40));
            transform.setAnchorPoint(0.5, 0.5);

            const graphics = arrowNode.addComponent(Graphics);
            graphics.fillColor = new Color(96, 220, 255, 255);
            graphics.moveTo(0, 18);
            graphics.lineTo(12, -10);
            graphics.lineTo(4, -10);
            graphics.lineTo(4, -18);
            graphics.lineTo(-4, -18);
            graphics.lineTo(-4, -10);
            graphics.lineTo(-12, -10);
            graphics.close();
            graphics.fill();

            graphics.strokeColor = new Color(10, 40, 60, 220);
            graphics.lineWidth = 2;
            graphics.moveTo(0, 18);
            graphics.lineTo(12, -10);
            graphics.lineTo(4, -10);
            graphics.lineTo(4, -18);
            graphics.lineTo(-4, -18);
            graphics.lineTo(-4, -10);
            graphics.lineTo(-12, -10);
            graphics.close();
            graphics.stroke();
        }
        arrowNode.active = false;
        this.caveArrowNode = arrowNode;
    }

    private updateDirectionalArrow(arrowNode: Node, targetWorldPos: Vec3, hideDistance = 70): void {
        if (!this.player) return;

        const playerPos = this.player.node.worldPosition;
        const dx = targetWorldPos.x - playerPos.x;
        const dy = targetWorldPos.y - playerPos.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < hideDistance) {
            arrowNode.active = false;
            return;
        }

        arrowNode.active = true;
        arrowNode.angle = getDegreeAngleFromDirection(dx, dy) - 90;

        const dirX = dx / distance;
        const dirY = dy / distance;
        const radius = Math.min(this.hudHalfW, this.hudHalfH) - 90;
        const arrowRadius = Math.min(radius, Math.max(90, distance * 0.35));
        // Offset cave arrow slightly so it does not fully overlap the chest arrow.
        const radialBias = arrowNode.name === "CaveArrow" ? 18 : 0;
        arrowNode.setPosition(dirX * (arrowRadius - radialBias), dirY * (arrowRadius - radialBias), 0);
    }

    private layoutXpBarFill(xpBarNode: Node, xpWidth: number): void {
        const scale = 2;
        const innerMargin = 16;
        const fillWidth = Math.max(8, (xpWidth - innerMargin * 2) / scale);

        // Children sit above the bottom anchor (positive Y).
        const track = xpBarNode.getChildByName("Background-001");
        if (track) {
            this.disableWidget(track);
            track.setPosition(0, 20, 0);
            const trackTransform = track.getComponent(UITransform);
            if (trackTransform) {
                trackTransform.setContentSize(new Size(fillWidth, 12));
            }
        }

        const movable = xpBarNode.getChildByName("MovableBar");
        if (movable) {
            movable.setPosition(-fillWidth, 8, 0);
            const movableTransform = movable.getComponent(UITransform);
            if (movableTransform) {
                movableTransform.setContentSize(new Size(fillWidth, 8));
            }
        }

        if (this.xpBar) {
            this.xpBar.totalLength = fillWidth;
        }

        const frame = xpBarNode.getChildByName("Background");
        if (frame) {
            frame.setPosition(-xpWidth / 2 + 4, 13.5, 0);
            const frameTransform = frame.getComponent(UITransform);
            if (frameTransform) {
                frameTransform.setContentSize(new Size(xpWidth - 8, 16));
            }
        }
    }

    private disableWidget(node: Node): void {
        const widget = node.getComponent(Widget);
        if (widget) {
            widget.enabled = false;
        }
    }

    private updateProgressBar(): void {
        this.xpBar.progress = this.playerLevel.XP / this.playerLevel.RequiredXP;
    }

    private tryUpdateGoldLabel(itemType: ItemType): void {
        if (itemType !== ItemType.Gold) return;

        this.goldLabel.string = this.gameResult.goldCoins.toString();
    }

    private showPauseWindow(): void {
        if (!this.player?.Health?.IsAlive) return;
        this.modalLauncher.showPauseModal();
    }

    public updateTimeAlive(timeAlive: number): void {
        this.timeAliveText.string = `${Math.floor(timeAlive)}`;
    }
}

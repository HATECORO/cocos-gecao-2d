import { Camera, Component, Label, Node, ProgressBar, Size, UITransform, Widget, _decorator } from "cc";
import { SCREEN_HALF_HEIGHT, SCREEN_HEIGHT, SCREEN_WIDTH } from "../Data/GameConstants";
import { UIButton } from "../../Services/UI/Button/UIButton";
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

    public init(player: Player, modalLauncher: GameModalLauncher, itemManager: ItemManager, gameResult: GameResult): void {
        this.playerLevel = player.Level;
        this.modalLauncher = modalLauncher;
        this.gameResult = gameResult;

        this.playerLevel.XpAddedEvent.on(this.updateProgressBar, this);
        this.playerLevel.LevelUpEvent.on(this.updateProgressBar, this);

        itemManager.PickupEvent.on(this.tryUpdateGoldLabel, this);

        this.xpBar.progress = 0;

        this.pauseBtn.InteractedEvent.on(this.showPauseWindow, this);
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
        console.log("Show pause window");
        this.modalLauncher.showPauseModal();
    }

    public updateTimeAlive(timeAlive: number): void {
        this.timeAliveText.string = `${Math.floor(timeAlive)}`;
    }
}

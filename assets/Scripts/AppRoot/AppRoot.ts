import { Camera, Component, director, instantiate, JsonAsset, Node, Prefab, Size, UITransform, _decorator } from "cc";
import { GameSettings } from "../Game/Data/GameSettings";
import { GameAssets } from "../Game/Data/Assets/GameAssets";
import { SCREEN_HALF_HEIGHT, SCREEN_HEIGHT, SCREEN_WIDTH } from "../Game/Data/GameConstants";
import { TranslationData } from "../Game/Data/TranslationData";
import { UserData } from "../Game/Data/UserData";
import { AudioPlayer } from "../Services/AudioPlayer/AudioPlayer";
import { SaveSystem } from "./SaveSystem";
import { ModalWindowManager } from "../Services/ModalWindowSystem/ModalWindowManager";
import { OpenCloseAnimator } from "../Utils/OpenCloseAnimator";
import { Y8 } from "../../Plugins/Y8/Scripts/Y8";
import { Analytics } from "./Analytics";
import { SystemFontAdapter } from "../Services/UI/SystemFontAdapter";
const { ccclass, property } = _decorator;

@ccclass("AppRoot")
export class AppRoot extends Component {
    @property(AudioPlayer) private audio: AudioPlayer;
    @property(JsonAsset) private settingsAsset: JsonAsset;
    @property(JsonAsset) private engTranslationAsset: JsonAsset;
    @property(Prefab) private gameAssetsPrefab: Prefab;
    @property(Camera) private mainCamera: Camera;
    @property(ModalWindowManager) private modalWindowManager: ModalWindowManager;
    @property(OpenCloseAnimator) private screenFader: OpenCloseAnimator;
    @property(Y8) private y8: Y8;

    private static instance: AppRoot;
    private saveSystem: SaveSystem;

    private liveUserData: UserData;
    private gameAssets: GameAssets;
    private analytics: Analytics;

    public static get Instance(): AppRoot {
        return this.instance;
    }

    public get AudioPlayer(): AudioPlayer {
        return this.audio;
    }

    public get GameAssets(): GameAssets {
        return this.gameAssets;
    }

    public get LiveUserData(): UserData {
        return this.liveUserData;
    }

    public get Settings(): GameSettings {
        return <GameSettings>this.settingsAsset.json;
    }

    public get TranslationData(): TranslationData {
        return <TranslationData>this.engTranslationAsset.json;
    }

    public get ModalWindowManager(): ModalWindowManager {
        return this.modalWindowManager;
    }

    public get MainCamera(): Camera {
        return this.mainCamera;
    }

    public get ScreenFader(): OpenCloseAnimator {
        return this.screenFader;
    }

    public get Y8(): Y8 {
        return this.y8;
    }

    public get Analytics(): Analytics {
        return this.analytics;
    }

    public saveUserData(): void {
        this.saveSystem.save(this.liveUserData);
    }

    public start(): void {
        if (AppRoot.Instance == null) {
            AppRoot.instance = this;
            SystemFontAdapter.init();
            director.addPersistRootNode(this.node);
            this.init();
        } else {
            this.node.destroy();
        }
    }

    public update(deltaTime: number): void {
        if (this.analytics) this.analytics.update(deltaTime);
    }

    private async init(): Promise<void> {
        this.saveSystem = new SaveSystem();
        this.liveUserData = this.saveSystem.load();

        this.adaptResolution();

        const gameAssetsNode = instantiate(this.gameAssetsPrefab);
        gameAssetsNode.setParent(this.node);
        this.gameAssets = gameAssetsNode.getComponent(GameAssets);
        this.gameAssets.init();

        this.audio.init(this.LiveUserData.soundVolume, this.LiveUserData.musicVolume);

        this.screenFader.init();
        this.screenFader.node.active = false;

        // Available immediately so Game/TestGameRunner never hit undefined Analytics.
        this.analytics = new Analytics(null);

        // Wait for Y8 (or timeout), then bind the real SDK for event sending.
        await this.y8.init();
        this.analytics = new Analytics(this.y8);
    }

    /** Match UI camera and letterbox overlays to the current 720x1280 design. */
    private adaptResolution(): void {
        this.mainCamera.orthoHeight = SCREEN_HALF_HEIGHT;

        const canvas = this.mainCamera.node.parent;
        const canvasTransform = canvas?.getComponent(UITransform);
        if (canvasTransform) {
            canvasTransform.setContentSize(new Size(SCREEN_WIDTH, SCREEN_HEIGHT));
        }

        const overlayRoots = [this.modalWindowManager?.node, this.screenFader?.node];
        for (const node of overlayRoots) {
            const transform = node?.getComponent(UITransform);
            if (transform) {
                transform.setContentSize(new Size(SCREEN_WIDTH, SCREEN_HEIGHT));
            }
        }

        const overlap = this.mainCamera.node.getChildByName("Overlap");
        const overlapTransform = overlap?.getComponent(UITransform);
        if (overlapTransform) {
            overlapTransform.setContentSize(new Size(SCREEN_WIDTH, SCREEN_HEIGHT));
        }

        if (overlap) {
            // Side curtains only — top/bottom bars cause false letterboxing over the HUD.
            this.pinLetterbox(overlap.getChildByName("Sprite"), -SCREEN_WIDTH / 2, 0, 2000, SCREEN_HEIGHT + 800);
            this.pinLetterbox(overlap.getChildByName("Sprite-001"), SCREEN_WIDTH / 2, 0, 2000, SCREEN_HEIGHT + 800);
            const top = overlap.getChildByName("Sprite-002");
            const bottom = overlap.getChildByName("Sprite-003");
            if (top) top.active = false;
            if (bottom) bottom.active = false;
        }
    }

    private pinLetterbox(node: Node | null, x: number, y: number, w: number, h: number): void {
        if (!node) return;
        node.setPosition(x, y, 0);
        const transform = node.getComponent(UITransform);
        if (transform) {
            transform.setContentSize(new Size(w, h));
        }
    }
}

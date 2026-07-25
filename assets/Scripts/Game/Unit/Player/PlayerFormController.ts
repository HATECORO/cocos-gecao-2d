import { Animation, Node, Sprite, SpriteFrame, assetManager, resources } from "cc";
import { PlayerFormSettings } from "../../Data/GameSettings";
import { PlayerFormAura } from "./PlayerFormAura";

type FormFrames = { idle: SpriteFrame[]; move: SpriteFrame[] };

/** Swaps player visuals by level using configurable resource folders / sprite UUIDs. */
export class PlayerFormController {
    private currentFormId = "default";
    private usingManualAnim = false;
    private isMoving = false;
    private frameIndex = 0;
    private frameTimer = 0;
    private frameInterval = 1 / 8;
    private idleFrames: SpriteFrame[] = [];
    private moveFrames: SpriteFrame[] = [];
    private loaded = new Map<string, FormFrames>();
    private pendingLevel = 0;
    private ready = false;
    private aura: PlayerFormAura | null = null;

    public constructor(
        private animation: Animation,
        private sprite: Sprite,
        private weaponNode: Node | null,
        private graphicsHost: Node | null,
        private forms: PlayerFormSettings[]
    ) {}

    public async preload(): Promise<void> {
        const tasks: Promise<void>[] = [];
        for (const form of this.forms) {
            if (!form.resourcePath && !(form.idleFrameUuids?.length && form.moveFrameUuids?.length)) continue;
            tasks.push(this.loadForm(form));
        }
        await Promise.all(tasks);
        this.ready = true;
        // Apply whatever level we already reached (handles level-ups during loading).
        this.onLevelChanged(this.pendingLevel);
    }

    public get IsReady(): boolean {
        return this.ready;
    }

    public onLevelChanged(level: number): void {
        this.pendingLevel = level;
        if (!this.ready) return;
        const form = this.resolveForm(level);
        this.applyForm(form);
    }

    public setMoving(moving: boolean): void {
        if (this.isMoving === moving) return;
        this.isMoving = moving;
        this.frameIndex = 0;
        this.frameTimer = 0;

        if (!this.usingManualAnim) {
            this.animation?.play(moving ? "Move" : "Idle");
            return;
        }

        this.applyCurrentFrame(true);
    }

    public gameTick(deltaTime: number): void {
        if (!this.usingManualAnim) return;
        const frames = this.isMoving ? this.moveFrames : this.idleFrames;
        if (!frames.length) return;

        this.frameTimer += deltaTime;
        if (this.frameTimer < this.frameInterval) return;
        this.frameTimer -= this.frameInterval;
        this.frameIndex = (this.frameIndex + 1) % frames.length;
        this.applyCurrentFrame(false);
    }

    private resolveForm(level: number): PlayerFormSettings {
        let best = this.forms.find((f) => f.id === "default") ?? this.forms[0] ?? new PlayerFormSettings();
        for (const form of this.forms) {
            if (form.unlockLevel <= level && form.unlockLevel >= best.unlockLevel) {
                best = form;
            }
        }
        return best;
    }

    private applyForm(form: PlayerFormSettings): void {
        const hasFrames = this.loaded.has(form.id) && (this.loaded.get(form.id)?.idle.length ?? 0) > 0;
        const wantManual = !!form.resourcePath || !!(form.idleFrameUuids?.length && form.moveFrameUuids?.length);

        if (this.currentFormId === form.id && this.usingManualAnim === (wantManual && hasFrames)) {
            this.setAuraEnabled(!!form.goldenAura && hasFrames);
            return;
        }

        this.currentFormId = form.id;
        this.frameIndex = 0;
        this.frameTimer = 0;
        this.frameInterval = 1 / Math.max(1, form.frameRate || 8);

        if (this.weaponNode) {
            this.weaponNode.active = !form.hideWeapon;
        }

        if (!wantManual || !hasFrames) {
            this.usingManualAnim = false;
            this.setAuraEnabled(false);
            if (this.animation) {
                this.animation.enabled = true;
                this.animation.play(this.isMoving ? "Move" : "Idle");
            }
            if (wantManual && !hasFrames) {
                console.warn(`Player form "${form.id}" frames not loaded yet — keeping default skin.`);
            }
            return;
        }

        const frames = this.loaded.get(form.id);
        this.idleFrames = frames.idle;
        this.moveFrames = frames.move;
        this.usingManualAnim = true;
        if (this.animation) {
            this.animation.stop();
            this.animation.enabled = false;
        }
        this.applyCurrentFrame(true);
        this.setAuraEnabled(!!form.goldenAura);
        console.log(`Player form switched to ${form.id} (unlockLevel ${form.unlockLevel}, goldenAura=${!!form.goldenAura})`);
    }

    private setAuraEnabled(enabled: boolean): void {
        if (!enabled) {
            this.aura?.stop();
            return;
        }
        if (!this.graphicsHost) return;
        if (!this.aura) {
            this.aura = this.graphicsHost.getComponent(PlayerFormAura) ?? this.graphicsHost.addComponent(PlayerFormAura);
        }
        this.aura.ensurePlaying();
    }

    private applyCurrentFrame(force: boolean): void {
        const frames = this.isMoving ? this.moveFrames : this.idleFrames;
        if (!frames.length || !this.sprite) return;
        const frame = frames[this.frameIndex % frames.length];
        if (force || this.sprite.spriteFrame !== frame) {
            this.sprite.spriteFrame = frame;
        }
    }

    private async loadForm(form: PlayerFormSettings): Promise<void> {
        let idle: SpriteFrame[] = [];
        let move: SpriteFrame[] = [];

        if (form.idleFrameUuids?.length && form.moveFrameUuids?.length) {
            idle = await this.loadUuids(form.idleFrameUuids);
            move = await this.loadUuids(form.moveFrameUuids);
        }

        if ((!idle.length || !move.length) && form.resourcePath) {
            idle = await this.loadDirSorted(`${form.resourcePath}/idle`);
            move = await this.loadDirSorted(`${form.resourcePath}/move`);
        }

        if ((!idle.length || !move.length) && form.resourcePath) {
            idle = await this.loadIndexedFrames(`${form.resourcePath}/idle`, 4);
            move = await this.loadIndexedFrames(`${form.resourcePath}/move`, 4);
        }

        if (!idle.length || !move.length) {
            console.warn(`Player form "${form.id}" failed to load frames.`, {
                resourcePath: form.resourcePath,
                idle: idle.length,
                move: move.length
            });
            return;
        }

        this.loaded.set(form.id, { idle, move });
        console.log(`Player form "${form.id}" loaded (${idle.length} idle, ${move.length} move).`);
    }

    private loadUuids(uuids: string[]): Promise<SpriteFrame[]> {
        return Promise.all(uuids.map((uuid) => this.loadUuid(uuid))).then((frames) => frames.filter(Boolean) as SpriteFrame[]);
    }

    private loadUuid(uuid: string): Promise<SpriteFrame | null> {
        return new Promise((resolve) => {
            assetManager.loadAny({ uuid }, (err, asset) => {
                if (err || !asset) {
                    console.warn("Failed to load sprite uuid", uuid, err);
                    resolve(null);
                    return;
                }
                resolve(asset as SpriteFrame);
            });
        });
    }

    private loadDirSorted(path: string): Promise<SpriteFrame[]> {
        return new Promise((resolve) => {
            resources.loadDir(path, SpriteFrame, (err, assets) => {
                if (err || !assets?.length) {
                    resolve([]);
                    return;
                }
                const frames = assets.slice().sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
                resolve(frames);
            });
        });
    }

    private loadIndexedFrames(dir: string, count: number): Promise<SpriteFrame[]> {
        const tasks: Promise<SpriteFrame | null>[] = [];
        for (let i = 0; i < count; i++) {
            const index = i.toString().padStart(2, "0");
            tasks.push(this.loadResourceFrame(`${dir}/${index}`));
            tasks.push(this.loadResourceFrame(`${dir}/${index}/spriteFrame`));
        }
        return Promise.all(tasks).then((frames) => {
            const unique: SpriteFrame[] = [];
            const seen = new Set<string>();
            for (const frame of frames) {
                if (!frame) continue;
                const key = frame.uuid || frame.name;
                if (seen.has(key)) continue;
                seen.add(key);
                unique.push(frame);
            }
            return unique.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
        });
    }

    private loadResourceFrame(path: string): Promise<SpriteFrame | null> {
        return new Promise((resolve) => {
            resources.load(path, SpriteFrame, (err, asset) => {
                if (err || !asset) {
                    resolve(null);
                    return;
                }
                resolve(asset);
            });
        });
    }
}

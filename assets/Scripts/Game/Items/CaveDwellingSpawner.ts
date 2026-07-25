import { BoxCollider2D, Camera, Node, randomRange, Size, Vec2, Vec3 } from "cc";
import { AppRoot } from "../../AppRoot/AppRoot";
import { GameTimer } from "../../Services/GameTimer";
import { SCREEN_HALF_HEIGHT } from "../Data/GameConstants";
import { CaveDwellingSettings } from "../Data/GameSettings";
import { GroupType } from "../GroupType";
import { Player } from "../Unit/Player/Player";
import { CaveDwellingVisual } from "./CaveDwellingVisual";
import { Item } from "./Item";
import { ItemManager } from "./ItemManager";
import { ItemType } from "./ItemType";
import { MapObstacle } from "./MapObstacle";

/** Spawns permanent cave dwellings just outside the player's current camera view. */
export class CaveDwellingSpawner {
    /** World-space radius for claiming (covers around the mountain, not just the front). */
    private static readonly CLAIM_RADIUS = 95;

    private spawnTimer: GameTimer;
    private activeDwellings: Item[] = [];
    private root: Node;
    private hasSpawnedOnce = false;

    public constructor(
        private player: Player,
        parent: Node,
        private settings: CaveDwellingSettings,
        private itemManager: ItemManager
    ) {
        // First dwelling appears quickly so players can find the feature; then use full cooldown.
        const firstDelay = Math.max(1, this.settings.firstSpawnDelay ?? 5);
        this.spawnTimer = new GameTimer(firstDelay);
        this.root = new Node("CaveDwellings");
        this.root.layer = parent.layer;
        parent.addChild(this.root);
    }

    /** Nearest unclaimed cave (for HUD arrow). */
    public get ActiveCaveWorldPosition(): Vec3 | null {
        this.pruneInactive();
        const playerPos = this.player.node.worldPosition;
        let nearest: Item | null = null;
        let nearestDistSq = Number.POSITIVE_INFINITY;

        for (const dwelling of this.activeDwellings) {
            if (dwelling.IsClaimed) continue;
            const pos = dwelling.node.worldPosition;
            const dx = pos.x - playerPos.x;
            const dy = pos.y - playerPos.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < nearestDistSq) {
                nearestDistSq = distSq;
                nearest = dwelling;
            }
        }

        return nearest?.node.worldPosition ?? null;
    }

    public gameTick(deltaTime: number): void {
        this.pruneInactive();
        this.tryClaimNearby();

        const maxActive = Math.max(1, this.settings.maxActive ?? 10);
        if (this.activeDwellings.length >= maxActive) return;

        this.spawnTimer.gameTick(deltaTime);
        if (!this.spawnTimer.tryFinishPeriod()) return;

        const position = this.pickOutsideViewPosition();
        const dwelling = this.createDwelling(position);
        this.activeDwellings.push(dwelling);

        if (!this.hasSpawnedOnce) {
            this.hasSpawnedOnce = true;
            this.spawnTimer = new GameTimer(Math.max(1, this.settings.cooldown ?? 30));
        }
    }

    /** Distance-based claim so the solid mountain base cannot block pickup. */
    private tryClaimNearby(): void {
        const playerPos = this.player.node.worldPosition;
        const radiusSq = CaveDwellingSpawner.CLAIM_RADIUS * CaveDwellingSpawner.CLAIM_RADIUS;

        for (const dwelling of this.activeDwellings) {
            if (!dwelling || dwelling.IsClaimed) continue;
            const pos = dwelling.node.worldPosition;
            const dx = pos.x - playerPos.x;
            const dy = pos.y - playerPos.y;
            if (dx * dx + dy * dy <= radiusSq) {
                this.itemManager.pickupItem(dwelling);
            }
        }
    }

    private createDwelling(position: Vec3): Item {
        const node = new Node("CaveDwelling");
        node.layer = this.root.layer;
        node.setScale(2.2, 2.2, 1);
        this.root.addChild(node);

        const item = node.addComponent(Item);
        item.configureType(ItemType.CaveDwelling);

        const visual = node.addComponent(CaveDwellingVisual);
        visual.build();

        // Solid = mountain base only. Keep it smaller than the pickup sensor,
        // otherwise MapObstacle pushes the player outside the trigger range.
        const obstacle = node.addComponent(MapObstacle);
        obstacle.configure(16, 12, -8);

        // Large sensor around the whole mountain so walking near any side can claim it.
        // Parent scale is 2.2, so 72 local ≈ 158 world units across.
        const collider = node.addComponent(BoxCollider2D);
        collider.group = GroupType.ITEM;
        collider.size = new Size(72, 72);
        collider.offset = new Vec2(0, 0);
        collider.sensor = true;
        try {
            collider.apply();
        } catch {
            // apply() can throw if physics world is not ready yet; collider still works once active.
        }

        item.setup(position);
        return item;
    }

    private pickOutsideViewPosition(): Vec3 {
        const camera = AppRoot.Instance?.MainCamera as Camera | null;
        const halfH = camera?.orthoHeight ?? SCREEN_HALF_HEIGHT;
        const aspect = Math.max(0.05, camera?.camera?.aspect ?? 0.5625);
        const halfW = halfH * aspect;

        const margin = Math.max(0, this.settings.marginOutsideView ?? 60);
        const extra = randomRange(0, Math.max(0, this.settings.extraDistance ?? 140));

        const angle = Math.random() * Math.PI * 2;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);

        const toEdgeX = Math.abs(cos) < 1e-4 ? Number.POSITIVE_INFINITY : halfW / Math.abs(cos);
        const toEdgeY = Math.abs(sin) < 1e-4 ? Number.POSITIVE_INFINITY : halfH / Math.abs(sin);
        const edgeDistance = Math.min(toEdgeX, toEdgeY);
        const distance = edgeDistance + margin + extra;

        const origin = this.player.node.worldPosition;
        return new Vec3(origin.x + cos * distance, origin.y + sin * distance, origin.z);
    }

    private pruneInactive(): void {
        this.activeDwellings = this.activeDwellings.filter((item) => item?.node?.isValid && item.node.active);
    }
}

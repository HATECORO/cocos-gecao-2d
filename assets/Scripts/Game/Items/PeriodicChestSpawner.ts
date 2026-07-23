import { randomRange, Vec3 } from "cc";
import { GameTimer } from "../../Services/GameTimer";
import { PeriodicChestSettings } from "../Data/GameSettings";
import { Player } from "../Unit/Player/Player";
import { Item } from "./Item";
import { ItemSpawner } from "./ItemSpawner";

/** Spawns one map chest every cooldown seconds; multiple chests can exist at once. */
export class PeriodicChestSpawner {
    private spawnTimer: GameTimer;
    private activeChests: Item[] = [];

    public constructor(
        private player: Player,
        private chestSpawner: ItemSpawner,
        private settings: PeriodicChestSettings
    ) {
        this.spawnTimer = new GameTimer(Math.max(1, settings.cooldown));
    }

    public get SecondsUntilNextSpawn(): number {
        return this.spawnTimer.TimeRemaining;
    }

    public get HasActiveChest(): boolean {
        this.pruneInactiveChests();
        return this.activeChests.length > 0;
    }

    /** Nearest active periodic chest (for the direction arrow). */
    public get ActiveChestWorldPosition(): Vec3 | null {
        this.pruneInactiveChests();
        if (this.activeChests.length === 0) return null;

        const playerPos = this.player.node.worldPosition;
        let nearest: Item = this.activeChests[0];
        let nearestDistSq = Number.POSITIVE_INFINITY;

        for (const chest of this.activeChests) {
            const pos = chest.node.worldPosition;
            const dx = pos.x - playerPos.x;
            const dy = pos.y - playerPos.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < nearestDistSq) {
                nearestDistSq = distSq;
                nearest = chest;
            }
        }

        return nearest.node.worldPosition;
    }

    public gameTick(deltaTime: number): void {
        this.pruneInactiveChests();

        const maxActive = Math.max(1, this.settings.maxActive ?? 10);
        // At capacity: pause the spawn timer until a chest is collected / expires.
        if (this.activeChests.length >= maxActive) return;

        this.spawnTimer.gameTick(deltaTime);
        if (!this.spawnTimer.tryFinishPeriod()) return;

        const distance = randomRange(this.settings.minDistance, this.settings.maxDistance);
        const angle = Math.random() * Math.PI * 2;
        const position = this.player.node.worldPosition.clone();
        position.x += Math.cos(angle) * distance;
        position.y += Math.sin(angle) * distance;

        const chest = this.chestSpawner.spawn(position);
        this.activeChests.push(chest);
        chest.PickupEvent.on(this.onChestPickedUp, this);
    }

    private onChestPickedUp(item: Item): void {
        item.PickupEvent.off(this.onChestPickedUp);
        const index = this.activeChests.indexOf(item);
        if (index >= 0) {
            this.activeChests.splice(index, 1);
        }
    }

    private pruneInactiveChests(): void {
        this.activeChests = this.activeChests.filter((chest) => chest?.node?.isValid && chest.node.active);
    }
}

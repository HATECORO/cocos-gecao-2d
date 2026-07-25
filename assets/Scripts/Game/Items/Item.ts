import { _decorator, Collider2D, Component, Enum, Vec3 } from "cc";
import { AppRoot } from "../../AppRoot/AppRoot";
import { ISignal } from "../../Services/EventSystem/ISignal";
import { Signal } from "../../Services/EventSystem/Signal";
import { PeriodicChestSettings } from "../Data/GameSettings";
import { CaveDwellingVisual } from "./CaveDwellingVisual";
import { ChestAura } from "./ChestAura";
import { rollChestReward } from "./ChestReward";
import { ItemType } from "./ItemType";
const { ccclass, property } = _decorator;

@ccclass("Item")
export class Item extends Component {
    @property({ type: Enum(ItemType) }) private itemType: ItemType;

    private pickUpEvent = new Signal<Item>();
    private claimed = false;

    public get ItemType(): ItemType {
        return <ItemType>this.itemType;
    }

    public get IsClaimed(): boolean {
        return this.claimed;
    }

    /** Used when spawning non-prefab items (e.g. cave dwellings) at runtime. */
    public configureType(itemType: ItemType): void {
        this.itemType = itemType;
        this.claimed = false;
    }

    public setup(position: Vec3): void {
        this.node.setWorldPosition(position);
        this.node.active = true;
        this.claimed = false;
        this.ensureChestAura();
    }

    public get PickupEvent(): ISignal<Item> {
        return this.pickUpEvent;
    }

    public pickup(): void {
        if (!this.node.active) return;
        this.pickUpEvent.trigger(this);
        this.node.active = false;
    }

    /** Keep the cave on the map after rewarding; disable further pickups. */
    public claimWithoutRemoving(): void {
        if (this.claimed) return;
        this.claimed = true;

        const collider = this.getComponent(Collider2D);
        if (collider) {
            collider.enabled = false;
        }

        const aura = this.getComponent(ChestAura);
        aura?.softenClaimed();
        this.getComponent(CaveDwellingVisual)?.setClaimed(true);
    }

    private ensureChestAura(): void {
        if (this.itemType !== ItemType.Chest && this.itemType !== ItemType.CaveDwelling) return;

        let aura = this.getComponent(ChestAura);
        if (!aura) {
            aura = this.addComponent(ChestAura);
        }

        const settings = (AppRoot.Instance?.Settings?.items?.periodicChest as PeriodicChestSettings) ?? new PeriodicChestSettings();
        const isCave = this.itemType === ItemType.CaveDwelling;
        aura.ensurePlaying(
            rollChestReward(settings),
            isCave ? 0 : settings.lifetimeSeconds ?? 30,
            settings.despawnBlinkSeconds ?? 5,
            isCave ? null : () => this.pickup()
        );
    }
}

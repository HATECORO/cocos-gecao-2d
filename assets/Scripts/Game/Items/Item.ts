import { _decorator, Component, Enum, Vec3 } from "cc";
import { AppRoot } from "../../AppRoot/AppRoot";
import { ISignal } from "../../Services/EventSystem/ISignal";
import { Signal } from "../../Services/EventSystem/Signal";
import { PeriodicChestSettings } from "../Data/GameSettings";
import { ChestAura } from "./ChestAura";
import { rollChestReward } from "./ChestReward";
import { ItemType } from "./ItemType";
const { ccclass, property } = _decorator;

@ccclass("Item")
export class Item extends Component {
    @property({ type: Enum(ItemType) }) private itemType: ItemType;

    private pickUpEvent = new Signal<Item>();

    public get ItemType(): ItemType {
        return <ItemType>this.itemType;
    }

    public setup(position: Vec3): void {
        this.node.setWorldPosition(position);
        this.node.active = true;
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

    private ensureChestAura(): void {
        if (this.itemType !== ItemType.Chest) return;

        let aura = this.getComponent(ChestAura);
        if (!aura) {
            aura = this.addComponent(ChestAura);
        }

        const settings = (AppRoot.Instance?.Settings?.items?.periodicChest as PeriodicChestSettings) ?? new PeriodicChestSettings();
        aura.ensurePlaying(
            rollChestReward(settings),
            settings.lifetimeSeconds ?? 30,
            settings.despawnBlinkSeconds ?? 5,
            () => this.pickup()
        );
    }
}

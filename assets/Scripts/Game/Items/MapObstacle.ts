import { Component, Vec3, _decorator } from "cc";

const { ccclass } = _decorator;

/**
 * Kinematic solid blocker for map props (洞府 etc).
 * This project moves units with setWorldPosition, so BoxCollider2D alone cannot stop them.
 */
@ccclass("MapObstacle")
export class MapObstacle extends Component {
    private static active: MapObstacle[] = [];

    private halfWidth = 28;
    private halfHeight = 22;
    private offsetY = -4;

    public configure(halfWidth: number, halfHeight: number, offsetY = 0): void {
        this.halfWidth = halfWidth;
        this.halfHeight = halfHeight;
        this.offsetY = offsetY;
    }

    protected onEnable(): void {
        if (!MapObstacle.active.includes(this)) {
            MapObstacle.active.push(this);
        }
    }

    protected onDisable(): void {
        const index = MapObstacle.active.indexOf(this);
        if (index >= 0) {
            MapObstacle.active.splice(index, 1);
        }
    }

    /** Push a circular body out of all active obstacles. Mutates and returns position. */
    public static resolve(position: Vec3, radius: number): Vec3 {
        for (const obstacle of MapObstacle.active) {
            if (!obstacle?.node?.isValid || !obstacle.node.active) continue;
            obstacle.pushOut(position, radius);
        }
        return position;
    }

    private pushOut(position: Vec3, radius: number): void {
        const center = this.node.worldPosition;
        const scaleX = Math.abs(this.node.worldScale.x);
        const scaleY = Math.abs(this.node.worldScale.y);
        const halfW = this.halfWidth * scaleX + radius;
        const halfH = this.halfHeight * scaleY + radius;
        const cx = center.x;
        const cy = center.y + this.offsetY * scaleY;

        const dx = position.x - cx;
        const dy = position.y - cy;
        if (Math.abs(dx) >= halfW || Math.abs(dy) >= halfH) return;

        const overlapX = halfW - Math.abs(dx);
        const overlapY = halfH - Math.abs(dy);

        if (overlapX < overlapY) {
            position.x += dx >= 0 ? overlapX : -overlapX;
        } else {
            position.y += dy >= 0 ? overlapY : -overlapY;
        }
    }
}

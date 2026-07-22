import { Asset, Constructor, resources } from "cc";

export const XIANXIA_RESOURCE_PATHS = {
    icons: {
        slash: "textures/icons/xianxia_yujian",
        fireball: "textures/icons/xianxia_sanmei_fire",
        aura: "textures/icons/xianxia_bagua_array",
        lightning: "textures/icons/xianxia_zixiao_lightning",
        orb: "textures/icons/xianxia_guardian_treasure"
    },
    prefabs: {
        slash: "prefabs/skills/xianxia_yujian",
        fireball: "prefabs/skills/xianxia_sanmei_fire",
        aura: "prefabs/skills/xianxia_bagua_array",
        lightning: "prefabs/skills/xianxia_zixiao_lightning",
        orb: "prefabs/skills/xianxia_guardian_treasure",
        demonWolf: "prefabs/enemies/enemy_demon_wolf"
    }
} as const;

const RESOURCE_ALIASES: Readonly<Record<string, string>> = {
    "textures/icons/magic_slash": XIANXIA_RESOURCE_PATHS.icons.slash,
    "textures/icons/magic_fireball": XIANXIA_RESOURCE_PATHS.icons.fireball,
    "textures/icons/magic_aura": XIANXIA_RESOURCE_PATHS.icons.aura,
    "textures/icons/magic_lightning": XIANXIA_RESOURCE_PATHS.icons.lightning,
    "textures/icons/magic_orb": XIANXIA_RESOURCE_PATHS.icons.orb,
    "textures/icons/magic_shield": XIANXIA_RESOURCE_PATHS.icons.orb,
    "prefabs/skills/magic_slash": XIANXIA_RESOURCE_PATHS.prefabs.slash,
    "prefabs/skills/magic_fireball": XIANXIA_RESOURCE_PATHS.prefabs.fireball,
    "prefabs/skills/magic_aura": XIANXIA_RESOURCE_PATHS.prefabs.aura,
    "prefabs/skills/magic_lightning": XIANXIA_RESOURCE_PATHS.prefabs.lightning,
    "prefabs/skills/magic_orb": XIANXIA_RESOURCE_PATHS.prefabs.orb,
    "prefabs/skills/magic_shield": XIANXIA_RESOURCE_PATHS.prefabs.orb,
    "prefabs/enemies/enemy_skeleton": XIANXIA_RESOURCE_PATHS.prefabs.demonWolf,
    enemy_skeleton: "enemy_demon_wolf",
    Skeleton: "DemonWolf"
};

export class ResourceMappingAdapter {
    public static getLoadCandidates(legacyPath: string): string[] {
        const mappedPath = RESOURCE_ALIASES[legacyPath] ?? this.replaceLegacyPrefix(legacyPath);
        return mappedPath === legacyPath ? [legacyPath] : [mappedPath, legacyPath];
    }

    public static resolveAvailableName(legacyName: string, availableNames: Iterable<string>): string | null {
        const available = new Set(availableNames);
        const candidates = this.getLoadCandidates(legacyName);
        for (const candidate of candidates) {
            if (available.has(candidate)) return candidate;
        }

        return 1 < candidates.length ? available.values().next().value ?? null : null;
    }

    public static load<T extends Asset>(
        legacyPath: string,
        assetType: Constructor<T>,
        onComplete: (error: Error | null, asset: T | null) => void
    ): void {
        const candidates = this.getLoadCandidates(legacyPath);
        this.tryLoadCandidate(candidates, assetType, 0, onComplete);
    }

    private static tryLoadCandidate<T extends Asset>(
        candidates: string[],
        assetType: Constructor<T>,
        index: number,
        onComplete: (error: Error | null, asset: T | null) => void
    ): void {
        resources.load(candidates[index], assetType, (error, asset: T) => {
            if (!error && asset) {
                onComplete(null, asset);
                return;
            }

            const nextIndex = index + 1;
            if (nextIndex < candidates.length) {
                console.warn(`Resource "${candidates[index]}" is unavailable; falling back to "${candidates[nextIndex]}".`);
                this.tryLoadCandidate(candidates, assetType, nextIndex, onComplete);
                return;
            }

            onComplete(error ?? new Error(`Unable to load resource "${candidates[index]}".`), null);
        });
    }

    private static replaceLegacyPrefix(path: string): string {
        return path.replace("textures/icons/magic_", "textures/icons/xianxia_").replace("prefabs/skills/magic_", "prefabs/skills/xianxia_");
    }
}

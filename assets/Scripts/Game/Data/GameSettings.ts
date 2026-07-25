import { EnemyProjectileLauncher } from "../Unit/Enemy/ProjectileLauncher.cs/EnemyProjectileLauncher";

export class GameSettings {
    public player: PlayerSettings = new PlayerSettings();
    public upgrades: UpgradeSettings = new UpgradeSettings();
    public metaUpgrades: MetaUpgradesSettings = new MetaUpgradesSettings();
    public enemyManager: EnemyManagerSettings = new EnemyManagerSettings();
    public items: ItemSettings = new ItemSettings();
}

export class PlayerSettings {
    public defaultHP = 0;
    public requiredXP: number[] = [];
    public speed = 0;
    public regenerationDelay = 0;
    public collisionDelay = 0;
    public magnetDuration = 0;
    public weapon: WeaponSettings = new WeaponSettings();
    public haloLauncher: HaloLauncherSettings = new HaloLauncherSettings();
    public horizontalLauncher: WaveLauncherSettings = new WaveLauncherSettings();
    public diagonalLauncher: WaveLauncherSettings = new WaveLauncherSettings();
    /** Level-gated visual forms (sword flight, cloud ride, etc.). */
    public forms: PlayerFormSettings[] = [];
}

export class PlayerFormSettings {
    public id = "default";
    /** UnitLevel value required to unlock this form (境界突破后的等级). 2 = 第二次突破后换皮. */
    public unlockLevel = 0;
    /** resources path, e.g. PlayerForms/swordFlight (with idle/ and move/ children). Empty = base Animation clips. */
    public resourcePath = "";
    /** Optional direct SpriteFrame UUIDs (more reliable than resources.loadDir). */
    public idleFrameUuids: string[] = [];
    public moveFrameUuids: string[] = [];
    public frameRate = 8;
    /** Hide melee weapon node while this form is active (sword already in sprite). */
    public hideWeapon = false;
    /** Show golden particle aura around the player while this form is active. */
    public goldenAura = false;
}

export class WeaponSettings {
    public strikeDelay = 0;
    public damage = 0;
}

export class WaveLauncherSettings {
    public wavesToShootPerUpgrade = 0;
    public launcher = new ProjectileLauncherSettings();
}

export class HaloLauncherSettings {
    public projectilesToSpawn = 0;
    public cooldownDivisorPerUpgrade = 0;
    public launcher = new ProjectileLauncherSettings();
}

export class EnemyLauncherSettings {
    public enemyIds: string[] = [];
    public projectileLifetime = 0;
    public projectileSpeed = 0;
    public projectileDamage = 0;
    public cooldown = 0;
}

export class ProjectileLauncherSettings {
    public projectileLifetime = 0;
    public projectileSpeed = 0;
    public wavesToShoot = 0;
    public wavesDelayMs = 0;
    public cooldown = 0;
}

export class UpgradeSettings {
    public maxWeaponLengthUpgrades = 0;
    public maxWeaponDamageUpgrades = 0;
    public maxHorizontalProjectileUpgrades = 0;
    public maxDiagonalProjectileUpgrades = 0;
    public maxHaloProjectileUpgrades = 0;
    public maxRegenerationUpgrades = 0;
}

export class MetaUpgradesSettings {
    public health = new MetaUpgradeSettings();
    public overallDamage = new MetaUpgradeSettings();
    public projectilePiercing = new MetaUpgradeSettings();
    public movementSpeed = new MetaUpgradeSettings();
    public xpGatherer = new MetaUpgradeSettings();
    public goldGatherer = new MetaUpgradeSettings();
}

export class MetaUpgradeSettings {
    public costs: number[] = [];
    public bonuses: number[] = [];
}

export class EnemyManagerSettings {
    public axeLauncher = new EnemyLauncherSettings();
    public magicOrbLauncher = new EnemyLauncherSettings();
    public enemies: EnemySettings[] = [new EnemySettings()];
    public periodicFollowMovers: PeriodicFollowMoverSettings[] = [new PeriodicFollowMoverSettings()];
    public individualEnemySpawners: IndividualEnemySpawnerSettings[] = [new IndividualEnemySpawnerSettings()];
    public circularEnemySpawners: CircularEnemySpawnerSettings[] = [new CircularEnemySpawnerSettings()];
    public waveEnemySpawners: WaveEnemySpawnerSettings[] = [new WaveEnemySpawnerSettings()];
}

export class PeriodicFollowMoverSettings {
    public enemyIdToAffect = "";
    public followTime = 0;
    public waitTime = 0;
}

export class GeneralEnemySpawnerSettings {
    public enemyId = "";
    public startDelay = 0;
    public stopDelay = 0;
    public cooldown = 0;
}

export class WaveEnemySpawnerSettings implements ISpawner {
    public common = new GeneralEnemySpawnerSettings();
    public enemiesToSpawn = 0;
}

export class CircularEnemySpawnerSettings implements ISpawner {
    public common = new GeneralEnemySpawnerSettings();
    public enemiesToSpawn = 0;
}

export class IndividualEnemySpawnerSettings implements ISpawner {
    public common = new GeneralEnemySpawnerSettings();
}

export interface ISpawner {
    common: GeneralEnemySpawnerSettings;
}

export class EnemySettings {
    public id = "";
    public moveType = "";
    public graphicsType = "";
    public health = 0;
    public damage = 0;
    public speed = 0;
    public lifetime = 0;

    public xpReward = 0;
    public goldReward = 0;
    public healthPotionRewardChance = 0;
    public magnetRewardChance = 0;
    public chestRewardChance = 0;
}

export class ItemSettings {
    public healthPerPotion = 0;
    public periodicChest = new PeriodicChestSettings();
    public caveDwelling = new CaveDwellingSettings();
}

/** Map cave dwellings: same rewards as chests, never despawn on their own. */
export class CaveDwellingSettings {
    /** Seconds before the first cave dwelling appears. */
    public firstSpawnDelay = 5;
    /** Seconds between each subsequent cave dwelling spawn. */
    public cooldown = 30;
    /** Extra distance past the camera edge (min). */
    public marginOutsideView = 60;
    /** Extra distance past the camera edge (max). */
    public extraDistance = 140;
    /** Max cave dwellings kept on the map at once (claimed + unclaimed). */
    public maxActive = 10;
}

export class PeriodicChestSettings {
    public cooldown = 5;
    public minDistance = 280;
    public maxDistance = 420;
    /** Max periodic chests allowed on the map at once. */
    public maxActive = 10;
    /** Seconds before an untouched chest starts despawn blinking. */
    public lifetimeSeconds = 30;
    /** Blink duration before an expired chest disappears. */
    public despawnBlinkSeconds = 5;
    /** Chance the chest is a normal (good) reward. Rest are evil. */
    public goodChance = 0.72;
    public xpAmount = 8;
    public speedBonus = 12;
    public damageBonusSteps = 1;
    public evilSmallEnemyIds: string[] = ["BasicEnemy", "BasicEnemySkeleton"];
    public evilBossIds: string[] = ["BasicBoss"];
    /** Among evil chests, chance to spawn a boss instead of a small enemy. */
    public evilBossChance = 0.25;
    /** Very rare chance to open a demon portal instead of a normal reward. */
    public demonPortalChance = 0.04;
    /** How long the portal keeps spawning enemies (seconds). */
    public demonPortalDuration = 6;
    /** Seconds between each enemy emerging from the portal. */
    public demonPortalSpawnInterval = 0.1;
    /** Among portal spawns, chance the next enemy is a boss. */
    public demonPortalBossChance = 0.1;
}

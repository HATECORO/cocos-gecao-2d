import { Color, random } from "cc";
import { PeriodicChestSettings } from "../Data/GameSettings";

export enum ChestReward {
    XP = "XP",
    Speed = "Speed",
    Damage = "Damage",
    LevelUp = "LevelUp",
    EvilSmall = "EvilSmall",
    EvilBoss = "EvilBoss",
    DemonPortal = "DemonPortal"
}

export type ChestAuraStyle = {
    startColor: Color;
    startColorVar: Color;
    endColor: Color;
    emissionRate: number;
    totalParticles: number;
    startRadius: number;
    endRadius: number;
    rotatePerS: number;
    life: number;
    startSize: number;
    endSize: number;
    spriteTint: Color;
};

export type ChestBurstStyle = {
    startColor: Color;
    endColor: Color;
    emissionRate: number;
    totalParticles: number;
    duration: number;
    life: number;
    startSize: number;
    endSize: number;
    speed: number;
    speedVar: number;
    angleVar: number;
    gravityY: number;
};

export type ChestRewardPresentation = {
    textKey: string;
    textColor: Color;
    fontSize: number;
    outlineColor: Color;
    aura: ChestAuraStyle;
    burst: ChestBurstStyle;
};

const GOOD_REWARDS = [ChestReward.XP, ChestReward.Speed, ChestReward.Damage, ChestReward.LevelUp];

export function rollChestReward(settings: PeriodicChestSettings): ChestReward {
    if (random() < (settings?.demonPortalChance ?? 0.04)) {
        return ChestReward.DemonPortal;
    }

    if (random() < (settings?.goodChance ?? 0.72)) {
        return GOOD_REWARDS[Math.floor(random() * GOOD_REWARDS.length)];
    }
    return random() < (settings?.evilBossChance ?? 0.25) ? ChestReward.EvilBoss : ChestReward.EvilSmall;
}

export function getChestRewardPresentation(reward: ChestReward): ChestRewardPresentation {
    switch (reward) {
        case ChestReward.XP:
            return {
                textKey: "CHEST_REWARD_XP",
                textColor: new Color(130, 230, 255, 255),
                fontSize: 30,
                outlineColor: new Color(10, 40, 70, 230),
                aura: {
                    startColor: new Color(140, 230, 255, 210),
                    startColorVar: new Color(30, 40, 40, 40),
                    endColor: new Color(80, 160, 255, 0),
                    emissionRate: 18,
                    totalParticles: 36,
                    startRadius: 10,
                    endRadius: 20,
                    rotatePerS: 50,
                    life: 0.8,
                    startSize: 6,
                    endSize: 1.5,
                    spriteTint: new Color(210, 245, 255, 255)
                },
                burst: {
                    startColor: new Color(160, 240, 255, 255),
                    endColor: new Color(80, 160, 255, 0),
                    emissionRate: 90,
                    totalParticles: 42,
                    duration: 0.28,
                    life: 0.55,
                    startSize: 10,
                    endSize: 2,
                    speed: 90,
                    speedVar: 40,
                    angleVar: 180,
                    gravityY: 40
                }
            };
        case ChestReward.Speed:
            return {
                textKey: "CHEST_REWARD_SPEED",
                textColor: new Color(120, 255, 180, 255),
                fontSize: 30,
                outlineColor: new Color(10, 50, 30, 230),
                aura: {
                    startColor: new Color(130, 255, 180, 210),
                    startColorVar: new Color(30, 40, 30, 40),
                    endColor: new Color(60, 220, 120, 0),
                    emissionRate: 26,
                    totalParticles: 44,
                    startRadius: 8,
                    endRadius: 26,
                    rotatePerS: 90,
                    life: 0.55,
                    startSize: 5,
                    endSize: 1,
                    spriteTint: new Color(210, 255, 230, 255)
                },
                burst: {
                    startColor: new Color(150, 255, 190, 255),
                    endColor: new Color(40, 200, 120, 0),
                    emissionRate: 110,
                    totalParticles: 50,
                    duration: 0.22,
                    life: 0.4,
                    startSize: 8,
                    endSize: 1,
                    speed: 140,
                    speedVar: 50,
                    angleVar: 360,
                    gravityY: 0
                }
            };
        case ChestReward.Damage:
            return {
                textKey: "CHEST_REWARD_DAMAGE",
                textColor: new Color(255, 130, 80, 255),
                fontSize: 30,
                outlineColor: new Color(60, 15, 0, 230),
                aura: {
                    startColor: new Color(255, 150, 80, 220),
                    startColorVar: new Color(40, 20, 10, 40),
                    endColor: new Color(255, 60, 30, 0),
                    emissionRate: 20,
                    totalParticles: 40,
                    startRadius: 11,
                    endRadius: 18,
                    rotatePerS: 25,
                    life: 0.7,
                    startSize: 7,
                    endSize: 2,
                    spriteTint: new Color(255, 220, 200, 255)
                },
                burst: {
                    startColor: new Color(255, 160, 70, 255),
                    endColor: new Color(255, 40, 20, 0),
                    emissionRate: 100,
                    totalParticles: 48,
                    duration: 0.25,
                    life: 0.45,
                    startSize: 11,
                    endSize: 2,
                    speed: 110,
                    speedVar: 45,
                    angleVar: 200,
                    gravityY: -30
                }
            };
        case ChestReward.LevelUp:
            return {
                textKey: "CHEST_REWARD_LEVEL_UP",
                textColor: new Color(255, 230, 90, 255),
                fontSize: 38,
                outlineColor: new Color(70, 40, 0, 240),
                aura: {
                    startColor: new Color(255, 235, 120, 230),
                    startColorVar: new Color(40, 30, 20, 40),
                    endColor: new Color(255, 180, 40, 0),
                    emissionRate: 32,
                    totalParticles: 56,
                    startRadius: 12,
                    endRadius: 28,
                    rotatePerS: 55,
                    life: 0.9,
                    startSize: 9,
                    endSize: 2,
                    spriteTint: new Color(255, 245, 180, 255)
                },
                burst: {
                    startColor: new Color(255, 240, 140, 255),
                    endColor: new Color(255, 170, 40, 0),
                    emissionRate: 140,
                    totalParticles: 70,
                    duration: 0.35,
                    life: 0.7,
                    startSize: 14,
                    endSize: 3,
                    speed: 100,
                    speedVar: 50,
                    angleVar: 360,
                    gravityY: 20
                }
            };
        case ChestReward.EvilSmall:
            return {
                textKey: "CHEST_REWARD_EVIL_SMALL",
                textColor: new Color(210, 110, 255, 255),
                fontSize: 30,
                outlineColor: new Color(40, 0, 60, 240),
                aura: {
                    startColor: new Color(190, 90, 255, 210),
                    startColorVar: new Color(40, 20, 40, 40),
                    endColor: new Color(90, 20, 160, 0),
                    emissionRate: 14,
                    totalParticles: 32,
                    startRadius: 14,
                    endRadius: 10,
                    rotatePerS: -35,
                    life: 1.1,
                    startSize: 8,
                    endSize: 3,
                    spriteTint: new Color(230, 190, 255, 255)
                },
                burst: {
                    startColor: new Color(200, 100, 255, 255),
                    endColor: new Color(80, 0, 140, 0),
                    emissionRate: 80,
                    totalParticles: 40,
                    duration: 0.3,
                    life: 0.65,
                    startSize: 10,
                    endSize: 3,
                    speed: 60,
                    speedVar: 30,
                    angleVar: 360,
                    gravityY: -20
                }
            };
        case ChestReward.EvilBoss:
            return {
                textKey: "CHEST_REWARD_EVIL_BOSS",
                textColor: new Color(255, 70, 70, 255),
                fontSize: 40,
                outlineColor: new Color(50, 0, 0, 250),
                aura: {
                    startColor: new Color(255, 60, 60, 230),
                    startColorVar: new Color(40, 10, 10, 40),
                    endColor: new Color(120, 0, 0, 0),
                    emissionRate: 28,
                    totalParticles: 52,
                    startRadius: 16,
                    endRadius: 8,
                    rotatePerS: -70,
                    life: 0.75,
                    startSize: 10,
                    endSize: 4,
                    spriteTint: new Color(255, 170, 170, 255)
                },
                burst: {
                    startColor: new Color(255, 80, 60, 255),
                    endColor: new Color(120, 0, 0, 0),
                    emissionRate: 160,
                    totalParticles: 80,
                    duration: 0.4,
                    life: 0.75,
                    startSize: 16,
                    endSize: 4,
                    speed: 130,
                    speedVar: 60,
                    angleVar: 360,
                    gravityY: -10
                }
            };
        case ChestReward.DemonPortal:
        default:
            return {
                textKey: "CHEST_REWARD_DEMON_PORTAL",
                textColor: new Color(180, 60, 255, 255),
                fontSize: 42,
                outlineColor: new Color(30, 0, 50, 255),
                aura: {
                    startColor: new Color(120, 40, 200, 230),
                    startColorVar: new Color(40, 20, 50, 40),
                    endColor: new Color(40, 0, 80, 0),
                    emissionRate: 34,
                    totalParticles: 60,
                    startRadius: 6,
                    endRadius: 24,
                    rotatePerS: 120,
                    life: 0.7,
                    startSize: 9,
                    endSize: 2,
                    spriteTint: new Color(190, 140, 255, 255)
                },
                burst: {
                    startColor: new Color(170, 80, 255, 255),
                    endColor: new Color(40, 0, 90, 0),
                    emissionRate: 180,
                    totalParticles: 90,
                    duration: 0.45,
                    life: 0.8,
                    startSize: 18,
                    endSize: 3,
                    speed: 70,
                    speedVar: 35,
                    angleVar: 360,
                    gravityY: 10
                }
            };
    }
}

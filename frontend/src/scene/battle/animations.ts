import af, { type BattleParams } from "../../graphics/animation_process";
import type { ProcessFactory } from "../../graphics/animator";
import { PALETTE_DARK, PALETTE_DEFAULT } from "../../graphics/palette";
import { getUserName } from "../../sys/userdata";

const animations = {
    "はかいこうせん": [
        af.palette(PALETTE_DARK),
        af.wait(10), // chaging sprite frame wait
        af.charging, // 95
        af.wait(1),
        af.flash,
        af.wait(10), // beam sprite frame wait
        af.beamWithFlash,
        af.flash,
        af.flash,
        af.wait(10), // hit-large sprite frame wait
        af.spriteDuo(7, 'hitLarge', [96, 32], [32, 72]),
        af.flash,
        af.spriteDuo(7, 'hitLarge', [112, 16], [16, 56]),
        af.flash,
        af.spriteDuo(7, 'hitLarge', [120, 0], [8, 40]),
        af.flash,
        af.palette(PALETTE_DEFAULT),
    ],
    "サイコキネシス": [
        af.paletteWave,
        af.screenWave,
    ],
    "さいみんじゅつ": [
        af.paletteWave,
    ],
    "ナイトヘッド": [
        af.paletteWave,
        af.wait(6),
        af.screenWave,
    ],
    "ゆめくい": [
        af.paletteWave,
        af.palette(PALETTE_DARK),
        af.wait(10),
        af.spriteDuo(9, 'hitMidium', [128, 16], [8, 56]),
        af.spriteDuo(9, 'hitMidium', [96, 24], [40, 64]),
        af.spriteDuo(9, 'hitMidium', [112, 32], [24, 72]),
        af.palette(PALETTE_DEFAULT),
    ],
    "あやしいひかり": [
        af.palette(PALETTE_DARK),
        af.wait(10),
        af.susFlash,
        af.palette(PALETTE_DEFAULT),
    ],


} satisfies Record<string, ProcessFactory<BattleParams>[]>;

export const dynamicAnimations = {
    "switchOut": (params) => params.isEnemy ? [
        af.switchOut,
        af.messageReset,
        af.loadMonster(params.enemy, 2),
        af.message(params.enemyName + "は", params.enemy.currentPoke.name + "を くりだした!"),
        af.wait(30),
        af.spawn,
        af.wait(50),
    ] : [
        af.switchOut,
        af.messageReset,
        af.loadMonster(params.own, 1),
        af.message("ゆけ! " + params.own.currentPoke.name + "!"),
        af.wait(30),
        af.spawn,
        
        af.wait(50),
    ],

} satisfies Record<string, (params: BattleParams) => ProcessFactory<BattleParams>[]>;

export type AnimationType = keyof typeof animations;

export function getAnimationKeys(): AnimationType[] {
    return Object.keys(animations) as AnimationType[];
}

export function getAnimation(type: AnimationType): ProcessFactory<BattleParams>[] {
    return animations[type];
}


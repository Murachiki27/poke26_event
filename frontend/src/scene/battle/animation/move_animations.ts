import { getSfx, getSfxBattle } from "../../../audio/audio";
import { PALETTE_DARK, PALETTE_DEFAULT } from "../../../graphics/palette";
import type { ProcessType } from "../../../sys/process/common";
import af from "../animatefuncs";
import effects from "./effects";

const animations: Record<number, (isEnemy: boolean) => ProcessType[]> = {
    63: (isEnemy: boolean): ProcessType[] => [// はかいこうせん
        af.howl(getSfxBattle("1b"), false),
        af.palette(PALETTE_DARK),
        af.wait(10), // chaging sprite frame wait
        ...effects.charging(isEnemy), // 95
        af.wait(1),
        af.flash(),
        af.wait(10), // beam sprite frame wait
        af.howl(getSfxBattle("36"), false),
        ...effects.beamsWithFlash(isEnemy),
        af.flash(),
        af.flash(),
        af.wait(10), // hit-large sprite frame wait
        af.sprite(7, "hitLarge", isEnemy ? [32, 72] : [96, 32]),
        af.flash(),
        af.sprite(7, "hitLarge", isEnemy ? [16, 56] : [112, 16]),
        af.flash(),
        af.sprite(7, "hitLarge", isEnemy ? [8, 40] : [120, 0]),
        af.flash(),
        af.palette(PALETTE_DEFAULT),
    ],
    84: (isEnemy: boolean): ProcessType[] => [
        
    ],
    85: (isEnemy: boolean): ProcessType[] => [
        af.howl(getSfxBattle("85"), false),
        ...effects.spark(isEnemy),
        af.howl(getSfxBattle("85"), false),
        ...effects.spark(isEnemy),
    ],
    94: (isEnemy: boolean): ProcessType[] => [// サイコキネシス
        af.paletteWave(),
        af.screenWave(),
    ],
    95: (isEnemy: boolean): ProcessType[] => [// さいみんじゅつ
        af.howl(getSfxBattle("35"), false),
        af.paletteWave(),
    ],
    101: (isEnemy: boolean): ProcessType[] => [//ナイトヘッド
        af.paletteWave(),
        af.wait(6),
        af.screenWave(),
    ],
    109: (isEnemy: boolean): ProcessType[] => [// あやしいひかり
        af.palette(PALETTE_DARK),
        af.wait(10),
        ...effects.susFlash(isEnemy),
        af.palette(PALETTE_DEFAULT),
    ],
    138: (isEnemy: boolean): ProcessType[] => [// ゆめくい
        af.paletteWave(),
        af.palette(PALETTE_DARK),
        af.wait(10),
        af.sprite(9, 'hitMidium', isEnemy ? [8, 56] : [128, 16]),
        af.sprite(9, 'hitMidium', isEnemy ? [40, 64] : [96, 24]),
        af.sprite(9, 'hitMidium', isEnemy ? [24, 72] : [112, 32]),
        af.palette(PALETTE_DEFAULT),
    ],
};

export function getMoveAnimation(id: number, isEnemy: boolean): ProcessType[] {
    const a = animations[id];
    if (!a) {
        return [];
    }
    return a(isEnemy);
}
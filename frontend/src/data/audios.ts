import type { HowlOptions } from "howler";
import type { LoopHowlOption } from "../audio/audio";

function sfx(path: string): HowlOptions {
    return {
        src: [`${import.meta.env.BASE_URL}assets/audio/sfx/${path}`]
    }
}

function loop(path: string, start: number, end: number): LoopHowlOption {
    return {
        src: [`${import.meta.env.BASE_URL}assets/audio/music/${path}`],
        loopStart: start,
        loopEnd: end,
    }
}

export const audioOptions = {
    se: {
        ok: sfx("next.ogg"),
        ball_poof: sfx("ball_poof.ogg"),

        press_ab: sfx("press_ab.ogg"),
        trainer_appeared: sfx("trainer_appeared.ogg"),
    },
    bgm: {
        battle1: loop("battle1.ogg", 13057, 44399),
        battle2: loop("battle2.ogg", 14062, 97033),
        battle3: loop("battle3.ogg", 13058, 57455),
    },
    cry: {
        25: sfx("cry/p_025.ogg"),
        94: sfx("cry/p_094.ogg"),
    },
    battle: {
        "1b": sfx("battle/1b.ogg"),
        "35": sfx("battle/35.ogg"),
        "36": sfx("battle/36.ogg"),
    },
};




export type AudioType = keyof typeof audioOptions;
export type AudioEffectType = keyof typeof audioOptions.se;
export type AudioCryType = keyof typeof audioOptions.cry;
export type AudioBattleType = keyof typeof audioOptions.battle;

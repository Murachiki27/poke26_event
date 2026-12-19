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
    },
    bgm: {
        battle1: loop("battle1.ogg", 13057, 44399),
        battle2: loop("battle2.ogg", 14062, 97033),
        battle3: loop("battle3.ogg", 13058, 57455),
    }
};
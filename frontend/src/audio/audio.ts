import type { HowlOptions } from "howler";
import { audioOptions, type AudioBattleType, type AudioCryType, type AudioEffectType } from "../data/audios";

const ok = new Howl({
    src: [`${import.meta.env.BASE_URL}assets/audio/sfx/next.ogg`],
    volume: 0.1,
});

export type LoopHowlOption = HowlOptions & {
    loopStart: number;
    loopEnd: number;
};

/**
 * @deprecated
 */
export const AUDIO = {
    se: {
        ok: ok,
    },
};

export class LoopHowl extends Howl {
    constructor (data: LoopHowlOption) {
        const params: HowlOptions = {
            src: data.src,
            preload: false,
            // オーデイオスプライト設定
            sprite: {
                start: [0, data.loopEnd],
                loop: [data.loopStart, data.loopEnd - data.loopStart, true],
            },
        };
        super(params);
        this.load();
    }

    playMusic(): void {
        this.play("start");
        this.once('end', ()=> {
            this.play("loop");
        });
    }
}


let music: LoopHowl | null = null;
let musicVol = 5;

let howlCache: Map<string, Howl> = new Map();


export function playMusic(opt: LoopHowlOption): void {
    if (music) {
        music.stop();
        music.unload();
    }
    music = new LoopHowl(opt);
    music.volume(musicVol / 50);
    music.playMusic();
}


export function getSfx(type: AudioEffectType): Howl {
    return get("e_" + type, audioOptions.se[type]);
}

export function getSfxCry(type: AudioCryType): Howl {
    return get("c_" + type, audioOptions.cry[type]);
}

export function getSfxBattle(type: AudioBattleType): Howl {
    return get("b_" + type, audioOptions.battle[type]);
}

function get(key: string, opt: HowlOptions): Howl {
    const c = howlCache.get(key);
    if (c) {
        return c;
    }
    const howl = new Howl(opt);
    howl.volume(musicVol / 50);
    howlCache.set(key, howl);
    return howl;
}

export function stopMusic(): void {
    if (music) {
        music.stop();
    }
}

export function setMusicVolume(value: number): void {
    musicVol = Math.min(Math.max(value, 0), 10);
    if (music) {
        music.volume(musicVol / 50);
    }
}

export function getMusicVolume(): number {
    return musicVol;
}

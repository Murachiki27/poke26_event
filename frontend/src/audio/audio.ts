import type { HowlOptions } from "howler";

const ok = new Howl({
    src: [`${import.meta.env.BASE_URL}assets/audio/sfx/next.ogg`],
    volume: 0.1,
});

export type LoopHowlOption = HowlOptions & {
    loopStart: number;
    loopEnd: number;
};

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


export function playMusic(opt: LoopHowlOption): void {
    if (music) {
        music.stop();
        music.unload();
    }
    music = new LoopHowl(opt);
    music.volume(musicVol / 50);
    music.playMusic();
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

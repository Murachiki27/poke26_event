import { getMusicVolume, playMusic, setMusicVolume, stopMusic } from "../audio/audio";
import { audioOptions } from "../data/audios";
import type { Screen } from "../graphics/screen";
import { drawTextUI } from "../graphics/ui";
import { UIButton } from "../sys/uibase";
import { registerScene, Scene } from "./scene";


export const ID = "bgm_test";

class BgmTestScene extends Scene {

    btns: UIButton[];

    constructor(screen: Screen) {
        super();

        const b1 = new UIButton(screen, {
            label: { tx: 2, ty: 2, value: "バトル1" },
            tx: 0, ty: 0, tileWidth: 8, tileHeight: 4
        });
        b1.addClickEvent(() => {
            playMusic(audioOptions.bgm.battle1);
        });

        const b2 = new UIButton(screen, {
            label: { tx: 2, ty: 6, value: "バトル2" },
            tx: 0, ty: 4, tileWidth: 8, tileHeight: 4
        });
        b2.addClickEvent(() => {
            playMusic(audioOptions.bgm.battle2);
        });

        const b3 = new UIButton(screen, {
            label: { tx: 2, ty: 10, value: "バトル3" },
            tx: 0, ty: 8, tileWidth: 8, tileHeight: 4
        });
        b3.addClickEvent(() => {
            playMusic(audioOptions.bgm.battle3);
        });

        const bs = new UIButton(screen, {
            label: { tx: 2, ty: 16, value: "とめる" },
            tx: 0, ty: 14, tileWidth: 8, tileHeight: 4
        });
        bs.addClickEvent(() => {
            stopMusic();
        });

        const bmp = new UIButton(screen, {
            label: { tx: 1, ty: 31, value: "<" },
            tx: 0, ty: 30, tileWidth: 3, tileHeight: 3
        });
        bmp.addClickEvent(() => {
            setMusicVolume(getMusicVolume() - 1);
        });

        const bmm = new UIButton(screen, {
            label: { tx: 8, ty: 31, value: ">" },
            tx: 7, ty: 30, tileWidth: 3, tileHeight: 3
        });
        bmm.addClickEvent(() => {
            setMusicVolume(getMusicVolume() + 1);
        });

        this.btns = [
            b1, b2, b3, bs, bmp, bmm
        ];
    }

    public onStart(): void {
    }

    public render(screen: Screen): void {
        this.btns.forEach(b => b.render(screen));

        drawTextUI(screen, "Vo" + getMusicVolume(), 3, 31);
    }

    public update(screen: Screen, now: number): void {
        this.btns.forEach(b => b.update());
    }

    public click(screen: Screen, x: number, y: number): void {
        this.btns.forEach(b => b.pointerDown(x, y));
    }
    
}

registerScene(ID, (screen) => new BgmTestScene(screen));


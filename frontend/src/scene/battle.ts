import { getSpriteSheet } from "../data/sheet";
import type { Screen } from "../graphics/screen";
import { renderAnimation, resetAnimation, setAnimation, updateAnimation } from "./battle/animator";
import { renderEffect, renderEffectCell } from "../graphics/battle/effect";
import { registerScene, Scene } from "./scene";


const sheet = getSpriteSheet('effect');


export const ID = "battle";


class BattleScene extends Scene {

    constructor() {
        super();

        addEventListener('keypress', ev => this.key(ev));
    }

    public onStart(): void {
        setAnimation("はかいこうせん", 3, 15);
    }

    public render(screen: Screen): void {
        renderAnimation(screen);
    }

    public update(screen: Screen, now: number): void {
    }

    public click(screen: Screen, x: number, y: number): void {
        updateAnimation();
    }

    private key(ev: KeyboardEvent): void {
        if (ev.key === 'r') {
            resetAnimation();
        }
    }
}

registerScene(ID, (screen) => new BattleScene());

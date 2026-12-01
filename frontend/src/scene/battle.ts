import { getSpriteSheet } from "../data/sheet";
import type { Screen } from "../graphics/screen";
// import { renderAnimation, resetAnimation, setAnimation, updateAnimation } from "./battle/animator";
// import { renderEffect, renderEffectCell } from "../graphics/battle/effect";
import { registerScene, Scene } from "./scene";
import { Animator } from "../graphics/animator";
import type { BattleParams } from "../graphics/animation_process";
import { getAnimation, type AnimationType } from "./battle/animations";
import { UISelector } from "../sys/uibase";


const sheet = getSpriteSheet('effect');


export const ID = "battle";


class BattleScene extends Scene {

    private animator: Animator<BattleParams>;
    private stateParams: BattleParams;

    private selector: UISelector;

    constructor() {
        super();
        const names: AnimationType[] = ["はかいこうせん", "サイコキネシス", "さいみんじゅつ", "ナイトヘッド", "ゆめくい"];
        this.animator = new Animator<BattleParams>();
        this.stateParams = { isEnem: false };
        this.selector = new UISelector({
            items: names,
            tx: 0, ty: 0, tileWidth: 20, tileHeight: 30,
        });
        this.selector.setClickEvent((index) => {
            this.animator.play(getAnimation(names[index]));
            this.selector.reset();
        });

        // addEventListener('keypress', ev => this.key(ev));
    }

    public onStart(): void {
        // setAnimation("はかいこうせん", 3, 15);
    }

    public render(screen: Screen): void {
        if (this.animator.isPlaying()) {
            this.animator.render(screen, this.stateParams);
        } else {
            this.selector.render(screen);
        }
    }

    public update(screen: Screen, now: number): void {
        if (this.animator.isPlaying()) {
            this.animator.update(this.stateParams);
        } else {
            this.selector.update();
        }
    }

    public click(screen: Screen, x: number, y: number): void {
        if (!this.animator.isPlaying()) {
            this.selector.pointerDown(x, y);
        }
        // updateAnimation();
        // this.animator.update(this.stateParams);
    }

    private key(ev: KeyboardEvent): void {
        if (ev.key === 'r') {
            // resetAnimation();
            this.animator.reset();
        }
    }
}

registerScene(ID, (screen) => new BattleScene());

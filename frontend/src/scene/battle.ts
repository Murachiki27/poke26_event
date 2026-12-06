import { getSpriteSheet } from "../data/sheet";
import { TILE_PIXEL, type Screen } from "../graphics/screen";
// import { renderAnimation, resetAnimation, setAnimation, updateAnimation } from "./battle/animator";
// import { renderEffect, renderEffectCell } from "../graphics/battle/effect";
import { registerScene, Scene } from "./scene";
import { Animator } from "../graphics/animator";
import { BattleSprite, UserState, type BattleParams } from "../graphics/animation_process";
import { dynamicAnimations, getAnimation, getAnimationKeys, type AnimationType } from "./battle/animations";
import { UISelector } from "../sys/uibase";
import { drawTextUI, drawWindowUI } from "../graphics/ui";
import { getUserName } from "../sys/userdata";
import { scaledSprite, sprite, type SpriteBuffer } from "../data/sprite";


const sheet = getSpriteSheet('effect');
const sheetOp = getSpriteSheet('OP');
const sheetBattleBack = getSpriteSheet('battleBack');

export const ID = "battle";


class BattleScene extends Scene {

    private animator: Animator<BattleParams>;
    private stateParams: BattleParams;

    private selector: UISelector;
    private selectName: string = "";
    private turnEnemy: boolean = false;

    constructor() {
        super();
        const names: AnimationType[] = getAnimationKeys();
        this.animator = new Animator<BattleParams>();
        this.stateParams = {
            enemyName: "オーキド",
            isEnemy: this.turnEnemy,
            own: new UserState(getUserName(), true),
            enemy: new UserState("オーキド", false),
            // own: new BattleSprite(
            //     1, 5, scaledSprite(sheetBattleBack.value, 0 * TILE_PIXEL, 0 * TILE_PIXEL, 4 * TILE_PIXEL, 4 * TILE_PIXEL, 2), true
            // ),
            // enemry: new BattleSprite(
            //     12, 0, sprite(sheetOp.value, 0, 0, 7 * TILE_PIXEL, 7 * TILE_PIXEL), true
            // ),
        };
        this.stateParams.own.loadTrainer(1);
        this.stateParams.enemy.loadTrainer(2);
        this.selector = new UISelector({
            items: names,
            tx: 0, ty: 18, tileWidth: 20, tileHeight: 16,
        });
        this.selector.setClickEvent((index) => {
            this.selectName = names[index];
            this.animator.play(getAnimation(names[index]));
            this.selector.reset();
        });

        addEventListener('keypress', ev => this.key(ev));
    }

    public onStart(): void {
        // setAnimation("はかいこうせん", 3, 15);
    }

    public render(screen: Screen): void {
        // switch (this.poof) {
        //     case 1:
        //         screen.blitTileBuf(this.spriteOwn, 4, 11, 4, 1, 1, 1);
        //         break;
        //     case 2:
        //         screen.blitTileBufMatrixPick(this.spriteOwn, 3, 9, [0, 3, 6]);
        //         break;
        //     case 3:
        //         screen.blitTileBufMatrixPick(this.spriteOwn, 2, 7, [0, 1, 3, 5, 6]);
        //         break;
        //     case 4:
        //         screen.blitTileBuf(this.spriteOwn, 1, 5);
        //         break;

        // }
        this.stateParams.own.render(screen);
        this.stateParams.enemy.render(screen);

        // screen.blitTileBuf(this.spriteOwn, 1, 5);
        // screen.blitTileBuf(this.spriteOwn, 1, 5, 4, 1, 1, 1);
        // screen.blitTileBufMatrixPick(this.spriteOwn, 1, 5, [0, 3, 6]);
        // screen.blitTileBufMatrixPick(this.spriteOwn, 1, 5, [0, 1, 3, 5, 6]);
        
        // screen.blitCell(sheetOp.value, 12, 0, 7, 7, 0, 0);
        // screen.blitCellScale(sheetBattleBack.value, 1, 5, 2, 0, 0, 4, 4);

        drawWindowUI(screen, 0, 12, 20, 6);
        if (this.selectName.length > 0) {
            drawTextUI(screen, (this.turnEnemy ? this.stateParams.enemyName : getUserName()) + "の", 1, 14);
            drawTextUI(screen, this.selectName + "!", 1, 16);
        }

        this.animator.render(screen, this.stateParams);

        if (!this.animator.isPlaying()) {
            this.selector.render(screen);
            if (this.turnEnemy) {
                drawTextUI(screen, "ターン:" + this.stateParams.enemyName, 0, 37);
            } else {
                drawTextUI(screen, "ターン:" + getUserName(), 0, 37);
            }
        }
    }

    public update(screen: Screen, now: number): void {
        this.animator.update(this.stateParams);

        if (!this.animator.isPlaying()) {
            if (this.selectName.length > 0) {
                this.selectName = "";
            }
            this.selector.update();
        }
    }

    public click(screen: Screen, x: number, y: number): void {
        if (!this.animator.isPlaying()) {
            this.selector.pointerDown(x, y);
        }

        if (y >= 36 * 8) {
            console.log("click bottom");
            this.turnEnemy = !this.turnEnemy;
            this.stateParams.isEnemy = this.turnEnemy;
        }
        // updateAnimation();
        // this.animator.update(this.stateParams);
    }

    private key(ev: KeyboardEvent): void {
        if (ev.key === 'r') {
            // resetAnimation();
            // this.animator.reset();
            this.animator.togglePause();
        }
        if (ev.key === 'g') {
            const p = this.stateParams.isEnemy ? this.stateParams.enemy : this.stateParams.own;
            // p.visibleState = false;
            this.animator.play(dynamicAnimations.switchOut(this.stateParams));
        }
    }
}

registerScene(ID, (screen) => new BattleScene());

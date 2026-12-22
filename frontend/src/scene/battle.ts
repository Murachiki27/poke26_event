import { getSpriteSheet } from "../data/sheet";
import { TILE_PIXEL, type Screen } from "../graphics/screen";
// import { renderAnimation, resetAnimation, setAnimation, updateAnimation } from "./battle/animator";
// import { renderEffect, renderEffectCell } from "../graphics/battle/effect";
import { registerScene, Scene } from "./scene";
import { Animator } from "../graphics/animator";
// import { BattleSprite, UserState, type BattleParams } from "../graphics/animation_process";
// import { dynamicAnimations, getAnimation, getAnimationKeys, type AnimationType } from "./battle/animations";
import { UISelector } from "../sys/uibase";
import { drawTextUI, drawWindowUI } from "../graphics/ui";
import { getUserName } from "../sys/userdata";
import { scaledSprite, sprite, type SpriteBuffer } from "../data/sprite";
import type { Result } from "../sys/battle/events";
import { createProcessor, type ProcessType } from "../sys/process/common";
import { when } from "../util/pattern";
import { SpriteWithStatus, type BattleParams } from "../graphics/battle/battle";
import animations from "./battle/animations";
import { getMoveAnimation } from "./battle/animation/move_animations";
import type { Processor } from "../sys/process/base";
import { BattleController } from "../sys/battle/battlesys";
import { BattleControllerSingle } from "../sys/battle/client/battleclient";
import { clearMsgLines, isMsgVisible, nextMsgOrSpeedFast, setMsgPos, setMsgVisible } from "../sys/msg";
import { audioOptions } from "../data/audios";
import { playMusic } from "../audio/audio";
import { getMove } from "../data/moves";


const sheet = getSpriteSheet('effect');
const sheetOp = getSpriteSheet('OP');
const sheetBattleBack = getSpriteSheet('battleBack');

export const ID = "battle";


class BattleScene extends Scene {

    readonly ctrlId: number;
    readonly params: BattleParams;
    private system: BattleController;

    private processor: Processor | null = null;

    private canControl: boolean = false;
    private nextState: number = 0;
    private waiting: boolean = false;

    // private animator: Animator<BattleParams>;
    // private stateParams: BattleParams;

    // private selector: UISelector;
    // private selectName: string = "";
    // private turnEnemy: boolean = false;

    constructor() {
        super();
        // const names: AnimationType[] = getAnimationKeys();
        // this.animator = new Animator<BattleParams>();
        // this.stateParams = {
        //     enemyName: "オーキド",
        //     isEnemy: this.turnEnemy,
        //     own: new UserState(getUserName(), true),
        //     enemy: new UserState("オーキド", false),
        //     // own: new BattleSprite(
        //     //     1, 5, scaledSprite(sheetBattleBack.value, 0 * TILE_PIXEL, 0 * TILE_PIXEL, 4 * TILE_PIXEL, 4 * TILE_PIXEL, 2), true
        //     // ),
        //     // enemry: new BattleSprite(
        //     //     12, 0, sprite(sheetOp.value, 0, 0, 7 * TILE_PIXEL, 7 * TILE_PIXEL), true
        //     // ),
        // };
        // this.stateParams.own.loadTrainer(1);
        // this.stateParams.enemy.loadTrainer(2);

        this.params = {
            player: new SpriteWithStatus({ name: '', spriteId: '', flags: [] }),
            trainer: new SpriteWithStatus({ name: '', spriteId: '', flags: [] }),
            ownPoke: new SpriteWithStatus({ name: '', level: 1, hp: 1, max_hp: 1, status: '' }),
            enemyPoke: new SpriteWithStatus({ name: '', level: 1, hp: 1, max_hp: 1, status: '' })
        };

        this.system = new BattleControllerSingle((results) => this.handleResults(results));
        this.ctrlId = this.system.getControllerId();



        // this.selector = new UISelector({
        //     items: names,
        //     tx: 0, ty: 18, tileWidth: 20, tileHeight: 16,
        // });
        // this.selector.setClickEvent((index) => {
        //     this.selectName = names[index];
        //     this.animator.play(getAnimation(names[index]));
        //     this.selector.reset();
        // });

        addEventListener('keypress', ev => this.key(ev));
    }

    public onStart(): void {
        // setAnimation("はかいこうせん", 3, 15);
        playMusic(audioOptions.bgm.battle3);
        this.system.start();
    }

    public onEnd(): void {
        setMsgVisible(false);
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
        if (isMsgVisible()) {
            drawWindowUI(screen, 0, 12, 20, 6);
        }
        this.processor?.render(screen);

        if (this.params.trainer.showStatus) {

        } else if (this.params.enemyPoke.showStatus) {

        }

        if (this.params.ownPoke.showStatus) {

        } else if (this.params.player.showStatus) {

        }

        this.params.enemyPoke.sprite.render(screen);
        this.params.ownPoke.sprite.render(screen);
        this.params.trainer.sprite.render(screen);
        this.params.player.sprite.render(screen);
        // this.stateParams.own.render(screen);
        // this.stateParams.enemy.render(screen);

        // // screen.blitTileBuf(this.spriteOwn, 1, 5);
        // // screen.blitTileBuf(this.spriteOwn, 1, 5, 4, 1, 1, 1);
        // // screen.blitTileBufMatrixPick(this.spriteOwn, 1, 5, [0, 3, 6]);
        // // screen.blitTileBufMatrixPick(this.spriteOwn, 1, 5, [0, 1, 3, 5, 6]);
        
        // // screen.blitCell(sheetOp.value, 12, 0, 7, 7, 0, 0);
        // // screen.blitCellScale(sheetBattleBack.value, 1, 5, 2, 0, 0, 4, 4);

        // drawWindowUI(screen, 0, 12, 20, 6);
        // if (this.selectName.length > 0) {
        //     drawTextUI(screen, (this.turnEnemy ? this.stateParams.enemyName : getUserName()) + "の", 1, 14);
        //     drawTextUI(screen, this.selectName + "!", 1, 16);
        // }

        // this.animator.render(screen, this.stateParams);

        // if (!this.animator.isPlaying()) {
        //     this.selector.render(screen);
        //     if (this.turnEnemy) {
        //         drawTextUI(screen, "ターン:" + this.stateParams.enemyName, 0, 37);
        //     } else {
        //         drawTextUI(screen, "ターン:" + getUserName(), 0, 37);
        //     }
        // }
    }

    public update(screen: Screen, now: number): void {
        // this.animator.update(this.stateParams);

        // if (!this.animator.isPlaying()) {
        //     if (this.selectName.length > 0) {
        //         this.selectName = "";
        //     }
        //     this.selector.update();
        // }

        this.processor?.update();
        if (this.nextState !== 0 && this.canControl) {
            this.handleDone();
        }
    }

    private handleDone(): void {
        switch (this.nextState) {
            case 1:
                // input select
                break;
        }
        this.nextState = 0;
    }

    public click(screen: Screen, x: number, y: number): void {
        // if (!this.animator.isPlaying()) {
        //     this.selector.pointerDown(x, y);
        // }

        // if (y >= 36 * 8) {
        //     console.log("click bottom");
        //     this.turnEnemy = !this.turnEnemy;
        //     this.stateParams.isEnemy = this.turnEnemy;
        // }
        // updateAnimation();
        // this.animator.update(this.stateParams);
        if (!this.processor?.isProcessing()) {
            this.system.action({
                type: "move",
                index: 0,
            });
        }
        nextMsgOrSpeedFast();
    }

    private key(ev: KeyboardEvent): void {
        if (ev.key === "r") {
            this.system.action({
                type: "move",
                index: 0,
            })
            // this.system.start();
        }
        // if (ev.key === 'r') {
        //     // resetAnimation();
        //     // this.animator.reset();
        //     this.animator.togglePause();
        // }
        // if (ev.key === 'g') {
        //     const p = this.stateParams.isEnemy ? this.stateParams.enemy : this.stateParams.own;
        //     // p.visibleState = false;
        //     this.animator.play(dynamicAnimations.switchOut(this.stateParams));
        // }
    }

    private handleResults(results: Result[]): void {
        let processes: ProcessType[] = [];

        for (const result of results) {
            const ps: ProcessType[] = when(result, 'type')
                .is('init', (item) => {
                    const p = this.getOwn(item.users);
                    const e = this.getEnemy(item.users);
                    this.params.player.status.name = p.name;
                    this.params.trainer.status.name = e.name;
                    return animations.makeStartProcesses(this.params, p.sprite, p.flags, p.poke, e.title, e.sprite, e.flags, e.poke);
                })
                .is('change', (item) =>
                    item.users.sort((a, b) => {
                        if (a.ctrl_id === this.ctrlId) return -1;
                        if (b.ctrl_id === this.ctrlId) return 1;
                        return 0;
                    }).flatMap(user => {
                        const isOwn = this.ctrlId === user.ctrl_id;
                        return isOwn ? animations.makeChangeOwnProcesses(this.params, user.poke) : animations.makeChangeEnemyProcesses(this.params, user.poke);
                    })
                )
                .is('action', (item) => {
                    return item.actions.flatMap(action => {
                        const ctrlId = action.ctrl_id;
                        const isOwn = this.ctrlId === ctrlId;
                        const mainUser = isOwn ? this.params.player : this.params.trainer;
                        const mainPoke = isOwn ? this.params.ownPoke : this.params.enemyPoke;
                        const pokeName = (isOwn ? '' : 'あいての ') + mainPoke.status.name;

                        return when(action, 'type')
                            .is("move", (_item) => {
                                const move = getMove(_item.move_id);

                                let r: ProcessType[] = [];
                                r.push(animations.message("done", `${pokeName}の`, `${move.name}!`));
                                r.push(..._item.results.flatMap(res =>
                                    when(res, 'type')
                                        .is("damage", r => [
                                            ...getMoveAnimation(_item.move_id, !isOwn),
                                        ])
                                        .is("heal", r => [])
                                        .is("no_damage", r => [animations.message("prompt", "No damage dealt")])
                                        .is("miss", r => [animations.message("prompt", "Missed!")])
                                        .is("no_sleep", r => [])
                                        .is("status", r => [])
                                        .else()
                                ));
                                return r;
                            })
                            .is('move_skip', (_item) =>
                                when(_item, 'cause')
                                    .is('paralysis', () => [animations.message("prompt", "Paralyzed!")])
                                    .is('sleep', () => [animations.message("prompt", "Asleep!")])
                                    .else((c) => [animations.message("prompt", "Move skipped as " + c.cause)])
                            )
                            .else();
                    });
                })
                .is('post', (item) => {
                    return [] as ProcessType[];
                })
                .is('switch', (item) => {
                    return [] as ProcessType[];
                })
                .is("end", () => {
                    return [
                        {
                            type: "once",
                            execute: () => {
                                clearMsgLines();
                            }
                        }
                    ] as ProcessType[];
                })
                .is('ready', (item) => {
                    return [] as ProcessType[];
                })
                .else();
            processes.push(...ps);
        }
        this.processor = createProcessor(processes);
        this.processor.onComplete(() => {
            this.nextState = 1;
        });
        this.processor.start();
    }

        private getOwn<T extends { ctrl_id: number }>(sides: [T, T]): T {
        return sides.find(side => side.ctrl_id === this.ctrlId)!;
    }

    private getEnemy<T extends { ctrl_id: number }>(sides: [T, T]): T {
        return sides.find(side => side.ctrl_id !== this.ctrlId)!;
    }
}

registerScene(ID, (screen) => new BattleScene());

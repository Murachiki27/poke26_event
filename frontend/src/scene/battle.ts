import { getSpriteSheet } from "../data/sheet";
import { TILE_PIXEL, type Screen } from "../graphics/screen";
// import { renderAnimation, resetAnimation, setAnimation, updateAnimation } from "./battle/animator";
// import { renderEffect, renderEffectCell } from "../graphics/battle/effect";
import { registerScene, Scene, setScene } from "./scene";
// import { BattleSprite, UserState, type BattleParams } from "../graphics/animation_process";
// import { dynamicAnimations, getAnimation, getAnimationKeys, type AnimationType } from "./battle/animations";
import { UISelector } from "../sys/uibase";
import { drawTextUI, drawWindowUI } from "../graphics/ui";
import { getUserName } from "../sys/userdata";
import { scaledSprite, sprite, type SpriteBuffer } from "../data/sprite";
import type { Result } from "../sys/battle/events";
import { createProcessor, type OnceProcessType, type ProcessType } from "../sys/process/common";
import { when } from "../util/pattern";
import { SpriteWithStatus, type BattleParams, type PokeDrawData } from "../graphics/battle/battle";
import animations from "./battle/animations";
import { getMoveAnimation } from "./battle/animation/move_animations";
import type { Processor } from "../sys/process/base";
import { BattleController } from "../sys/battle/battlesys";
import { BattleControllerSingle } from "../sys/battle/client/battleclient";
import { clearMsgLines, isMsgVisible, nextMsgOrSpeedFast, setMsgPos, setMsgVisible } from "../sys/msg";
import { audioOptions } from "../data/audios";
import { playMusic, stopMusic } from "../audio/audio";
import { getMove } from "../data/moves";
import { getBattleNpcData } from "../data/battle_npcs";
import { getPokeStat } from "../data/pokes";
import type { PokeStatusType } from "../sys/battle/entity";


const sheet = getSpriteSheet('effect');
const sheetOp = getSpriteSheet('OP');
const sheetBattleBack = getSpriteSheet('battleBack');

export const ID = "battle";

let nextEncounterComplete: (() => void) | null = null;

export function startEncounter(onComplete: () => void): void {
    if (nextEncounterComplete !== null) {
        throw new Error("A field encounter is already starting.");
    }
    nextEncounterComplete = onComplete;
    try {
        setScene(ID);
    } finally {
        nextEncounterComplete = null;
    }
}

class BattleScene extends Scene {

    readonly ctrlId: number;
    readonly params: BattleParams;
    private system: BattleController;

    private processor: Processor | null = null;

    private canControl: boolean = false;
    private nextState: number = 0;
    private waiting: boolean = false;
    private readonly encounterBattle: boolean;
    private onEncounterComplete: (() => void) | null;
    private readonly onKeyPress = (event: KeyboardEvent): void => this.key(event);

    // private animator: Animator<BattleParams>;
    // private stateParams: BattleParams;

    // private selector: UISelector;
    // private selectName: string = "";
    // private turnEnemy: boolean = false;

    constructor(onEncounterComplete: (() => void) | null) {
        super();
        this.onEncounterComplete = onEncounterComplete;
        this.encounterBattle = onEncounterComplete !== null;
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
            ownPoke: new SpriteWithStatus({ name: '', level: 1, hp: 1, max_hp: 1, status: 'none' }),
            enemyPoke: new SpriteWithStatus({ name: '', level: 1, hp: 1, max_hp: 1, status: 'none' })
        };

        // users: [
        //     {
        //         title: "ポケモントレーナ",
        //         name: "リーフ",
        //         sprite: "girl",
        //         ctrl_id: 1,
        //         flags: ["alive", "alive", "alive"],
        //         poke: {
        //             poke_id: 94,
        //             name: "ゲンガー",
        //             level: 50,
        //             hp: 250,
        //             max_hp: 250,
        //             active: true,
        //             status: "none",
        //         }
        //     },
        //     {
        //         title: "ポケモントレーナ",
        //         name: "レッド",
        //         sprite: "boy",
        //         ctrl_id: 2,
        //         flags: ["alive", "alive", "alive"],
        //         poke: {
        //             poke_id: 25,
        //             name: "ピカチュウ",
        //             level: 50,
        //             hp: 120,
        //             max_hp: 120,
        //             active: true,
        //             status: "none",
        //         }
        //     },

        const name = getUserName();
        const sprite = "boy";
        const pokes = [
            {
                base: getPokeStat(25),
                dv: {
                    hp: 6,
                    attack: 11,
                    defense: 6,
                    sp_attack: 5,
                    sp_defense: 4,
                    speed: 12
                },
                level: 50,
                moves: [
                    getMove(63),
                    getMove(84),
                    getMove(86),
                    getMove(33),
                ]
            }
        ];
        const enemy = getBattleNpcData("leaf");

        this.system = new BattleControllerSingle((results) => this.handleResults(results), name, sprite, pokes, enemy);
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

    }

    public onStart(): void {
        // setAnimation("はかいこうせん", 3, 15);
        addEventListener("keypress", this.onKeyPress);
        playMusic(audioOptions.bgm.battle3);
        this.system.start();
    }

    public onEnd(): void {
        removeEventListener("keypress", this.onKeyPress);
        if (this.encounterBattle) {
            stopMusic();
        }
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
            drawTextUI(screen, this.params.enemyPoke.status.name, 3, 1);
            drawTextUI(screen, this.params.enemyPoke.status.hp + "/" + this.params.enemyPoke.status.max_hp, 3, 2);
            if (this.params.enemyPoke.status.status !== "none") {
                drawTextUI(screen, this.getStatus(this.params.enemyPoke.status.status), 3, 3);
            }
        }

        if (this.params.ownPoke.showStatus) {
            drawTextUI(screen, this.params.ownPoke.status.name, 12, 8);
            drawTextUI(screen, this.params.ownPoke.status.hp + "/" + this.params.ownPoke.status.max_hp, 12, 9);
            if (this.params.ownPoke.status.status !== "none") {
                drawTextUI(screen, this.getStatus(this.params.ownPoke.status.status), 12, 10);
            }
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
                index: Math.trunc(Math.random() * 3),
            });
        }
        nextMsgOrSpeedFast();
    }

    private key(ev: KeyboardEvent): void {
        if (this.encounterBattle && ev.code === "Space") {
            ev.preventDefault();
            if (ev.repeat) return;
            if (!this.processor?.isProcessing()) {
                this.system.action({ type: "move", index: Math.trunc(Math.random() * 3) });
            }
            nextMsgOrSpeedFast();
            return;
        }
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
                .is('action', (item) => {
                    return item.actions.flatMap(action => {
                        return when(action, 'type')
                            .is("move", (_item) => {
                                const ctrlId = _item.ctrl_id;
                                const isOwn = this.ctrlId === ctrlId;
                                const mainUser = isOwn ? this.params.player : this.params.trainer;
                                const mainPoke = isOwn ? this.params.ownPoke : this.params.enemyPoke;
                                const pokeName = (isOwn ? '' : 'あいての ') + mainPoke.status.name;
                                const move = getMove(_item.move_id);

                                let r: ProcessType[] = [];
                                r.push(animations.message("done", `${pokeName}の`, `${move.name}!`));
                                r.push(..._item.results.flatMap(res => {
                                    return when(res, 'type')
                                        .is("damage", r => {
                                            const targetPoke = this.getPoke(r.ctrl_id);
                                            return [
                                                ...getMoveAnimation(_item.move_id, !isOwn),
                                                animations.once(() => {
                                                    targetPoke.hp -= r.amount;
                                                    targetPoke.hp = Math.max(0, targetPoke.hp);
                                                }),
                                            ];
                                        })
                                        .is("heal", r => [])
                                        .is("miss", r => {
                                            switch (r.cause) {
                                                case "evasion":
                                                    return [animations.message("prompt", "しかし はずれてしまった!")];
                                                case "no_affect":
                                                    return [animations.message("prompt", "こうかが ないようだ!")];
                                                case "same_status":
                                                    return [animations.message("prompt", this.getPoke(r.ctrl_id).name + "は すでに そのじょうたいだ")];
                                                case "miss":
                                                    return [animations.message("prompt", "しかし うまく きまらなかった!")];
                                                case "no_sleep":
                                                    return [animations.message("prompt", this.getPoke(r.ctrl_id).name + "は ねむっていない!")];
                                                case "limit_rank":
                                                    return [animations.message("prompt", this.getPoke(r.ctrl_id).name + "の ランクは", " これいじょう さがらない!")];
                                            }
                                        })
                                        .is("status", r => {
                                            let msg = "";
                                            switch (r.status) {
                                                case "sleep":
                                                    msg = this.getPoke(r.ctrl_id).name + "は ねむってしまった!";
                                                    break;
                                                case "paralysis":
                                                    msg = this.getPoke(r.ctrl_id).name + "は", "わざが でにくくなった!";
                                                    break;
                                                default:
                                                    msg = this.getPoke(r.ctrl_id).name + "は " + r.status;
                                            }
                                            return [
                                                animations.message("prompt", msg),
                                                animations.once(() => this.getPoke(r.ctrl_id).status = r.status)
                                            ];
                                        })
                                        .else()
                                }));
                                return r;
                            })
                            .is('move_skip', (_item) => {
                                const ctrlId = _item.ctrl_id;
                                const isOwn = this.ctrlId === ctrlId;
                                const mainPoke = isOwn ? this.params.ownPoke : this.params.enemyPoke;
                                const pokeName = (isOwn ? '' : 'あいての ') + mainPoke.status.name;

                                return when(_item, 'cause')
                                    .is('paralysis', () => [animations.message("prompt", `${pokeName}は`, "しびれていて うごけない!")])
                                    .is('sleep', () => [
                                        animations.message("prompt", `${pokeName}は ねむっている!`)
                                    ])
                                    .is('get_up', () => [
                                        animations.message("prompt", `${pokeName}は めをさました!`),
                                        animations.once(() => this.getPoke(_item.ctrl_id).status = "none")
                                    ])
                                    .else((c) => [animations.message("prompt", "Move skipped as " + c.cause)])
                            })
                            .is('change', (_item) =>
                                _item.users.sort((a, b) => {
                                    if (a.ctrl_id === this.ctrlId) return -1;
                                    if (b.ctrl_id === this.ctrlId) return 1;
                                    return 0;
                                }).flatMap(user => {
                                    const isOwn = this.ctrlId === user.ctrl_id;
                                    return isOwn ? animations.makeChangeOwnProcesses(this.params, user.poke) : animations.makeChangeEnemyProcesses(this.params, user.poke);
                                })
                            )
                            .is('panic', (_item) => {
                                return [animations.message("prompt", "Panicked!")];
                            })
                            .else();
                    });
                })
                .is('post_action', (item) => {
                    return [] as ProcessType[];
                })
                .is('need_change', (_item) => {
                    return [animations.message("prompt", "Need to change Pokémon!")];
                })
                .is('request_change', (_item) => {
                    return [animations.message("prompt", "Requesting to change Pokémon!")];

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
                .is('game', (_item) => {
                    return [
                        animations.message("prompt", _item.win_id + "の しょうり!")
                    ] as ProcessType[];
                })
                .else();
            processes.push(...ps);
        }
        this.processor = createProcessor(processes);
        this.processor.onComplete(() => {
            if (results.some(result => result.type === "game") && this.onEncounterComplete !== null) {
                const onComplete = this.onEncounterComplete;
                this.onEncounterComplete = null;
                onComplete();
                return;
            }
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

    private getPoke(ctrlId: number): PokeDrawData {
        return (this.ctrlId === ctrlId ? this.params.ownPoke : this.params.enemyPoke).status;
    }

    private getStatus(status: PokeStatusType): string {
        return when(status)
            .is("burn", () => "やけど")
            .is("freeze", () => "こおり")
            .is("paralysis", () => "まひ")
            .is("poison", () => "どく")
            .is("sleep", () => "ねむり")
            .else(() => "");
    }
}

registerScene(ID, () => new BattleScene(nextEncounterComplete));
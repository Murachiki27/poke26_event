import { emptyData, getPokeData, type PokeData, type PokeId } from "../data/pokes";
import { getSpriteSheet } from "../data/sheet";
import { EMPTY_SPRITE, scaledSprite, sprite, type SpriteBuffer } from "../data/sprite";
import { calcMsgDuration, resetMsgState, setMsgLines, setMsgPos, setMsgVisible } from "../sys/msg";
import type { SpritePos } from "../sys/pos";
import { factory, factoryArray, flat, merge, mergeFactory, process, repeat, type ProcessFactory } from "./animator";
import { renderEffect, type EffectType } from "./battle/effect";
import { Flip, type FlipFlag } from "./framebuffer";
import { getTilePalette, setTilePalette, type Palette } from "./palette";
import { Screen, setScrollXFunc, TILE_PIXEL } from "./screen";

const sheetOp = getSpriteSheet('OP');
const sheetBattleFront = getSpriteSheet('battleFront');
const sheetBattleBack = getSpriteSheet('battleBack');

type VisibleState = false | true | 1 | 2 | 3;

export class BattleSprite {
    private _x: number;
    private y: number;
    private sprite: SpriteBuffer;
    private _visibleState: VisibleState;

    constructor(x: number, y: number, visibleState: VisibleState) {
        this._x = x;
        this.y = y;
        this.sprite = EMPTY_SPRITE;
        this._visibleState = visibleState;
    }

    setSprite(sprite: SpriteBuffer): void {
        this.sprite = sprite;
    }

    render(screen: Screen): void {
        if (typeof this.visibleState === "boolean") {
            if (this.visibleState) {
                screen.blitTileBuf(this.sprite, this.x, this.y);
            }
        } else {
            switch (this.visibleState) {
                case 1:
                    screen.blitTileBuf(this.sprite, this.x + 3, this.y + 6, 4, 1, 1, 1);
                    break;
                case 2:
                    screen.blitTileBufMatrixPick(this.sprite, this.x + 2, this.y + 4, [0, 3, 6]);
                    break;
                case 3:
                    screen.blitTileBufMatrixPick(this.sprite, this.x + 1, this.y + 2, [0, 1, 3, 5, 6]);
                    break;
            }
        }
    }

    set x(value: number) {
        this._x = value;
    }

    get x() {
        return this._x;
    }

    set visibleState(value: VisibleState) {
        this._visibleState = value
    }

    get visibleState() {
        return this._visibleState;
    }
}

export class UserState {
    name: string;
    sprite: BattleSprite;
    isBack: boolean;

    currentPoke: PokeData;

    constructor(userName: string, isBack: boolean) {
        this.name = userName;
        this.sprite = new BattleSprite(isBack ? 1 : 12, isBack ? 5 : 0, true);
        this.currentPoke = emptyData;
        this.isBack = isBack;
    }

    loadTrainer(id: number): void {
        const buf = this.isBack ? scaledSprite(sheetBattleBack.value, 0, 0, 28, 28, 2) : sprite(sheetOp.value, 0, 0, 56, 56);
        this.sprite.setSprite(buf);
    }

    loadMonster(id: PokeId): void {
        this.currentPoke = getPokeData(id);
        const s = this.isBack ? this.currentPoke.back : this.currentPoke.front;
        const buf = this.isBack ? scaledSprite(sheetBattleBack.value, s.u, s.v, s.w, s.h, 2) : sprite(sheetBattleFront.value, s.u, s.v, s.w, s.h);
        this.sprite.setSprite(buf);
    }

    render(screen: Screen): void {
        this.sprite.render(screen);
    }

}

export type BattleParams = {
    enemyName: string;
    isEnemy: boolean;

    own: UserState,
    enemy: UserState,
};

const common = {
    wait: (duration: number) => process({ duration }),

    palette: (palette: Palette) => process({
        duration: 0,
        start: () => {
            setTilePalette(palette);
        },
    }),

    sprite: (duration: number, sprite: EffectType, pos: SpritePos) =>
        process({
            duration: duration,
            render: (screen, params, ticks) => {
                if (ticks < duration - 1) {
                    renderEffect(screen, sprite, pos[0], pos[1]);
                }
            },
        }),
    sprites: (duration: number, sprites: { sprite: EffectType, pos: SpritePos }[], hideTicks: number = 1) =>
        process({
            duration: duration,
            render: (screen, params, ticks) => {
                if (ticks < duration - hideTicks) {
                    sprites.forEach(({ sprite, pos }) => {
                        renderEffect(screen, sprite, pos[0], pos[1]);
                    });
                }
            },
        }),
    
    flash: factory(() => {
        let palette: Palette = [0, 0, 0, 0];
        return {
            duration: 4,
            start: () => {
                palette = getTilePalette();
            },
            update: (params, ticks) => {
                if (ticks === 0) {
                    setTilePalette([3, 2, 1, 0]);
                } else if (ticks === 2) {
                    setTilePalette([0, 0, 0, 0]);
                }
            },
            finish: () => {
                setTilePalette(palette);
            },
        };
    }),

    paletteWave: process({
        duration: 120,
        update: (params, ticks) => {
            const palettes: Palette[] = [
                [1, 2, 3, 3],
                [2, 3, 3, 3],
                [3, 3, 3, 3],
                [2, 3, 3, 3],
                [1, 2, 3, 3],
                [0, 1, 2, 3],
                [0, 0, 1, 2],
                [0, 0, 0, 1],
                [0, 0, 0, 0],
                [0, 0, 0, 1],
                [0, 0, 1, 2],
                [0, 1, 2, 3],
            ];
            let i: number;
            if (ticks < 48) {
                i = Math.floor(ticks / 4);
            } else if (ticks < 84) {
                i = Math.floor((ticks - 48) / 3);
            } else if (ticks < 108) {
                i = Math.floor((ticks - 84) / 2);
            } else {
                i = ticks - 108;
            }
            setTilePalette(palettes[i]);
        },
    }),
    
    screenWave: process({
        duration: 255,
        update: (params, ticks) => {
            const offsets = [
                // 0, 0, 0, 0, 0, 1, 1, 1,
                // 2, 2, 2, 2, 2, 1, 1, 1,
                // 0, 0, 0, 0, 0, -1, -1, -1,
                // -2, -2, -2, -2, -2, -1, -1, -1,
                0, 0, 1, 1, 2, 2, 1, 1,
                0, 0, -1, -1, -2, -2, -1, -1,
                0, 0, 1, 1, 2, 2, 1, 1,
                0, 0, -1, -1, -2, -2, -1, -1,
            ];
            setScrollXFunc((i, x, y) => {
                return i + offsets[(y + ticks) % offsets.length];
            })
            // setVertFunc(p => p.x + offsets[(p.y + ticks) % offsets.length]);
        },
        finish: () => {
            setScrollXFunc(null);
        }
    }),

    poof: (x: number, y: number) => process({
        duration: 30,
        render: (screen, params, ticks) => {
            const t = Math.trunc(ticks / 5);
            const u = Math.trunc(ticks / 10) * 4;
            let type: EffectType;
            if (t === 0) {
                type = "poof1";
            } else if (t < 3) {
                type = "poof2";
            } else {
                type = "poof3";
            }
            renderEffect(screen, type, x - 16 - u, y - 16 - u);
            renderEffect(screen, type, x + u, y - 16 - u, Flip.H);
            renderEffect(screen, type, x - 16 - u, y + u, Flip.V);
            renderEffect(screen, type, x + u, y + u, Flip.HV);
        },
    }),

    scaleAnimation: (sprite: BattleSprite) => factory(() => {
        return {
            duration: 12,
            update: (params, ticks) => {
                if (ticks === 0) {
                    sprite.visibleState = 1;
                } else if (ticks === 3) {
                    sprite.visibleState = 2;
                } else if (ticks === 7) {
                    sprite.visibleState = 3;
                }
            },
            start: () => {
                sprite.visibleState = false;
            },
            finish: () => {
                sprite.visibleState = true;
            }
        }
    }),

    loadMonster: (userState: UserState, id: PokeId) => factory(() => ({
        duration: 0,
        start: () => {
            userState.loadMonster(id);
        },
    })),

    message: (...msgs: string[]) => process({
        duration: calcMsgDuration(msgs),
        start: () => {
            setMsgLines(...msgs);
            setMsgPos(1, 14);
            setMsgVisible(true);
        },
    }),
    messageReset: process({
        duration: 0,
        start: () => {
            resetMsgState();
        },
    }),
};

const general = {
    spawn: factoryArray<BattleParams>((params) => params.isEnemy ? [
        common.scaleAnimation(params.enemy.sprite),
    ] : [
        common.poof(40, 88),
        common.scaleAnimation(params.own.sprite),
    ]),

    switchOut: factory<BattleParams>((params) => {
        const s = (params.isEnemy ? params.enemy : params.own).sprite;
        return {
            duration: 18,
            update: (params, ticks) => {
                if (ticks % 2 === 0) {
                    s.x -= (params.isEnemy ? -1 : 1);
                }
            },
            finish: () => {
                s.visibleState = false;
                s.x = params.isEnemy ? 12 : 1;
            },
        }
    }),

    beam: (rate: number) => factory<BattleParams>((params) => {
        const duration = rate * 7;
        const headBase: SpritePos = params.isEnemy ? [88, 40] : [56, 56];
        const headStepX = params.isEnemy ? -TILE_PIXEL : TILE_PIXEL;
        const headStepY = params.isEnemy ? 4 : -4;
        const bodyBase: SpritePos = params.isEnemy ? [104, 40] : [48, 64];
        const bodyStep = params.isEnemy ? -TILE_PIXEL : TILE_PIXEL;
        return {
            duration,
            render: (screen, params, ticks) => {
                const t = Math.floor(ticks / rate);
                renderEffect(screen, 'beam2', bodyBase[0], bodyBase[1], params.isEnemy ? Flip.HV : Flip.NONE);
                let x = bodyBase[0] + bodyStep, y = bodyBase[1];
                for (let i = 0; i < t; i++) {
                    const flag = i % 2 === 0;
                    const s1: EffectType = flag ? 'beam2' : 'beam1';
                    const s2: EffectType = flag ? 'beam1' : 'beam2';
                    renderEffect(screen, s1, x, y, params.isEnemy ? Flip.NONE : Flip.HV);
                    renderEffect(screen, s2, x, y - bodyStep, params.isEnemy ? Flip.HV : Flip.NONE);
                    x += bodyStep;
                    if (!flag) {
                        y += -bodyStep;
                    }
                }
                renderEffect(screen, 'beamHead', headBase[0] + headStepX * t, headBase[1] + headStepY * t, params.isEnemy ? Flip.HV : Flip.NONE);
            }
        }
    }),
};

export default {

    ...common,
    ...general,

    charging: factoryArray<BattleParams>((params) => {
        const coords: SpritePos[] = [
            [40, 56], [24, 64], [16, 80], [24, 96], [40, 104],
            [56, 96], [64, 80], [56, 64], [40, 64], [30, 70],
            [24, 80], [30, 91], [40, 96], [50, 91], [56, 80],
            [50, 70], [40, 72], [32, 80], [40, 88], [48, 80],
            [40, 80],
        ];
        const mapped = coords.map<SpritePos>(pos =>
            params.isEnemy ?
                [pos[0] + 80 - 8, pos[1] - 40 - 16]
                : [pos[0] - 8, pos[1] - 16]
        );
        const processes = Array.from({ length: 19 }, (_, i) => i)
            .map(i => common.sprites(5, [
                { sprite: 'charging', pos: mapped[i] },
                { sprite: 'charging', pos: mapped[i + 1] },
                { sprite: 'charging', pos: mapped[i + 2] },
            ], 0));

        return processes;
    }),

    susFlash: factoryArray<BattleParams>((params) => {
        const coords: SpritePos[] = [
            [48, 51], [64, 35], [80, 24],
            [96, 16], [104, 16], [112, 16],
        ];
        const ordered = params.isEnemy ? [...coords].reverse() : coords;
        return ordered.flatMap(coord => [
            common.sprite(7, 'hitMidium', coord),
            common.wait(7),
            common.sprite(7, 'hitMidium', coord),
        ]);
    }),

    beamWithFlash: merge<BattleParams>(
        general.beam(10),
        repeat(7, [
            common.flash,
            common.wait(2),
            common.flash,
        ]),
    ),

    spriteDuo: (duration: number, sprite: EffectType, own: SpritePos, target: SpritePos) =>
        flat<BattleParams>((params) => common.sprite(duration, sprite, params.isEnemy ? target : own)),


};


// class FlashProc {
//     duration = 4;
//     private palette: Palette = [0, 0, 0, 0];
//     start() {
//         this.palette = getTilePalette();
//     }
//     update(params: BattleParams, ticks: number) {
//         if (ticks === 0) {
//             setTilePalette([3, 2, 1, 0]);
//         } else if (ticks === 2) {
//             setTilePalette([0, 0, 0, 0]);
//         }
//     }
//     finish() {
//         setTilePalette(this.palette);
//     }
// }

// const chargingProcess: ProcessFactory<BattleParams> = () => {
//     const coords = [
//         [40, 56], [24, 64], [16, 80], [24, 96], [40, 104],
//         [56, 96], [64, 80], [56, 64], [40, 64], [30, 70],
//         [24, 80], [30, 91], [40, 96], [50, 91], [56, 80],
//         [50, 70], [40, 72], [32, 80], [40, 88], [48, 80],
//         [40, 80],
//     ];
//     return {
//         duration: 95,
//         render: (screen, params, ticks) => {
//             const i = Math.floor(ticks / 5);
//             const f = (c: number[]) => (
//                 params.isEnemy ?
//                     [c[0] + 80 - 8, c[1] - 40 - 16] : [c[0] - 8, c[1] - 16]
//             );
//             for (let j = 0; j < 3; j++) {
//                 const [x, y] = f(coords[i + j]);
//                 renderEffect(screen, "charging", x, y);
//             }
//         },
//     };
// };



// export default {
//     wait: (duration: number) => (() => ({
//         duration,
//     })) satisfies ProcessFactory<BattleParams>,

//     charging: chargingProcess,

//     paletteWave: () => (() => ({
//         duration: 48,
//         update: (params, ticks) => {
//             const palettes: Palette[] = [
//                 [1, 2, 3, 3],
//                 [2, 3, 3, 3],
//                 [3, 3, 3, 3],
//                 [2, 3, 3, 3],
//                 [1, 2, 3, 3],
//                 [0, 1, 2, 3],
//                 [0, 0, 1, 2],
//                 [0, 0, 0, 1],
//                 [0, 0, 0, 0],
//                 [0, 0, 0, 1],
//                 [0, 0, 1, 2],
//                 [0, 1, 2, 3],
//             ];
//             let i;
//             if (ticks < 24) {
//                 i = Math.floor(ticks / 2) % palettes.length;
//             } else {
//                 i = ticks % palettes.length;
//             }
//             setTilePalette(palettes[i]);
//         },
//     })) satisfies ProcessFactory<BattleParams>,
//     screenWave: (() => ({
//         duration: 255,
//         update: (params, ticks) => {
//             const offsets = [
//                 0, 0, 0, 0, 0, 1, 1, 1,
//                 2, 2, 2, 2, 2, 1, 1, 1,
//                 0, 0, 0, 0, 0, -1, -1, -1,
//                 -2, -2, -2, -2, -2, -1, -1, -1,
//             ];
//             // setVertFunc(p => p.x + offsets[(p.y + ticks) % offsets.length]);
//         },
//     })) satisfies ProcessFactory<BattleParams>,
//     palette: (p: Palette) => (() => ({
//         duration: 0,
//         start: () => {
//             setTilePalette(p);
//         },
//     })) satisfies ProcessFactory<BattleParams>,

//     beamWithFlash: () => (() => {
//         const flashProc = new FlashProc();
//         let flashActive = false;
//         const finishFlash = () => {
//             if (flashActive) {
//                 flashProc.finish();
//                 flashActive = false;
//             }
//         };
//         return {
//             duration: 71,
//             render: (screen, params, ticks) => {
//                 // 7 × (4 + 2 + 4) + 1 = 71
//                 // beam
//                 const x = params.isEnemy ? 40 - 8 : 40;
//                 const y = params.isEnemy ? 0 + 40 : 80;
//                 const f = Math.min(Math.floor(ticks / 10) + 1, 7);
//                 const hx = x + (1 + f) * TILE_PIXEL, hy = y - 1 * TILE_PIXEL - f * TILE_PIXEL / 2;
//                 for (let i = 0; i <= f; i++) {
//                     const y1 = y - Math.floor((i + 1) / 2) * TILE_PIXEL;
//                     const j = i * TILE_PIXEL;
//                     if (i % 2 === 0) {
//                         renderEffect(screen, "beam2", x + j, y1);
//                         if (i > 0) {
//                             renderEffect(screen, "beam1", x + j, y1 + TILE_PIXEL, Flip.HV);
//                         }
//                     } else {
//                         renderEffect(screen, "beam1", x + j, y1);
//                         renderEffect(screen, "beam2", x + j, y1 + TILE_PIXEL, Flip.HV);
//                     }
//                 }
//                 renderEffect(screen, "beamHead", hx, hy);
//             },
//             update: (params, ticks) => {
//                 const stage = Math.min(Math.floor(ticks / 10), 6);
//                 const t = ticks - stage * 10;
//                 // The last frame block waits one extra frame before flashing.
//                 const secondFlashStart = stage === 6 ? 7 : 6;
//                 const flashTick = t < flashProc.duration
//                     ? t
//                     : t >= secondFlashStart ? t - secondFlashStart : null;

//                 if (flashTick === null || flashTick === 0) {
//                     finishFlash();
//                 }
//                 if (flashTick === 0) {
//                     flashProc.start();
//                     flashActive = true;
//                 }
//                 if (flashTick !== null) {
//                     flashProc.update(params, flashTick);
//                 }
//             },
//             finish: finishFlash,
//         };
//     }) satisfies ProcessFactory<BattleParams>,

//     flash: () => (() => new FlashProc()) satisfies ProcessFactory<BattleParams>,

//     spriteFix: (duration: number, sprite: EffectType, own: SpritePos, enemy: SpritePos, flip?: FlipFlag) => (() => ({
//         duration,
//         render: (screen, params, ticks) => {
//             if (ticks < duration - 1) {
//                 if (params.isEnemy) {
//                     renderEffect(screen, sprite, enemy[0], enemy[1], flip);
//                 } else {
//                     renderEffect(screen, sprite, own[0], own[1], flip);
//                 }
//             }
//         },
//     })) satisfies ProcessFactory<BattleParams>,


// };

// import type { BattleSprite } from "../../graphics/animation_process";
import { renderEffect, type EffectType } from "../../graphics/battle/effect";
import type { BattleSprite, PokeDrawData } from "../../graphics/battle/battle";
import { Flip } from "../../graphics/framebuffer";
import type { ProcessType } from "../../sys/process/common";
import { clearMsgLines, resetMsgState, type MsgActionType } from "../../sys/msg";
import { getTilePalette, setTilePalette, type Palette } from "../../graphics/palette";
import type { SpritePos } from "../../sys/pos";
import { setScrollXFunc, type Screen } from "../../graphics/screen";

function renderSprite(screen: Screen, ticks: number, duration: number, sprite: EffectType, pos: SpritePos) {
    if (ticks <= duration) {
        renderEffect(screen, sprite, pos[0], pos[1]);
    }
}

const af = {
    wait: (duration: number): ProcessType => ({
        type: 'time',
        duration: duration,
    }),
    howl: (howl: Howl, blocking: boolean = true): ProcessType => ({
        type: 'howl',
        howl: howl,
        blocking: blocking,
    }),
    message: (action: MsgActionType, ...messages: string[]): ProcessType => ({
        type: 'message',
        action: action,
        messages: messages,
    }),
    once: (execute: () => void): ProcessType => ({
        type: 'once',
        execute: execute,
    }),

    msgClear: (): ProcessType => ({
        type: 'once',
        execute: () => {
            clearMsgLines();
        }
    }),

    tileMove: (tile: BattleSprite, xDir: number, yDir: number, cycle: number, perFrame: number): ProcessType => ({
        type: 'time',
        duration: cycle * perFrame,
        update: (tick: number) => {
            if (tick % perFrame === 0) {
                tile.x += xDir;
                tile.y += yDir;
            }
        },
    }),

    palette: (palette: Palette): ProcessType => ({
        type: "once",
        execute: () => {
            setTilePalette(palette);
        }
    }),

    paletteWave: (): ProcessType => ({
        type: "time",
        duration: 120,
        update: (ticks) => {
            const t = ticks - 1;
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
            if (t < 48) {
                i = Math.floor(t / 4);
            } else if (t < 84) {
                i = Math.floor((t - 48) / 3);
            } else if (t < 108) {
                i = Math.floor((t - 84) / 2);
            } else {
                i = t - 108;
            }
            setTilePalette(palettes[i]);
        },
    }),
    screenWave: (): ProcessType => ({
        type: "time",
        duration: 255,
        update: (ticks) => {
            const offsets = [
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

    sprite: (duration: number, sprite: EffectType, pos: SpritePos, hideTicks: number = 1): ProcessType => ({
        type: "time",
        duration,
        render: (screen, ticks) => {
            renderSprite(screen, ticks, duration - hideTicks, sprite, pos);
        },
    }),

    sprites: (duration: number, sprites: { sprite: EffectType, pos: SpritePos }[], hideTicks: number = 1): ProcessType => ({
        type: "time",
        duration,
        render: (screen, ticks) => {
            sprites.forEach(({ sprite, pos }) => renderSprite(screen, ticks, duration - hideTicks, sprite, pos));
        },
    }),

    flash: (): ProcessType => {
        let palette: Palette = [0, 0, 0, 0];
        return {
            type: "time",
            duration: 4,
            start: () => {
                palette = getTilePalette();
            },
            update: (ticks) => {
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
    },

    scaler: (sprite: BattleSprite): ProcessType => ({
        type: 'time',
        duration: 12,
        update: (ticks) => {
            if (ticks === 0) {
                sprite.scale = 1;
            } else if (ticks === 3) {
                sprite.scale = 2;
            } else if (ticks === 7) {
                sprite.scale = 3;
            }
        },
        start: () => {
            sprite.visible = true;
            sprite.scale = 1;
        },
        finish: () => {
            sprite.scale = 0;
        }
    }),

    hp: (params: PokeDrawData, amount: number, isHeal: boolean): ProcessType => ({
        type: 'once',
        execute: () => {
            if (isHeal) {
                params.hp += amount;
            } else {
                params.hp -= amount;
            }
            params.hp = Math.max(0, Math.min(params.hp, params.max_hp));
        }
    }),
};

export default af;

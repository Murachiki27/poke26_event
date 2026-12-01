import type { SpritePos } from "../sys/pos";
import type { ProcessFactory } from "./animator";
import { renderEffect, type EffectType } from "./battle/effect";
import { Flip, type FlipFlag } from "./framebuffer";
import { getTilePalette, setTilePalette, type Palette } from "./palette";
import { TILE_PIXEL } from "./screen";

export type BattleParams = {
    isEnem: boolean;
};

class FlashProc {
    duration = 4;
    private palette: Palette = [0, 0, 0, 0];
    start() {
        this.palette = getTilePalette();
    }
    update(params: BattleParams, ticks: number) {
        if (ticks === 0) {
            setTilePalette([3, 2, 1, 0]);
        } else if (ticks === 2) {
            setTilePalette([0, 0, 0, 0]);
        }
    }
    finish() {
        setTilePalette(this.palette);
    }
}

const chargingProcess: ProcessFactory<BattleParams> = () => {
    const coords = [
        [40, 56], [24, 64], [16, 80], [24, 96], [40, 104],
        [56, 96], [64, 80], [56, 64], [40, 64], [30, 70],
        [24, 80], [30, 91], [40, 96], [50, 91], [56, 80],
        [50, 70], [40, 72], [32, 80], [40, 88], [48, 80],
        [40, 80],
    ];
    return {
        duration: 95,
        render: (screen, params, ticks) => {
            const i = Math.floor(ticks / 5);
            const f = (c: number[]) => (
                params.isEnem ?
                    [c[0] + 80 - 8, c[1] - 40 - 16] : [c[0] - 8, c[1] - 16]
            );
            for (let j = 0; j < 3; j++) {
                const [x, y] = f(coords[i + j]);
                renderEffect(screen, "charging", x, y);
            }
        },
    };
};



export default {
    wait: (duration: number) => (() => ({
        duration,
    })) satisfies ProcessFactory<BattleParams>,

    charging: chargingProcess,

    paletteWave: () => (() => ({
        duration: 48,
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
            let i;
            if (ticks < 24) {
                i = Math.floor(ticks / 2) % palettes.length;
            } else {
                i = ticks % palettes.length;
            }
            setTilePalette(palettes[i]);
        },
    })) satisfies ProcessFactory<BattleParams>,
    screenWave: (() => ({
        duration: 255,
        update: (params, ticks) => {
            const offsets = [
                0, 0, 0, 0, 0, 1, 1, 1,
                2, 2, 2, 2, 2, 1, 1, 1,
                0, 0, 0, 0, 0, -1, -1, -1,
                -2, -2, -2, -2, -2, -1, -1, -1,
            ];
            // setVertFunc(p => p.x + offsets[(p.y + ticks) % offsets.length]);
        },
    })) satisfies ProcessFactory<BattleParams>,
    palette: (p: Palette) => (() => ({
        duration: 0,
        start: () => {
            setTilePalette(p);
        },
    })) satisfies ProcessFactory<BattleParams>,

    beamWithFlash: () => (() => {
        const flashProc = new FlashProc();
        let flashActive = false;
        const finishFlash = () => {
            if (flashActive) {
                flashProc.finish();
                flashActive = false;
            }
        };
        return {
            duration: 71,
            render: (screen, params, ticks) => {
                // 7 × (4 + 2 + 4) + 1 = 71
                // beam
                const x = params.isEnem ? 40 - 8 : 40;
                const y = params.isEnem ? 0 + 40 : 80;
                const f = Math.min(Math.floor(ticks / 10) + 1, 7);
                const hx = x + (1 + f) * TILE_PIXEL, hy = y - 1 * TILE_PIXEL - f * TILE_PIXEL / 2;
                for (let i = 0; i <= f; i++) {
                    const y1 = y - Math.floor((i + 1) / 2) * TILE_PIXEL;
                    const j = i * TILE_PIXEL;
                    if (i % 2 === 0) {
                        renderEffect(screen, "beam2", x + j, y1);
                        if (i > 0) {
                            renderEffect(screen, "beam1", x + j, y1 + TILE_PIXEL, Flip.HV);
                        }
                    } else {
                        renderEffect(screen, "beam1", x + j, y1);
                        renderEffect(screen, "beam2", x + j, y1 + TILE_PIXEL, Flip.HV);
                    }
                }
                renderEffect(screen, "beamHead", hx, hy);
            },
            update: (params, ticks) => {
                const stage = Math.min(Math.floor(ticks / 10), 6);
                const t = ticks - stage * 10;
                // The last frame block waits one extra frame before flashing.
                const secondFlashStart = stage === 6 ? 7 : 6;
                const flashTick = t < flashProc.duration
                    ? t
                    : t >= secondFlashStart ? t - secondFlashStart : null;

                if (flashTick === null || flashTick === 0) {
                    finishFlash();
                }
                if (flashTick === 0) {
                    flashProc.start();
                    flashActive = true;
                }
                if (flashTick !== null) {
                    flashProc.update(params, flashTick);
                }
            },
            finish: finishFlash,
        };
    }) satisfies ProcessFactory<BattleParams>,

    flash: () => (() => new FlashProc()) satisfies ProcessFactory<BattleParams>,

    spriteFix: (duration: number, sprite: EffectType, own: SpritePos, enemy: SpritePos, flip?: FlipFlag) => (() => ({
        duration,
        render: (screen, params, ticks) => {
            if (ticks < duration - 1) {
                if (params.isEnem) {
                    renderEffect(screen, sprite, enemy[0], enemy[1], flip);
                } else {
                    renderEffect(screen, sprite, own[0], own[1], flip);
                }
            }
        },
    })) satisfies ProcessFactory<BattleParams>,


};

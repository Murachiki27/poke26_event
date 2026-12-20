import af from "../animatefuncs";
import { renderEffect, type EffectType } from "../../../graphics/battle/effect";
import { Flip } from "../../../graphics/framebuffer";
import { TILE_PIXEL } from "../../../graphics/screen";
import type { SpritePos } from "../../../sys/pos";
import type { ProcessType } from "../../../sys/process/common";
import { getSfx } from "../../../audio/audio";

function beam(duration: number, isEnemy: boolean, state: number): ProcessType {
    return {
        type: "time",
        duration,
        render: (screen) => {
            const headBase: SpritePos = isEnemy ? [88, 40] : [56, 56];
            const headStepX = isEnemy ? -TILE_PIXEL : TILE_PIXEL;
            const headStepY = isEnemy ? 4 : -4;
            const bodyBase: SpritePos = isEnemy ? [104, 40] : [48, 64];
            const bodyStep = isEnemy ? -TILE_PIXEL : TILE_PIXEL;

            renderEffect(screen, 'beam2', bodyBase[0], bodyBase[1], isEnemy ? Flip.HV : Flip.NONE);

            let x = bodyBase[0] + bodyStep, y = bodyBase[1];
            for (let i = 0; i < state; i++) {
                const flag = i % 2 === 0;
                const s1: EffectType = flag ? 'beam2' : 'beam1';
                const s2: EffectType = flag ? 'beam1' : 'beam2';
                renderEffect(screen, s1, x, y, isEnemy ? Flip.NONE : Flip.HV);
                renderEffect(screen, s2, x, y - bodyStep, isEnemy ? Flip.HV : Flip.NONE);
                x += bodyStep;
                if (!flag) {
                    y += -bodyStep;
                }
            }
            renderEffect(screen, 'beamHead', headBase[0] + headStepX * state, headBase[1] + headStepY * state, isEnemy ? Flip.HV : Flip.NONE);
        },
    };
}

const effects = {
    charging: (isEnemy: boolean): ProcessType[] => {
        const coords: SpritePos[] = [
            [40, 56], [24, 64], [16, 80], [24, 96], [40, 104],
            [56, 96], [64, 80], [56, 64], [40, 64], [30, 70],
            [24, 80], [30, 91], [40, 96], [50, 91], [56, 80],
            [50, 70], [40, 72], [32, 80], [40, 88], [48, 80],
            [40, 80],
        ];
        const mapped = coords.map<SpritePos>(pos =>
            isEnemy ? [pos[0] + 80 - 8, pos[1] - 40 - 16] : [pos[0] - 8, pos[1] - 16]
        );

        const processes = Array.from({ length: 19 }, (_, i) => i)
            .map(i => af.sprites(5, [
                { sprite: 'charging', pos: mapped[i] },
                { sprite: 'charging', pos: mapped[i + 1] },
                { sprite: 'charging', pos: mapped[i + 2] },
            ], 0));

        return processes;
    },

    beam,
    beams: (isEnemy: boolean, rate: number): ProcessType[] => {
        return [
            beam(rate, isEnemy, 0),
            beam(rate, isEnemy, 1),
            beam(rate, isEnemy, 2),
            beam(rate, isEnemy, 3),
            beam(rate, isEnemy, 4),
            beam(rate, isEnemy, 5),
            beam(rate, isEnemy, 6),
        ];
    },

    beamsWithFlash: (isEnemy: boolean): ProcessType[] => {
        const beamFlash = (state: number): ProcessType[] => [
            af.flash(),
            beam(2, isEnemy, state),
            af.flash(),
        ];

        return [
            ...beamFlash(0),
            ...beamFlash(1),
            ...beamFlash(2),
            ...beamFlash(3),
            ...beamFlash(4),
            ...beamFlash(5),
            ...beamFlash(6),
        ];
    },

    poof: (x: number, y: number): ProcessType => ({
        type: 'time',
        duration: 30,
        start: () => {
            getSfx("ball_poof").play();
        },
        render: (screen, ticks) => {
            const ti = ticks - 1;
            const t = Math.trunc(ti / 5);
            const u = Math.trunc(ti / 10) * 4;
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

    susFlash: (isEnemy: boolean): ProcessType[] => {
        const coords: SpritePos[] = [
            [48, 51], [64, 35], [80, 24], [96, 16], [104, 16], [112, 16],
        ];
        const ordered = isEnemy ? [...coords].reverse() : coords;
        return ordered.flatMap(coord => [
            af.sprite(7, 'hitMidium', coord),
            af.wait(7),
            af.sprite(7, 'hitMidium', coord),
        ]);
    },
};

export default effects;

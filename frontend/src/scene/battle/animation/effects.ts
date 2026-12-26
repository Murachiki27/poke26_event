import af from "../animatefuncs";
import { renderEffect, type EffectType } from "../../../graphics/battle/effect";
import { Flip, type FlipFlag } from "../../../graphics/framebuffer";
import { TILE_PIXEL } from "../../../graphics/screen";
import type { SpritePos } from "../../../sys/pos";
import type { ProcessType } from "../../../sys/process/common";
import { getSfx } from "../../../audio/audio";

type EffectSprite = {
    sprite: EffectType;
    pos: SpritePos;
    flip: FlipFlag;
};

function effectFrame(duration: number, isEnemy: boolean, sprites: readonly EffectSprite[]): ProcessType {
    function flipHorizontally(flip: FlipFlag): FlipFlag {
        switch (flip) {
            case Flip.NONE: return Flip.H;
            case Flip.H: return Flip.NONE;
            case Flip.V: return Flip.HV;
            case Flip.HV: return Flip.V;
            default: throw new Error(`Invalid flip flag: ${flip}`);
        }
    }
    return {
        type: "time",
        duration,
        render: (screen) => {
            for (const { sprite, pos, flip } of sprites) {
                const x = isEnemy ? 152 - pos[0] : pos[0];
                const y = isEnemy ? pos[1] + 40 : pos[1];
                renderEffect(screen, sprite, x, y, isEnemy ? flipHorizontally(flip) : flip);
            }
        },
    };
}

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
    effectFrame,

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

    spark: (isEnemy: boolean): ProcessType[] => {
        type SparkEvent = {
            start: number;
            end: number;
            sprites: readonly EffectSprite[];
        };
        
        const sparkSprites: Record<"A" | "B" | "C" | "D" | "D2", readonly EffectSprite[]> = {
            A: [
                { sprite: "spark", pos: [114, 8], flip: Flip.H },
                { sprite: "spark", pos: [98, 32], flip: Flip.NONE },
                { sprite: "spark", pos: [122, 48], flip: Flip.NONE },
                { sprite: "spark", pos: [138, 24], flip: Flip.V },
            ],
            B: [
                { sprite: "spark", pos: [112, 0], flip: Flip.NONE },
                { sprite: "spark", pos: [88, 32], flip: Flip.V },
                { sprite: "spark", pos: [120, 56], flip: Flip.H },
                { sprite: "spark", pos: [144, 24], flip: Flip.NONE },
            ],
            C: [
                { sprite: "spark", pos: [96, 18], flip: Flip.V },
                { sprite: "spark", pos: [104, 50], flip: Flip.NONE },
                { sprite: "spark", pos: [136, 42], flip: Flip.H },
                { sprite: "spark", pos: [128, 10], flip: Flip.HV },
            ],
            D: [
                { sprite: "spark", pos: [90, 10], flip: Flip.H },
                { sprite: "spark", pos: [98, 58], flip: Flip.HV },
                { sprite: "spark", pos: [146, 50], flip: Flip.V },
                { sprite: "spark", pos: [138, 2], flip: Flip.NONE },
            ],
            D2: [
                { sprite: "spark", pos: [88, 8], flip: Flip.H },
                { sprite: "spark", pos: [96, 56], flip: Flip.HV },
                { sprite: "spark", pos: [144, 48], flip: Flip.V },
                { sprite: "spark", pos: [136, 0], flip: Flip.NONE },
            ],
        };
        const sparkEvents: readonly SparkEvent[] = [
            { start: 0, end: 2, sprites: [{ sprite: "circle2", pos: [116, 28], flip: Flip.NONE }] },
            { start: 12, end: 14, sprites: [{ sprite: "circle3", pos: [116, 28], flip: Flip.NONE }] },
            { start: 27, end: 29, sprites: [{ sprite: "circle3", pos: [118, 28], flip: Flip.NONE }] },
            { start: 46, end: 48, sprites: [{ sprite: "circle3", pos: [118, 30], flip: Flip.NONE }] },
            { start: 61, end: 63, sprites: [{ sprite: "circle3", pos: [116, 30], flip: Flip.NONE }] },
            { start: 80, end: 82, sprites: [{ sprite: "circle3", pos: [116, 28], flip: Flip.NONE }] },
            { start: 95, end: 97, sprites: [{ sprite: "circle3", pos: [118, 28], flip: Flip.NONE }] },
            { start: 6, end: 14, sprites: sparkSprites.A },
            { start: 7, end: 14, sprites: sparkSprites.B },
            { start: 14, end: 21, sprites: sparkSprites.A },
            { start: 19, end: 21, sprites: sparkSprites.B },
            { start: 21, end: 29, sprites: sparkSprites.C },
            { start: 26, end: 29, sprites: sparkSprites.D },
            { start: 33, end: 36, sprites: sparkSprites.C },
            { start: 34, end: 36, sprites: sparkSprites.D },
            { start: 40, end: 48, sprites: sparkSprites.A },
            { start: 41, end: 48, sprites: sparkSprites.B },
            { start: 48, end: 55, sprites: sparkSprites.A },
            { start: 53, end: 55, sprites: sparkSprites.B },
            { start: 55, end: 63, sprites: sparkSprites.C },
            { start: 60, end: 63, sprites: sparkSprites.D },
            { start: 67, end: 70, sprites: sparkSprites.C },
            { start: 68, end: 70, sprites: sparkSprites.D2 },
            { start: 74, end: 82, sprites: sparkSprites.A },
            { start: 75, end: 82, sprites: sparkSprites.B },
            { start: 82, end: 89, sprites: sparkSprites.A },
            { start: 87, end: 89, sprites: sparkSprites.B },
            { start: 89, end: 97, sprites: sparkSprites.C },
            { start: 94, end: 97, sprites: sparkSprites.D2 },
        ];
        
        const boundaries = [...new Set([0, 101, ...sparkEvents.flatMap(event => [event.start, event.end])])]
            .sort((a, b) => a - b);
        return boundaries.slice(0, -1).map((start, index) => {
            const sprites = sparkEvents
                .filter(event => event.start <= start && start < event.end)
                .flatMap(event => event.sprites);
            const duration = boundaries[index + 1] - start;
            return sprites.length > 0 ? effectFrame(duration, isEnemy, sprites) : af.wait(duration);
        });
    },
};

export default effects;
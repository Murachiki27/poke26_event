import { Flip } from "../../graphics/framebuffer";
import { TILE_PIXEL, type Screen } from "../../graphics/screen";
import { renderEffect, renderEffectCell } from "../../graphics/battle/effect";
import type { PokeState } from "./state";



type Animation = {
    frames: ((screen: Screen, x: number, y: number) => void)[];
    render: (screen: Screen, frame: number, x: number, y: number) => void;
    maxFrame: number;
};
const animations = {
    "はかいこうせん": {
        maxFrame: 10,
        frames: [
            (screen: Screen, x: number, y: number) => {
                // renderEffectCell(screen, "beam1", x, y + 2);
                renderEffectCell(screen, "beam2", x + 1, y + 2);
                // renderEffectCell(screen, "beam2", x, y + 3, Flip.HV);
                // renderEffectCell(screen, "beam1", x + 1, y + 3, Flip.HV);
                renderEffectCell(screen, "beamHead", x + 2, y + 1);
            },
        ],
        render(screen: Screen, frame: number, x: number, y: number): void {
            if (frame < 8) {
                const f = Math.min(frame, 7);
                const hx = (x + 1 + f) * TILE_PIXEL, hy = (y - 1) * TILE_PIXEL - f * TILE_PIXEL / 2;
                for (let i = 0; i <= f; i++) {
                    const y1 = y - Math.floor((i + 1) / 2);
                    if (i % 2 === 0) {
                        renderEffectCell(screen, "beam2", x + i, y1);
                        if (i > 0) {
                            renderEffectCell(screen, "beam1", x + i, y1 + 1, Flip.HV);
                        }
                    } else {
                        renderEffectCell(screen, "beam1", x + i, y1);
                        renderEffectCell(screen, "beam2", x + i, y1 + 1, Flip.HV);
                    }
                }
                renderEffect(screen, "beamHead", hx, hy);
            }

            if (frame === 8) {
                renderEffectCell(screen, "hitLarge", x + 7, y - 5);
            }
            if (frame === 9) {
                renderEffectCell(screen, "hitLarge", x + 9, y - 7);
            }
            if (frame === 10) {
                renderEffectCell(screen, "hitLarge", x + 10, y - 9);
            }
        },
        
    }
} satisfies Record<string, Animation>;

type AnimationType = keyof typeof animations;

let frame = 0;
let centerX = 0, centerY = 0;
let currentAnimation: Animation | null = null;

export function resetAnimation(): void {
    frame = 0;
}

export function setAnimation(type: AnimationType, x: number, y: number): void {
    frame = 0;
    currentAnimation = animations[type];
    centerX = x;
    centerY = y;
}

export function renderAnimation(screen: Screen): void {
    if (currentAnimation !== null && frame < currentAnimation.maxFrame) {
        // currentAnimation.frames[frame](screen, centerX, centerY);
        currentAnimation.render(screen, frame, centerX, centerY);
    }
}

export function updateAnimation(): void {
    if (currentAnimation !== null) {
        if (frame < currentAnimation.maxFrame) {
            frame++;
        }
    }
}



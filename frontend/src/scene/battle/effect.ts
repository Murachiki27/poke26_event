import { getSpriteSheet } from "../../data/sheet";
import { Flip, type FlipFlag } from "../../graphics/framebuffer";
import { TILE_PIXEL, type Screen } from "../../graphics/screen";

const sheet = getSpriteSheet('effect');

type Sprite = {
    u: number;
    v: number;
    w: number;
    h: number;
};

const effectSprites = {
    hitLarge: { u: 0, v: 0, w: 4, h: 4 },

    beam1: { u: 0, v: 12, w: 1, h: 1 },
    beam2: { u: 1, v: 12, w: 1, h: 1 },
    beamHead: { u: 2, v: 12, w: 2, h: 2 },
    
} satisfies Record<string, Sprite>;

export type EffectType = keyof typeof effectSprites;

export function renderEffect(screen: Screen, type: EffectType, px: number, py: number, flip: FlipFlag = Flip.NONE): void {
    const sprite = effectSprites[type];
    screen.blitImage(sheet.value, px, py, sprite.w * TILE_PIXEL, sprite.h * TILE_PIXEL, sprite.u * TILE_PIXEL, sprite.v * TILE_PIXEL, flip);
}

export function renderEffectCell(screen: Screen, type: EffectType, tx: number, ty: number, flip: FlipFlag = Flip.NONE): void {
    const sprite = effectSprites[type];
    screen.blitCell(sheet.value, tx, ty, sprite.w, sprite.h, sprite.u, sprite.v, flip);
}


import { TILE_PIXEL } from "../graphics/screen";
import { W } from "../io/sgb";

export type SpriteOffset = {
    u: number;
    v: number;
    w: number;
    h: number;
};

export type SpriteBuffer = {
    readonly buf: Uint8Array;
    readonly tileWidth: number;
    readonly tileHeight: number;
};

export const EMPTY_SPRITE: SpriteBuffer = { buf: new Uint8Array(), tileWidth: 0, tileHeight: 0 };

export function scaledSprite(src: Uint8Array, u: number, v: number, w: number, h: number, scale: number): SpriteBuffer {
    const width = w * scale, height = h * scale;
    const dst = new Uint8Array(width * height);
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const pixel = src[(v + Math.trunc(y / scale)) * W + (u + Math.trunc(x / scale))];
            dst[y * width + x] = pixel;
        }
    }
    return { buf: dst, tileWidth: Math.trunc(width / TILE_PIXEL), tileHeight: Math.trunc(height / TILE_PIXEL) };
}

export function sprite(src: Uint8Array, u: number, v: number, w: number, h: number): SpriteBuffer {
    const dst = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            dst[y * w + x] = src[(v + y) * W + (u + x)];
        }
    }
    return { buf: dst, tileWidth: Math.trunc(w / TILE_PIXEL), tileHeight: Math.trunc(h / TILE_PIXEL) };
}

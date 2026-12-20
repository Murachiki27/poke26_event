import { W } from "../io/sgb";
import { getTilePalette, getTilePaletteColor } from "./palette";
import { palletToRgb } from "./screen";

export type ColorValue = 0 | 1 | 2 | 3;

export type ColorMapper = (val: number) => number;

export const Flip = {
    NONE: 0,// 反転なし
    H: 1 << 0,// 横反転
    V: 1 << 1,// 縦反転
    HV: 3,// 縦横反転
} as const;

export type FlipFlag = (typeof Flip)[keyof typeof Flip];

export class FrameBuffer {

    private readonly buf: Uint8Array;
    private readonly width: number;
    private readonly height: number;
    private mapper: ColorMapper | null = null;

    public constructor(width: number, height: number) {
        this.buf = new Uint8Array(width * height);
        this.width = width;
        this.height = height;
    }

    public setColorMapper(mapper: ColorMapper): void {
        this.mapper = mapper;
    }

    public clear(color: ColorValue): void {
        this.buf.fill(color);
    }

    public blit(src: Uint8Array, x: number, y: number, w: number, h: number, u: number, v: number, scale: number, srcW: number, flip: FlipFlag = Flip.NONE, transparent: ColorValue | null = null): void {
        this._blit(src, x, y, w, h, u, v, scale, srcW, flip, transparent);
    }

    private _blit(src: Uint8Array, x: number, y: number, w: number, h: number, u: number, v: number, scale: number, sw: number, flip: FlipFlag = Flip.NONE, transparent: ColorValue | null = null): void {
        if (w <= 0 || h <= 0 || scale <= 0) return;

        // 画面内にクリップした描画先範囲
        const x0 = Math.max(0, x);
        const y0 = Math.max(0, y);
        const x1 = Math.min(this.width, x + w);
        const y1 = Math.min(this.height, y + h);
        if (x0 >= x1 || y0 >= y1) return;

        const isFlipH = (flip & Flip.H) !== 0;
        const isFlipV = (flip & Flip.V) !== 0;

        // 等倍：行ごとにコピー
        if (scale === 1) {
            const len = x1 - x0;
            const step = isFlipH ? -1 : 1;
            for (let dy = y0; dy < y1; dy++) {
                // 描画先の行 → 元画像の行（縦反転なら上下を入れ替える）
                const row = isFlipV ? h - 1 - (dy - y) : dy - y;
                const rowBase = (v + row) * sw;
                const di = dy * this.width + x0;
                
                // 描画先 x0 に対応する元画像の列（横反転なら右端側から読む）
                const col = isFlipH ? w - 1 - (x0 - x) : x0 - x;
                const si = rowBase + u + col;
                // const si = (v + dy - y) * sw + u + (x0 - x);
                // const di = dy * this.width + x0;
                if (transparent === null && !isFlipH) {
                    // 反転なし(または縦のみ)＋透過なし: 行コピーで高速化
                    this.buf.set(src.subarray(si, si + len), di);
                } else {
                    for (let i = 0; i < len; i++) {
                        // const c = src[si + i];
                        const c = src[si + i * step];
                        if (c !== transparent)
                            this.buf[di + i] = c;
                    }
                }
            }
        } else {
            const w2 = w * scale;
            const h2 = h * scale;
            for (let dstY = 0; dstY < h2; ++dstY) {
                const srcY = v + (dstY / scale) | 0;
                for (let dstX = 0; dstX < w2; dstX++) {
                    const srcX = u + (dstX / scale) | 0;
                    const x2 = x + dstX;
                    const y2 = y + dstY;
                    this.buf[y2 * this.width + x2] = src[srcY * sw + srcX];
                }
            }
        }
    }

    public store(img: ImageData, transparent?: ColorValue, scroller?: (i: number, x: number, y: number) => number): void {
        for (let i = 0; i < this.buf.length; i++) {
            const j = i * 4;
            let k = i;
            if (scroller !== undefined) {
                const x = i % this.width;
                const y = Math.floor(i / this.width);
                k = scroller(i, x, y);
                const y2 = Math.floor(k / this.width);
                if (k < 0 || k >= this.buf.length || y !== y2) {
                    continue;
                }
            }

            let p = this.buf[k];
            if (this.mapper !== null) {
                p = this.mapper(p);
            }
            
            if (transparent !== undefined && p === transparent) {
                continue;
            }
            const [r, gr, b] = palletToRgb(p);
            img.data[j] = r;
            img.data[j + 1] = gr;
            img.data[j + 2] = b;
            img.data[j + 3] = 255;
        }
    }
}
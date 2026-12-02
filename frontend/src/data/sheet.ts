import { createSpriteSheet } from "../io/asset";
import { loadBinary } from "../io/sgb";
import { DefferedConst } from "../util/ref";

type Sheet = {
    index: number;
    path: string;
    scale?: number;
};

export const SHEET_TYPE = {
    UI: {
        index: 0,
        path: 'assets/sheet/ui.sgb',
    },
    OP: {
        index: 1,
        path: 'assets/sheet/op.sgb',
    },
    effect: {
        index: 2,
        path: 'assets/sheet/effect.sgb',
    },
    battleBack: {
        index: 3,
        path: 'assets/sheet/btlback.sgb',
    },
} as const;

export type SheetType = keyof typeof SHEET_TYPE;

export const SHEET_WIDTH = 256;
export const SHEET_HEIGHT = 256;

const _binSheets: DefferedConst<Uint8Array>[] = Array(Object.keys(SHEET_TYPE).length).fill(null).map(() => new DefferedConst<Uint8Array>());

function scale(src: Uint8Array, scale: number) {
    const width = SHEET_WIDTH * scale;
    const height = SHEET_HEIGHT * scale;
    const dst = new Uint8Array(width * height);

    for (let dstY = 0; dstY < height; ++dstY) {
        const srcY = (dstY / scale) | 0;
        for (let dstX = 0; dstX < width; dstX++) {
            const srcX = (dstX / scale) | 0;
            // ここを SHEET_WIDTH に修正
            dst[dstY * width + dstX] = src[srcY * SHEET_WIDTH + srcX];
        }
    }
    return dst;
}

export async function loadSheets(): Promise<void> {
    for (const sheet of Object.values(SHEET_TYPE)) {
        const bin = await loadBinary(sheet.path);
        _binSheets[sheet.index].value = bin;
    }
}

export function getSpriteSheet(type: SheetType): DefferedConst<Uint8Array> {
    const index = SHEET_TYPE[type].index;
    return _binSheets[index];
}

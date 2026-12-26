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
    charaGraphics: {
        index: 3,
        path: 'assets/sheet/chara_g.sgb',
    },
    battleFront: {
        index: 4,
        path: 'assets/sheet/btlfront.sgb',
    },
    battleBack: {
        index: 5,
        path: 'assets/sheet/btlback.sgb',
    },
    map01: {
        index: 6,
        path: 'assets/sheet/map/map01.sgb',
        lazy: true,
    },
    sprite01: {
        index: 7,
        path: 'assets/sheet/sprite.sgb',
        lazy: true,
    },
} as const;

export type SheetType = keyof typeof SHEET_TYPE;

export const SHEET_WIDTH = 256;
export const SHEET_HEIGHT = 256;

const _binSheets: DefferedConst<Uint8Array>[] = Array(Object.keys(SHEET_TYPE).length).fill(null).map(() => new DefferedConst<Uint8Array>());
const _sheetLoads = new Map<number, Promise<void>>();

function loadSheetData(sheet: Sheet): Promise<void> {
    const existing = _sheetLoads.get(sheet.index);
    if (existing) {
        return existing;
    }

    const loading = loadBinary(sheet.path)
        .then(bin => {
            _binSheets[sheet.index].value = bin;
        })
        .catch((error: unknown) => {
            _sheetLoads.delete(sheet.index);
            throw error;
        });
    _sheetLoads.set(sheet.index, loading);
    return loading;
}

export async function loadSheets(): Promise<void> {
    for (const sheet of Object.values(SHEET_TYPE)) {
        if ("lazy" in sheet && sheet.lazy) {
            continue;
        }
        await loadSheetData(sheet);
    }
}

export function loadSheet(type: SheetType): Promise<void> {
    return loadSheetData(SHEET_TYPE[type]);
}

export function getSpriteSheet(type: SheetType): DefferedConst<Uint8Array> {
    const index = SHEET_TYPE[type].index;
    return _binSheets[index];
}
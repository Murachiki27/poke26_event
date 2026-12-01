
export type PaletteIndex = 0 | 1 | 2 | 3;
export type ColorIndex = 0 | 1 | 2 | 3;
export type Palette = readonly [PaletteIndex, PaletteIndex, PaletteIndex, PaletteIndex];



export const PALETTE_DEFAULT: Palette = [0, 1, 2, 3];
export const PALETTE_DARK: Palette = [3, 3, 2, 1];


let palette: Palette = PALETTE_DEFAULT;

export function getTilePalette(): Palette {
    return palette;
}

export function setTilePalette(p: Palette): void {
    palette = p;
}

export function getTilePaletteColor(index: number): ColorIndex {
    return palette[index];
}


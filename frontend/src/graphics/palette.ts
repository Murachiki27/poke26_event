
export type PaletteIndex = 0 | 1 | 2 | 3;
export type ColorIndex = 0 | 1 | 2 | 3;
export type Palette = readonly [PaletteIndex, PaletteIndex, PaletteIndex, PaletteIndex];



export const PALETTE_DEFAULT: Palette = [0, 1, 2, 3];
export const PALETTE_DARK: Palette = [3, 3, 2, 1];


let tilePalette: Palette = PALETTE_DEFAULT;
let spritePalette: Palette = PALETTE_DEFAULT;

export function getTilePalette(): Palette {
    return tilePalette;
}

export function getSpritePalette(): Palette {
    return spritePalette;
}

export function setTilePalette(p: Palette): void {
    tilePalette = p;
}

export function setSpritePalette(p: Palette): void {
    spritePalette = p;
}

export function getTilePaletteColor(index: number): ColorIndex {
    return tilePalette[index];
}

export function getSpritePaletteColor(index: number): ColorIndex {
    return spritePalette[index];
}


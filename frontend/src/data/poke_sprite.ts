import { tileToPixel } from "../graphics/screen";
import type { SpriteOffset } from "./sprite";

type TileUV = [number, number];
export type BattleSpriteUV = {
    front: TileUV;
    back: TileUV;
};
type BattleSpriteUVMap = Record<number, BattleSpriteUV>;

const FW = tileToPixel(7), FH = tileToPixel(7);
const BW = 28, BH = 28;

let spriteMap: BattleSpriteUVMap;

export async function loadPokeSpriteUv(): Promise<void> {
    const response = await fetch(`${import.meta.env.BASE_URL}assets/data/battle_sprite_uv.json`);
    if (!response.ok) {
        throw new Error(`Failed to load battle sprite coordinates: HTTP ${response.status}`);
    }
    spriteMap = await response.json() as BattleSpriteUVMap;
}

function get(pokeId: number, isBack: boolean): SpriteOffset {
    if (!spriteMap) {
        throw new Error("spriteMap is not initialized");
    }
    const sprite = spriteMap[pokeId];
    if (!sprite) {
        throw new Error("SpriteMap " + (isBack ? "back" : "front") + " does not found by poke_id:" + pokeId);
    }
    const uv = isBack ? sprite.back : sprite.front;
    const w = isBack ? BW : FW;
    const h = isBack ? BH : FH;

    return { u: tileToPixel(uv[0]), v: tileToPixel(uv[1]), w, h };
}

export function getPokeSpriteFrontUV(pokeId: number): SpriteOffset {
    return get(pokeId, false);
}

export function getPokeSpriteBackUV(pokeId: number): SpriteOffset {
    return get(pokeId, true);
}
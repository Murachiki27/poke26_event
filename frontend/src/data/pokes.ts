import { tileToPixel } from "../graphics/screen";
import type { SpriteOffset } from "./sprite";

export type PokeData = {
    name: string;
    front: SpriteOffset;
    back: SpriteOffset;
};

const FW = tileToPixel(7), FH = tileToPixel(7);
const BW = 28, BH = 28;

const pokes = {
    1: {
        name: "ゲンガー",
        front: { u: tileToPixel(0), v: tileToPixel(0), w: FW, h: FH },
        back: { u: tileToPixel(0), v: tileToPixel(4), w: BW, h: BH },
    },
    2: {
        name: "ピカチュウ",
        front: { u: tileToPixel(0), v: tileToPixel(0), w: FW, h: FH },
        back: { u: tileToPixel(0), v: tileToPixel(4), w: BW, h: BH },
    },
} satisfies Record<number, PokeData>;

export type PokeId = keyof typeof pokes;

export const emptyData: PokeData = {
    name: "けつばん",
    front: { u: 0, v: 0, w: 0, h: 0 },
    back: { u: 0, v: 0, w: 0, h: 0 },
};

export function getPokeData(id: PokeId): PokeData {
    return pokes[id];
}

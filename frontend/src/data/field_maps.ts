import type { AudioFieldBgmType } from "./audios";

export type FieldMapId = "map01" | "map02" | "map03";
export type FieldDirection = "down" | "up" | "left" | "right";
export type FieldMessage = readonly [readonly [string, ...string[]], ...(readonly [string, ...string[]])[]];

export type FieldNpc = {
    x: number;
    y: number;
    direction: FieldDirection;
    message: FieldMessage;
};

type BasicTile = {
    kind: "ground" | "wall" | "water" | "encounter" | "ledge";
    u: number;
};

type SignTile = {
    kind: "sign";
    u: number;
    message: FieldMessage;
};

export type FieldWarpDestination = { map: FieldMapId; x: number; y: number };

type WarpTile = {
    kind: "warp";
    u: number;
    destination: FieldWarpDestination;
    transition: "none" | "fade";
};

export type FieldTile = BasicTile | SignTile | WarpTile;

export type FieldMap = {
    id: FieldMapId;
    width: number;
    height: number;
    bgm: AudioFieldBgmType;
    tiles: readonly (readonly FieldTile[])[];
    npcs: readonly FieldNpc[];
};

const TILES = {
    ground: { kind: "ground", u: 0 },
    wall: { kind: "wall", u: 16 },
    sign: { kind: "sign", u: 32, message: [["かんばんを しらべた！"]] },
    water: { kind: "water", u: 48 },
    encounter: { kind: "encounter", u: 64 },
    ledge: { kind: "ledge", u: 80 },
} as const satisfies Record<string, FieldTile>;

function warp(map: FieldMapId, x: number, y: number, transition: WarpTile["transition"]): WarpTile {
    return { kind: "warp", u: 96, destination: { map, x, y }, transition };
}

function makeMap(
    id: FieldMapId,
    bgm: AudioFieldBgmType,
    placements: readonly { x: number; y: number; tile: FieldTile }[],
    npcs: readonly FieldNpc[] = [],
): FieldMap {
    const width = 20;
    const height = 14;
    const tiles: FieldTile[][] = Array.from({ length: height }, (_, y) =>
        Array.from({ length: width }, (_, x) =>
            x === 0 || x === width - 1 || y === 0 || y === height - 1 ? TILES.wall : TILES.ground
        )
    );
    for (const { x, y, tile } of placements) {
        if (x < 0 || x >= width || y < 0 || y >= height) {
            throw new Error(`Invalid tile position in ${id}: ${x}, ${y}`);
        }
        tiles[y][x] = tile;
    }
    for (const npc of npcs) {
        if (!Number.isInteger(npc.x) || !Number.isInteger(npc.y) ||
            npc.x < 0 || npc.x >= width || npc.y < 0 || npc.y >= height ||
            !canStandOn(tiles[npc.y][npc.x]) || tiles[npc.y][npc.x].kind === "warp" ||
            npcs.filter(other => other.x === npc.x && other.y === npc.y).length !== 1) {
            throw new Error(`Invalid NPC position in ${id}: ${npc.x}, ${npc.y}`);
        }
    }
    return { id, width, height, bgm, tiles, npcs };
}

export const FIELD_MAPS: Record<FieldMapId, FieldMap> = {
    map01: makeMap("map01", "map01", [
        { x: 10, y: 5, tile: TILES.sign },
        { x: 11, y: 8, tile: TILES.encounter },
        { x: 12, y: 8, tile: TILES.water },
        { x: 9, y: 7, tile: TILES.ledge },
        { x: 18, y: 6, tile: warp("map02", 2, 6, "none") },
    ], [
        { x: 12, y: 5, direction: "down", message: [["こんにちは！", "きを つけてね！"], ["また あおうね！"]] },
    ]),
    map02: makeMap("map02", "map02", [
        { x: 8, y: 8, tile: TILES.encounter },
        { x: 7, y: 8, tile: TILES.water },
        { x: 9, y: 7, tile: TILES.ledge },
        { x: 1, y: 6, tile: warp("map01", 17, 6, "none") },
        { x: 18, y: 6, tile: warp("map03", 2, 6, "fade") },
    ]),
    map03: makeMap("map03", "map03", [
        { x: 6, y: 8, tile: TILES.encounter },
        { x: 7, y: 8, tile: TILES.water },
        { x: 9, y: 7, tile: TILES.ledge },
        { x: 1, y: 6, tile: warp("map02", 17, 6, "fade") },
    ]),
};

export function getFieldTile(map: FieldMap, x: number, y: number): FieldTile {
    if (x < 0 || x >= map.width || y < 0 || y >= map.height) {
        return TILES.wall;
    }
    return map.tiles[y][x];
}

export function canStandOn(tile: FieldTile): boolean {
    return tile.kind === "ground" || tile.kind === "encounter" || tile.kind === "warp";
}

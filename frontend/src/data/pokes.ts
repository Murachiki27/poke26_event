import type { PokeDeterminantValue, PokeType } from "../sys/battle/entity";
import type { MoveData } from "./moves";

export type PokeStatData = {
    id: number;
    name: string;
    types: PokeType[];
    hp: number;
    attack: number;
    defense: number;
    sp_attack: number;
    sp_defense: number;
    speed: number;
};

export type PokeData = {
    base: PokeStatData;
    dv: PokeDeterminantValue;
    name?: string;
    level: number;
    moves: MoveData[];
};

const pokes: Map<number, PokeStatData> = new Map();

export async function loadPokes(): Promise<void> {
    const response = await fetch("/api/pokes.json");
    if (!response.ok) {
        throw new Error(`Failed to load pokes: HTTP ${response.status}`);
    }
    const json = await response.json() as PokeStatData[];

    json.forEach(poke => {
        pokes.set(poke.id, poke);
    });
    console.log("load pokes", pokes);
}

export function getPokeStat(id: number): PokeStatData {
    const poke = pokes.get(id);
    if (!poke) {
        throw new Error("poke id: " + id + " does not found.");
    }
    return poke;
}
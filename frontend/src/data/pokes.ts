import type { PokeType } from "../sys/battle/entity";

export type PokeData = {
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

const pokes: Map<number, PokeData> = new Map();

export async function loadPokes(): Promise<void> {
    const response = await fetch("/api/pokes.json");
    const json = await response.json() as PokeData[];

    json.forEach(poke => {
        pokes.set(poke.id, poke);
    });
    console.log("load pokes", pokes);
}

export function getPoke(id: number): PokeData {
    const poke = pokes.get(id);
    if (!poke) {
        throw new Error("poke id: " + id + " does not found.");
    }
    return poke;
}

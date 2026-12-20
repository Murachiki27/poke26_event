import type { PokeStatusType, PokeType } from "../sys/battle/entity";

export type MoveActionDamageType = {
    type: "damage";
    power: number;
    special: boolean;
    when?: PokeStatusType;
    with?: {
        status: PokeStatusType;
        chance: number;
    };
};
export type MoveActionStatusType = {
    type: "status";
    status: PokeStatusType;
};

export type MoveActionType = MoveActionDamageType | MoveActionStatusType;

export type MoveData = {
    id: number;
    name: string;
    type: PokeType;
    accuracy: number;
    pp: number;
    priority: number;
    action: MoveActionType;
};

const moves: Map<number, MoveData> = new Map();

export async function loadMoves(): Promise<void> {
    const response = await fetch("/api/moves.json");
    const json = await response.json() as MoveData[];

    json.forEach(move => {
        moves.set(move.id, move);
    });
    console.log("load moves", moves);
}

export function getMove(id: number): MoveData {
    const move = moves.get(id);
    if (!move) {
        throw new Error("move id: " + id + " does not found.");
    }
    return move;
}


import type { PokeStatusType, PokeType } from "../sys/battle/entity";

export type MADAfterUnableAct = {
    type: "unable_act";
    turns: number;
};
export type MADAfterSelfHarm = {
    type: "self_harm";
    amount: number;
};
export type MADAfterType = MADAfterUnableAct | MADAfterSelfHarm;

export type MoveActionDamageBase = {
    when?: { status: PokeStatusType };
    with?: { status: PokeStatusType, chance: number };
};
export type MoveActionDamageType = MoveActionDamageBase & {
    type: "damage";
    power: number;
    special: boolean;
    after?: MADAfterType;
};
export type MoveActionDamageFunctionType = MoveActionDamageBase & {
    type: "damage_function";
    function: string;
};
export type MoveActionStatusType = {
    type: "status";
    status: PokeStatusType;
};
export type MoveActionRankType = {
    type: "rank";
    rank: {
        attack?: number;
        defense?: number;
        sp_attack?: number;
        sp_defense?: number;
        speed?: number;
        attack_per?: number;
        defense_per?: number;
        critical?: number;
    }
};
export type MoveActionPanicType = {
    type: "panic";
};
export type MoveActionType = MoveActionDamageType | MoveActionDamageFunctionType
    | MoveActionStatusType | MoveActionRankType | MoveActionPanicType;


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
    if (!response.ok) {
        throw new Error(`Failed to load moves: HTTP ${response.status}`);
    }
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

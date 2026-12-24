import type { NpcAi } from "../sys/battle/client/green";

export type BattleAiType = "leaf"

export function getBattleAi(type: BattleAiType): NpcAi {
    switch (type) {
        case "leaf":
            return {
                action: (state, target) => {
                    const i = Math.trunc(Math.random() * state.poke().moves.length);
                    return {
                        type: "move",
                        index: i,
                    }
                }
            };
    }
}


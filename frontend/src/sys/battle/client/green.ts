import type { BattleCommand } from "../events";
import type { UserBattleFieldState } from "./states";

export class NpcAiController {
    private ai: NpcAi;

    constructor(ai: NpcAi) {
        this.ai = ai;
    }

    action(state: UserBattleFieldState, target: UserBattleFieldState): BattleCommand {
        return this.ai.action(state, target);
    }

    needChange(state: UserBattleFieldState): number {
        return this.ai.needChange ? this.ai.needChange(state) : state.pokes.findIndex(poke => poke.isActive());
    }
}

export type NpcAi = {
    action: (state: UserBattleFieldState, target: UserBattleFieldState) => BattleCommand;
    needChange?: (state: UserBattleFieldState) => number;
}


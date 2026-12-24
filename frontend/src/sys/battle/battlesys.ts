import type { PokeBattleData } from "./entity";
import type { BattleCommand, CtrlId, RequestCommand, Result } from "./events";

export type CommandHandler = (results: Result[]) => void;

export abstract class BattleController {

    readonly callback: CommandHandler;

    constructor(callback: CommandHandler) {
        this.callback = callback;
    }

    abstract getControllerId(): CtrlId;

    start(): void {
    }

    action(command: BattleCommand): void {
    }
}



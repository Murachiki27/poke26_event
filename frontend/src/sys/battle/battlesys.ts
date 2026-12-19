import type { PokeBattleData } from "./entity";
import type { BattleCommand, RequestCommand, Result } from "./events";

export class BattleController {
    readonly callback: (results: Result[]) => void;
    constructor(callback: (results: Result[]) => void) {
        this.callback = callback;
    }

    entry(pokes: PokeBattleData[]): void {
        this.send({ type: 'entry', pokes });
    }

    getControllerId(): number {
        return 0;
    }

    start(): void {
        this.send({ type: 'ready' });
    }

    action(command: BattleCommand): void {
        this.send(command);
    }

    protected send(command: RequestCommand): void {
    }
}


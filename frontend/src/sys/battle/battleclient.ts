import { BattleController } from "./battlesys";
import type { RequestCommand, Result } from "./events";

class PokeState {

    // asDat(): PokeDat {
    //     // return [
    //     //     'id' => $this -> poke -> id,
    //     //     'name' => $this -> name,
    //     //     'level' => $this -> level,
    //     //     'hp' => $this -> hp,
    //     //     'max_hp' => $this -> max_hp,
    //     //     'status' => $this -> status -> value,
    //     //     'active' => $this -> active,
    //     // ];
    // }
}

class UserBattleState {
    name: string;
    states: PokeState[];

    constructor() {
        this.name = '';
        this.states = [];
    }
}
const StateEnum = {
    INIT: -1,
    ACCEPTING: 0,
    PROCESSING: 10,
    NEXT_ACCEPTING: 30,
    NEXT_PRE_PROCESS: 31,
    WAITING: 99,
} as const;
type StateEnum = (typeof StateEnum)[keyof typeof StateEnum];
export class BattleControllerSingle extends BattleController {

    private state: StateEnum;
    private isFinished: boolean = false;

    private playerState: UserBattleState;
    private enemyState: UserBattleState;

    constructor(callback: (results: Result[]) => void) {
        super(callback);
        this.state = StateEnum.INIT;
        this.playerState = new UserBattleState();
        this.enemyState = new UserBattleState();
    }

    protected send(command: RequestCommand): void {
        // console.log(command);
        const results = this.process(command);
        this.callback(results);
    }

    private process(command: RequestCommand): Result[] {
        if (this.isFinished) {
            return [];
        }

        let results: Result[] = [];
        while (true) {
            let exit = false;
            switch (this.state) {
                case StateEnum.INIT:
                    results.push({
                        type: "init",
                        users: [
                            {
                                name: "てすと",
                                sprite: "girl",
                                ctrl_id: 1,
                                flags: ["alive", "alive", "alive"],
                                poke: {
                                    poke_id: 94,
                                    name: "ゲンガー",
                                    level: 50,
                                    hp: 250,
                                    max_hp: 250,
                                    active: true,
                                    status: "none",
                                }
                            },
                            {
                                name: "レッド",
                                sprite: "boy",
                                ctrl_id: 2,
                                flags: ["alive", "alive", "alive"],
                                poke: {
                                    poke_id: 25,
                                    name: "ぴかぴか",
                                    level: 50,
                                    hp: 120,
                                    max_hp: 120,
                                    active: true,
                                    status: "none",
                                }
                            },
                            // {
                            //     name: this.playerState.name,
                            //     poke: 
                            // }
                        ],
                    });
                    results.push({
                        type: "ready",
                    });
                    this.state = StateEnum.ACCEPTING;
                    exit = true;
                    break;
                case StateEnum.ACCEPTING:
                    exit = true;
                    this.state = StateEnum.PROCESSING;
                    break;
                case StateEnum.PROCESSING:
                    this.state = StateEnum.NEXT_ACCEPTING;
                    break;
                case StateEnum.NEXT_ACCEPTING:
                    this.state = StateEnum.NEXT_PRE_PROCESS;
                    break;
                case StateEnum.NEXT_PRE_PROCESS:
                    // Handle NEXT_PRE_PROCESS state
                    this.state = StateEnum.WAITING;
                    break;
                case StateEnum.WAITING:
                    exit = true;
                    break;
            }
            if (exit) {
                break;
            }
        }
        return results;
    }
}
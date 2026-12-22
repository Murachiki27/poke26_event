import type { MoveData } from "../../../data/moves";
import { BattleController } from "../battlesys";
import type { ActionEventType, BattleCommand, MoveActionResult, RequestCommand, Result } from "../events";
import { DamageFunction, RandomFunction, ResultFunction } from "./functions";
import type { UserBattleFieldState } from "./states";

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

type ActionEntry = {
    action: "move" | "change";
    index: number;
}

type ActionOrderEntry = {
    command: BattleCommand;
    commander: UserBattleFieldState;
    listener: UserBattleFieldState;
};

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

    private playerEntry: ActionEntry | null = null;
    private enemyEntry: ActionEntry | null = null;

    private playerState: UserBattleState;
    private enemyState: UserBattleState;

    constructor(callback: (results: Result[]) => void) {
        super(callback);
        this.state = StateEnum.INIT;
        this.playerState = new UserBattleState();
        this.enemyState = new UserBattleState();
    }

    protected send(command: RequestCommand): void {
        switch (command.type) {
            case "move":
                this.playerEntry = {
                    action: "move",
                    index: command.index,
                };
                break;
            case "change":
                this.playerEntry = {
                    action: "change",
                    index: command.index,
                };
        }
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
                                title: "ポケモントレーナ",
                                name: "リーフ",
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
                                title: "ポケモントレーナ",
                                name: "レッド",
                                sprite: "boy",
                                ctrl_id: 2,
                                flags: ["alive", "alive", "alive"],
                                poke: {
                                    poke_id: 25,
                                    name: "ピカチュウ",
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
                    if (this.playerEntry === null) {
                        exit = true;
                    } else {
                        this.state = StateEnum.PROCESSING;
                    }
                    break;
                case StateEnum.PROCESSING:
                    results.push({
                        type: "action",
                        actions: [
                            {
                                type: "move",
                                ctrl_id: 1,
                                move_id: 63,
                                results: [
                                    {
                                        type: "damage",
                                        ctrl_id: 2,
                                        amount: 100,
                                        effective: "normal",
                                        is_critical: false,
                                    },
                                ]
                            },
                            {
                                type: "move",
                                ctrl_id: 2,
                                move_id: 94,
                                results: [
                                    {
                                        type: "damage",
                                        ctrl_id: 1,
                                        amount: 100,
                                        effective: "normal",
                                        is_critical: false,
                                    },
                                ]
                            },
                            {
                                type: "move",
                                ctrl_id: 2,
                                move_id: 95,
                                results: [
                                    {
                                        type: "damage",
                                        ctrl_id: 1,
                                        amount: 100,
                                        effective: "normal",
                                        is_critical: false,
                                    },
                                ]
                            },
                            {
                                type: "move",
                                ctrl_id: 1,
                                move_id: 101,
                                results: [
                                    {
                                        type: "damage",
                                        ctrl_id: 2,
                                        amount: 100,
                                        effective: "normal",
                                        is_critical: false,
                                    },
                                ]
                            },
                            // {
                            //     type: "move",
                            //     ctrl_id: 2,
                            //     move_id: 109,
                            //     results: [
                            //         {
                            //             type: "damage",
                            //             ctrl_id: 1,
                            //             amount: 100,
                            //             effective: "normal",
                            //             is_critical: false,
                            //         },
                            //     ]
                            // },
                            {
                                type: "move",
                                ctrl_id: 2,
                                move_id: 138,
                                results: [
                                    {
                                        type: "damage",
                                        ctrl_id: 1,
                                        amount: 100,
                                        effective: "normal",
                                        is_critical: false,
                                    },
                                ]
                            },
                        ]
                    })
                    this.state = StateEnum.NEXT_ACCEPTING;
                    this.playerEntry = null;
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
                    this.state = StateEnum.ACCEPTING;
                    break;
            }
            if (exit) {
                break;
            }
        }
        return results;
    }

    private processActionEntries(action_entries: ActionOrderEntry[]): ActionEventType[] {
        // let changes: UserPokeInfo[] = [];
        let actionResults: ActionEventType[] = [];
        for (const t of action_entries) {
            const commander = t.commander;
            const commander_poke = commander.poke();

            // if (t.command.type === 'change') {
            //     commander.set(t.command.index);
            //     const new_poke = commander.poke();
            //     changes.push(ResultFunction.userPokeInfo(commander.ctrlId, new_poke));
            //     continue;
            // }

            if (t.command.type === 'escape') {
                continue;
            }

            const move = commander_poke.move(t.command.index);
            const listener = t.listener;

            if (!commander_poke.isActive()) {
                continue;
            }
            if (commander_poke.isSleeping()) {
                continue;
            } else if (commander_poke.status === 'sleep') {
                continue;
            }
            if (commander_poke.status === 'paralysis') {
                if (RandomFunction.chance(25)) {
                    actionResults.push(ResultFunction.eventMoveSkip(commander.ctrlId, "paralysis"));
                    continue;
                }
            }

            move.use();
            let results: MoveActionResult[] = [];
            if (RandomFunction.chance(DamageFunction.calcAccuracy(move.base, commander.rank, listener.rank))) {
                results = this.processMove(commander, listener, move.base);
            } else {
                results = [ResultFunction.moveActionMiss(commander.ctrlId)];
            }
            actionResults.push(ResultFunction.eventMove(
                commander.ctrlId,
                move.base.id,
                results
            ));
        }

        // if (!empty($changes)) {
        //     return array_merge([
        //         [
        //             'type' => 'change',
        //             'users' => $changes,
        //         ],
        //     ], $move_results);
        // }
        return actionResults;
    }

    private processMove(
        commander: UserBattleFieldState,
        listener: UserBattleFieldState,
        move: MoveData
    ): MoveActionResult[] {
        const commanderPoke = commander.poke();
        const listenerPoke = listener.poke();
        if (!listenerPoke.isActive()) {
            return [];
        }
        const action = move.action;
        if (action.type === "damage" || action.type === "damage_function") {
            const whenSleep = action.when?.status === "sleep";
            if (whenSleep && listenerPoke.status !== "sleep") {
                return [ResultFunction.moveActionNoSleep(listener.ctrlId)];
            }
            const result = DamageFunction.calc(
                commanderPoke, commander.rank, listenerPoke, listener.rank, move.type, action
            );
            if (result.damage > 0) {
                listenerPoke.damage(result.damage);
                let res: MoveActionResult[] = [
                    ResultFunction.moveActionDamage(
                        listener.ctrlId,
                        result.damage,
                        result.effective,
                        result.critical,
                    )
                ];

                if (whenSleep) {
                    const healAmount = Math.floor(result.damage / 2);
                    commanderPoke.heal(healAmount);
                    res.push(
                        ResultFunction.moveActionHeal(
                            commander.ctrlId,
                            healAmount,
                            true,
                            true
                        )
                    );
                }
                if (action.with) {
                    if (RandomFunction.chance(action.with.chance)) {
                        listenerPoke.applyStatus(action.with.status);
                        res.push(
                            ResultFunction.moveActionStatus(
                                listener.ctrlId,
                                listenerPoke.name,
                                action.with.status
                            )
                        );
                    }
                }
                return res;
            } else {
                return [ResultFunction.moveActionNoDamage(listener.ctrlId)];
            }
        } else if (action.type === "status") {
            listenerPoke.applyStatus(action.status);
            return [ResultFunction.moveActionStatus(
                listener.ctrlId,
                listenerPoke.name,
                action.status
            )];
        } else {
            return [ResultFunction.moveActionUnknown()];
        }
    }
}
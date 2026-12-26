import type { MoveData } from "../../../data/moves";
import type { PokeData } from "../../../data/pokes";
import { BattleController, type CommandHandler } from "../battlesys";
import type { ActionEventType, ActionResult, BattleCommand, CtrlId, MoveActionResult, PostActionEventType, RequestChangeResult, RequestCommand, Result, UserPokeInfo } from "../events";
import { DamageFunction, RandomFunction, ResultFunction } from "./functions";
import { NpcAiController, type NpcAi } from "./green";
import { PokeState, UserBattleFieldState, type RankKeyType } from "./states";

const StateEnum = {
    INIT: -1,
    ACCEPTING: 0,
    PROCESSING: 10,
    NEXT_ACCEPTING: 30,
    NEXT_PRE_PROCESS: 31,
    WAITING: 99,
} as const;
type StateEnum = (typeof StateEnum)[keyof typeof StateEnum];

type ActionOrderEntry = {
    command: BattleCommand;
    commander: UserBattleFieldState;
    listener: UserBattleFieldState;
};

function orderOf(command: BattleCommand, commander: UserBattleFieldState, listener: UserBattleFieldState): ActionOrderEntry {
    return {
        command: command,
        commander: commander,
        listener: listener,
    };
}

function makeOrderWithCompare(a: ActionOrderEntry, b: ActionOrderEntry): [ActionOrderEntry, ActionOrderEntry] {
    function compare(n1: number, n2: number): number {
        return n1 < n2 ? -1 : n1 > n2 ? 1 : 0;
    }
    let result: [ActionOrderEntry, ActionOrderEntry] = [a, b];
    let dir1 = a.command.type === "change" ? 1 : 0;
    let dir2 = b.command.type === "change" ? 1 : 0;
    let dir = compare(dir1, dir2);

    if (a.command.type === "move" && b.command.type === "move") {
        let mv1 = a.commander.poke().move(a.command.index);
        let mv2 = b.commander.poke().move(b.command.index);
        dir = compare(mv1.base.priority, mv2.base.priority);
        if (dir === 0) {
            let spd1 = DamageFunction.calcSpeed(a.commander.poke(), a.commander.rank);
            let spd2 = DamageFunction.calcSpeed(b.commander.poke(), b.commander.rank);
            dir = compare(spd1, spd2);
        }
        if (dir === 0) {
            dir = RandomFunction.chance(50) ? -1 : 1;
        }
        if (dir === -1) {
            return result.reverse() as [ActionOrderEntry, ActionOrderEntry];
        }
    }
    return result;
}

export type NpcData = {
    name: string;
    title?: string;
    sprite: string;
    pokes: PokeData[];
    ai: NpcAi;
};

export class BattleControllerSingle extends BattleController {

    private state: StateEnum;
    private isFinished: boolean = false;

    private playerState: UserBattleFieldState;
    private enemyState: UserBattleFieldState;
    private npc: NpcAiController;

    private playerCommand: BattleCommand | null = null;
    private enemyCommand: BattleCommand | null = null;

    private needChanges: { [ctrlId: number]: boolean } = { 1: false, 2: false };

    constructor(callback: CommandHandler, name: string, sprite: string, pokes: PokeData[], npc: NpcData) {
        super(callback);
        this.state = StateEnum.INIT;
        this.playerState = new UserBattleFieldState(1, name, null, sprite, pokes.map(p => new PokeState(p)));
        this.enemyState = new UserBattleFieldState(2, npc.name, npc.title ?? null, npc.sprite, npc.pokes.map(p => new PokeState(p)));
        this.npc = new NpcAiController(npc.ai);
    }

    getControllerId(): CtrlId {
        return this.playerState.ctrlId;
    }

    start(): void {
        if (this.state === StateEnum.INIT) {
            const results = this.process();
            if (results.length > 0) {
                this.callback(results);
            }
        }
    }

    emptyAction(): void {
        if (this.state === StateEnum.NEXT_ACCEPTING) {
            const results = this.process();
            if (results.length > 0) {
                this.callback(results);
            }
        }
    }

    action(command: BattleCommand): void {
        if (this.needChanges[1]) {
            this.playerCommand = command;
            this.needChanges[1] = false;
        }

        const results = this.process();
        if (results.length > 0) {
            this.callback(results);
        }
    }

    private process(): Result[] {
        if (this.isFinished) {
            return [];
        }

        let results: Result[] = [];
        while (true) {
            let exit = false;
            switch (this.state) {
                case StateEnum.INIT:
                    results.push(ResultFunction.init(
                        ResultFunction.initUser(
                            this.playerState.name,
                            this.playerState.title,
                            this.playerState.sprite,
                            ResultFunction.userPokeInfo(this.playerState.ctrlId, this.playerState.poke())
                        ),
                        ResultFunction.initUser(
                            this.enemyState.name,
                            this.enemyState.title,
                            this.enemyState.sprite,
                            ResultFunction.userPokeInfo(this.enemyState.ctrlId, this.enemyState.poke())
                        )
                    ));
                    results.push(ResultFunction.ready());
                    this.needChanges[1] = true;
                    this.needChanges[2] = true;
                    this.state = StateEnum.ACCEPTING;
                    exit = true;
                    break;
                case StateEnum.ACCEPTING:
                    if (this.playerCommand) {
                        this.enemyCommand = this.npc.action(this.enemyState, this.playerState);
                        this.needChanges[2] = false;
                        this.state = StateEnum.PROCESSING;
                    } else {
                        exit = true;
                    }
                    break;
                case StateEnum.PROCESSING:
                    const actionEntries = makeOrderWithCompare(
                        orderOf(this.playerCommand!, this.playerState, this.enemyState),
                        orderOf(this.enemyCommand!, this.enemyState, this.playerState)
                    );
                    this.playerCommand = null;
                    this.enemyCommand = null;

                    const res1 = this.processActionEntries(actionEntries);
                    const res2 = this.processPostActions(actionEntries);
                    results.push(res1, ...res2);

                    if (this.needChanges[1] || this.needChanges[2]) {
                        exit = true;
                        this.state = StateEnum.NEXT_ACCEPTING;
                    } else {
                        results.push(ResultFunction.end());
                        this.state = StateEnum.WAITING;
                    }
                    break;
                case StateEnum.NEXT_ACCEPTING:
                    this.state = StateEnum.NEXT_PRE_PROCESS;
                    this.needChanges[2] = false;
                    break;
                case StateEnum.NEXT_PRE_PROCESS:
                    const result = this.processChangeAction();
                    results.push(result);
                    results.push(ResultFunction.end());
                    this.state = StateEnum.WAITING;
                    break;
                case StateEnum.WAITING:
                    results.push(ResultFunction.ready());
                    this.needChanges[1] = true;
                    this.needChanges[2] = true;
                    this.state = StateEnum.ACCEPTING;
                    exit = true;
                    break;
            }
            if (exit) {
                break;
            }
        }
        return results;
    }

    private processActionEntries(actionEntries: ActionOrderEntry[]): Result {
        let changeUsers: UserPokeInfo[] = [];
        let actionResults: ActionEventType[] = [];

        for (const t of actionEntries) {
            const commander = t.commander;
            const commander_poke = commander.poke();

            if (t.command.type === 'change') {
                commander.set(t.command.index);
                const new_poke = commander.poke();
                changeUsers.push(ResultFunction.userPokeInfo(commander.ctrlId, new_poke));
                continue;
            }

            if (t.command.type === 'escape') {
                continue;
            }

            const move = commander_poke.move(t.command.index);
            const listener = t.listener;

            if (!commander_poke.isActive() || !listener.poke().isActive()) {
                continue;
            }

            if (commander.isMoveRecoil()) {
                commander.decMoveRecoil();
                actionResults.push(ResultFunction.eventMoveSkip(commander.ctrlId, "move_recoil"));
                continue;
            }

            if (commander_poke.isSleeping()) {
                commander_poke.decSleepCount();
                actionResults.push(ResultFunction.eventMoveSkip(commander.ctrlId, "sleep"));
                continue;
            } else if (commander_poke.status === 'sleep') {
                commander_poke.applyStatus("none");
                actionResults.push(ResultFunction.eventMoveSkip(commander.ctrlId, "get_up"));
            }
            if (commander_poke.status === 'paralysis') {
                if (RandomFunction.chance(25)) {
                    actionResults.push(ResultFunction.eventMoveSkip(commander.ctrlId, "paralysis"));
                    continue;
                }
            }
            if (commander.isPokePanic()) {
                if (RandomFunction.chance(33)) {
                    const dmg = DamageFunction.calcDamageOnly(
                        commander_poke, commander.rank, commander_poke, commander.rank, {
                        type: "damage",
                        power: 40,
                        special: false,
                    }, false, false
                    );
                    commander_poke.damage(dmg);
                    actionResults.push(ResultFunction.eventPanic(commander.ctrlId, dmg));
                    continue;
                }
                actionResults.push(ResultFunction.eventPanic(commander.ctrlId));
            }

            move.use();
            let results: MoveActionResult[];
            if (RandomFunction.chance(DamageFunction.calcAccuracy(move.base, commander.rank, listener.rank))) {
                results = this.processMove(commander, listener, move.base);
            } else {
                results = [ResultFunction.moveActionMiss(commander.ctrlId, 'evasion')];
            }
            actionResults.push(ResultFunction.eventMove(commander.ctrlId, move.base.id, results));
        }

        if (changeUsers.length > 0) {
            actionResults.unshift(ResultFunction.eventChange(changeUsers));
        }
        return ResultFunction.action(actionResults);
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
                return [ResultFunction.moveActionMiss(listener.ctrlId, 'no_sleep')];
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
                        if (listenerPoke.status === 'none') {
                            listenerPoke.applyStatus(action.with.status);
                            res.push(
                                ResultFunction.moveActionStatus(
                                    listener.ctrlId,
                                    action.with.status
                                )
                            );
                        }
                    }
                }
                return res;
            } else {
                return [ResultFunction.moveActionMiss(listener.ctrlId, 'no_affect')];
            }
        } else if (action.type === "status") {
            if (listenerPoke.status === 'none') {
                listenerPoke.applyStatus(action.status);
                return [ResultFunction.moveActionStatus(
                    listener.ctrlId,
                    action.status
                )];
            } else if (listenerPoke.status === action.status) {
                return [ResultFunction.moveActionMiss(listener.ctrlId, 'same_status')];
            } else {
                return [ResultFunction.moveActionMiss(listener.ctrlId, 'miss')];
            }
        } else if (action.type === "panic") {
            listener.setPokePanic(true);
            return [ResultFunction.moveActionPanic(
                listener.ctrlId,
            )];
        } else if (action.type === "rank") {
            let ranks: Partial<Record<RankKeyType, number>> = {};
            Object.entries(action.rank).forEach(([key, value]) => {
                commander.rank.apply(key as RankKeyType, value);
                ranks[key as RankKeyType] = value;
            });
            return [ResultFunction.moveActionRank(commander.ctrlId, ranks)];
        } else {
            return [ResultFunction.moveActionUnknown()];
        }
    }

    private processPostActions(actionEntries: ActionOrderEntry[]): Result[] {
        let results: Result[] = [];
        let postActionEvents: PostActionEventType[] = [];
        let needChangeUsers: number[] = [];
        let enemyChangeResult: RequestChangeResult | null = null;
        let winId: number | null = null;

        for (const moveEntry of actionEntries) {
            const commander = moveEntry.commander;
            const commander_poke = moveEntry.commander.poke();
            if (commander_poke.isActive()) {
                const status = commander_poke.status;
                if (status === 'poison' || status === 'burn') {
                    const dmg = Math.trunc(commander_poke.maxHp / 16);
                    commander_poke.damage(dmg);
                    postActionEvents.push(ResultFunction.postMoveActionDamage(
                        commander.ctrlId,
                        dmg,
                        status
                    ));
                }
            }
            if (!commander_poke.isActive()) {
                if (moveEntry.commander.isLose()) {
                    winId = moveEntry.listener.ctrlId;
                    break;
                }

                this.needChanges[commander.ctrlId] = true;
                if (commander.isPlayer()) {
                    needChangeUsers.push(commander.ctrlId);
                } else {
                    const nextIndex = this.npc.needChange(commander);
                    this.enemyCommand = {
                        type: 'change',
                        index: nextIndex,
                    };
                    enemyChangeResult = ResultFunction.requestChange(commander.pokes[nextIndex].base.id);
                }
            }
        }

        if (postActionEvents.length > 0) {
            results.push(ResultFunction.postAction(postActionEvents));
        }
        if (needChangeUsers.length > 0) {
            results.push(ResultFunction.needChange(needChangeUsers));
        }
        if (enemyChangeResult !== null) {
            results.push(enemyChangeResult);
        }
        if (winId !== null) {
            results.push(ResultFunction.game(winId));
            this.isFinished = true;
        }
        return results;
    }

    private processChangeAction(): ActionResult {
        let changes: UserPokeInfo[] = [];
        if (this.playerCommand !== null) {
            this.playerState.set(this.playerCommand.index);
            changes.push(ResultFunction.userPokeInfo(this.playerState.ctrlId, this.playerState.poke()));
        }
        if (this.enemyCommand !== null) {
            this.enemyState.set(this.enemyCommand.index);
            changes.push(ResultFunction.userPokeInfo(this.enemyState.ctrlId, this.enemyState.poke()));
        }
        return ResultFunction.action([ResultFunction.eventChange(changes)]);
    }
}
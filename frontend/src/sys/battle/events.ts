import type { RankKeyType } from "./client/states";
import type { DamageEffectiveType, PokeBattleData, PokeFlag, PokeStatusType } from "./entity";

export type PokeDataResponse = {
    poke_id: number;
    name: string;
    level: number;
    hp: number;
    max_hp: number;
    status: PokeStatusType;
    active: boolean;
};

export type MARDamage = {
    type: 'damage';
    ctrl_id: number;
    amount: number;
    is_critical: boolean;
    effective: DamageEffectiveType;
};
export type MARNoDamage = {
    type: 'no_damage';
    ctrl_id: number;
};
export type MARMiss = {
    type: 'miss';
    ctrl_id: number;
};
export type MARHeal = {
    type: 'heal';
    ctrl_id: number;
    amount: number;
    no_message: boolean;
    no_animation: boolean;
};
export type MARStatus = {
    type: 'status';
    ctrl_id: number;
    status: PokeStatusType;
};
export type MARNoSleep = {
    type: 'no_sleep';
    ctrl_id: number;
};
export type MARPanic = {
    type: 'panic';
    ctrl_id: number;
};
export type MARRank = {
    type: 'rank';
    ctrl_id: number;
    rank: Partial<Record<RankKeyType, number>>;
};
export type MARUnknown = {
    type: 'unknown';
};
export type MoveActionResult = MARDamage | MARNoDamage | MARMiss | MARHeal |
                MARStatus | MARNoSleep | MARPanic | MARRank | MARUnknown;

export type MoveEvent = {
    type: 'move';
    ctrl_id: number;
    move_id: number;
    results: MoveActionResult[];
};
export type MoveSkipEvent = {
    type: 'move_skip';
    ctrl_id: number;
    cause: 'sleep' | 'paralysis' | 'freeze' | 'get_up' | 'move_recoil';
};
export type PanicEvent = {
    type: 'panic';
    ctrl_id: number;
    damage?: number;
};
export type ChangeEvent = {
    type: 'change';
    users: UserPokeInfo[];
};
export type ActionEventType = MoveEvent | MoveSkipEvent | ChangeEvent | PanicEvent;

export type PMARDamage = {
    type: 'damage';
    ctrl_id: number;
    amount: number;
    cause: 'poison' | 'burn';
};
export type PostActionEventType = PMARDamage;

export type UserPokeInfo = {
    ctrl_id: number;
    poke: PokeDataResponse;
};

export type InitUser = UserPokeInfo & {
    sprite: string;
    title?: string;
    name: string;
    flags: PokeFlag[];
};
export type InitResult = {
    type: 'init';
    users: [InitUser, InitUser];
};
export type ReadyResult = {
    type: 'ready';
};
export type ActionResult = {
    type: 'action';
    actions: ActionEventType[];
};
export type PostActionResult = {
    type: 'post_action';
    actions: PostActionEventType[];
};
export type NeedChangeResult = {
    type: 'need_change';
    users: {
        ctrl_id: number;
    }[];
};
export type RequestChangeResult = {
    type: 'request_change';
    next_poke_id: number;
};
export type EndResult = {
    type: 'end';
};
export type GameResult = {
    type: 'game';
    win_id: number;
};

export type Result =
    InitResult | ReadyResult |
    ActionResult | PostActionResult | NeedChangeResult | RequestChangeResult |
    EndResult | GameResult;


export type PokeStat = {
    id: number;
    poke_id: number;
    level: number;
    name: string;

    hp_dv: number;
    atk_dv: number;
    def_dv: number;
    spa_dv: number;
    spd_dv: number;
    spe_dv: number;

    move_ids: number[];
};

type EntryCommand = {
    type: 'entry';
    pokes: PokeStat[];
};
type ReadyCommand = {
    type: 'ready';
};
type MoveCommand = {
    type: 'move';
    index: number;
};
type ChangeCommand = {
    type: 'change';
    index: number;
};
type EscapeCommand = {
    type: 'escape';
    index: -1;
};
export type RequestCommand = EntryCommand | ReadyCommand | BattleCommand;
export type BattleCommand = MoveCommand | ChangeCommand | EscapeCommand;
export type CtrlId = 1 | 2;
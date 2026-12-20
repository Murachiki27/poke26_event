import type { PokeBattleData, PokeFlag, PokeStatusType } from "./entity";

export type PokeDataResponse = {
    poke_id: number;
    name: string;
    level: number;
    hp: number;
    max_hp: number;
    status: string;
    active: boolean;
};

type MARDamage = {
    type: 'damage';
    ctrl_id: number;
    amount: number;
    is_critical: boolean;
    effective: 'normal' | 'super' | 'not';
};
type MARNoDamage = {
    type: 'no_damage';
    ctrl_id: number;
};
type MARMiss = {
    type: 'miss';
    ctrl_id: number;
};
type MARHeal = {
    type: 'heal';
    ctrl_id: number;
    amount: number;
    no_message: boolean;
    no_animation: boolean;
};
type MARStatus = {
    type: 'status';
    ctrl_id: number;
    status: PokeStatusType;
};
type MARNoSleep = {
    type: 'no_sleep';
    ctrl_id: number;
};
export type MoveActionResult = MARDamage | MARNoDamage | MARMiss | MARHeal | MARStatus | MARNoSleep;

type MoveEvent = {
    type: 'move';
    ctrl_id: number;
    move_id: number;
    results: MoveActionResult[];
};
type MoveSkipEvent = {
    type: 'move_skip';
    ctrl_id: number;
    cause: 'sleep' | 'paralysis' | 'freeze' | 'get_up';
};
export type ActionEventType = MoveEvent | MoveSkipEvent;


type PARDamage = {
    type: 'damage';
    ctrl_id: number;
    amount: number;
    cause: 'poison' | 'burn';
};
export type PostActionEventType = PARDamage;

type InitUser = {
    ctrl_id: number;
    sprite: string;
    title?: string;
    name: string;
    poke: PokeDataResponse;
    flags: PokeFlag[];
};
type InitResult = {
    type: 'init';
    users: [InitUser, InitUser];
};
type ReadyResult = {
    type: 'ready';
};
type ChangeEvent = {
    type: 'change';
    users: {
        ctrl_id: number;
        poke: PokeDataResponse;
    }[];
};
type ActionResult = {
    type: 'action';
    actions: ActionEventType[];
};
type PostActionResult = {
    type: 'post';
    actions: PostActionEventType[];
};
type NeedChangeResult = {
    type: 'need_change';
    users: {
        ctrl_id: number;
    }[];
};
type RequestChangeResult = {
    type: 'request_change';
    ctrl_id: number;
    next_poke_id: number;
};
type SwitchResult = {
    type: 'switch';
    users: {
        ctrl_id: number;
        poke: PokeDataResponse;
    }[];
};
type EndResult = {
    type: 'end';
};


export type Result =
    InitResult | ReadyResult | ChangeEvent |
    ActionResult | PostActionResult | NeedChangeResult | RequestChangeResult | SwitchResult |
    EndResult;


type EntryCommand = {
    type: 'entry';
    pokes: PokeBattleData[];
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
export type RequestCommand = EntryCommand | ReadyCommand | BattleCommand;
export type BattleCommand = MoveCommand | ChangeCommand;
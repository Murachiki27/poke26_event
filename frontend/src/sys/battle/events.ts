import type { DamageEffectiveType, PokeBattleData, PokeFlag, PokeStatusType } from "./entity";

export type PokeDataResponse = {
    poke_id: number;
    name: string;
    level: number;
    hp: number;
    max_hp: number;
    status: string;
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
export type MARUnknown = {
    type: 'unknown';
};
export type MoveActionResult = MARDamage | MARNoDamage | MARMiss | MARHeal | MARStatus | MARNoSleep | MARUnknown;

export type MoveEvent = {
    type: 'move';
    ctrl_id: number;
    move_id: number;
    results: MoveActionResult[];
};
export type MoveSkipEvent = {
    type: 'move_skip';
    ctrl_id: number;
    cause: 'sleep' | 'paralysis' | 'freeze' | 'get_up';
};
export type ActionEventType = MoveEvent | MoveSkipEvent;

export type PARDamage = {
    type: 'damage';
    ctrl_id: number;
    amount: number;
    cause: 'poison' | 'burn';
};
export type PostActionEventType = PARDamage;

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
export type ChangeEvent = {
    type: 'change';
    users: UserPokeInfo[];
};
export type ActionResult = {
    type: 'action';
    actions: ActionEventType[];
};
export type PostActionResult = {
    type: 'post';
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
    ctrl_id: number;
    next_poke_id: number;
};
export type SwitchResult = {
    type: 'switch';
    users: UserPokeInfo[];
};
export type EndResult = {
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
type EscapeCommand = {
    type: 'escape';
};
export type RequestCommand = EntryCommand | ReadyCommand | BattleCommand;
export type BattleCommand = MoveCommand | ChangeCommand | EscapeCommand;
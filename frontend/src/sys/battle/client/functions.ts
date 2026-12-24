import type { DamageEffectiveMap } from "../../../data/damage_effectives";
import type { MoveActionDamageFunctionType, MoveActionDamageType, MoveData } from "../../../data/moves";
import { when } from "../../../util/pattern";
import type { DamageEffectiveType, PokeStatusType, PokeType } from "../entity";
import type { ActionEventType, ActionResult, ChangeEvent, EndResult, GameResult, InitResult, InitUser, MARDamage, MARHeal, MARMiss, MARNoDamage, MARNoSleep, MARPanic, MARRank, MARStatus, MARUnknown, MoveActionResult, MoveEvent, MoveSkipEvent, NeedChangeResult, PanicEvent, PMARDamage, PostActionEventType, PostActionResult, ReadyResult, RequestChangeResult, UserPokeInfo } from "../events";
import type { PokeState, RankKeyType, RankState } from "./states";

type DamageResult = {
    damage: number;
    effective: 'normal' | 'super' | 'not_very';
    critical: boolean;
};

const effectiveMap: DamageEffectiveMap = {
    normal: {
        rock: 0.5,
        ghost: 0,
    },
    fire: {
        fire: 0.5, water: 0.5, grass: 2, ice: 2,
        bug: 2, rock: 0.5, dragon: 0.5,
    },
    water: {
        fire: 2, water: 0.5, grass: 0.5, ground: 2,
        rock: 2, dragon: 0.5,
    },
    electric: {
        water: 2, electric: 0.5, grass: 0.5, ground: 0,
        flying: 2, dragon: 0.5,
    },
    grass: {
        fire: 0.5, water: 2, grass: 0.5, poison: 0.5,
        ground: 2, flying: 0.5, bug: 0.5, rock: 2,
        dragon: 0.5,
    },
    ice: {
        fire: 0.5, water: 0.5, grass: 2, ice: 0.5,
        ground: 2, flying: 2, dragon: 2,
    },
    fighting: {
        normal: 2, ice: 2, poison: 0.5, flying: 0.5,
        psychic: 0.5, bug: 0.5, rock: 2, ghost: 0,
    },
    poison: {
        grass: 2, poison: 0.5, ground: 0.5, rock: 0.5,
        ghost: 0.5,
    },
    ground: {
        fire: 2, electric: 2, grass: 0.5, poison: 2,
        flying: 0, bug: 0.5, rock: 2,
    },
    flying: {
        electric: 0.5, grass: 2, fighting: 2, bug: 2,
        rock: 0.5,
    },
    psychic: {
        fighting: 2, poison: 2, psychic: 0.5,
    },
    bug: {
        fire: 0.5, grass: 2, fighting: 0.5, poison: 0.5,
        flying: 0.5, psychic: 2, ghost: 0.5,
    },
    rock: {
        fire: 2, ice: 2, fighting: 0.5, ground: 0.5,
        flying: 2, bug: 2,
    },
    ghost: {
        normal: 0, psychic: 2, ghost: 2,
    },
    dragon: {
        dragon: 2,
    },
};

export class DamageFunction {
    public static calc(
        attacker: PokeState,
        attackerRank: RankState,
        target: PokeState,
        targetRank: RankState,
        moveType: PokeType,
        action: MoveActionDamageType | MoveActionDamageFunctionType,
    ): DamageResult {
        if (action.type === 'damage_function') {
            switch (action.function) {
                case 'user_level':
                    const notAffect = this.typeMultiplier(moveType, target.types()) === 0;
                    return {
                        damage: notAffect ? 0 : attacker.level,
                        effective: 'normal',
                        critical: false,
                    };
                default:
                    return {
                        damage: 0,
                        effective: 'normal',
                        critical: false,
                    };
            }
        } else {
            return this.calcSimple(attacker, attackerRank, target, targetRank, moveType, action);
        }
    }

    public static calcSimple(
        attacker: PokeState,
        attackerRank: RankState,
        target: PokeState,
        targetRank: RankState,
        moveType: PokeType,
        action: MoveActionDamageType,
    ): DamageResult {
        const c = when(attackerRank.parameter('critical'))
                    .is(0, () => 24)
                    .is(1, () => 8)
                    .is(2, () => 2)
                    .else(() => 1);
        const crit = Math.floor(Math.random() * c) + 1 === 1;
        let dmg = this.calcDamageOnly(attacker, attackerRank, target, targetRank, action, crit, true);
        dmg = attacker.types().includes(moveType) ? Math.trunc(dmg * 1.5) : dmg;
        const typeMul = this.typeMultiplier(moveType, target.types());
        dmg = Math.trunc(dmg * typeMul);
        return {
            damage: dmg,
            effective: typeMul > 1 ? 'super' : (typeMul < 1 ? 'not_very' : 'normal'),
            critical: crit,
        };
    }

    public static calcDamageOnly(
        attacker: PokeState,
        attackerRank: RankState,
        target: PokeState,
        targetRank: RankState,
        action: MoveActionDamageType,
        crit: boolean,
        statusDown: boolean
    ): number {
        const is_sp = action.special;
        let atk = this.calcAttackParam(attacker, is_sp, crit, attackerRank);
        if (statusDown && attacker.status === "burn") {
            atk = Math.trunc(atk / 2);
        }
        const def = this.calcDefenseParam(target, is_sp, crit, targetRank);
        let dmg = Math.trunc(2 * attacker.level / 5 + 2);
        dmg = Math.trunc(dmg * action.power * atk / def);
        dmg = Math.trunc(dmg / 50) + 2;
        if (crit) {
            dmg = Math.trunc(dmg * 1.5);
        }
        const randomPer = Math.floor(Math.random() * 16) + 85;
        dmg = Math.trunc(dmg * randomPer / 100);
        return dmg;
    }

    private static calcAttackParam(poke: PokeState, sp: boolean, crit: boolean, rank: RankState): number {
        const v0 = poke.parameter(sp ? 'sp_attack' : 'attack');
        let v = this.calcRank(rank, v0, sp ? 'sp_attack' : 'attack', crit);
        return v;
    }

    private static calcDefenseParam(poke: PokeState, sp: boolean, crit: boolean, rank: RankState): number {
        const v0 = poke.parameter(sp ? 'sp_defense' : 'defense');
        let v = this.calcRank(rank, v0, sp ? 'sp_defense' : 'defense', crit);
        return v;
    }

    private static calcRank(rank: RankState, value: number, key: RankKeyType, crit?: boolean): number {
        const p = rank.parameter(key);
        let stage = p;
        if (crit !== undefined && crit) {
            if (key === 'attack' || key === 'sp_attack') {
                stage = Math.max(stage, 0);
            } else {
                stage = Math.min(stage, 0);
            }
        }
        if (stage >= 0) {
            return Math.trunc(value * (2 + stage) / 2);
        }
        return Math.trunc(value * 2 / (2 - stage));
    }

    private static typeMultiplier(moveType: PokeType, targetTypes: PokeType[]): number {
        let multiplier = 1;
        for (const targetType of targetTypes) {
            const m = effectiveMap[moveType]?.[targetType] ?? 1;
            multiplier *= m;
        }
        return multiplier;
    }

    static calcAccuracy(move: MoveData, attakerRank: RankState, targetRank: RankState): number {
        const rank = attakerRank.parameter('attack_per') - targetRank.parameter('defense_per');
        if (rank >= 0) {
            return Math.trunc(move.accuracy * (3 + rank) / 3);
        } else {
            return Math.trunc(move.accuracy * 3 / (3 - rank));
        }
    }

    static calcSpeed(poke: PokeState, rank: RankState): number {
        const v0 = poke.parameter('speed');
        let v = this.calcRank(rank, v0, 'speed');
        if (poke.status === "paralysis") {
            v = Math.trunc(v / 2);
        }
        return v;
    }
}

export class ResultFunction {
    static moveActionNoSleep(ctrlId: number): MARNoSleep {
        return {
            type: "no_sleep",
            ctrl_id: ctrlId,
        };
    }

    static moveActionMiss(ctrlId: number): MARMiss {
        return {
            type: "miss",
            ctrl_id: ctrlId,
        };
    }

    static moveActionDamage(
        ctrlId: number, amount: number, effective: DamageEffectiveType, is_critical: boolean
    ): MARDamage {
        return {
            type: "damage",
            ctrl_id: ctrlId,
            amount: amount,
            effective: effective,
            is_critical: is_critical,
        };
    }

    static moveActionNoDamage(ctrlId: number): MARNoDamage {
        return {
            type: "no_damage",
            ctrl_id: ctrlId,
        };
    }

    static moveActionHeal(ctrlId: number, amount: number, no_animation: boolean, no_message: boolean): MARHeal {
        return {
            type: "heal",
            ctrl_id: ctrlId,
            amount: amount,
            no_animation: no_animation,
            no_message: no_message,
        }
    }

    static moveActionStatus(ctrlId: number, status: PokeStatusType): MARStatus {
        return {
            type: "status",
            ctrl_id: ctrlId,
            status: status,
        }
    }
    static moveActionRank(ctrlId: number, rank: Partial<Record<RankKeyType, number>>): MARRank {
        return {
            type: "rank",
            ctrl_id: ctrlId,
            rank: rank,
        };
    }

    static moveActionPanic(ctrlId: number): MARPanic {
        return {
            type: "panic",
            ctrl_id: ctrlId,
        }
    }

    static moveActionUnknown(): MARUnknown {
        return {
            type: 'unknown',
        };
    }

    static postMoveActionDamage(ctrlId: number, amount: number, cause: "poison" | "burn"): PMARDamage {
        return {
            type: "damage",
            ctrl_id: ctrlId,
            amount: amount,
            cause: cause,
        };
    }

    static userPokeInfo(ctrlId: number, poke: PokeState): UserPokeInfo {
        return {
            ctrl_id: ctrlId,
            poke: {
                poke_id: poke.base.id,
                name: poke.name,
                level: poke.level,
                max_hp: poke.maxHp,
                hp: poke.hp,
                active: poke.isActive(),
                status: poke.status,
            },
        }
    }

    static eventMoveSkip(ctrlId: number, cause: "paralysis" | "freeze" | "sleep" | "get_up" | "move_recoil"): MoveSkipEvent {
        return {
            type: "move_skip",
            ctrl_id: ctrlId,
            cause: cause,
        };
    }

    static eventMove(ctrlId: number, moveId: number, results: MoveActionResult[]): MoveEvent {
        return {
            type: "move",
            ctrl_id: ctrlId,
            move_id: moveId,
            results: results,
        };
    }

    static eventPanic(ctrlId: number, damage?: number): PanicEvent {
        return {
            type: "panic",
            ctrl_id: ctrlId,
            damage,
        };
    }

    static eventChange(users: UserPokeInfo[]): ChangeEvent {
        return {
            type: "change",
            users: users,
        };
    }

    static initUser(name: string, title: string | null, sprite: string, userPokeInfo: UserPokeInfo): InitUser {
        return {
            ...userPokeInfo,
            name: name,
            title: title ?? undefined,
            sprite: sprite,
            flags: [],
        };
    }

    static init(u1: InitUser, u2: InitUser): InitResult {
        return {
            type: "init",
            users: [u1, u2],
        };
    }

    static ready(): ReadyResult {
        return {
            type: "ready",
        };
    }

    static action(actions: ActionEventType[]): ActionResult {
        return {
            type: "action",
            actions: actions,
        };
    }

    static postAction(actions: PostActionEventType[]): PostActionResult {
        return {
            type: "post_action",
            actions: actions,
        };
    }

    static needChange(users: number[]): NeedChangeResult {
        return {
            type: "need_change",
            users: users.map(user => ({ ctrl_id: user })),
        };
    }

    static requestChange(next_poke_id: number): RequestChangeResult {
        return {
            type: "request_change",
            next_poke_id,
        };
    }

    static end(): EndResult {
        return {
            type: "end",
        };
    }

    static game(winId: number): GameResult {
        return {
            type: "game",
            win_id: winId,
        };
    }
}

export class RandomFunction {
    static chance(percent: number): boolean {
        return Math.random() * 100 < percent;
    }
}

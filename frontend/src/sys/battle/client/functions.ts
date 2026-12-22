import type { DamageEffectiveMap } from "../../../data/damage_effectives";
import type { MoveActionDamageFunctionType, MoveActionDamageType, MoveData } from "../../../data/moves";
import { when } from "../../../util/pattern";
import type { DamageEffectiveType, PokeStatusType, PokeType } from "../entity";
import type { MARDamage, MARHeal, MARMiss, MARNoDamage, MARNoSleep, MARStatus, MARUnknown, MoveActionResult, MoveEvent, MoveSkipEvent, UserPokeInfo } from "../events";
import type { PokeState, RankKeyType, RankState } from "./states";

export type DamageResult = {
    damage: number;
    effective: 'normal' | 'super' | 'not_very';
    critical: boolean;
};
export class DamageFunction {
    private static effectiveMap: DamageEffectiveMap;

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
        const is_sp = action.special;
        const atk = this.calcAttackParam(attacker, is_sp, crit, attackerRank);
        const def = this.calcDefenseParam(target, is_sp, crit, targetRank);
        let dmg = Math.trunc(2 * attacker.level / 5 + 2);
        dmg = Math.trunc(dmg * action.power * atk / def);
        dmg = Math.trunc(dmg / 50) + 2;
        if (crit) {
            dmg = Math.trunc(dmg * 1.5);
        }
        const randomPer = Math.floor(Math.random() * 16) + 85;
        dmg = Math.trunc(dmg * randomPer / 100);
        dmg = attacker.types().includes(moveType) ? Math.trunc(dmg * 1.5) : dmg;
        const typeMul = this.typeMultiplier(moveType, target.types());
        dmg = Math.trunc(dmg * typeMul);
        return {
            damage: dmg,
            effective: typeMul > 1 ? 'super' : (typeMul < 1 ? 'not_very' : 'normal'),
            critical: crit,
        };
    }

    private static calcAttackParam(poke: PokeState, sp: boolean, crit: boolean, rank: RankState): number {
        const v0 = poke.parameter(sp ? 'sp_attack' : 'attack');
        let v = this.calcRank(rank, v0, sp ? 'sp_attack' : 'attack', crit);
        if (poke.status === "burn") {
            v = Math.trunc(v / 2);
        }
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
            const m = this.effectiveMap[moveType]?.[targetType] ?? 1;
            multiplier *= m;
        }
        return multiplier;
    }

    static calcAccuracy(move: MoveData, attakerRank: RankState, targetRank: RankState): number {
        return 0;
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

    static moveActionStatus(ctrlId: number, monster: string, status: PokeStatusType): MARStatus {
        return {
            type: "status",
            ctrl_id: ctrlId,
            status: status,
        }
    }

    static moveActionUnknown(): MARUnknown {
        return {
            type: 'unknown',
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

    static eventMoveSkip(ctrlId: number, cause: "paralysis" | "freeze" | "sleep" | "get_up"): MoveSkipEvent {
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
}

export class RandomFunction {
    static chance(percent: number): boolean {
        return Math.random() * 100 < percent;
    }
}


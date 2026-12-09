<?php
declare(strict_types=1);

namespace Poke26\App\System;

use Poke26\App\Enum\StatusConditionEnum;
use Poke26\App\ORM\Entity\Move\DamageAction;
use Poke26\App\ORM\Entity\Move\StatusAction;
use Poke26\App\ORM\State\UserBattleState;


class BattleManager
{
    private UserBattleState $state1;
    private UserBattleState $state2;

    public function __construct(UserBattleState $state1, UserBattleState $state2)
    {
        $this->state1 = $state1;
        $this->state2 = $state2;
    }

    public function process(array $act1, array $act2): array
    {
        $res = [];
        if ($act1['type'] === 'switch' || $act2['type'] === 'switch') {
            $sw = ['type' => 'switch'];

            if ($act1['type'] === 'switch') {
                $this->state1->set($act1['index']);
                $sw['1'] = $act1['index'];
            }
            if ($act2['type'] === 'switch') {
                $this->state2->set($act2['index']);
                $sw['2'] = $act2['index'];
            }
            $res[] = $sw;
        }
        if ($act1['type'] === 'move' && $act2['type'] === 'move') {
            $this->state1->poke()->decSleepCount();
            $this->state2->poke()->decSleepCount();


            $mv1 = $this->state1->poke()->move($act1['index']);
            $mv2 = $this->state2->poke()->move($act2['index']);
            $dir = $mv1->origin->priority <=> $mv2->origin->priority;

            if ($dir === 0) {
                $dir = $this->state1->speed() <=> $this->state2->speed();
            }
            if ($dir === 0) {
                $dir = rand(0, 1) === 0 ? -1 : 1;
            }
            $turn = [
                new MoveTurn(1, $this->state1, $mv1, $this->state2),
                new MoveTurn(2, $this->state2, $mv2, $this->state1),
            ];
            $turn = $dir === 1 ? $turn : array_reverse($turn);

            foreach ($turn as $t) {
                if ($t->attacker->poke()->isSleeping()) {
                    $cause = $t->attacker->poke()->status()->value;
                    $res[] = [
                        'type' => 'staying',
                        'attacker_id' => $t->side_index,
                        'cause' => $cause,
                    ];
                    continue;
                } elseif ($t->attacker->poke()->status()->isSleep()) {
                    $t->attacker->poke()->applyStatus(StatusConditionEnum::NONE);
                    $res[] = [
                        'type' => 'get_up',
                        'attacker_id' => $t->side_index,
                    ];
                    continue;
                }
                if ($t->attacker->poke()->status()->isParalysis()) {
                    if (rand(1, 100) <= 25) {
                        $res[] = [
                            'type' => 'staying',
                            'attacker_id' => $t->side_index,
                            'cause' => 'paralysis',
                        ];
                        continue;
                    }
                }

                $is = rand(1, 100) <= $t->attacker->accuracy($t->move, $t->defender);
                $t->move->use();
                $res[] = [
                    'type' => 'move',
                    'attacker_id' => $t->side_index,
                    'monster' => $t->attacker->poke()->name,
                    'move' => $t->move->origin->name,
                ];
                if ($is) {
                    $sub = $this->processMove($t);
                    $res = array_merge($res, $sub);

                    $need_change = [
                        'type' => 'need_change',
                        'sides' => [],
                    ];
                    if (!$t->attacker->poke()->isActive()) {
                        $need_change['sides'][] = [
                            'id' => $t->side_index,
                            'monster' => $t->attacker->poke()->name,
                        ];
                    }
                    if (!$t->defender->poke()->isActive()) {
                        $need_change['sides'][] = [
                            'id' => $t->opposite(),
                            'monster' => $t->defender->poke()->name,
                        ];
                    }
                    if (!empty($need_change['sides'])) {
                        $res[] = $need_change;
                        break;
                    }
                } else {
                    $res[] = ['type' => 'miss', 'defender_id' => $t->opposite()];
                }
            }
        }
        return $res;
    }

    private function processMove(MoveTurn $turn): array
    {
        $attacker = $turn->attacker;
        $defender = $turn->defender;
        $move = $turn->move->origin;
        if (!$defender->poke()->isActive()) {
            return [];
        }
        $action = $move->action;
        if ($action instanceof DamageAction) {
            $when_sleep = $action->when_status === StatusConditionEnum::SLEEP;
            if ($when_sleep && !$defender->poke()->status()->isSleep()) {
                return [
                    'type' => 'no_sleep',
                    'attacker_id' => $turn->side_index,
                    'defender_id' => $turn->opposite(),
                ];
            }
            $is_critical = random_int(1, 24) === 1;
            $effective = 0;
            $dmg = $this->calcDamage($turn, $action, $is_critical, $effective);
            if ($dmg > 0) {
                $defender->poke()->damage($dmg);
                if ($when_sleep) {
                    $attacker->poke()->heal(intdiv($dmg, 2));
                    // no message but drain response.
                }

                $res = [];
                $res[] = [
                    'type' => 'damage',
                    'move' => $turn->move->origin->name,
                    'defender_id' => $turn->opposite(),
                    'defender_hp' => $defender->poke()->hp(),
                    'is_critical' => $is_critical,
                    'effective' => match ($effective) {
                        1 => 'super',
                        -1 => 'not_very',
                        default => 'normal',
                    },
                ];
                if ($action->with_chance !== null) {
                    if (rand(1, 100) <= $action->with_chance) {
                        $defender->poke()->applyStatus($action->with_status);
                        $res[] = [
                            'type' => 'status',
                            'attacker_id' => $turn->side_index,
                            'defender_id' => $turn->opposite(),
                            'status' => $action->with_status->value,
                        ];
                    }
                }
                return $res;
            } else {
                return [
                    'type' => 'no_damage',
                    'attacker_id' => $turn->side_index,
                    'defender_id' => $turn->opposite(),
                ];
            }
        } elseif ($action instanceof StatusAction) {
            $defender->poke()->applyStatus(StatusConditionEnum::from($action->status));
            return [
                'type' => 'status',
                'attacker_id' => $turn->side_index,
                'defender_id' => $turn->opposite(),
                'status' => $action->status,
            ];
        } else {
            return ['type' => 'unknown_action'];
        }
    }

    private function calcDamage(MoveTurn $turn, DamageAction $action, bool $is_critical, int &$effective): int
    {
        $attacker = $turn->attacker;
        $defender = $turn->defender;
        $move = $turn->move->origin;
        
        if ($action->function !== null) {
            return match ($action->function) {
                "user_level" => (
                    $move->type->attackMuls($defender->poke()->types()) === 0.0 ? 0 : $attacker->poke()->level
                ),
                default => 0,
            };
        } else {
            $is_sp = $action->special;
            $at = $attacker->attack($is_sp, $is_critical);
            $df = $defender->defense($is_sp, $is_critical);
            $dmg = (int) (2 * $attacker->poke()->level / 5 + 2);
            $dmg = (int) ($dmg * $action->power * $at / $df);
            $dmg = intdiv($dmg, 50) + 2;
            if ($is_critical) {
                $dmg = (int)($dmg * 1.5);
            }
            $random_per = random_int(85, 100);
            $dmg = intdiv($dmg * $random_per, 100);
            $dmg = in_array($move->type, $attacker->poke()->types()) ? (int) ($dmg * 1.5) : $dmg;
            $type_mul = $move->type->attackMuls($defender->poke()->types());
            $effective = $type_mul > 1 ? 1 : ( $type_mul < 1 ? -1 : 0);
            $dmg = (int) ($dmg * $type_mul);
            return $dmg;
        }
    }
}
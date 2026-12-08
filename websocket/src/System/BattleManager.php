<?php
declare(strict_types=1);

namespace Poke26\App\System;

use Poke26\App\Enum\StatusConditionEnum;
use Poke26\App\ORM\Entity\MoveAction;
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
                if ($t->attacker->poke()->isStaying()) {
                    $t->attacker->poke()->decStayCount();
                    
                    $cause = $t->attacker->poke()->status()->value;
                    if (!$t->attacker->poke()->isStaying()) {
                        $t->attacker->poke()->applyStatus(StatusConditionEnum::NONE);
                    }
                    $res[] = [
                        'type' => 'staying',
                        'attacker_id' => $t->side_index,
                        'cause' => $cause,
                    ];
                    continue;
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
                        $need_change['sides'][] = $t->side_index;
                    }
                    if (!$t->defender->poke()->isActive()) {
                        $need_change['sides'][] = $t->opposite();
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
        $res = [];

        foreach ($move->actions as $action) {
            if ($action->type === "damage") {
                $is_critical = random_int(1, 24) === 1;
                $dmg = $this->calcDamage($turn, $action, $is_critical);
                if ($dmg > 0) {
                    $defender->poke()->damage($dmg);
                    $res[] = [
                        'type' => 'damage',
                        'move' => $turn->move->origin->name,
                        'defender_id' => $turn->opposite(),
                        'defender_hp' => $defender->poke()->hp(),
                        'is_critical' => $is_critical,
                    ];
                } else {
                    $res[] = [
                        'type' => 'no_damage',
                        'attacker_id' => $turn->side_index,
                        'defender_id' => $turn->opposite(),
                    ];
                }
            } else if ($action->type === "status") {
                if (rand(1, 100) <= $action->chance) {
                    $defender->poke()->applyStatus(StatusConditionEnum::from($action->status));
                    $res[] = [
                        'type' => 'status',
                        'attacker_id' => $turn->side_index,
                        'defender_id' => $turn->opposite(),
                        'status' => $action->status,
                    ];
                }
            } else {
                $res[] = ['type' => 'unknown_action'];
            }
        }
        return $res;
    }

    private function calcDamage(MoveTurn $turn, MoveAction $action, bool $is_critical): int
    {
        $attacker = $turn->attacker;
        $defender = $turn->defender;
        $move = $turn->move->origin;
        if ($action->function !== null) {
            return match ($action->function) {
                "user_level" => $attacker->poke()->level,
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
            $dmg = (int) ($dmg * $move->type->attackMuls($defender->poke()->types()));
            return $dmg;
        }
    }
}

<?php
declare(strict_types=1);

namespace Poke26\App\System;

use Poke26\App\ORM\State\UserBattleState;

class BattleManager
{
    private UserBattleState $state1;
    private UserBattleState $state2;

    public function calc(array $act1, array $act2): array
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
            $dir = $mv1->priority <=> $mv2->priority;

            if ($dir === 0) {
                $dir = $this->state1->poke()->speed() <=> $this->state2->poke()->speed();
            }
            if ($dir === 0) {
                $dir = rand(0, 1) === 0 ? -1 : 1;
            }
            $turn = [
                new MoveTurn(1, $this->state1->poke(), $mv1, $this->state2->poke()),
                new MoveTurn(2, $this->state2->poke(), $mv2, $this->state1->poke()),
            ];
            $turn = $dir === 1 ? $turn : array_reverse($turn);

            foreach ($turn as $t) {
                $is = rand(1, 100) <= $t->move->per;
                if ($is) {
                    $dmg = $this->calcDamage($t);
                    if ($dmg > 0) {
                        $t->defender->damage($dmg);
                        $res[] = [
                            'type' => 'dmg',
                            'side' => $t->side_index,
                            'def_h' => $t->defender->hp(),
                        ];

                        $need_change = [
                            'type' => 'need_change',
                            'sides' => [],
                        ];
                        if (!$t->attacker->isActive()) {
                            $need_change['sides'][] = $t->side_index;
                        }
                        if (!$t->defender->isActive()) {
                            $need_change['sides'][] = $t->opposite();
                        }
                        if (!empty($need_change['sides'])) {
                            $res[] = $need_change;
                            break;
                        }
                    } else {
                        $res[] = ['type' => 'dmg', 'side' => $t->side_index, 'amount' => 0];
                    }
                } else {
                    $res[] = ['type' => 'miss', 'side' => $t->side_index];
                }
            }
        }
        return $res;
    }

    private function calcDamage(MoveTurn $turn): int
    {
        $at = $turn->attacker->attack($turn->move->move_type === 1);
        $df = $turn->defender->defense($turn->move->move_type === 1);
        $dmg = (int)(2 * $turn->attacker->level / 5 + 2);
        $dmg = (int)($dmg * $turn->move->amount * $at / $df);
        $dmg = intdiv($dmg, 50) + 2;
        $random_per = random_int(85, 100);
        $dmg = intdiv($dmg * $random_per, 100);
        $dmg = in_array($turn->move->type, $turn->attacker->types()) ? (int)($dmg * 1.5) : $dmg;
        $dmg = (int)($dmg * $turn->move->type->attackMuls($turn->defender->types()));
        return $dmg;
    }
}

<?php
declare(strict_types=1);

namespace Poke26\App\System;

use Poke26\App\Enum\ActionType;
use Poke26\App\Enum\BattleStateEnum;
use Poke26\App\Enum\PlayerSideEnum;
use Poke26\App\Enum\StatusConditionEnum;
use Poke26\App\ORM\Entity\Move;
use Poke26\App\ORM\Entity\Move\DamageAction;
use Poke26\App\ORM\Entity\Move\StatusAction;
use Poke26\App\ORM\State\UserBattleState;

class BattleProcessor
{
    private BattleStateEnum $state;

    private ?ActionEntry $entry_1;
    private ?ActionEntry $entry_2;

    /** @var bool[] */
    private array $requires;

    /** @var bool[] */
    private array $dones;

    readonly UserBattleState $state1;
    readonly UserBattleState $state2;

    private bool $is_game_finish = false;

    public function __construct(UserBattleState $state1, UserBattleState $state2)
    {
        $this->state1 = $state1;
        $this->state2 = $state2;

        $this->state = BattleStateEnum::INIT;
        $this->entry_1 = null;
        $this->entry_2 = null;
        $this->requires = [];
        $this->dones = [
            PlayerSideEnum::P1->value => false,
            PlayerSideEnum::P2->value => false,
        ];
    }

    public function set(PlayerSideEnum $side, ActionEntry $entry): void
    {
        if (isset($this->requires[$side->value])) {
            if ($side === PlayerSideEnum::P1) {
                $this->entry_1 = $entry;
            } elseif ($side === PlayerSideEnum::P2) {
                $this->entry_2 = $entry;
            }
            unset($this->requires[$side->value]);
        }
    }

    public function done(PlayerSideEnum $side): void
    {
        $this->dones[$side->value] = true;
    }

    private function isState(BattleStateEnum $state): bool
    {
        return $this->state === $state;
    }

    private function setState(BattleStateEnum $state): void
    {
        $this->state = $state;
    }

    public function getState(): string
    {
        return $this->state->name;
    }

    public function getDones(): string
    {
        return var_export($this->dones, true);
    }

    public function isGameFinished(): bool
    {
        return $this->is_game_finish;
    }

    public function process(): array
    {
        if ($this->is_game_finish) {
            return [];
        }
        $results = [];

        if ($this->isState(BattleStateEnum::INIT)) {
            $results[] = [
                'type' => 'init',
                'users' => [
                    [
                        'ctrl_id' => PlayerSideEnum::P1->value,
                        'name' => $this->state1->name,
                        'poke' => $this->state1->poke()->asArray(),
                    ],
                    [
                        'ctrl_id' => PlayerSideEnum::P2->value,
                        'name' => $this->state2->name,
                        'poke' => $this->state2->poke()->asArray(),
                    ],
                ]
            ];
            $results[] = [
                'type' => 'ready',
            ];
            $this->requires[PlayerSideEnum::P1->value] = true;
            $this->requires[PlayerSideEnum::P2->value] = true;
            $this->setState(BattleStateEnum::ACCEPTING);
        }
        if ($this->isState(BattleStateEnum::ACCEPTING)) {
            if ($this->entry_1 !== null && $this->entry_2 !== null) {
                $this->setState(BattleStateEnum::PROCESSING);
            }
        }
        if ($this->isState(BattleStateEnum::PROCESSING)) {
            $move_entries = [
                MoveEntry::of(
                    $this->entry_1->type,
                    $this->entry_1->index,
                    PlayerSideEnum::P1,
                    $this->state1,
                    $this->state2
                ),
                MoveEntry::of(
                    $this->entry_2->type,
                    $this->entry_2->index,
                    PlayerSideEnum::P2,
                    $this->state2,
                    $this->state1
                ),
            ];

            $dir1 = $this->entry_1->type === ActionType::SWITCH ? 1 : 0;
            $dir2 = $this->entry_2->type === ActionType::SWITCH ? 1 : 0;
            $dir = $dir1 <=> $dir2;
            if ($dir1 !== 1 && $dir2 !== 1) {
                if ($dir === 0) {
                    $mv1 = $this->state1->poke()->move($this->entry_1->index);
                    $mv2 = $this->state2->poke()->move($this->entry_2->index);
                    $dir = $mv1->origin->priority <=> $mv2->origin->priority;
                }
                if ($dir === 0) {
                    $dir = $this->state1->speed() <=> $this->state2->speed();
                }
                if ($dir === 0) {
                    $dir = rand(0, 1) === 0 ? -1 : 1;
                }
                $move_entries = $dir === 1 ? $move_entries : array_reverse($move_entries);
            }
            $res1 = $this->processMoveEntries($move_entries);
            $res2 = $this->postProcessMoveEntries($move_entries);
            $results = array_merge($results, $res1, $res2);

            $this->entry_1 = null;
            $this->entry_2 = null;

            if (!empty($this->requires)) {
                $this->setState(BattleStateEnum::NEXT_ACCEPTING);
            } else {
                $results[] = [
                    'type' => 'end',
                ];
                $this->setState(BattleStateEnum::WAITING);
            }
        }
        if ($this->isState(BattleStateEnum::NEXT_ACCEPTING)) {
            if (empty($this->requires)) {
                $this->state = BattleStateEnum::NEXT_PRE_PROCESS;
            }
        }
        if ($this->isState(BattleStateEnum::NEXT_PRE_PROCESS)) {
            $res = $this->switchProcess();
            $results = array_merge($results, $res);
            $results[] = [
                'type' => 'end',
            ];
            $this->setState(BattleStateEnum::WAITING);
        }
        if ($this->isState(BattleStateEnum::WAITING)) {
            $flag = true;
            foreach ($this->dones as $done) {
                if (!$done) {
                    $flag = false;
                    break;
                }
            }
            if ($flag) {
                $this->requires[PlayerSideEnum::P1->value] = true;
                $this->requires[PlayerSideEnum::P2->value] = true;
                $this->dones = [
                    PlayerSideEnum::P1->value => false,
                    PlayerSideEnum::P2->value => false,
                ];
                $this->setState(BattleStateEnum::ACCEPTING);
                $results[] = [
                    'type' => 'ready',
                ];
            }
        }
        return $results;
    }


    private function switchProcess(): array
    {
        $changes = [];
        if ($this->entry_1 !== null) {
            $this->state1->set($this->entry_1->index);
            $changes[] = [
                'ctrl_id' => PlayerSideEnum::P1->value,
                'poke' => $this->state1->poke()->asArray(),
            ];
        }
        if ($this->entry_2 !== null) {
            $this->state2->set($this->entry_2->index);
            $changes[] = [
                'ctrl_id' => PlayerSideEnum::P2->value,
                'poke' => $this->state2->poke()->asArray(),
            ];
        }
        return [[
            'type' => 'switch',
            'users' => $changes
        ]];
    }

    /**
     * @param MoveEntry[] $move_entries
     */
    private function postProcessMoveEntries(array $move_entries): array
    {
        $res = [];
        $changes = [];
        foreach ($move_entries as $move_entry) {
            $commander_poke = $move_entry->commander->poke();
            if ($commander_poke->status()->isPoison() || $commander_poke->status()->isBurn()) {
                $dmg = intdiv($commander_poke->maxHp(), 16);
                $commander_poke->damage($dmg);

                $res[] = [
                    'type' => 'post_damage',
                    'ctrl_id' => $move_entry->side->value,
                    'monster' => $commander_poke->name,
                    'status' => $commander_poke->status()->value,
                    'hp' => $commander_poke->hp(),
                ];
            }

            if (!$commander_poke->isActive()) {
                if ($move_entry->commander->isLose()) {
                    $res[] = [
                        'type' => 'game',
                        'win_id' => $move_entry->side->opposite()->value,
                    ];
                    $this->is_game_finish = true;
                    break;
                }

                $this->requires[$move_entry->side->value] = true;
                $changes[] = [
                    'ctrl_id' => $move_entry->side->value,
                    'monster' => $commander_poke->name,
                ];
            }
        }
        if (!empty($changes)) {
            $res[] = [
                'type' => 'need_change',
                'users' => $changes,
            ];
        }
        return $res;
    }

    /**
     * @param MoveEntry[] $move_entries
     */
    private function processMoveEntries(array $move_entries): array
    {
        $changes = [];
        $move_results = [];
        foreach ($move_entries as $t) {
            if ($t->type === ActionType::SWITCH) {
                $commander->set($t->index);
                $changes[] = [
                    'ctrl_id' => $t->side->value,
                    'poke' => $commander->poke()->asArray(),
                ];
                continue;
            }

            $commander = $t->commander;
            $commander_poke = $commander->poke();
            $move = $commander_poke->move($t->index);
            $listener = $t->listener;

            if (!$commander_poke->isActive()) {
                continue;
            }

            if ($commander_poke->isSleeping()) {
                $move_results[] = [
                    'type' => 'staying',
                    'ctrl_id' => $t->side->value,
                    'monster' => $commander_poke->name,
                    'cause' => 'sleep',
                ];
                continue;
            } elseif ($commander_poke->status()->isSleep()) {
                $commander_poke->applyStatus(StatusConditionEnum::NONE);
                $move_results[] = [
                    'type' => 'get_up',
                    'ctrl_id' => $t->side->value,
                    'monster' => $commander_poke->name
                ];
                continue;
            }
            if ($commander_poke->status()->isParalysis()) {
                if (rand(1, 100) <= 25) {
                    $move_results[] = [
                        'type' => 'staying',
                        'ctrl_id' => $t->side->value,
                        'monster' => $commander_poke->name,
                        'cause' => 'paralysis',
                    ];
                    continue;
                }
            }

            $move->use();
            $move_results[] = [
                'type' => 'move',
                'ctrl_id' => $t->side->value,
                'monster' => $commander_poke->name,
                'move' => $move->origin->name,
            ];
            if (self::chance($commander->accuracy($move, $listener))) {
                $sub = $this->processMove($commander, $listener, $t->side, $move->origin);
                $move_results = array_merge($move_results, $sub);
            } else {
                $move_results[] = ['type' => 'miss', 'ctrl_id' => $t->side->value];
            }
        }

        if (!empty($changes)) {
            return array_merge([
                [
                    'type' => 'change',
                    'users' => $changes,
                ],
            ], $move_results);
        }

        return $move_results;
    }

    private function processMove(
        UserBattleState $commander, UserBattleState $listener, PlayerSideEnum $commder_side, Move $move
    ): array {
        $commander_poke = $commander->poke();
        $listener_poke = $listener->poke();

        if (!$listener_poke->isActive()) {
            return [];
        }
        $action = $move->action;
        if ($action instanceof DamageAction) {
            $when_sleep = $action->when_status === StatusConditionEnum::SLEEP;
            if ($when_sleep && !$listener_poke->status()->isSleep()) {
                return [
                    [
                        'type' => 'no_sleep',
                        'ctrl_id' => $commder_side->opposite()->value,
                        'monster' => $listener_poke->name,
                    ]
                ];
            }
            $is_critical = random_int(1, 24) === 1;
            $effective = 0;
            $dmg = $this->calcDamage($commander, $listener, $move, $action, $is_critical, $effective);
            if ($dmg > 0) {
                $listener_poke->damage($dmg);
                if ($when_sleep) {
                    $commander_poke->heal(intdiv($dmg, 2));
                }
                $res = [];
                $res[] = [
                    'type' => 'damage',
                    'ctrl_id' => $commder_side->opposite()->value,
                    'hp' => $listener_poke->hp(),
                    'is_critical' => $is_critical,
                    'effective' => match ($effective) {
                        1 => 'super',
                        -1 => 'not_very',
                        default => 'normal',
                    },
                ];
                if ($when_sleep) {
                    $res[] = [
                        'type' => 'heal',
                        'ctrl_id' => $commder_side->value,
                        'hp' => $commander_poke->hp(),
                        'no_message' => true,
                        'no_animation' => true,
                    ];
                }
                if ($action->with_chance !== null) {
                    if (rand(1, 100) <= $action->with_chance) {
                        $listener_poke->applyStatus($action->with_status);
                        $res[] = [
                            'type' => 'status',
                            'ctrl_id' => $commder_side->opposite()->value,
                            'monster' => $listener_poke->name,
                            'status' => $action->with_status->value,
                        ];
                    }
                }
                return $res;
            } else {
                return [
                    [
                        'type' => 'no_damage',
                        'ctrl_id' => $commder_side->opposite()->value,
                        'monster' => $listener_poke->name,
                    ]
                ];
            }
        } elseif ($action instanceof StatusAction) {
            $listener_poke->applyStatus(StatusConditionEnum::from($action->status));
            return [
                [
                    'type' => 'status',
                    'ctrl_id' => $commder_side->opposite()->value,
                    'monster' => $listener_poke->name,
                    'status' => $action->status,
                ]
            ];
        } else {
            return [['type' => 'unknown_action']];
        }
    }

    private function calcDamage(
        UserBattleState $commander, UserBattleState $listener, Move $move, DamageAction $action, bool $is_critical, int &$effective
    ): int {
        $commander_poke = $commander->poke();
        $listener_poke = $listener->poke();

        if ($action->function !== null) {
            return match ($action->function) {
                "user_level" => (
                    $move->type->attackMuls($listener_poke->types()) === 0.0 ? 0 : $commander_poke->level
                ),
                default => 0,
            };
        } else {
            $is_sp = $action->special;
            $at = $commander->attack($is_sp, $is_critical);
            $df = $listener->defense($is_sp, $is_critical);
            $dmg = (int) (2 * $commander_poke->level / 5 + 2);
            $dmg = (int) ($dmg * $action->power * $at / $df);
            $dmg = intdiv($dmg, 50) + 2;
            if ($is_critical) {
                $dmg = (int) ($dmg * 1.5);
            }
            $random_per = random_int(85, 100);
            $dmg = intdiv($dmg * $random_per, 100);
            $dmg = in_array($move->type, $commander_poke->types()) ? (int) ($dmg * 1.5) : $dmg;
            $type_mul = $move->type->attackMuls($listener_poke->types());
            $effective = $type_mul > 1 ? 1 : ($type_mul < 1 ? -1 : 0);
            $dmg = (int) ($dmg * $type_mul);
            return $dmg;
        }
    }

    private static function chance(int|float $chance): bool
    {
        return rand(1, 100) <= $chance;
    }
}
<?php
declare(strict_types=1);

namespace Poke26\App\System;

use Poke26\App\ORM\State\MoveState;
use Poke26\App\ORM\State\UserBattleState;

class MoveTurn
{
    public function __construct(
        readonly int $side_index,
        readonly UserBattleState $attacker,
        readonly MoveState $move,
        readonly UserBattleState $defender,
    ) {
    }

    public function opposite(): int
    {
        return $this->side_index === 1 ? 2 : 1;
    }
}
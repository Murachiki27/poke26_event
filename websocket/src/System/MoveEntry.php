<?php
declare(strict_types=1);

namespace Poke26\App\System;

use Poke26\App\Enum\ActionType;
use Poke26\App\Enum\PlayerSideEnum;
use Poke26\App\ORM\State\UserBattleState;

class MoveEntry
{
    public function __construct(
        readonly ActionType $type,
        readonly int $index,
        readonly PlayerSideEnum $side,
        readonly UserBattleState $commander,
        readonly UserBattleState $listener,
    ) {
    }

    public static function of(
        ActionType $type, int $index, PlayerSideEnum $side, UserBattleState $commander, UserBattleState $listener
    ): self {
        return new self($type, $index, $side, $commander, $listener);
    }
}
<?php
declare(strict_types=1);

namespace Poke26\App\System;

use Poke26\App\ORM\State\Move;
use Poke26\App\ORM\State\PokeState;

class MoveTurn
{
    public function __construct(
        readonly int $side_index,
        readonly PokeState $attacker,
        readonly Move $move,
        readonly PokeState $defender,
    ) {}

    public function opposite(): int
    {
        return $this->side_index === 1 ? 2 : 1;
    }
}
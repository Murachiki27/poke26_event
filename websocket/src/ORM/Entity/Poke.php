<?php
declare(strict_types=1);

namespace Poke26\App\ORM\State;

use Poke26\App\Enum\PokeTypeEnum;

class Poke
{
    public function __construct(
        /** @var PokeTypeEnum[] */
        readonly array $types,
        readonly int $hp,
        readonly int $attack,
        readonly int $defense,
        readonly int $sp_attack,
        readonly int $sp_defense,
        readonly int $speed,
    ) {}
}
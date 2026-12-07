<?php
declare(strict_types=1);

namespace Poke26\App\ORM\State;

use Poke26\App\Enum\PokeTypeEnum;

class Move
{
    public function __construct(
        readonly PokeTypeEnum $type,
        readonly int $move_type,
        readonly int $amount,
        readonly int $per,
        readonly int $pp,
        readonly int $priority,
        readonly ?array $other = null
    ) {}
}
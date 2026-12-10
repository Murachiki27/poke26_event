<?php
declare(strict_types=1);

namespace Poke26\App\Enum;

enum PlayerSideEnum: int
{
    case P1 = 1;
    case P2 = 2;

    public function opposite(): self
    {
        return $this === self::P1 ? self::P2 : self::P1;
    }
}
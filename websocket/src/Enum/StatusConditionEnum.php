<?php
declare(strict_types=1);

namespace Poke26\App\Enum;

enum StatusConditionEnum: string
{
    case NONE = "none";
    case POISON = "poison";
    case PARALYSIS = "paralysis";
    case SLEEP = "sleep";
    case BURN = "burn";
    case FREESE = "freeze";

    public function isNone(): bool
    {
        return $this === self::NONE;
    }
}
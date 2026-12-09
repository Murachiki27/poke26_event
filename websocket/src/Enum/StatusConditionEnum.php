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
    case FREEZE = "freeze";

    public function isNone(): bool
    {
        return $this === self::NONE;
    }

    public function isPoison(): bool
    {
        return $this === self::POISON;
    }

    public function isParalysis(): bool
    {
        return $this === self::PARALYSIS;
    }

    public function isSleep(): bool
    {
        return $this === self::SLEEP;
    }

    public function isBurn(): bool
    {
        return $this === self::BURN;
    }

    public function isFreeze(): bool
    {
        return $this === self::FREEZE;
    }
}
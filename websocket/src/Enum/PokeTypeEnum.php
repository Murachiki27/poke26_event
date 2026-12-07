<?php
declare(strict_types=1);

namespace Poke26\App\Enum;

enum PokeTypeEnum: string
{
    case N = "normal";
    case GRASS = "grass";
    case FIRE = "fire";
    case ICE = "ice";
    case WATER = "water";

    public function attackMul(PokeTypeEnum $type): float
    {
        return match($this) {
            default => 1,
        };
    }

    public function attackMuls(array $types): float
    {
        $mul = 1.0;
        foreach ($types as $type) {
            $mul *= $this->attackMul($type);
        }
        return $mul;
    }
}
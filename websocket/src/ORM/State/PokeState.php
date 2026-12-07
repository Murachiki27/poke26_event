<?php
declare(strict_types=1);

namespace Poke26\App\ORM\State;

use Poke26\App\Enum\PokeTypeEnum;
use Poke26\App\Enum\StatusConditionEnum;

class PokeState
{
    public readonly Poke $poke;
    public readonly string $name;
    public readonly int $level;
    private array $moves;

    private int $max_hp;
    private int $hp;

    private StatusConditionEnum $status;
    private bool $active;

    public function __construct(Poke $poke, string $name, int $level, array $moves)
    {
        $this->poke = $poke;
        $this->name = $name;
        $this->level = $level;
        $this->moves = $moves;
        $this->max_hp = $this->stat($poke->hp, true);
        $this->hp = $this->max_hp;
        $this->status = StatusConditionEnum::NONE;
        $this->active = true;
    }

    public function move(int $index): Move
    {
        return $this->moves[$index];
    }

    public function hp(): int
    {
        return $this->hp;
    }

    public function speed(): int
    {
        return $this->stat($this->poke->speed);
    }

    public function attack(bool $sp): int
    {
        return $this->stat($sp ? $this->poke->sp_attack : $this->poke->attack);
    }

    public function defense(bool $sp): int
    {
        return $this->stat($sp ? $this->poke->sp_defense : $this->poke->defense);
    }

    /**
     * @return PokeTypeEnum[]
     */
    public function types(): array
    {
        return $this->poke->types;
    }

    private function stat(int $base, bool $isHp = false): int
    {
        $value = intdiv(2 * $base * $this->level, 100);
        return $isHp
            ? $value + $this->level + 10
            : $value + 5;
    }

    public function damage(int $dmg): void
    {
        $this->hp -= $dmg;
        if ($this->hp < 0) {
            $this->hp = 0;
        }
        if ($this->hp === 0) {
            $this->active = false;
        }
    }

    public function isActive(): bool
    {
        return $this->active;
    }
}
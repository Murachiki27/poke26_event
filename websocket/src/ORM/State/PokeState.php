<?php
declare(strict_types=1);

namespace Poke26\App\ORM\State;

use Poke26\App\Enum\PokeTypeEnum;
use Poke26\App\Enum\StatusConditionEnum;
use Poke26\App\ORM\Entity\Move;
use Poke26\App\ORM\Entity\Poke;

class PokeState
{
    public readonly Poke $poke;
    public readonly string $name;
    public readonly int $level;
    /**
     * @var MoveState[]
     */
    private array $move_states;

    private int $max_hp;
    private int $hp;

    private int $sleep_count;

    private StatusConditionEnum $status;
    private bool $active;

    /**
     * @param Poke $poke
     * @param string $name
     * @param int $level
     * @param Move[] $moves
     */
    public function __construct(Poke $poke, string $name, int $level, array $moves)
    {
        $this->poke = $poke;
        $this->name = $name;
        $this->level = $level;
        $this->move_states = array_map(fn($move) => new MoveState($move), $moves);
        $this->max_hp = $this->stat($poke->hp, true);
        $this->hp = $this->max_hp;
        $this->sleep_count = 0;
        $this->status = StatusConditionEnum::NONE;
        $this->active = true;
    }

    public function asArray(): array
    {
        return [
            'id' => $this->poke->id,
            'name' => $this->name,
            'level' => $this->level,
            'hp' => $this->hp,
            'max_hp' => $this->max_hp,
            'status' => $this->status->value,
            'active' => $this->active,
        ];
    }

    public function move(int $index): MoveState
    {
        return $this->move_states[$index];
    }

    public function moveCount(): int
    {
        return count($this->move_states);
    }

    public function moveIndex(int $id): int
    {
        foreach ($this->move_states as $i => $move_state) {
            if ($move_state->origin->id === $id) {
                return $i;
            }
        }
        return -1;
    }

    public function hp(): int
    {
        return $this->hp;
    }

    public function maxHp(): int
    {
        return $this->max_hp;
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

    public function heal(int $value): void
    {
        $this->hp += $value;
        if ($this->hp > $this->max_hp) {
            $this->hp = $this->max_hp;
        }
    }

    public function applyStatus(StatusConditionEnum $status): void
    {
        $this->status = $status;
        if ($status === StatusConditionEnum::SLEEP) {
            $this->sleep_count = random_int(1, 3);
        }
    }

    public function isSleeping(): bool
    {
        return $this->sleep_count > 0;
    }

    public function decSleepCount(): void
    {
        if ($this->sleep_count > 0) {
            $this->sleep_count--;
        }
    }

    public function status(): StatusConditionEnum
    {
        return $this->status;
    }

    public function isActive(): bool
    {
        return $this->active;
    }
}
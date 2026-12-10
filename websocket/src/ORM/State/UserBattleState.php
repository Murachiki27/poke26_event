<?php
declare(strict_types=1);

namespace Poke26\App\ORM\State;

class UserBattleState
{
    readonly string $name;
    private array $states;
    private int $index;

    private RankState $rank;
    private bool $panic;

    /**
     * @param string $name
     * @param PokeState[] $states
     */
    public function __construct(string $name, array $states)
    {
        $this->name = $name;
        $this->states = $states;
        $this->index = 0;
        $this->rank = new RankState();
        $this->panic = false;
    }

    public function checkActive(int $index): bool
    {
        return $this->states[$index]->isActive();
    }

    public function set(int $index): void
    {
        $this->index = $index;
        $this->rank = new RankState();
        $this->panic = false;
    }

    public function poke(): PokeState
    {
        return $this->states[$this->index];
    }

    public function pokes(int $index): PokeState
    {
        return $this->states[$index];
    }

    public function pokeCount(): int
    {
        return count($this->states);
    }

    public function isLose(): bool
    {
        foreach ($this->states as $state) {
            if ($state->isActive()) {
                return false;
            }
        }
        return true;
    }

    public function applyEffect(string $name, int $grow): void
    {
        $this->rank->applyEffect($name, $grow);
    }

    public function speed(): int
    {
        return $this->rank->speed($this->poke()->speed());
    }

    public function attack(bool $sp, bool $crit): int
    {
        return $this->rank->attack($this->poke()->attack($sp), $sp, $crit);
    }

    public function defense(bool $sp, bool $crit): int
    {
        return $this->rank->defense($this->poke()->defense($sp), $sp, $crit);
    }

    public function accuracy(MoveState $move, UserBattleState $target): float
    {
        $a = $move->origin->accuracy;
        $rank = $this->rank->attackAccuracy($target->rank);
        if ($rank >= 0) {
            return $a * ($rank + 3) / 3;
        }
        return $a * 3 / (3 - $rank);
    }
}
<?php
declare(strict_types=1);

namespace Poke26\App\ORM\State;

class RankState
{
    public int $attack;
    public int $defense;
    public int $sp_attack;
    public int $sp_defense;
    public int $speed;

    public int $critical;
    public int $attack_per;
    public int $defense_per;


    public function __construct()
    {
        $this->attack = 0;
        $this->defense = 0;
        $this->sp_attack = 0;
        $this->sp_defense = 0;
        $this->speed = 0;
        $this->critical = 0;
        $this->attack_per = 0;
        $this->defense_per = 0;
    }

    public function applyEffect(string $name, int $grow): void
    {
        switch ($name) {
            case 'attack':
                $this->attack = min(max($this->attack + $grow, -6), 6);
                break;
            case 'defense':
                $this->defense = min(max($this->defense + $grow, -6), 6);
                break;
            case 'sp_attack':
                $this->sp_attack = min(max($this->sp_attack + $grow, -6), 6);
                break;
            case 'sp_defense':
                $this->sp_defense = min(max($this->sp_defense + $grow, -6), 6);
                break;
            case 'speed':
                $this->speed = min(max($this->speed + $grow, -6), 6);
                break;
        }
    }

    public function speed(int $value): int
    {
        return $this->calc($value, $this->speed);
    }

    public function attack(int $value, bool $sp, bool $crit): int
    {
        $rank = $sp ? $this->sp_attack : $this->attack;
        return $this->calc($value, $crit && $rank < 0 ? 0 : $rank);
    }

    public function defense(int $value, bool $sp, bool $crit): int
    {
        $rank = $sp ? $this->sp_defense : $this->defense;
        return $this->calc($value, $crit && $rank > 0 ? 0 : $rank);
    }

    public function attackAccuracy(RankState $target): int
    {
        return $this->attack_per - $target->attack_per;
    }

    private function calc(int $stat, int $stage): int
    {
        if ($stage >= 0) {
            return intdiv($stat * (2 + $stage), 2);
        }
        return intdiv($stat * 2, 2 - $stage);
    }
}
<?php
declare(strict_types=1);

namespace Poke26\App\ORM\State;

class UserBattleState
{
    private string $name;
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
}
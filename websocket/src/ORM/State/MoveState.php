<?php
declare(strict_types=1);

namespace Poke26\App\ORM\State;

use Poke26\App\ORM\Entity\Move;

class MoveState
{
    private int $pp;
    public function __construct(
        readonly Move $origin
    ) {
        $this->pp = $origin->pp;
    }

    public function use(): void
    {
        if ($this->pp > 0) {
            $this->pp--;
        }
    }

    public function value(): int
    {
        return $this->pp;
    }

    public function max(): int
    {
        return $this->origin->pp;
    }
}
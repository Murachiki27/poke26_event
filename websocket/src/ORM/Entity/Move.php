<?php
declare(strict_types=1);

namespace Poke26\App\ORM\Entity;

use Poke26\App\Enum\PokeTypeEnum;
use Poke26\App\ORM\Entity\Move\MoveAction;

class Move
{
    public function __construct(
        readonly int $id,
        readonly string $name,
        readonly PokeTypeEnum $type,
        readonly int $accuracy,
        readonly int $pp,
        readonly int $priority,
        readonly MoveAction $action
    ) {
    }

    public static function fromArray(array $data): self
    {
        return new self(
            $data['id'],
            $data['name'],
            PokeTypeEnum::from($data['type']),
            $data['accuracy'],
            $data['pp'],
            $data['priority'],
            MoveAction::fromArray($$data['actions'])
        );
    }
}
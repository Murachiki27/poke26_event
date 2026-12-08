<?php
declare(strict_types=1);

namespace Poke26\App\ORM\Entity;

use Poke26\App\Enum\PokeTypeEnum;

class Move
{
    public function __construct(
        readonly string $name,
        readonly PokeTypeEnum $type,
        readonly int $accuracy,
        readonly int $pp,
        readonly int $priority,
        /** @var MoveAction[] */
        readonly array $actions,
    ) {
    }

    public static function fromArray(array $data): self
    {
        $actions = array_map(fn($action) => MoveAction::fromArray($action), $data['actions']);
        return new self(
            $data['name'],
            PokeTypeEnum::from($data['type']),
            $data['accuracy'],
            $data['pp'],
            $data['priority'],
            $actions
        );
    }
}
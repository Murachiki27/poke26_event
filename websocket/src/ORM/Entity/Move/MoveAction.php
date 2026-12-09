<?php
declare(strict_types=1);

namespace Poke26\App\ORM\Entity\Move;

class MoveAction
{
    public function __construct(
        readonly string $type,
    ) {
    }

    public static function fromArray(array $data): self
    {
        return match ($data["type"]) {
            "damage" => DamageAction::fromArray($data),
            "status" => StatusAction::fromArray($data),
        };
    }
}
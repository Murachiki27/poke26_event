<?php
declare(strict_types=1);

namespace Poke26\App\ORM\Entity;

class MoveAction
{
    public function __construct(
        readonly string $type,
        readonly ?int $power = null,
        readonly ?bool $special = null,
        readonly ?string $function = null,
        readonly ?string $status = null,
        readonly ?int $chance = null
    ) {
    }

    public static function fromArray(array $data): self
    {
        return new self(
            $data['type'],
            $data['power'] ?? null,
            $data['special'] ?? null,
            $data['function'] ?? null,
            $data['status'] ?? null,
            $data['chance'] ?? null
        );
    }
}
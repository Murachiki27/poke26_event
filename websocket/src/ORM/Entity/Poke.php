<?php
declare(strict_types=1);

namespace Poke26\App\ORM\Entity;

use Poke26\App\Enum\PokeTypeEnum;

class Poke
{
    public function __construct(
        readonly int $id,
        readonly string $name,
        /** @var PokeTypeEnum[] */
        readonly array $types,
        readonly int $hp,
        readonly int $attack,
        readonly int $defense,
        readonly int $sp_attack,
        readonly int $sp_defense,
        readonly int $speed,
    ) {
    }

    public static function fromArray(array $data): self
    {
        return new self(
            $data['id'],
            $data['name'],
            array_map(fn($type) => PokeTypeEnum::from($type), $data['types']),
            $data['hp'],
            $data['attack'],
            $data['defense'],
            $data['sp_attack'],
            $data['sp_defense'],
            $data['speed']
        );
    }
}
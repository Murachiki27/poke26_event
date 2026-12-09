<?php
declare(strict_types=1);

namespace Poke26\App\ORM\Entity\Move;

use Poke26\App\Enum\StatusConditionEnum;

class DamageAction extends MoveAction
{
    public function __construct(
        readonly ?int $power = null,
        readonly ?bool $special = null,
        readonly ?string $function = null,
        readonly ?StatusConditionEnum $when_status = null,
        readonly ?StatusConditionEnum $with_status = null,
        readonly ?int $with_chance = null,

    ) {
        parent::__construct("damage");
    }

    public static function fromArray(array $data): self
    {
        $when = $data["when"] ?? [];
        $with = $data["with"] ?? [];
        return new self(
            $data['power'] ?? null,
            $data['special'] ?? null,
            $data['function'] ?? null,
            StatusConditionEnum::tryFrom($when['status'] ?? ''),
            StatusConditionEnum::tryFrom($with['status'] ?? ''),
            $with['chance'] ?? null
        );
    }
}
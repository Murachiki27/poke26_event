<?php
declare(strict_types=1);

namespace Poke26\App\System;

use Poke26\App\Enum\ActionType;

class ActionEntry
{
    public function __construct(
        readonly ActionType $type,
        readonly int $index,
    ) {
    }

    public static function fromArray(array $data): ActionEntry
    {
        return new self(
            ActionType::from($data["action"]),
            $data["index"],
        );
    }
}
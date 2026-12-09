<?php
declare(strict_types=1);

namespace Poke26\App\ORM\Entity\Move;

class StatusAction extends MoveAction
{
    public function __construct(
        readonly string $status
    ) {
        parent::__construct("status");
    }

    public static function fromArray(array $data): self
    {
        return new self(
            $data['status']
        );
    }
}
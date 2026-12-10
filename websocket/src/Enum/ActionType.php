<?php
declare(strict_types=1);

namespace Poke26\App\Enum;

enum ActionType: string
{
    case MOVE = 'move';
    case SWITCH = 'switch';
    case ESCAPE = 'escape';
}
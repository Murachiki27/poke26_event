<?php
declare(strict_types=1);

namespace Poke26\App\Enum;

enum BattleStateEnum: int
{
    case INIT = -1;
    case ACCEPTING = 0;

    case PROCESSING = 10;
    case PROCESS_1 = 11;
    case PROCESS_2 = 12;

    case POST_PROCESS = 20;

    case NEXT_ACCEPTING = 30;

    case NEXT_PRE_PROCESS = 31;


    case WAITING = 99;
}
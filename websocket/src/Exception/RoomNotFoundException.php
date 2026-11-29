<?php
declare(strict_types=1);

namespace Poke26\App\Exception;

use Exception;
use Poke26\App\Const\ErrorCodeConst;

class RoomNotFoundException extends AppException
{
    public function __construct(
        string $message = ErrorCodeConst::ROOM_NOT_FOUND_MSG,
        int $code = ErrorCodeConst::ROOM_NOT_FOUND_CODE,
        ?Exception $previous = null,
    ) {
        parent::__construct($message, $code, $previous, true);
    }
}
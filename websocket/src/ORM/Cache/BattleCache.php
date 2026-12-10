<?php
declare(strict_types=1);

namespace Poke26\App\ORM\Cache;

use Poke26\App\ORM\State\UserBattleState;
use Poke26\App\System\BattleProcessor;

final class BattleCache extends BaseCache
{
    public function insert(string $room_code, UserBattleState $u1, UserBattleState $u2): BattleProcessor
    {
        $state = new BattleProcessor($u1, $u2);
        $this->cache->set(self::key($room_code), $state);
        return $state;
    }

    public function fetch(string $room_code): ?BattleProcessor
    {
        $cache = $this->cache->get(self::key($room_code));
        if ($cache === null) {
            return null;
        }
        return $cache;
    }

    public function delete(string $room_code): void
    {
        $this->cache->delete(self::key($room_code));
    }

    public function has(string $room_code): bool
    {
        return $this->cache->has(self::key($room_code));
    }

    private static function key(string $room_code): string
    {
        return 'bs_' . $room_code;
    }

    protected function type(): string
    {
        return 'bs_';
    }
}
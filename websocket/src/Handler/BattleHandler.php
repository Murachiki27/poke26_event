<?php
declare(strict_types= 1);

namespace Poke26\App\Handler;

use Poke26\App\Enum\ActionType;
use Poke26\App\Enum\PlayerSideEnum;
use Poke26\App\Lib\Db\Db;
use Poke26\App\Lib\MemoryCache;
use Poke26\App\ORM\Cache\BattleCache;
use Poke26\App\ORM\Repository\JsonRepository;
use Poke26\App\ORM\State\PokeState;
use Poke26\App\ORM\State\UserBattleState;
use Poke26\App\System\ActionEntry;
use Workerman\Connection\TcpConnection;

final class BattleHandler
{
    public static function on(TcpConnection $connection, MemoryCache $cache, Db $db, string $type, array $data): void
    {
        match ($type) {
            "start" => self::onStart($connection, $cache),
            "action" => self::onAction($connection, $cache, $data),
            "done" => self::onDone($connection, $cache),
        };
    }

    private static function onStart(TcpConnection $connection, MemoryCache $cache): void
    {
        $battle_cache = new BattleCache($cache);
        $json_repo = new JsonRepository();

        $pokes = $json_repo->pokes();
        $moves = $json_repo->moves();

        $up1 = [
            new PokeState($pokes[25], "ぴかちゅう", 50, [
                $moves[1], $moves[2], $moves[9],
            ]),
            new PokeState($pokes[146], "ふぁいやー", 50, [
                $moves[10], $moves[5],
            ]),
        ];

        $up2 = [
            new PokeState($pokes[94], "げんがー", 50, [
                $moves[3], $moves[7], $moves[8],
            ]),
            new PokeState($pokes[130], "ぎゃらどす", 50, [
                $moves[5], $moves[6],
            ]),
        ];

        $bsys = $battle_cache->insert("xxx", new UserBattleState("ぷれいやー", $up1), new UserBattleState("ろけっどだん", $up2));

        $result = $bsys->process();

        $connection->send(json_encode($result));
    }

    private static function onAction(TcpConnection $connection, MemoryCache $cache, array $data): void
    {
        $battle_cache = new BattleCache($cache);
        $bsys = $battle_cache->fetch("xxx");
        $bsys->set(PlayerSideEnum::P1, ActionEntry::fromArray($data));

        $cnt = $bsys->state2->poke()->moveCount() - 1;
        $bsys->set(PlayerSideEnum::P2, ActionEntry::fromArray(["action" => "move", "index" => rand(0, $cnt)]));

        $result = $bsys->process();

        $do_process = false;
        foreach ($result as $row) {
            if ($row['type'] === "need_change") {
                $do_process = count($row["users"]) === 1;
                foreach ($row['users'] as $user) {
                    if ($user['ctrl_id'] === PlayerSideEnum::P2->value) {
                        $cnt = $bsys->state2->pokeCount() - 1;
                        for ($i = 0; $i < $cnt; $i++) {
                            if ($bsys->state2->pokes($i)->isActive()) {
                                $bsys->set(PlayerSideEnum::P2, ActionEntry::fromArray(["action" => "switch", "index" => $i]));
                                break;
                            }
                        }
                    } else {
                        $do_process = false;
                    }
                }
            }
        }

        if ($do_process) {
            $result2 = $bsys->process();
            $result = array_merge($result, $result2);
        }

        $connection->send(json_encode($result));
    }

    private static function onDone(TcpConnection $connection, MemoryCache $cache): void
    {
        $battle_cache = new BattleCache($cache);
        $bsys = $battle_cache->fetch("xxx");

        $bsys->done(PlayerSideEnum::P1);
        $bsys->done(PlayerSideEnum::P2);

        echo "[done]state: " . $bsys->getState() . PHP_EOL;
        echo "[done]dones: " . $bsys->getDones() . PHP_EOL;

        $result = $bsys->process();
        $connection->send(json_encode($result));
    }
}
<?php
declare(strict_types=1);

namespace Poke26\App\ORM\Repository;

use Poke26\App\ORM\Entity\Move;
use Poke26\App\ORM\Entity\Poke;

final readonly class JsonRepository
{
    private array $pokes;
    private array $moves;

    public function __construct()
    {
        $this->pokes = self::load('pokes.json', fn ($value) => Poke::fromArray($value));
        $this->moves = self::load('moves.json', fn ($value) => Move::fromArray($value));
    }

    private static function load(string $path, callable $func): array
    {
        $map = json_decode(file_get_contents(DATA_PATH . '/' . $path), true);
        $ret = [];
        foreach ($map as $value) {
            $key = $value['id'];
            $ret[$key] = $func($value);
        }
        return $ret;
    }

    /**
     * @return Poke[]
     */
    public function pokes(): array
    {
        return $this->pokes;
    }

    /**
     * @return Move[]
     */
    public function moves(): array
    {
        return $this->moves;
    }
}
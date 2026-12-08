<?php
declare(strict_types=1);

namespace Poke26\App\Enum;

enum PokeTypeEnum: string
{
    case NORMAL = "normal";
    case GRASS = "grass";
    case FIRE = "fire";
    case WATER = "water";
    case ELECTRIC = "electric";
    case BUG = "bug";
    case FLYING = "flying";
    case ROCK = "rock";
    case POISON = "poison";
    case GROUND = "ground";
    case ICE = "ice";
    case FIGHTING = "fighting";
    case PSYCHIC = "psychic";
    case GHOST = "ghost";
    case DRAGON = "dragon";

    public function attackMul(self $type): float
    {
        return match ($this) {
            self::NORMAL => match ($type) {
                self::ROCK => 0.5,
                self::GHOST => 0,
                default => 1,
            },
            self::GRASS => match ($type) {
                self::GRASS, self::FIRE, self::BUG, self::FLYING, self::POISON, self::DRAGON => 0.5,
                self::WATER, self::ROCK, self::GROUND => 2,
                default => 1,
            },
            self::FIRE => match ($type) {
                self::FIRE, self::WATER, self::ROCK, self::DRAGON => 0.5,
                self::GRASS, self::BUG, self::ICE => 2,
                default => 1,
            },
            self::WATER => match ($type) {
                self::GRASS, self::WATER, self::DRAGON => 0.5,
                self::FIRE, self::ROCK, self::GROUND => 2,
                default => 1,
            },
            self::ELECTRIC => match ($type) {
                self::GROUND => 0,
                self::GRASS, self::ELECTRIC, self::DRAGON => 0.5,
                self::WATER, self::FLYING => 2,
                default => 1,
            },
            self::BUG => match ($type) {
                self::FIRE, self::FLYING, self::POISON, self::FIGHTING, self::GHOST => 0.5,
                self::GRASS, self::PSYCHIC => 2,
                default => 1,
            },
            self::FLYING => match ($type) {
                self::ELECTRIC, self::ROCK => 0.5,
                self::GRASS, self::BUG, self::FIGHTING => 2,
                default => 1,
            },
            self::ROCK => match ($type) {
                self::GROUND, self::FIGHTING => 0.5,
                self::FIRE, self::BUG, self::FLYING, self::ICE => 2,
                default => 1,
            },
            self::POISON => match ($type) {
                self::ROCK, self::POISON, self::GROUND, self::GHOST => 0.5,
                self::GRASS => 2,
                default => 1,
            },
            self::GROUND => match ($type) {
                self::FLYING => 0,
                self::GRASS, self::BUG => 0.5,
                self::FIRE, self::ELECTRIC, self::ROCK, self::POISON => 2,
                default => 1,
            },
            self::ICE => match ($type) {
                self::FIRE, self::WATER, self::GROUND => 0.5,
                self::GRASS, self::FLYING, self::ICE => 2,
                default => 1,
            },
            self::FIGHTING => match ($type) {
                self::GHOST => 0,
                self::BUG, self::FLYING, self::POISON, self::PSYCHIC => 0.5,
                self::NORMAL, self::ROCK, self::ICE => 2,
                default => 1,
            },
            self::PSYCHIC => match ($type) {
                self::PSYCHIC => 0.5,
                self::POISON, self::FIGHTING => 2,
                default => 1,
            },
            self::GHOST => match ($type) {
                self::NORMAL => 0,
                self::PSYCHIC, self::GHOST => 2,
                default => 1,
            },
            self::DRAGON => match ($type) {
                self::DRAGON => 2,
                default => 1,
            },
            default => 1,
        };
    }

    public function attackMuls(array $types): float
    {
        $mul = 1.0;
        foreach ($types as $type) {
            $mul *= $this->attackMul($type);
        }
        return $mul;
    }
}

export type PokeFlag = 'alive' | 'fainted' | 'statusless';
export type PokeStatusType = 'none' | 'paralysis' | 'poison' | 'burn' | 'freeze' | 'sleep';
export type PokeType = 'normal' | 'grass' | 'fire' | 'water' | 'electric' | 'bug' | 'flying' | 'rock' | 'poison' | 'ground' | 'ice' | 'fighting' | 'psychic' | 'ghost' | 'dragon';
export type DamageEffectiveType = "normal" | "super" | "not_very";

export type PokeBattleData = {
    id: number;
    poke_id: number;
    level: number;
    name: string;

    hp_dv: number;
    atk_dv: number;
    def_dv: number;
    spa_dv: number;
    spd_dv: number;
    spe_dv: number;

    move_ids: number[];
};

export type PokeDeterminantValue = {
    hp: number;
    attack: number;
    defense: number;
    sp_attack: number;
    sp_defense: number;
    speed: number;
};
export type PokeStatKeyType = keyof PokeDeterminantValue;



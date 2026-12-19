
export type PokeFlag = 'alive' | 'fainted' | 'statusless';
export type PokeStatus = 'none' | 'paralysis' | 'poison' | 'burn' | 'freeze' | 'sleep';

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

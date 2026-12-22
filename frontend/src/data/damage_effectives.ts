import type { PokeType } from "../sys/battle/entity";


export type DamageEffectiveMap = {
    [key in PokeType]?: {
        [def in PokeType]?: number;
    };
};

import type { NpcData } from "../sys/battle/client/battleclient";
import { getBattleAi } from "./battle_npc_ais";
import { getMove } from "./moves";
import { getPokeStat } from "./pokes";

export type BattleNpcType = "leaf"

export function getBattleNpcData(type: BattleNpcType): NpcData {
    switch (type) {
        case "leaf":
            return {
                name: "リーフ",
                sprite: "girl",
                ai: getBattleAi("leaf"),
                pokes: [
                    {
                        base: getPokeStat(94),
                        dv: {
                            hp: 10,
                            attack: 9,
                            defense: 2,
                            sp_attack: 13,
                            sp_defense: 8,
                            speed: 5
                        },
                        level: 50,
                        moves: [
                            getMove(63),
                            getMove(95),
                            getMove(101),
                            getMove(138),
                        ]
                    }
                ]
            };
    }
};



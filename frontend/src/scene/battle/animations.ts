// import af, { type BattleParams } from "../../graphics/animation_process";

import af from "./animatefuncs";
import effects from "./animation/effects";
import type { ProcessFactory } from "../../graphics/animator";
import { PALETTE_DARK, PALETTE_DEFAULT } from "../../graphics/palette";
import { getUserName } from "../../sys/userdata";
import type { PokeDataResponse } from "../../sys/battle/events";
import type { ProcessType } from "../../sys/process/common";
import { scaledSprite, sprite } from "../../data/sprite";
import { getSpriteSheet } from "../../data/sheet";
import { getPokeSpriteBackUV, getPokeSpriteFrontUV } from "../../data/poke_sprite";
import type { BattleParams } from "../../graphics/battle/battle";
import type { PokeFlag } from "../../sys/battle/entity";

const sheetOp = getSpriteSheet('OP');
const sheetBattleFront = getSpriteSheet('battleFront');
const sheetBattleBack = getSpriteSheet('battleBack');


function makeStartProcesses(params: BattleParams, name1: string, flags1: PokeFlag[], ownPoke: PokeDataResponse, name2: string, flags2: PokeFlag[], enemyPoke: PokeDataResponse): ProcessType[] {
    return [
        {
            type: 'time',
            duration: 72,
            start: () => {
                const spr1 = scaledSprite()
                params.player.sprite.setSprite();
                params.player.status.name = name1;
                params.player.status.flags = flags1;
                params.player.status.spriteId = "0";
                params.player.status.name = name2;
                params.trainer.status.flags = flags2;
                params.trainer.status.spriteId = "0";
                params.trainer.sprite.coordMode = 'sprite';
                params.trainer.sprite.coordMode = 'sprite';
                params.player.sprite.x = 152;
                params.player.sprite.y = 40;
                params.trainer.sprite.x = -48;
                params.trainer.sprite.y = 0;
            },
            update: () => {
                params.player.sprite.x -= 2
                params.trainer.sprite.x += 2;
            },
            finish: () => {
                params.player.sprite.coordMode = 'tile';
                params.trainer.sprite.coordMode = 'tile';
                params.player.sprite.x = 1;
                params.player.sprite.y = 5;
                params.trainer.sprite.x = 12;
                params.trainer.sprite.y = 0;
            }
        },
        // af.howl(getSnd("pikirn")),
        af.wait(20),
        af.once(() => {
            params.player.showStatus = true;
            params.trainer.showStatus = true;
        }),
        af.message("prompt", params.trainer.status.name + "が", "しょうぶを しかけてきた!"),
        af.once(() => {
            params.player.showStatus = false;
            params.trainer.showStatus = false;
        }),
        af.tileMove(params.trainer.sprite, 1, 0, 8, 2),
        ...makeSummonEnemy(params, enemyPoke),
        af.wait(40),
        af.tileMove(params.player.sprite, -1, 0, 9, 2),
        ...makeSummonOwn(params, ownPoke),
    ];
}

function makeChangeOwnProcesses(params: BattleParams, ownPoke: PokeDataResponse): ProcessType[] {
    return [
        af.message("prompt", params.player.status.name + "は ", params.ownPoke.status.name + "をひっこめた"),
        af.scaler(params.ownPoke.sprite),
        af.once(() => {
            params.ownPoke.showStatus = false;
        }),
        ...makeSummonOwn(params, ownPoke),
    ];
}

function makeChangeEnemyProcesses(params: BattleParams, enemyPoke: PokeDataResponse): ProcessType[] {
    return [
        af.message("prompt", params.trainer.status.name + "は ", params.enemyPoke.status.name + "をひっこめた"),
        af.tileMove(params.enemyPoke.sprite, 1, 0, 8, 2),
        af.once(() => {
            params.enemyPoke.showStatus = false;
        }),
        ...makeSummonEnemy(params, enemyPoke),
    ];
}

function makeSummonOwn(params: BattleParams, poke: PokeDataResponse): ProcessType[] {
    return [
        af.message("done", "ゆけ! " + poke.name + "!"),
        af.once(() => {
            const offset = getPokeSpriteBackUV(poke.poke_id);
            const spr = scaledSprite(sheetBattleBack.value, offset.u, offset.v, offset.w, offset.h, 2);
            params.ownPoke.status = {
                name: poke.name,
                level: poke.level,
                hp: poke.hp,
                max_hp: poke.max_hp,
                status: poke.status
            };
            params.ownPoke.sprite.setSprite(spr);
            params.ownPoke.showStatus = true;
        }),
        effects.poof(40, 88),
        af.scaler(params.ownPoke.sprite),
        // af.howl(getSnd("nakigoe")),
    ];
}

function makeSummonEnemy(params: BattleParams, poke: PokeDataResponse): ProcessType[] {
    return [
        af.message("done", params.trainer.status.name + "は", poke.name + "を くりだした!"),
        af.once(() => {
            const offset = getPokeSpriteFrontUV(poke.poke_id);
            const spr = sprite(sheetBattleFront.value, offset.u, offset.v, offset.w, offset.h);
            params.enemyPoke.status = {
                name: poke.name,
                level: poke.level,
                hp: poke.hp,
                max_hp: poke.max_hp,
                status: poke.status
            };
            params.enemyPoke.sprite.setSprite(spr);
            params.enemyPoke.showStatus = true;
        }),
        af.scaler(params.enemyPoke.sprite),
        // af.howl(getSnd("nakigoe")),
    ];
}

export default {
    ...af,
    makeStartProcesses,
    makeChangeOwnProcesses,
    makeChangeEnemyProcesses,
    makeSummonOwn,
    makeSummonEnemy,
};


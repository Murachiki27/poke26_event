// import af, { type BattleParams } from "../../graphics/animation_process";

import af from "./animatefuncs";
import effects from "./animation/effects";
import type { ProcessFactory } from "../../graphics/animator";
import { PALETTE_DARK, PALETTE_DEFAULT, setTilePalette } from "../../graphics/palette";
import { getUserName } from "../../sys/userdata";
import type { PokeDataResponse } from "../../sys/battle/events";
import type { ProcessType } from "../../sys/process/common";
import { scaledSprite, sprite } from "../../data/sprite";
import { getSpriteSheet } from "../../data/sheet";
import { getPokeSpriteBackUV, getPokeSpriteFrontUV } from "../../data/poke_sprite";
import type { BattleParams } from "../../graphics/battle/battle";
import type { PokeFlag } from "../../sys/battle/entity";
import { tileToPixel } from "../../graphics/screen";
import { wait } from "../scene";
import { getSfx, getSfxCry } from "../../audio/audio";
import type { AudioCryType } from "../../data/audios";
import { drawTextUI, drawWindowUI } from "../../graphics/ui";
import { setMsgPos, setMsgVisible } from "../../sys/msg";

const sheetOp = getSpriteSheet('OP');
const sheetCharaGraphics = getSpriteSheet('charaGraphics');
const sheetBattleFront = getSpriteSheet('battleFront');
const sheetBattleBack = getSpriteSheet('battleBack');


function makeStartProcesses(
    params: BattleParams, spriteType1: string, flags1: PokeFlag[], ownPoke: PokeDataResponse, title: string | undefined, spriteType2: string, flags2: PokeFlag[], enemyPoke: PokeDataResponse
): ProcessType[] {

    const sprMap = (type: string, isBack: boolean): { u: number, v: number, w: number, h: number } => {
        let id = 0;
        switch (type) {
            case "boy":
                id = 0;
                break;
            case "girl":
                id = 1;
                break;
            case "ork":
                id = 2;
                break;
        }
        return isBack ? {
            u: tileToPixel(id * 4), v: tileToPixel(0), w: tileToPixel(4), h: tileToPixel(4)
        } : {
            u: tileToPixel(id * 7), v: tileToPixel(4), w: tileToPixel(7), h: tileToPixel(7)
        };
    };
    return [
        {
            type: "time",
            duration: 180,
            render: (screen) => {
                drawWindowUI(screen, 5, 14, 10, 9);
                drawTextUI(screen, params.player.status.name, 8, 16);
                drawTextUI(screen, "VS", 9, 18);
                drawTextUI(screen, params.trainer.status.name, 8, 20);
            }
        },
        {
            type: "once",
            execute: () => {
                setMsgPos(1, 14);
                setMsgVisible(true);
            }
        },
        {
            type: "time",
            duration: 1,
            start: () => setTilePalette([3, 3, 3, 3]),
            finish: () => setTilePalette([0, 1, 2, 3]),
        },
        af.wait(3 + 1),
        {
            type: 'time',
            duration: 72,
            start: () => {
                const uv1 = sprMap(spriteType1, true);
                const uv2 = sprMap(spriteType2, false);
                const spr1 = scaledSprite(sheetCharaGraphics.value, uv1.u, uv1.v, uv1.w, uv1.h, 2);
                const spr2 = sprite(sheetCharaGraphics.value, uv2.u, uv2.v, uv2.w, uv2.h);
                params.player.sprite.setSprite(spr1);
                params.player.status.flags = flags1;
                params.player.status.spriteId = "0";
                params.trainer.sprite.setSprite(spr2);
                params.trainer.status.flags = flags2;
                params.trainer.status.spriteId = "0";
                params.player.sprite.coordMode = 'sprite';
                params.trainer.sprite.coordMode = 'sprite';
                params.player.sprite.x = 152;
                params.player.sprite.y = 32;
                params.trainer.sprite.x = -48;
                params.trainer.sprite.y = 0;
                setTilePalette([0, 2, 3, 3]);
            },
            update: () => {
                params.player.sprite.x -= 2
                params.trainer.sprite.x += 2;
            },
            finish: () => {
                params.player.sprite.coordMode = 'tile';
                params.trainer.sprite.coordMode = 'tile';
                params.player.sprite.x = 1;
                params.player.sprite.y = 4;
                params.trainer.sprite.x = 12;
                params.trainer.sprite.y = 0;
                setTilePalette([0, 1, 2, 3]);
            }
        },
        af.wait(3),
        af.howl(getSfx("trainer_appeared")),
        // af.howl(getSnd("pikirn")),
        af.wait(20),
        af.once(() => {
            params.player.showStatus = true;
            params.trainer.showStatus = true;
        }),
        af.message("prompt", (title !== undefined ? title + "の " : "") + params.trainer.status.name + "が", "しょうぶを しかけてきた!"),
        af.once(() => {
            params.player.showStatus = false;
            params.trainer.showStatus = false;
        }),
        af.msgClear(),
        af.wait(3 + 3),
        af.tileMove(params.trainer.sprite, 1, 0, 8, 2),
        ...makeSummonEnemy(params, enemyPoke),
        af.wait(40),
        af.tileMove(params.player.sprite, -1, 0, 9, 2),
        ...makeSummonOwn(params, ownPoke),
        af.wait(3),
        af.msgClear(),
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
            params.ownPoke.sprite.visible = false;
            params.ownPoke.sprite.x = 1;
            params.ownPoke.sprite.y = 5;
            params.ownPoke.sprite.setSprite(spr);
        }),
        af.wait(3),
        effects.poof(40, 88),
        af.scaler(params.ownPoke.sprite),
        af.howl(getSfxCry(poke.poke_id as AudioCryType)),
        af.once(() => params.ownPoke.showStatus = true),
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
            params.enemyPoke.sprite.visible = false;
            params.enemyPoke.sprite.x = 12;
            params.enemyPoke.sprite.y = 0;
            params.enemyPoke.sprite.setSprite(spr);
        }),
        af.scaler(params.enemyPoke.sprite),
        af.howl(getSfxCry(poke.poke_id as AudioCryType)),
        af.once(() => params.enemyPoke.showStatus = true),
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


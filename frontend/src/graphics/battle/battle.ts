import { EMPTY_SPRITE, type SpriteBuffer } from "../../data/sprite";
import type { PokeFlag, PokeStatusType } from "../../sys/battle/entity";
import type { Screen } from "../screen";

export type PokeDrawData = {
    name: string;
    level: number;
    hp: number;
    max_hp: number;
    status: PokeStatusType;
};

export type UserDrawData = {
    name: string;
    spriteId: string;
    flags: PokeFlag[];
};

export type BattleParams = {
    player: SpriteWithStatus<UserDrawData>;
    trainer: SpriteWithStatus<UserDrawData>;
    ownPoke: SpriteWithStatus<PokeDrawData>;
    enemyPoke: SpriteWithStatus<PokeDrawData>;
};

export class SpriteWithStatus<T> {
    sprite: BattleSprite;
    status: T;
    showStatus: boolean;

    constructor(
        status: T
    ) {
        this.sprite = new BattleSprite(0, 0);
        this.status = status;
        this.showStatus = false;
    }
};

type ScaleState = 0 | 1 | 2 | 3;
type CoordMode = 'tile' | 'sprite';

export class BattleSprite {
    private sprite: SpriteBuffer;
    x: number;
    y: number;
    scale: ScaleState;
    visible: boolean;
    coordMode: CoordMode;

    constructor(x: number, y: number) {
        this.sprite = EMPTY_SPRITE;
        this.x = x;
        this.y = y;
        this.scale = 0;
        this.visible = true;
        this.coordMode = 'tile';
    }

    setSprite(sprite: SpriteBuffer): void {
        this.sprite = sprite;
    }

    render(screen: Screen): void {
        if (!this.visible) {
            return;
        }

        switch (this.scale) {
            case 1:
                screen.blitTileBuf(this.sprite, this.x + 3, this.y + 6, 4, 1, 1, 1);
                break;
            case 2:
                screen.blitTileBufMatrixPick(this.sprite, this.x + 2, this.y + 4, [0, 3, 6]);
                break;
            case 3:
                screen.blitTileBufMatrixPick(this.sprite, this.x + 1, this.y + 2, [0, 1, 3, 5, 6]);
                break;
            default:
                if (this.coordMode === 'sprite') {
                    screen.blitTileBufSpriteCoords(this.sprite, this.x, this.y, 0, 0, this.sprite.tileWidth, this.sprite.tileHeight, 0);
                } else {
                    screen.blitTileBuf(this.sprite, this.x, this.y);
                }
                break;
        }
    }
}


import type { PokeSprite } from "../../graphics/battle/animation";


export class PokeState {

    private _sprite: PokeSprite;

    constructor(sprite: PokeSprite) {
        this._sprite = sprite;
    }

    get sprite() {
        return this._sprite;
    }
}

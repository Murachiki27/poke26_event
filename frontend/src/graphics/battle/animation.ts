import type { PokeState } from "../../scene/battle/state";
import { renderEffect, type EffectType } from "./effect";
import type { Screen } from "../screen";


export class PokeSprite {
    private _tx: number;
    private _ty: number;

    constructor(tx: number, ty: number) {
        this._tx = tx;
        this._ty = ty;
    }

    get x() {
        return this._tx;
    }

    get y() {
        return this._ty;
    }
}

type Pos = {
    x: number;
    y: number;
};


abstract class Process {
    private ticks: number;
    protected maxTicks: number;

    constructor(maxTicks: number) {
        this.maxTicks = maxTicks;
        this.ticks = 0;
    }

    render(screen: Screen, attacker: PokeState, target: PokeState, isEnemyAttack: boolean): void {
        this.onRender(screen, attacker, target, isEnemyAttack, this.ticks);
    }

    abstract onRender(screen: Screen, attacker: PokeState, target: PokeState, isEnemyAttack: boolean, ticks: number): void;

    update(): void {
        this.ticks++;
    }

    isDone(): boolean {
        return this.ticks >= this.maxTicks;
    }
}

class FixSprite extends Process {
    private effectType: EffectType;
    private ownPos: Pos;
    private enemyPos: Pos;

    constructor(maxTicks: number, effectType: EffectType, ownPos: Pos, enemyPos: Pos) {
        super(maxTicks);
        this.effectType = effectType;
        this.ownPos = ownPos;
        this.enemyPos = enemyPos;
    }

    onRender(screen: Screen, attacker: PokeState, target: PokeState, isEnemyAttack: boolean, ticks: number): void {
        if (ticks < this.maxTicks) {
            const pos = isEnemyAttack ? this.enemyPos : this.ownPos;
            renderEffect(screen, this.effectType, pos.x, pos.y);
        }
    }
}


let frame = 0;
let centerX = 0, centerY = 0;
let currentAnimation: Animation | null = null;

export function resetAnimation(): void {
    frame = 0;
}

export function setAnimation(type: AnimationType, x: number, y: number): void {
    frame = 0;
    currentAnimation = animations[type];
    centerX = x;
    centerY = y;
}

export function renderAnimation(screen: Screen): void {
    if (currentAnimation !== null && frame < currentAnimation.maxFrame) {
        // currentAnimation.frames[frame](screen, centerX, centerY);
        currentAnimation.render(screen, frame, centerX, centerY);
    }
}

export function updateAnimation(): void {
    if (currentAnimation !== null) {
        if (frame < currentAnimation.maxFrame) {
            frame++;
        }
    }
}


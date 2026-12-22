import type { MoveData } from "../../../data/moves";
import type { PokeData, PokeStatData } from "../../../data/pokes";
import type { PokeDeterminantValue, PokeStatKeyType, PokeStatusType, PokeType } from "../entity";


export class MoveState {
    readonly base: MoveData;
    private pp: number;

    constructor(base: MoveData) {
        this.base = base;
        this.pp = base.pp;
    }

    use(): void {
        if (this.pp > 0) {
            this.pp -= 1;
        }
    }
}

export class PokeState {
    readonly base: PokeStatData;
    readonly dv: PokeDeterminantValue;
    readonly name: string;
    readonly level: number;
    private moves: MoveState[];

    readonly maxHp: number;
    private _hp: number;

    private sleepCount: number;
    private _status: PokeStatusType;
    private active: boolean;


    constructor(data: PokeData) {
        this.base = data.base;
        this.dv = data.dv;
        this.name = data.name;
        this.level = data.level;
        this.moves = data.moves.map(move => new MoveState(move));

        this.maxHp = this.stat(data.base.hp, data.dv.hp, true);
        this._hp = this.maxHp;
        this.sleepCount = 0;
        this._status = "none";
        this.active = true;
    }

    move(index: number) {
        return this.moves[index];
    }

    parameter(key: PokeStatKeyType): number {
        return this.stat(this.base[key], this.dv[key], key === 'hp');
    }

    types(): PokeType[] {
        return this.base.types;
    }

    get hp(): number {
        return this._hp;
    }

    get status(): PokeStatusType {
        return this._status;
    }

    isActive(): boolean {
        return this.active;
    }

    private stat(base: number, dv: number, isHp: boolean = false): number {
        const value = Math.trunc((2 * base + dv) * this.level / 100);
        return isHp ? value + this.level + 10 : value + 5;
    }

    damage(dmg: number): void {
        this._hp -= dmg;
        if (this._hp < 0) {
            this._hp = 0;
        }
        if (this._hp === 0) {
            this.active = false;
        }
    }

    heal(value: number): void {
        this._hp += value;
        if (this._hp > this.maxHp) {
            this._hp = this.maxHp;
        }
    }

    applyStatus(status: PokeStatusType): void {
        this._status = status;
        if (status === "sleep") {
            this.sleepCount = Math.floor(Math.random() * 3) + 1;
        }
    }
}


export type RankKeyType = 'attack' | 'defense' | 'sp_attack' | 'sp_defense' | 'speed' | 'critical' | 'attack_per' | 'defense_per';
export class RankState {
    private attack: number = 0;
    private defense: number = 0;
    private sp_attack: number = 0;
    private sp_defense: number = 0;
    private speed: number = 0;

    private critical: number = 0;
    private attack_per: number = 0;
    private defense_per: number = 0;

    parameter(key: RankKeyType): number {
        return this[key];
    }
}

export class UserBattleFieldState {
    readonly ctrlId: number;
    readonly name: string;
    readonly pokes: PokeState[];

    private index: number;
    private _rank: RankState;
    private panic: boolean;

    constructor(ctrlId: number, name: string, pokes: PokeState[]) {
        this.ctrlId = ctrlId;
        this.name = name;
        this.pokes = pokes;
        this._rank = new RankState();
        this.index = 0;
        this.panic = false;
    }

    get rank(): RankState {
        return this._rank;
    }

    poke(): PokeState {
        return this.pokes[this.index];
    }

    set(index: number): void {
        this.index = index;
        this._rank = new RankState();
        this.panic = false;
    }
}

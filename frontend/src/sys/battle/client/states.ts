import type { MoveData } from "../../../data/moves";
import type { PokeData, PokeStatData } from "../../../data/pokes";
import type { PokeDeterminantValue, PokeStatKeyType, PokeStatusType, PokeType } from "../entity";
import type { CtrlId } from "../events";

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
    readonly moves: MoveState[];

    readonly maxHp: number;
    private _hp: number;

    private sleepCount: number;
    private _status: PokeStatusType;
    private active: boolean;


    constructor(data: PokeData) {
        this.base = data.base;
        this.dv = data.dv;
        this.name = data.name ?? data.base.name;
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

    isSleeping(): boolean {
        return this.sleepCount > 0;
    }
    
    decSleepCount(): void {
        if (this.sleepCount > 0) {
            this.sleepCount--;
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
    
    apply(key: RankKeyType, value: number): void {
        this[key] += value;
        this[key] = Math.max(-6, Math.min(6, this[key]));
    }
}

export class UserBattleFieldState {
    readonly ctrlId: CtrlId;
    readonly name: string;
    readonly title: string | null;
    readonly sprite: string;
    readonly pokes: PokeState[];

    private index: number;
    private _rank: RankState;
    private panic: boolean;
    private moveRecoil: number;

    constructor(ctrlId: CtrlId, name: string, title: string | null, sprite: string, pokes: PokeState[]) {
        this.ctrlId = ctrlId;
        this.name = name;
        this.title = title;
        this.sprite = sprite;
        this.pokes = pokes;
        this._rank = new RankState();
        this.index = 0;
        this.panic = false;
        this.moveRecoil = 0;
    }

    isPlayer(): boolean {
        return this.ctrlId === 1;
    }

    get rank(): RankState {
        return this._rank;
    }

    poke(): PokeState {
        return this.pokes[this.index];
    }

    pokeCount(): number {
        return this.pokes.length;
    }

    set(index: number): void {
        this.index = index;
        this._rank = new RankState();
        this.panic = false;
    }

    setPokePanic(value: boolean): void {
        this.panic = value;
    }

    isPokePanic(): boolean {
        return this.panic;
    }

    setMoveRecoil(turns: number): void {
        this.moveRecoil = turns;
    }

    decMoveRecoil(): void {
        if (this.moveRecoil > 0) {
            this.moveRecoil--;
        }
    }

    isMoveRecoil(): boolean {
        return this.moveRecoil > 0;
    }

    isLose(): boolean {
        for (const poke of this.pokes) {
            if (poke.isActive()) {
                return false;
            }
        }
        return true;
    }
}
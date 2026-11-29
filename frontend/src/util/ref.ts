
export class DefferedConst<T> {
    private _value: T | null = null;
    constructor() {}

    get value(): T {
        if (this._value === null) {
            throw new Error("Value is not set yet.");
        }
        return this._value;
    }

    set value(val: T) {
        if (this._value !== null) {
            throw new Error("Value is already set.");
        }
        this._value = val;
    }
}

export type Ref<T> = { value: T };
export type RefOr<T> = T | Ref<T>;

export function isRef<T>(val: RefOr<T>): val is Ref<T> {
    return (
        typeof val === "object" && val !== null && 'value' in val
    );
}

export function orRef<T>(value: RefOr<T>): Ref<T> {
    return isRef(value) ? value : asRef(value);
}

export function asRef<T>(value: T): Ref<T> {
    return { value: value };
}


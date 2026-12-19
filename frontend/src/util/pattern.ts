type Narrow<T, K, V> =
    K extends keyof T
    ? Extract<T, Record<K, V>>
    : Extract<T, V>;

class When<T, P, K = undefined, R = never> {
    private matched = false;
    private result!: unknown;

    private item: T;
    private value: P;

    constructor(item: T, value: P) {
        this.item = item;
        this.value = value;
    }

    is<V extends P, U>(
        value: V,
        then: (item: Narrow<T, K, V>) => U
    ): When<T, P, K, R | U> {
        if (!this.matched && this.value === value) {
            this.matched = true;
            this.result = then(this.item as Narrow<T, K, V>);
        }
        return this as When<T, P, K, R | U>;
    }
    else(then?: (item: T) => R): R {
        if (!this.matched) {
            if (!then) {
                throw new Error('No pattern matched');
            }
            this.result = then(this.item);
        }
        return this.result as R;
    }
    exhaustive(): R {
        return this.else();
    }
}

function when<T>(item: T): When<T, T>;
function when<T>(item: T, key: keyof T): When<T, T[keyof T], keyof T>;
function when<T>(item: T, key?: keyof T) {
    if (key !== undefined) {
        return new When<T, T[keyof T], keyof T>(
            item,
            item[key]
        );
    }
    return new When<T, T>(
        item,
        item
    );
}

export {
    when,
}
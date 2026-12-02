import type { Screen } from "./screen";

export type TimedProcess<P> = {
    duration: number;
    start?: () => void;
    update?: (params: P, ticks: number) => void;
    render?: (screen: Screen, params: P, ticks: number) => void;
    finish?: () => void;
};

const composite = Symbol('composite');

type CompositeProcess<P> = {
    [composite]: 'sequence' | 'parallel';
    children: readonly ProcessFactory<P>[];
};

export type Process<P> = TimedProcess<P> | CompositeProcess<P>;
export type ProcessFactory<P> = (params: P) => Process<P>;

export function flat<P>(func: (params: P) => ProcessFactory<P>): ProcessFactory<P> {
    return (params) => (func(params))(params);
}

export function factory<P>(factory: ProcessFactory<P>): ProcessFactory<P> {
    return factory;
}

export function factoryArray<P>(
    factories: ((params: P) => readonly ProcessFactory<P>[]),
): ProcessFactory<P> {
    return params => ({
        [composite]: 'sequence',
        children: [...factories(params)],
    });
}

export function process<P>(process: TimedProcess<P>): ProcessFactory<P> {
    return () => process;
}

export function mergeFactory<P>(factory: (params: P) => readonly ProcessFactory <P>[]): ProcessFactory<P> {
    return (params) => ({ [composite]: 'parallel', children: [...factory(params)] });
}

export function merge<P>(...children: ProcessFactory<P>[]): ProcessFactory<P> {
    return () => ({ [composite]: 'parallel', children: [...children] });
}

export function repeat<P>(count: number, children: readonly ProcessFactory<P>[]): ProcessFactory<P> {
    if (!Number.isSafeInteger(count) || count < 0) {
        throw new RangeError('Repeat count must be a non-negative safe integer');
    }
    const factories = [...children];
    return factoryArray(() => {
        const repeated: ProcessFactory<P>[] = [];
        if (factories.length > 0) {
            for (let i = 0; i < count; i++) {
                for (const factory of factories) {
                    repeated.push(factory);
                }
            }
        }
        return repeated;
    });
}

class Runner<P> {
    private factories: readonly ProcessFactory<P>[] = [];
    private index = 0;
    private current: TimedProcess<P> | null = null;
    private nested: Runner<P>[] | null = null;
    private nestedVisible: boolean[] = [];
    private ticks = 0;
    private visible = false;

    play(factories: readonly ProcessFactory<P>[]): void {
        this.stop();
        this.factories = [...factories];
    }

    stop(): void {
        const current = this.current;
        const nested = this.nested;
        this.current = null;
        this.nested = null;
        this.nestedVisible = [];
        this.factories = [];
        this.index = 0;
        this.ticks = 0;
        this.visible = false;
        if (nested !== null) {
            for (const child of nested) {
                child.stop();
            }
        }
        current?.finish?.();
    }

    isPlaying(): boolean {
        return this.current !== null || this.nested !== null || this.index < this.factories.length;
    }

    // Returns true only if this update consumed a frame.
    update(params: P): boolean {
        this.visible = false;
        while (true) {
            if (this.nested !== null) {
                let consumed = false;
                for (let i = 0; i < this.nested.length; i++) {
                    const advanced = this.nested[i].update(params);
                    this.nestedVisible[i] = advanced;
                    consumed = advanced || consumed;
                }
                if (consumed) {
                    this.visible = true;
                    return true;
                }
                this.nested = null;
                this.nestedVisible = [];
            }

            if (this.current !== null) {
                if (this.ticks < this.current.duration) {
                    this.current.update?.(params, this.ticks);
                    this.ticks++;
                    this.visible = true;
                    return true;
                }
                const finished = this.current;
                this.current = null;
                this.ticks = 0;
                finished.finish?.();
            }

            if (this.index >= this.factories.length) {
                return false;
            }
            const result = this.factories[this.index++](params);
            if (composite in result) {
                const groups = result[composite] === 'sequence'
                    ? [result.children]
                    : result.children.map(child => [child]);
                this.nested = groups.map(group => {
                    const runner = new Runner<P>();
                    runner.play(group);
                    return runner;
                });
                this.nestedVisible = groups.map(() => false);
                continue;
            }
            if (!Number.isInteger(result.duration) || result.duration < 0) {
                throw new RangeError('Process duration must be a non-negative integer');
            }
            this.current = result;
            this.current.start?.();
        }
    }

    render(screen: Screen, params: P): void {
        if (!this.visible) {
            return;
        }
        if (this.nested !== null) {
            for (let i = 0; i < this.nested.length; i++) {
                if (this.nestedVisible[i]) {
                    this.nested[i].render(screen, params);
                }
            }
        } else if (this.current !== null) {
            this.current.render?.(screen, params, this.ticks - 1);
        }
    }
}

export class Animator<P> {
    private runner = new Runner<P>();
    private pause = false;

    play(factories: readonly ProcessFactory<P>[]): void {
        this.runner.play(factories);
    }

    stop(): void {
        this.runner.stop();
    }

    isPlaying(): boolean {
        return this.runner.isPlaying();
    }

    // Call update before render; the final frame completes on the next update.
    update(params: P): void {
        if (this.pause) {
            return;
        }
        this.runner.update(params);
    }

    render(screen: Screen, params: P): void {
        this.runner.render(screen, params);
    }
    
    togglePause(): void {
        this.pause = !this.pause;
    }
}

import type { Screen } from "./screen";

export type Process<P> = {
    duration: number;
    start?: () => void;
    render?: (screen: Screen, params: P, ticks: number) => void;
    update?: (params: P, ticks: number) => void;
    finish?: () => void;
}

export type ProcessFactory<P> = () => Process<P>;

export class Animator<P> {
    private factories: readonly ProcessFactory<P>[] = [];
    private index: number = -1;
    private currentProcess: Process<P> | null = null;
    private ticks: number = 0;

    play(factories: readonly ProcessFactory<P>[]): void {
        this.factories = factories;
        this.ticks = 0;
        this.index = 0;
        this.currentProcess = this.makeProcess();
        this.currentProcess?.start?.();
    }

    reset(): void {
        if (this.currentProcess !== null) {
            this.currentProcess.finish?.();
        }
        this.ticks = 0;
        this.index = 0;
        this.currentProcess = this.makeProcess();
        this.currentProcess?.start?.();
    }

    render(screen: Screen, params: P) {
        if (this.currentProcess !== null) {
            this.currentProcess.render?.(screen, params, Math.max(0, this.ticks - 1));
        }
    }

    update(params: P) {
        while (this.currentProcess !== null) {
            if (this.currentProcess.duration === 0) {
                this.currentProcess.update?.(params, 0);
            } else if (this.ticks < this.currentProcess.duration) {
                this.currentProcess.update?.(params, this.ticks);
                this.ticks++;
                return;
            }
            this.currentProcess.finish?.();
            this.index++;
            this.currentProcess = this.makeProcess();
            this.currentProcess?.start?.();
            this.ticks = 0;
        }
    }

    isPlaying(): boolean {
        return this.currentProcess !== null;
    }

    private makeProcess(): Process<P> | null {
        const factory = this.factories[this.index] ?? null;
        if (factory === null) {
            return null;
        }
        const curr = factory();
        if (!Number.isInteger(curr.duration) || curr.duration < 0) {
            throw new RangeError('Animation duration must be a non-negative integer');
        }
        return curr;
    }
} 

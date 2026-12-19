import type { Screen } from "../../graphics/screen";

export interface Process {
    isComplete(): boolean;

    onStart?(): void;
    onUpdate?(): void;
    onRender?(screen: Screen): void;
    onFinish?(): void;
}

export class Processor {
    private current: Process | null = null;
    private factory: () => Process | null;
    private completeHandler: (() => void) | null = null;

    constructor(factory: () => Process | null) {
        this.factory = factory;
    }

    onComplete(callback: () => void): void {
        this.completeHandler = callback;
    }

    start(): void {
        this.next();
    }

    render(screen: Screen): void {
        if (this.current !== null) {
            this.current.onRender?.(screen);
        }
    }

    update(): boolean {
        while (this.current !== null) {
            if (!this.current.isComplete()) {
                this.current.onUpdate?.();
                break;
            }

            this.current.onFinish?.();
            this.next();
            if (this.current === null && this.completeHandler !== null) {
                this.completeHandler();
            }
        }
        return this.current !== null;
    }

    isProcessing(): boolean {
        return this.current !== null;
    }

    private next(): void {
        const nextProcess = this.factory();
        this.current = nextProcess;
        if (this.current !== null) {
            this.current.onStart?.();
        }
    }
}

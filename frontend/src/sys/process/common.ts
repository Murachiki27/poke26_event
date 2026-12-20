import type { Screen } from "../../graphics/screen";
import { isMsgEnded, resetMsgState, setMsgAction, setMsgLines, type MsgActionType } from "../msg";
import { Processor, type Process } from "./base";

export type ProcessBaseType = {
    start?: () => void;
    finish?: () => void;
};

export type OnceProcessType = ProcessBaseType & {
    type: 'once';
    execute: () => void;
};

export type TimedProcessType = ProcessBaseType & {
    type: 'time';
    duration: number;
    update?: (ticks: number) => void;
    render?: (screen: Screen, ticks: number) => void;
};

export type HowlProcessType = ProcessBaseType & {
    type: 'howl';
    howl: Howl;
    blocking: boolean;
};

export type MessageProcessType = ProcessBaseType & {
    type: 'message';
    messages: string[];
    action: MsgActionType;
};

export type ProcessType = OnceProcessType | TimedProcessType | HowlProcessType | MessageProcessType;

export function createProcessor(processes: ProcessType[]): Processor {
    let index = 0;
    const factory = () => {
        if (index >= processes.length) return null;
        const process = processes[index++];
        return create(process);
    };
    return new Processor(factory);
}

export function create(type: ProcessType): Process | null {
    switch (type.type) {
        case 'once':
            return new OnceProcess(type);
        case 'time':
            return new TimedProcess(type);
        case 'howl':
            return new HowlProcess(type);
        case 'message':
            return new MessageProcess(type);
        default:
            return null;
    }
}

abstract class ProcessBase<T extends ProcessBaseType> implements Process {
    readonly type: T;

    constructor(type: T) {
        this.type = type;
    }

    abstract isComplete(): boolean;

    onStart(): void {
        this.type.start?.();
    }

    onFinish(): void {
        this.type.finish?.();
    }
}

class TimedProcess extends ProcessBase<TimedProcessType> {
    private ticks: number = 0;

    constructor(type: TimedProcessType) {
        super(type);
    }

    onUpdate(): void {
        this.ticks++;
        this.type.update?.(this.ticks);
    }

    onRender(screen: Screen): void {
        this.type.render?.(screen, this.ticks);
    }

    isComplete(): boolean {
        return this.ticks >= this.type.duration;
    }
}

class HowlProcess extends ProcessBase<HowlProcessType> {
    private howl: Howl;
    constructor(type: HowlProcessType) {
        super(type);
        this.howl = type.howl;
    }

    onStart(): void {
        this.howl.play();
    }

    onFinish(): void {
        if (this.type.blocking) {
            this.howl.stop();
        }
    }

    isComplete(): boolean {
        return !this.type.blocking || !this.howl.playing();
    }
}

class OnceProcess extends ProcessBase<OnceProcessType> {
    constructor(type: OnceProcessType) {
        super(type);
    }

    onStart(): void {
        super.onStart();
        this.type.execute();
    }

    isComplete(): boolean {
        return true;
    }
}
class MessageProcess extends ProcessBase<MessageProcessType> {

    onStart(): void {
        setMsgLines(...this.type.messages);
        setMsgAction(this.type.action);
        resetMsgState();
    }

    isComplete(): boolean {
        // return this.msg.isEnd();
        return isMsgEnded();
    }
}

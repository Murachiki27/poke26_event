import type { Screen } from "../graphics/screen";
import { drawTextUI } from "../graphics/ui";

export type MsgActionType = "prompt" | "done";

const MAX_VISIBLE_LINE_COUNT = 2;
const SCROLL_SPEED = 10;
const TEXT_SPEED_FAST = 1;
const TEXT_SPEED_DEFAULT = 3;

let lines: string[] = [];
let maxVisibleLineSize = 0;
let tx: number = 0, ty: number = 0;
let visible = false;
let speedOption = TEXT_SPEED_DEFAULT;

let speed = TEXT_SPEED_DEFAULT;
let ticks = 0;
let lineIndex = 0;
let chIndex = 0;
let scrollLineOffset = 0;
let scrolling = false;
let ended = false;
let action: MsgActionType = "prompt";

export function calcMsgDuration(msgs: string[]): number {
    return msgs.map(s => s.length).reduce((p, c) => p + c * (speedOption + 1), 0);
}

export function setMsgAction(act: MsgActionType): void {
    action = act;
}

export function setMsgVisible(state: boolean): void {
    visible = state;
}

export function setMsgPos(_tx: number, _ty: number): void {
    tx = _tx;
    ty = _ty;
}

export function resetMsgState(): void {
    speed = speedOption;
    ticks = 0;
    lineIndex = 0;
    chIndex = 0;
    scrollLineOffset = 0;
    scrolling = false;
    ended = false;
}

export function clearMsgLines(): void {
    lines = [];
    maxVisibleLineSize = 0;
}

export function setMsgLines(...msgLines: string[]): void {
    lines = msgLines;
    maxVisibleLineSize = Math.min(lines.length, MAX_VISIBLE_LINE_COUNT);
}

export function renderMsg(screen: Screen): void {
    if (!visible) {
        return;
    }
    const size = Math.min(lines.length - scrollLineOffset, maxVisibleLineSize);

    for (let i = 0; i < size; ++i) {
        const j = scrollLineOffset + i;
        const s = lines[j];
        const scy = scrolling && ticks > SCROLL_SPEED / 2 ? 1 : 0;

        if (j === lineIndex) {
            drawTextUI(screen, s.slice(0, chIndex), tx, ty + i * 2 - scy);
        } else if (j < lineIndex) {
            drawTextUI(screen, s, tx, ty + i * 2 - scy);
        }
    }
}

export function updateMsg(): void {
    if (!visible) {
        return;
    }

    if (scrolling) {
        if (ticks < SCROLL_SPEED) {
            ticks++;
        } else {
            ticks = 0;
            scrollLineOffset++;
            scrolling = false;
        }
    }

    if (lineIndex - scrollLineOffset < maxVisibleLineSize) {
        // 表示列の文字が描画完了
        if (chIndex >= lines[lineIndex].length) {
            // 最終列でないなら
            if (lineIndex - scrollLineOffset < maxVisibleLineSize - 1) {
                lineIndex++;
                chIndex = 0;
            } else if (action === "done" && !ended) {
                ended = true;
            }
        }

        // 表示列の文字が描画途中
        if (chIndex < lines[lineIndex].length) {
            if (ticks < speed) {
                ticks++;
            } else {
                ticks = 0;
                chIndex++;
            }
        }
    }
}

function _nextMsg(): void {
    if (lines.length - scrollLineOffset > maxVisibleLineSize) {
        scrolling = true;
    } else {
        ended = true;
    }
}

export function isMsgEnded(): boolean {
    return ended;
}

export function isMsgVisible(): boolean {
    return visible;
}

export function nextMsgOrSpeedFast(): void {
    if (visible && !ended) {
        if (chIndex < lines[lineIndex].length || lineIndex - scrollLineOffset < maxVisibleLineSize - 1) {
            speed = TEXT_SPEED_FAST;
        } else {
            speed = speedOption;
            _nextMsg();
        }
    }
}




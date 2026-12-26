import { playLoopingMusic, stopMusic } from "../audio/audio";
import { audioOptions, type AudioFieldBgmType } from "../data/audios";
import { canStandOn, FIELD_MAPS, getFieldTile, type FieldDirection, type FieldMapId, type FieldMessage, type FieldWarpDestination } from "../data/field_maps";
import { loadMoves } from "../data/moves";
import { getPokeSpriteBackUV, getPokeSpriteFrontUV, loadPokeSpriteUv } from "../data/poke_sprite";
import { loadPokes } from "../data/pokes";
import { getSpriteSheet, loadSheet, loadSheets } from "../data/sheet";
import { Flip, type FlipFlag } from "../graphics/framebuffer";
import { getSpritePalette, getTilePalette, setSpritePalette, setTilePalette, type Palette, type PaletteIndex } from "../graphics/palette";
import { type Screen } from "../graphics/screen";
import { drawSpriteUIRepeat, drawTextUI, drawWindowUI } from "../graphics/ui";
import { clearMsgLines, isMsgEnded, nextMsgOrSpeedFast, resetMsgState, setMsgAction, setMsgLines, setMsgPos, setMsgVisible } from "../sys/msg";
import { startEncounter } from "./battle";
import { registerScene, Scene, setScene } from "./scene";

export const ID = "field";

const CELL_SIZE = 16;
const STEP_FRAMES = 16;
const FADE_STEP_FRAMES = 4;
const FADE_OUT_FRAMES = 3 * FADE_STEP_FRAMES;
const FADE_HOLD_FRAMES = FADE_STEP_FRAMES;
const FADE_TOTAL_FRAMES = FADE_OUT_FRAMES * 2 + FADE_HOLD_FRAMES;
type Direction = FieldDirection;
type FieldPosition = { map: FieldMapId; x: number; y: number; direction: Direction; message?: string };
type WarpTransition = {
    destination: FieldWarpDestination;
    frame: number;
    tilePalette: Palette;
    spritePalette: Palette;
};

let resumePosition: FieldPosition | null = null;

const DIRECTIONS: Record<Direction, { x: number; y: number; sprite: number }> = {
    down: { x: 0, y: 1, sprite: 0 },
    up: { x: 0, y: -1, sprite: 2 },
    left: { x: -1, y: 0, sprite: 4 },
    right: { x: 1, y: 0, sprite: 4 },
};

const KEYS: Record<string, Direction> = {
    KeyA: "left",
    KeyS: "down",
    KeyD: "right",
    KeyW: "up",
};

function darkenPalette(palette: Palette, level: number, sprite: boolean): Palette {
    const colors: readonly PaletteIndex[] = [0, 1, 2, 3];
    const darken = (color: PaletteIndex): PaletteIndex => colors[Math.min(3, color + level)];
    return [
        sprite ? 0 : darken(palette[0]),
        darken(palette[1]),
        darken(palette[2]),
        darken(palette[3]),
    ];
}

export class FieldScene extends Scene {
    private readonly mapSheet = getSpriteSheet("map01");
    private readonly spriteSheet = getSpriteSheet("sprite01");
    private readonly heldDirections: Direction[] = [];

    private active = false;
    private uiReady = false;
    private loadState: "loading" | "ready" | "error" = "loading";
    private map = FIELD_MAPS.map01;
    private x = 10 * CELL_SIZE;
    private y = 6 * CELL_SIZE;
    private direction: Direction = "down";
    private step = 0;
    private stepDistance = 1;
    private encounterLoading = false;
    private actionRequested = false;
    private messagePages: FieldMessage | null = null;
    private messagePage = 0;
    private pendingMessage: string | null = null;
    private playingBgm: AudioFieldBgmType | null = null;
    private warpTransition: WarpTransition | null = null;

    constructor() {
        super();
        if (resumePosition !== null) {
            this.map = FIELD_MAPS[resumePosition.map];
            this.x = resumePosition.x;
            this.y = resumePosition.y;
            this.direction = resumePosition.direction;
            this.pendingMessage = resumePosition.message ?? null;
            resumePosition = null;
        }
    }

    private readonly onKeyDown = (event: KeyboardEvent): void => {
        if (event.code === "Space") {
            event.preventDefault();
            if (!event.repeat) {
                this.actionRequested = true;
            }
            return;
        }
        const direction = KEYS[event.code];
        if (direction === undefined) {
            return;
        }
        event.preventDefault();
        if (!this.heldDirections.includes(direction)) {
            this.heldDirections.push(direction);
        }
    };

    private readonly onKeyUp = (event: KeyboardEvent): void => {
        const direction = KEYS[event.code];
        if (direction === undefined) {
            return;
        }
        event.preventDefault();
        const index = this.heldDirections.indexOf(direction);
        if (index !== -1) {
            this.heldDirections.splice(index, 1);
        }
    };

    private readonly onBlur = (): void => {
        this.heldDirections.length = 0;
        this.actionRequested = false;
    };

    public override onStart(): void {
        this.active = true;
        this.loadState = "loading";
        addEventListener("keydown", this.onKeyDown);
        addEventListener("keyup", this.onKeyUp);
        addEventListener("blur", this.onBlur);
        this.playMapMusic();

        void loadSheet("UI")
            .then(() => {
                if (!this.active) return;
                this.uiReady = true;
                return Promise.all([loadSheet("map01"), loadSheet("sprite01")]);
            })
            .then(() => {
                if (this.active) {
                    this.loadState = "ready";
                    if (this.pendingMessage !== null) {
                        this.showMessage([[this.pendingMessage]]);
                        this.pendingMessage = null;
                    }
                }
            })
            .catch((error: unknown) => {
                console.error("Failed to load field sheets:", error);
                if (this.active) {
                    this.loadState = "error";
                    if (this.uiReady) {
                        this.showMessage([["FIELD ASSET ERROR"]]);
                    }
                }
            });
    }

    public override onEnd(): void {
        this.active = false;
        this.onBlur();
        removeEventListener("keydown", this.onKeyDown);
        removeEventListener("keyup", this.onKeyUp);
        removeEventListener("blur", this.onBlur);
        this.finishWarpTransition();
        this.closeMessage();
        if (this.playingBgm !== null) {
            stopMusic();
            this.playingBgm = null;
        }
    }

    public override update(_screen: Screen, _now: number): void {
        if (this.warpTransition !== null) {
            this.actionRequested = false;
            this.updateWarpTransition();
            return;
        }

        if (this.messagePages !== null) {
            if (this.actionRequested) {
                nextMsgOrSpeedFast();
            }
            this.actionRequested = false;
            if (isMsgEnded()) {
                this.messagePage++;
                if (this.messagePage < this.messagePages.length) {
                    this.showMessagePage(this.messagePages[this.messagePage]);
                } else {
                    this.closeMessage();
                }
            }
            return;
        }

        if (this.loadState !== "ready" || this.encounterLoading) {
            this.actionRequested = false;
            return;
        }

        if (this.step === 0 && this.actionRequested) {
            const facing = DIRECTIONS[this.direction];
            const x = this.x / CELL_SIZE + facing.x;
            const y = this.y / CELL_SIZE + facing.y;
            const npc = this.map.npcs.find(npc => npc.x === x && npc.y === y);
            const target = getFieldTile(this.map, x, y);
            if (npc) {
                this.showMessage(npc.message);
            } else if (target.kind === "sign") {
                this.showMessage(target.message);
            }
            this.actionRequested = false;
            return;
        }
        this.actionRequested = false;

        if (this.step === 0) {
            const direction = this.heldDirections[this.heldDirections.length - 1];
            if (direction === undefined) {
                return;
            }
            this.direction = direction;
            const next = DIRECTIONS[direction];
            const tileX = this.x / CELL_SIZE;
            const tileY = this.y / CELL_SIZE;
            const target = getFieldTile(this.map, tileX + next.x, tileY + next.y);
            if (this.map.npcs.some(npc => npc.x === tileX + next.x && npc.y === tileY + next.y)) {
                return;
            }
            if (target.kind === "ledge" && direction === "down") {
                const landing = getFieldTile(this.map, tileX, tileY + 2);
                if (!canStandOn(landing) || this.map.npcs.some(npc => npc.x === tileX && npc.y === tileY + 2)) return;
                this.stepDistance = 2;
            } else if (canStandOn(target)) {
                this.stepDistance = 1;
            } else {
                return;
            }
            this.step = STEP_FRAMES;
        }

        const moving = DIRECTIONS[this.direction];
        this.x += moving.x * this.stepDistance;
        this.y += moving.y * this.stepDistance;
        this.step--;
        if (this.step === 0) {
            this.arrive();
        }
    }

    private arrive(): void {
        const tile = getFieldTile(this.map, this.x / CELL_SIZE, this.y / CELL_SIZE);
        if (tile.kind === "warp") {
            const destination = tile.destination;
            const map = FIELD_MAPS[destination.map];
            if (!canStandOn(getFieldTile(map, destination.x, destination.y)) ||
                map.npcs.some(npc => npc.x === destination.x && npc.y === destination.y)) {
                throw new Error(`Invalid warp destination: ${destination.map} ${destination.x}, ${destination.y}`);
            }
            if (tile.transition === "fade") {
                this.warpTransition = {
                    destination,
                    frame: 0,
                    tilePalette: getTilePalette(),
                    spritePalette: getSpritePalette(),
                };
            } else {
                this.moveToMap(destination);
            }
        } else if (tile.kind === "encounter" && Math.random() < 0.1) {
            this.beginEncounter();
        }
    }

    private moveToMap(destination: FieldWarpDestination): void {
        this.map = FIELD_MAPS[destination.map];
        this.x = destination.x * CELL_SIZE;
        this.y = destination.y * CELL_SIZE;
        this.playMapMusic();
    }

    private updateWarpTransition(): void {
        const transition = this.warpTransition;
        if (transition === null) return;

        transition.frame++;
        let level: number;
        if (transition.frame <= FADE_OUT_FRAMES) {
            level = Math.ceil(transition.frame / FADE_STEP_FRAMES);
        } else if (transition.frame <= FADE_OUT_FRAMES + FADE_HOLD_FRAMES) {
            level = 3;
        } else {
            level = 3 - Math.ceil((transition.frame - FADE_OUT_FRAMES - FADE_HOLD_FRAMES) / FADE_STEP_FRAMES);
        }
        if (level === 0) {
            setTilePalette(transition.tilePalette);
            setSpritePalette(transition.spritePalette);
        } else {
            setTilePalette(darkenPalette(transition.tilePalette, level, false));
            setSpritePalette(darkenPalette(transition.spritePalette, level, true));
        }

        if (transition.frame === FADE_OUT_FRAMES) {
            try {
                this.moveToMap(transition.destination);
            } catch (error: unknown) {
                this.finishWarpTransition();
                throw error;
            }
        }
        if (transition.frame === FADE_TOTAL_FRAMES) {
            this.finishWarpTransition();
        }
    }

    private finishWarpTransition(): void {
        if (this.warpTransition !== null) {
            setTilePalette(this.warpTransition.tilePalette);
            setSpritePalette(this.warpTransition.spritePalette);
            this.warpTransition = null;
        }
    }

    private beginEncounter(): void {
        this.encounterLoading = true;
        this.onBlur();
        const position: FieldPosition = {
            map: this.map.id, x: this.x, y: this.y, direction: this.direction,
        };
        let startingBattle = false;
        void Promise.all([loadSheets(), loadPokes(), loadMoves(), loadPokeSpriteUv()])
            .then(() => {
                if (!this.active) return;
                getPokeSpriteBackUV(25);
                getPokeSpriteFrontUV(94);
                startingBattle = true;
                startEncounter(() => {
                    resumePosition = position;
                    setScene(ID);
                });
            })
            .catch((error: unknown) => {
                console.error("Failed to start field encounter:", error);
                if (this.active) {
                    this.encounterLoading = false;
                    this.showMessage([["たいせんを はじめられない！"]]);
                } else if (startingBattle) {
                    resumePosition = { ...position, message: "たいせんを はじめられない！" };
                    try {
                        setScene(ID);
                    } catch (restoreError: unknown) {
                        console.error("Failed to restore field scene:", restoreError);
                    }
                }
            });
    }

    private playMapMusic(): void {
        if (this.playingBgm !== this.map.bgm) {
            playLoopingMusic(audioOptions.fieldBgm[this.map.bgm]);
            this.playingBgm = this.map.bgm;
        }
    }

    private showMessage(pages: FieldMessage): void {
        this.messagePages = pages;
        this.messagePage = 0;
        this.showMessagePage(pages[0]);
    }

    private showMessagePage(lines: readonly [string, ...string[]]): void {
        setMsgLines(...lines);
        setMsgAction("prompt");
        setMsgPos(1, 14);
        resetMsgState();
        setMsgVisible(true);
    }

    private closeMessage(): void {
        if (this.messagePages !== null) {
            setMsgVisible(false);
            clearMsgLines();
            this.messagePages = null;
        }
    }

    private renderSprite(screen: Screen, x: number, y: number, u: number, flip: FlipFlag): void {
        const height = this.messagePages !== null ? Math.max(0, Math.min(CELL_SIZE, 12 * 8 - y)) : CELL_SIZE;
        if (height > 0) {
            screen.blitImage(this.spriteSheet.value, x, y, CELL_SIZE, height, u, 0, flip);
        }
    }

    public override render(screen: Screen): void {
        if (this.loadState !== "ready") {
            if (this.messagePages !== null) {
                drawSpriteUIRepeat(screen, 1, 13, 18, 4, 0, 1);
                drawWindowUI(screen, 0, 12, 20, 6);
            } else if (this.uiReady && this.loadState === "loading") {
                drawTextUI(screen, "NOW LOADING", 1, 2);
            }
            return;
        }

        const cameraX = Math.max(0, Math.min(this.map.width * CELL_SIZE - screen.width, this.x + CELL_SIZE / 2 - screen.width / 2));
        const cameraY = Math.max(0, Math.min(this.map.height * CELL_SIZE - screen.height, this.y + CELL_SIZE / 2 - screen.height / 2));

        for (let y = 0; y < this.map.height; y++) {
            for (let x = 0; x < this.map.width; x++) {
                screen.blitBackground(
                    this.mapSheet.value,
                    x * CELL_SIZE - cameraX,
                    y * CELL_SIZE - cameraY,
                    CELL_SIZE, CELL_SIZE,
                    getFieldTile(this.map, x, y).u, 0,
                );
            }
        }

        for (const npc of this.map.npcs) {
            this.renderSprite(
                screen,
                npc.x * CELL_SIZE - cameraX, npc.y * CELL_SIZE - cameraY,
                (DIRECTIONS[npc.direction].sprite + 1) * CELL_SIZE,
                npc.direction === "right" ? Flip.H : Flip.NONE,
            );
        }
        const frame = DIRECTIONS[this.direction].sprite + (this.step === 0 || this.step < STEP_FRAMES / 2 ? 1 : 0);
        const jumpHeight = this.stepDistance === 2 ? Math.round((STEP_FRAMES - this.step) * this.step / STEP_FRAMES) : 0;
        this.renderSprite(
            screen,
            this.x - cameraX, this.y - cameraY - jumpHeight,
            frame * CELL_SIZE,
            this.direction === "right" ? Flip.H : Flip.NONE,
        );

        if (this.messagePages !== null) {
            drawSpriteUIRepeat(screen, 1, 13, 18, 4, 0, 1);
            drawWindowUI(screen, 0, 12, 20, 6);
        }
    }
}

registerScene(ID, () => new FieldScene());

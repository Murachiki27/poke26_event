import { AUDIO } from "../audio/audio.ts";
import type { Screen } from "../graphics/screen.ts";
import { drawTextUI } from "../graphics/ui.ts";
import { register, roomCreate, roomJoin, roomLeave, roomList, roomReady } from "../socket/room.ts";
import { wsClose, wsConnect, wsSend, type Data, type ResponseData } from "../socket/socket.ts";
import { createWindow, deleteWindow, setActiveWindow } from "../sys/msgbox.ts";
import { UIBase, UIButton, UIForm, UIInput, UIList, UISelector, UIText } from "../sys/uibase.ts";
import { getSessionId, getUserName, setSessionId } from "../sys/userdata.ts";
import { createEventScene, input, EventScene, selector, selectorFunc, setScene, wait, Scene, registerScene } from "./scene.ts";
import { findError } from "../error/errorcode.ts";
import { asRef, type Ref } from "../util/ref.ts";
import { SCREEN_TILE_HEIGHT } from "../sys/device.ts";
import { ID as DEBUG_ID } from './debug.ts';

export const ID = "multiroom";

let fetchRooms = false;
let rooms: string[] = [];

let roomElId = -1;

let loading: boolean = false;


let sessionId: string | null = null;


function on(data: ResponseData): void {
    switch (data.type) {
        case "user_created":
            sessionId = data.session_id;
            break;
        
        case "room_list":
            for (const room of data.rooms) {
                rooms.push(room.id + ":" + room.name);
            }
            loading = false;
            break;
    }
}

type Screens = {
    top: UIBase;
    create: UIBase;
    join: UIBase;
    room: UIBase;
    error: UIBase;
};

type ScreenKey = keyof Screens;

class RoomScene extends Scene {

    private loading: boolean = false;
    // private rooms: string[] = [];

    // private fetchRoomList: boolean = false;

    // private userNameUI: UIInput;

    // private newRoomBtn: UIButton;
    // private roomCodeBtn: UIButton;

    // // private roomListUI: UISelector;
    // private roomNameInputUI: UIInput;
    // private roomCreateUI: UIButton;

    // private roomCodeUI: UIInput;
    // private roomJoinUI: UIButton;

    // private readyUI: UIButton;

    // private uiList: UIBase[];
    private uiScreen: Screens;

    private msgError: Ref<string[]> = asRef([]);
    private msgLines: string[] = [];

    private roomName: string | null = null;
    private roomCode: string | null = null;
    private roomUsers: string[] = [];

    private ready: boolean = false;

    constructor(screen: Screen) {
        super();

        const topScreen = new UIList([
            new UIButton(screen, {
                label: "ルームをつくる", tx: 5, ty: 10, tileWidth: 9, tileHeight: 5,
                clickEvent: (ev) => {
                    AUDIO.se.ok.play();
                    this.switchScreen("create");
                },
            }),
            new UIButton(screen, {
                label: "ルームにはいる", tx: 5, ty: 20, tileWidth: 9, tileHeight: 5,
                clickEvent: (ev) => {
                    AUDIO.se.ok.play();
                    this.switchScreen("join");
                },
            }),
            new UIButton(screen, {
                label: "もどる", tx: 1, ty: SCREEN_TILE_HEIGHT - 5, tileWidth: 9, tileHeight: 5,
                clickEvent: (ev) => {
                    AUDIO.se.ok.play();
                    setScene(DEBUG_ID);
                },
            }),
        ]);

        const createRoomScreen = new UIForm(screen, {
            tx: 1, ty: 2, tileWidth: 1, tileHeight: 2,
            inputs: [
                { name: 'name', title: ' へや の なまえ ', tx: 2, ty: 15, tileWidth: 16, tileHeight: 5, maxLength: 10 },
            ],
            okButton: { label: 'へや を つくる', tx: 5, ty: 20, tileWidth: 10, tileHeight: 5 },
            onSubmit: (form) => {
                const name = form.getInputValue('name')!;
                this.msgLines = [];
                if (name.length < 3) {
                    this.msgLines = ["へや の なまえ は", "3もじ から 10もじ で きめてね!"];
                    return;
                }
                wsSend(roomCreate(getSessionId(), name));
                AUDIO.se.ok.play();
                this.switchScreen("room");
            },
        });

        const joinRoomScreen = new UIForm(screen, {
            tx: 1, ty: 2, tileWidth: 1, tileHeight: 2,
            inputs: [
                { name: 'code', title: ' へや の コード ', tx: 2, ty: 15, tileWidth: 16, tileHeight: 5, maxLength: 10 },
            ],
            okButton: { label: 'へや に はいる', tx: 5, ty: 20, tileWidth: 10, tileHeight: 5 },
            onSubmit: (form) => {
                const code = form.getInputValue('code')!;
                this.msgLines = [];
                if (code.length < 6) {
                    this.msgLines = ["へや の コード は", "6もじ だよ!"];
                    return;
                }
                wsSend(roomJoin(getSessionId(), code));
                AUDIO.se.ok.play();
                form.resetForm();
                this.switchScreen("room");
            },
        });

        const roomScreen = new UIList([
            new UIButton(screen, {
                label: 'OK', tx: 6, ty: 22, tileWidth: 6, tileHeight: 4,
                clickEvent: (ev) => {
                    this.ready = !this.ready;

                    wsSend(roomReady(getSessionId(), this.ready));
                    AUDIO.se.ok.play();
                },
            }),
            new UIButton(screen, {
                label: 'へや を でる', tx: 6, ty: 26, tileWidth: 9, tileHeight: 4,
                clickEvent: (ev) => {
                    wsSend(roomLeave(getSessionId()));
                    AUDIO.se.ok.play();
                },
            }),
        ]);

        const errorScreen = new UIList([
            new UIText(this.msgError, {
                tx: 2, ty: 17,
                box: {
                    tx: 1, ty: 14, tileWidth: 18, tileHeight: 6, title: " エラー ",
                }
            }),
            new UIButton(screen, {
                label: 'OK', tx: 6, ty: 26, tileWidth: 8, tileHeight: 5,
                clickEvent: (ev) => {
                    this.msgError.value = [];
                    AUDIO.se.ok.play();
                    this.switchScreen("top");
                },
            }),
        ]);

        this.uiScreen = {
            top: topScreen,
            create: createRoomScreen,
            join: joinRoomScreen,
            room: roomScreen,
            error: errorScreen,
        };
        this.switchScreen("top");
    }

    private switchScreen(key: ScreenKey): void {
        Object.entries(this.uiScreen).forEach(([k, ui]) => {
            if (k === key) {
                ui.show();
            } else {
                ui.hide();
            }
        });
    }

    public override onStart(): void {
        wsConnect({
            open: () => { this.onWsOpen() },
            message: (ev) => { this.onWsMessage(ev) },
        });
    }

    public override onEnd(): void {
        wsClose();
        Object.values(this.uiScreen).forEach(ui => ui.onClose());
    }

    public override render(screen: Screen): void {
        // this.uiList.forEach(ui => ui.render(screen));
        Object.values(this.uiScreen).forEach(ui => ui.render(screen));

        if (this.roomName !== null) {
            drawTextUI(screen, "へや の なまえ", 4, 2);
            drawTextUI(screen, this.roomName, 4, 4);
        }

        if (this.roomCode !== null) {
            drawTextUI(screen, "へや の コード", 4, 7);
            drawTextUI(screen, this.roomCode, 4, 9);
        }

        let userIdx = 0;
        for (const roomUser of this.roomUsers) {
            drawTextUI(screen, roomUser, 1, 12 + userIdx * 3);
            userIdx++;
        }

        let i = 0;
        for (const msg of this.msgLines) {
            drawTextUI(screen, msg, 0, 26 + i * 2);
            i++;
        }
    }

    public override update(screen: Screen, now: number): void {
        // this.uiList.forEach(ui => ui.update());
        Object.values(this.uiScreen).forEach(ui => ui.update());

        // if (this.fetchRoomList) {
        //     this.fetchRoomList = false;
        //     wsSend(roomList(getSessionId()));
        //     this.loading = true;
        // }
    }

    public override click(screen: Screen, x: number, y: number): void {
        // this.uiList.forEach(ui => ui.pointerDown(x, y));
        Object.values(this.uiScreen).forEach(ui => ui.pointerDown(x, y));
    }

    

    private onWsOpen(): void {
        wsSend(register(getUserName()));
    }

    private onWsMessage(data: ResponseData): void {
        switch (data.type) {
            case "user_created":
                setSessionId(data.session_id);
                // this.fetchRoomList = true;
                // wsSend(roomList(getSessionId()));
                // this.loading = true;
                break;
            
            case "room_list":
                // this.rooms = [];
                // for (const room of data.rooms) {
                //     this.rooms.push(room.id + ":" + room.name);
                // }
                this.loading = false;

                // this.roomListUI.setItems(this.rooms);
                // this.roomListId = createWindow(this);
                // setActiveWindow(this.roomListId);
                break;
            
            case "room_created":
                this.roomCode = data.code;
                this.roomName = data.name;
                break;
            
            case "room_left":
                this.roomName = null;
                this.roomCode = null;
                this.roomUsers = [];
                this.ready = false;
                if (data.force) {
                    this.msgError.value = ["へや が せつだん されました!"];
                    this.switchScreen("error");
                } else {
                    this.switchScreen("top");
                }
                break;
            
            case "room_user_updated":
                this.roomUsers = [];
                for (const user of data.users) {
                    this.roomUsers.push(user.id + ":" + user.name + " @ " + (user.ready ? "OK!" : ""));
                }
                break;
            
            case "error":
                const errorInfo = findError(data.code);
                if (errorInfo) {
                    this.msgError.value = [errorInfo.message];
                }
                this.switchScreen("error");
                break;
        }
    }
}

registerScene(ID, (screen) => new RoomScene(screen));

// export const scene = createEventScene([
//     selector({ items: ["ばなな", "りんご"], tx: 1, ty: 1, tileWidth: 10, tileHeight: 16 }, (index) => {
//         // const response = await fetch('/api/room.php', {
//         //     method: 'GET',
//         //     headers: {
//         //     'Content-Type': 'application/json', // Content-TypeをJSONに変更
//         //     },
//         //     body: JSON.stringify({ ans: trimmedInput }), // オブジェクトをJSON文字列に変換
//         // });

//         wsConnect(on);
//         wsSend(register("けいた"));
//         // fetch(`/api/room`)
//         //     .then(res => {
//         //         return res.json();
//         //     }).then(data => {
//         //         rooms = [];
//         //         for (const dat of data) {
//         //             rooms.push(dat.id + ":" + dat.name);
//         //         }
//         //         fetchRooms = true;
//         //     }
//         // );
//     }),
//     wait(() => {
//         if (sessionId !== null) {
//             wsSend(roomList(sessionId));
//             loading = true;
//             return false;
//         }
//         return true;
//     }),
//     wait(() => {
//         if (sessionId !== null) {
//             wsSend(roomList(sessionId));
//             loading = true;
//             return false;
//         }
//         return true;
//     }),
//     wait(() => loading),

    
//     selectorFunc((screen) => { return { items: rooms, tx: 0, ty: 2, tileWidth: 16, tileHeight: 20, showAfter: true } }, (index, elId) => {
//         roomElId = elId;
//     }),
//     input({
//         input: { name: 'ルームコード', tx: 1, ty: 6, tileWidth: 14, tileHeight: 5, maxLength: 6 },
//         button: { label: { value: 'けってい', tx: 6, ty: 12 }, tx: 5, ty: 11, tileWidth: 6, tileHeight: 3 },
//     }, (value) => {
        
//         deleteWindow(roomElId);
//     }),

    
// ], () => {
//     wsClose();
// });




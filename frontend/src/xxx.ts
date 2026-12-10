

const CONFIG = {
  wsUrl: "ws://192.168.11.32/ws/",
};

let socket: WebSocket | null = null;

function log(message: unknown) {
  const time = new Date().toLocaleTimeString();
  const text =
    typeof message === "string"
      ? message
      : JSON.stringify(message, null, 2);

//   logElement.textContent += `[${time}] ${text}\n`;
//   logElement.scrollTop = logElement.scrollHeight;

  console.log(message);
}

function connectWebSocket() {
  if (socket && socket.readyState === WebSocket.OPEN) {
    log("WebSocketは既に接続されています");
    return;
  }

  log(`WebSocket接続開始: ${CONFIG.wsUrl}`);

  socket = new WebSocket(CONFIG.wsUrl);

  socket.addEventListener("open", () => {
    log("WebSocket接続成功");
    // setStatus("WebSocket: 接続済み");
  });

  socket.addEventListener("message", (event) => {
    let data: unknown = event.data;

    try {
      data = JSON.parse(event.data);
    } catch {
      // JSONではない場合はそのまま表示
    }

    log({message: "WebSocket受信", data});
  });

  socket.addEventListener("close", (event) => {
    log({
      message: "WebSocket切断",
      code: event.code,
      reason: event.reason,
    });
    // setStatus("WebSocket: 切断");
  });

  socket.addEventListener("error", (event) => {
    log({
      message: "WebSocketエラー",
      event,
    });
  });
}

class Status {
    private el: HTMLElement;
    private _name: string = "";
    private _level: number = 0;
    private _hp: number = 0;
    private _maxHp: number = 0;

    constructor(el: HTMLElement) {
        this.el = el;
    }

    set name(value: string) {
        this._name = value;
        this.el.querySelector("#name")!.textContent = value;
    }

    get name() {
        return this._name;
    }

    set level(value: number) {
        this._level = value;
        this.el.querySelector("#level")!.textContent = "" + value;
    }

    get level() {
        return this._level;
    }

    set hp(value: number) {
        this._hp = value;
        this.el.querySelector("#hp")!.textContent = "" + value;
    }

    get hp() {
        return this._hp;
    }

    set maxHp(value: number) {
        this._maxHp = value;
        this.el.querySelector("#max-hp")!.textContent = "" + value;
    }

    get maxHp() {
        return this._maxHp;
    }
}


const enemy = new Status(document.querySelector<HTMLLIElement>("#status-enemy")!);
const own = new Status(document.querySelector<HTMLLIElement>("#status-own")!);








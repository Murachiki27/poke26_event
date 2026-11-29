

type ErrorInfo = {
    type: string;
    message: string;
};

const ERROR: { [key: number]: ErrorInfo } = {
    101: {
        type: "room not found",
        message: "その へや はないよ!"
    },
    1: {
        type: "unknown",
        message: "ふめいなエラー"
    },
};

export function findError(code: number): ErrorInfo | undefined {
    return ERROR[code];
}

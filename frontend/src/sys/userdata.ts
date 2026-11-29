
const keyUsername: string = "username";

let username: string = "けんた";
let sessionId: string = "";

export async function loadUserData(): Promise<void> {
    const name = localStorage.getItem(keyUsername);
    if (name !== null) {
        username = name;
    }
}

export function setUserName(name: string): void {
    username = name;
    // localStorage.setItem(keyUsername, username);
}

export function getUserName(): string {
    return username;
}

export function setSessionId(id: string): void {
    sessionId = id;
}

export function getSessionId(): string {
    return sessionId;
}


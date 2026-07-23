import { Component, _decorator, CCString } from "cc";
import { Y8API } from "./Y8def";

const { ccclass, property } = _decorator;

function getY8Sdk(): Y8API.ID | null {
    const sdk = (globalThis as { ID?: Y8API.ID }).ID;
    return sdk ?? null;
}

@ccclass("Y8")
export class Y8 extends Component {
    @property(CCString) private appId = "ENTER APP ID";

    private ready = false;

    public init(): Promise<void> {
        return new Promise<void>((resolve) => {
            let settled = false;
            const finish = (): void => {
                if (settled) return;
                settled = true;
                this.ready = getY8Sdk() != null;
                resolve();
            };

            // Preview / offline: don't block startup if the Y8 CDN never responds.
            const timeoutId = setTimeout(finish, 2500);

            window.idAsyncInit = (): void => {
                const sdk = getY8Sdk();
                if (!sdk) {
                    clearTimeout(timeoutId);
                    finish();
                    return;
                }

                try {
                    sdk.Event.subscribe("id.init", () => {
                        clearTimeout(timeoutId);
                        this.ready = true;
                        if (!settled) {
                            settled = true;
                            resolve();
                        }
                    });
                    sdk.init({ appId: this.appId });
                } catch (error) {
                    console.warn("Y8 init failed", error);
                    clearTimeout(timeoutId);
                    finish();
                }
            };

            // Load the script
            (function (d, s, id): void {
                const fjs = d.getElementsByTagName(s)[0];
                if (d.getElementById(id)) {
                    // Script tag already present (hot reload). Resolve when SDK is usable.
                    if (getY8Sdk()) {
                        clearTimeout(timeoutId);
                        finish();
                    }
                    return;
                }
                const js: HTMLScriptElement = <HTMLScriptElement>d.createElement(s);
                js.id = id;
                js.src = document.location.protocol == "https:" ? "https://cdn.y8.com/api/sdk.js" : "http://cdn.y8.com/api/sdk.js";
                js.onerror = (): void => {
                    console.warn("Y8 SDK script failed to load");
                    clearTimeout(timeoutId);
                    finish();
                };
                fjs.parentNode.insertBefore(js, fjs);
            })(document, "script", "id-jssdk");
        });
    }

    public login(): Promise<Y8API.Authorization | null> {
        console.log("Logging in");
        const sdk = getY8Sdk();
        if (!sdk) {
            return Promise.resolve(null);
        }

        return new Promise<Y8API.Authorization>((resolve) => {
            sdk.login((response: Y8API.Authorization) => {
                resolve(response);
            });
        });
    }

    public async tryAutoLogin(): Promise<void> {
        const auth = await this.getLoginStatus();
        console.log(auth);
        if (auth?.status == "not_linked" || auth?.status == "uncomplete") {
            await this.login();
        }
    }

    public async isLoggedIn(): Promise<boolean> {
        const auth = await this.getLoginStatus();
        return auth?.success == true;
    }

    public sendCustomEvent(name: string, data?: string | number): void {
        if (!this.ready) return;
        getY8Sdk()?.Analytics.custom_event(name, data);
    }

    private getLoginStatus(): Promise<Y8API.Authorization | null> {
        const sdk = getY8Sdk();
        if (!sdk) {
            return Promise.resolve(null);
        }

        return new Promise((resolve) => {
            sdk.getLoginStatus(resolve);
        });
    }
}

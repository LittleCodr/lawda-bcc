"use client";

import { useEffect } from "react";

interface PushSubscription {
  id?: string;
  optedIn?: boolean;
  addEventListener(event: "change", handler: (e: { current: { optedIn: boolean } }) => void): void;
}
interface OneSignalSdk {
  init(options: object): Promise<void>;
  Slidedown: { promptPush(): void };
  User: { PushSubscription: PushSubscription };
}
declare global {
  interface Window {
    OneSignalDeferred?: ((sdk: OneSignalSdk) => void)[];
  }
}

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE || "").replace(/\/+$/, "");
const FIRST_USE = ["pointerdown", "keydown", "scroll", "touchstart"] as const;

async function start(sdk: OneSignalSdk) {
  try {
    await sdk.init({
      appId: "112b9c69-6c71-44be-8b41-6b47147772ae",
      safari_web_id: "web.onesignal.auto.11512f5d-61af-48e1-99c6-cc09fe5cc2c2",
      notifyButton: { enable: false },
    });
  } catch {
    // OneSignal refuses any domain other than the site URL saved in its dashboard
    return;
  }
  const push = sdk.User.PushSubscription;
  setTimeout(() => !push.optedIn && sdk.Slidedown.promptPush(), 5000);
  push.addEventListener("change", (event) => {
    if (!event.current.optedIn || !push.id) return;
    fetch(`${API_BASE}/api/onesignal/welcome`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subscriptionId: push.id }),
    }).catch(() => {});
  });
}

/** Push notifications. The SDK is only fetched once the visitor starts using the page. */
export default function PushPrompt() {
  useEffect(() => {
    const load = () => {
      FIRST_USE.forEach((e) => window.removeEventListener(e, load));
      (window.OneSignalDeferred ??= []).push(start);
      const script = document.createElement("script");
      script.src = "https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js";
      script.defer = true;
      document.head.append(script);
    };
    FIRST_USE.forEach((e) => window.addEventListener(e, load, { once: true, passive: true }));
    return () => FIRST_USE.forEach((e) => window.removeEventListener(e, load));
  }, []);
  return null;
}

import { useState, useEffect, useCallback } from "react";

const LS_KEY = "ff_push_subscribed";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i++) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

interface UsePushNotificationsReturn {
  subscribe: (deviceType: string) => Promise<boolean>;
  unsubscribe: () => Promise<boolean>;
  isSubscribed: boolean;
  isSupported: boolean;
}

export function usePushNotifications(): UsePushNotificationsReturn {
  const isSupported =
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window;

  const [isSubscribed, setIsSubscribed] = useState(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem(LS_KEY) === "1";
  });

  useEffect(() => {
    if (!isSupported) return;
    navigator.serviceWorker.ready.then((reg) => {
      reg.pushManager.getSubscription().then((sub) => {
        const subscribed = !!sub;
        setIsSubscribed(subscribed);
        if (subscribed) {
          localStorage.setItem(LS_KEY, "1");
        } else {
          localStorage.removeItem(LS_KEY);
        }
      });
    });
  }, [isSupported]);

  const subscribe = useCallback(async (deviceType: string): Promise<boolean> => {
    if (!isSupported) return false;

    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") return false;

      const vapidRes = await fetch("/api/push/vapid-public-key");
      if (!vapidRes.ok) return false;
      const { publicKey } = await vapidRes.json();
      if (!publicKey) return false;

      const registration = await navigator.serviceWorker.ready;

      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        });
      }

      const postRes = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription, deviceType }),
      });

      if (postRes.ok) {
        setIsSubscribed(true);
        localStorage.setItem(LS_KEY, "1");
        return true;
      }
      return false;
    } catch (err) {
      console.warn("[push] subscribe error:", err);
      return false;
    }
  }, [isSupported]);

  const unsubscribe = useCallback(async (): Promise<boolean> => {
    if (!isSupported) return false;
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        await subscription.unsubscribe();
      }
      setIsSubscribed(false);
      localStorage.removeItem(LS_KEY);
      return true;
    } catch (err) {
      console.warn("[push] unsubscribe error:", err);
      return false;
    }
  }, [isSupported]);

  return { subscribe, unsubscribe, isSubscribed, isSupported };
}

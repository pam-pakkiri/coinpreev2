"use client";

import { useState, useCallback, useEffect } from "react";
import { toast } from "sonner";

export function useAlertSystem(pageKey: string) {
    const storageKey = `coinpree_alerts_${pageKey}`;
    const [enabled, setEnabled] = useState(false);

    useEffect(() => {
        const stored = localStorage.getItem(storageKey);
        if (stored === "true") setEnabled(true);
    }, [storageKey]);

    const toggleAlerts = useCallback(() => {
        setEnabled(prev => {
            const next = !prev;
            localStorage.setItem(storageKey, String(next));
            if (next) {
                if ("Notification" in window) {
                    Notification.requestPermission().then(permission => {
                        if (permission === "granted") {
                            toast.success("Push Notifications Enabled", {
                                description: "You will receive system alerts even in other tabs."
                            });
                        }
                    });
                }
                toast.success("Alerts ACTIVE", {
                    description: "Sound and notifications enabled for this page.",
                    duration: 4000
                });
                const audio = new Audio("https://cdn.pixabay.com/audio/2022/03/15/audio_730623d262.mp3");
                audio.volume = 0.3;
                audio.play().catch(() => { });
            } else {
                toast.info("Alerts disabled for this page");
            }
            return next;
        });
    }, [storageKey]);

    const triggerAlert = useCallback((
        title: string,
        message: string,
        pageTitle?: string,
        timeframe?: string,
        symbol?: string,
        signalType?: "BUY" | "SELL",
    ) => {
        if (!enabled) return;

        // Audio
        try {
            const audio = new Audio("https://cdn.pixabay.com/audio/2022/03/15/audio_730623d262.mp3");
            audio.volume = 0.4;
            audio.play().catch(() => { });
        } catch { }

        // Rich toast
        const isBuy = signalType === "BUY";
        const color = isBuy ? "#0ecb81" : "#f6465d";

        toast(title, {
            duration: 10000,
            description: (
                `${pageTitle ? `📍 Page: ${pageTitle}` : ""}` +
                `${pageTitle && timeframe ? "  |  " : ""}` +
                `${timeframe ? `⏱ ${timeframe}` : ""}` +
                `${timeframe ? "\n" : ""}` +
                message
            ) as string,
            style: {
                borderLeft: `4px solid ${color}`,
            },
        });

        // Browser push notification with full detail
        if ("Notification" in window && Notification.permission === "granted") {
            try {
                const bodyLines = [
                    symbol ? `Coin: ${symbol}` : "",
                    timeframe ? `Timeframe: ${timeframe}` : "",
                    pageTitle ? `Page: ${pageTitle}` : "",
                    message,
                ].filter(Boolean).join("\n");

                const n = new Notification(title, {
                    body: bodyLines,
                    icon: "/coinpree.png",
                    tag: `coinpree-alert-${pageKey}-${symbol}-${timeframe}`,
                    silent: true,
                });
                n.onclick = () => { window.focus(); n.close(); };
            } catch { }
        }
    }, [enabled, pageKey]);

    return { enabled, toggleAlerts, triggerAlert };
}

"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const VISITOR_KEY = "pms_visitor_id";

function getOrCreateVisitorId(): string {
  try {
    let id = window.localStorage.getItem(VISITOR_KEY);
    if (!id || !/^[A-Za-z0-9_-]{8,100}$/.test(id)) {
      id =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID().replace(/-/g, "")
          : `${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
      window.localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch {
    return `anon_${Date.now().toString(36)}`;
  }
}

function sendTrack(visitorId: string, path: string, isHeartbeat: boolean) {
  const payload = JSON.stringify({ visitorId, path, isHeartbeat });
  if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
    const blob = new Blob([payload], { type: "application/json" });
    const sent = navigator.sendBeacon("/api/analytics/track", blob);
    if (sent) return;
  }
  void fetch("/api/analytics/track", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: payload,
    keepalive: true,
  }).catch(() => {});
}

export default function AnalyticsTracker() {
  const pathname = usePathname();
  const lastTrackedRef = useRef<string>("");

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin") || pathname.startsWith("/api")) {
      return;
    }

    const visitorId = getOrCreateVisitorId();
    if (lastTrackedRef.current !== pathname) {
      lastTrackedRef.current = pathname;
      sendTrack(visitorId, pathname, false);
    }

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        sendTrack(visitorId, pathname, true);
      }
    }, 60 * 1000);

    return () => {
      window.clearInterval(interval);
    };
  }, [pathname]);

  return null;
}

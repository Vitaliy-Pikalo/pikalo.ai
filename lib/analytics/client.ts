"use client";
import { PAGES, type UsageEvent } from "./events";

export const USAGE_CONSENT = "pikalo:usage:v1";
const SESSION = "pikalo:visit:v1";
export function trackUsage(event: UsageEvent["event"], requestId?: string) {
  try {
    if (sessionStorage.getItem(USAGE_CONSENT) !== "yes") return;
    if (
      navigator.doNotTrack === "1" ||
      (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl
    )
      return;
    const page = location.pathname as UsageEvent["page"];
    if (!PAGES.includes(page)) return;
    let session = sessionStorage.getItem(SESSION);
    if (!session) {
      session = crypto.randomUUID();
      sessionStorage.setItem(SESSION, session);
    }
    void fetch("/api/usage", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ event, page, session, ...(requestId ? { requestId } : {}) }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* Storage or analytics failures must never interrupt a tool. */
  }
}

"use client";
import { useEffect, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { trackUsage, USAGE_CONSENT } from "@/lib/analytics/client";

const subscribe = (notify: () => void) => {
  window.addEventListener("pikalo:consent", notify);
  return () => window.removeEventListener("pikalo:consent", notify);
};
const snapshot = () => {
  try {
    return sessionStorage.getItem(USAGE_CONSENT) === "yes";
  } catch {
    return false;
  }
};

export default function UsagePreferences() {
  const pathname = usePathname();
  const enabled = useSyncExternalStore(subscribe, snapshot, () => false);
  useEffect(() => {
    trackUsage("page_view");
  }, [pathname]);
  return (
    <label className="mt-5 flex max-w-[43ch] items-start gap-2 text-xs leading-relaxed text-slate">
      <input
        type="checkbox"
        className="mt-0.5"
        checked={enabled}
        onChange={(e) => {
          const next = e.target.checked;
          try {
            if (next) sessionStorage.setItem(USAGE_CONSENT, "yes");
            else {
              sessionStorage.removeItem(USAGE_CONSENT);
              sessionStorage.removeItem("pikalo:visit:v1");
            }
          } catch {
            return;
          }
          window.dispatchEvent(new Event("pikalo:consent"));
          if (next) trackUsage("page_view");
        }}
      />
      Share anonymous usage for this tab to help improve Pikalo. No question text or
      calculator values.
    </label>
  );
}

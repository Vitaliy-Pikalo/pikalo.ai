/** Strict allowlist: usage events never carry questions, form values or URLs. */
export const PAGES = [
  "/",
  "/ask",
  "/check",
  "/fica",
  "/roth",
  "/traps",
  "/login",
  "/account",
] as const;
export const EVENTS = [
  "page_view",
  "tool_start",
  "tool_complete",
  "ask_start",
  "ask_complete",
  "source_open",
  "answer_helpful",
  "answer_unhelpful",
] as const;
export type UsageEvent = {
  event: (typeof EVENTS)[number];
  page: (typeof PAGES)[number];
  session: string;
  requestId?: string;
};
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export function parseUsage(value: unknown): UsageEvent | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  if (Object.keys(v).some((k) => !["event", "page", "session", "requestId"].includes(k)))
    return null;
  if (
    !EVENTS.includes(v.event as UsageEvent["event"]) ||
    !PAGES.includes(v.page as UsageEvent["page"])
  )
    return null;
  if (typeof v.session !== "string" || !UUID.test(v.session)) return null;
  if (
    v.requestId !== undefined &&
    (typeof v.requestId !== "string" || !UUID.test(v.requestId))
  )
    return null;
  return {
    event: v.event as UsageEvent["event"],
    page: v.page as UsageEvent["page"],
    session: v.session,
    ...(v.requestId ? { requestId: v.requestId as string } : {}),
  };
}

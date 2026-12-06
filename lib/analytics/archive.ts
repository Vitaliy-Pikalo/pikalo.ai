import { get, list } from "@vercel/blob";
import { parseUsage } from "./events";
import type { UsageRecord } from "./handler";

export function archiveDays(from: string, to: string): string[] {
  const date = (s: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new Error("Use YYYY-MM-DD UTC dates.");
    const n = Date.parse(`${s}T00:00:00.000Z`);
    if (!Number.isFinite(n) || new Date(n).toISOString().slice(0, 10) !== s)
      throw new Error("Invalid UTC date.");
    return n;
  };
  const start = date(from),
    end = date(to);
  if (end < start || end - start > 30 * 86_400_000)
    throw new Error("Export an inclusive window of at most 31 days.");
  const days = [];
  for (let n = start; n <= end; n += 86_400_000)
    days.push(new Date(n).toISOString().slice(0, 10));
  return days;
}

/** Private operator export; never exposed as a public website endpoint. */
export async function* archiveRecords(
  from: string,
  to: string,
  excludeSessions: Set<string>,
  storage: { list: typeof list; get: typeof get } = { list, get },
): AsyncGenerator<UsageRecord> {
  for (const day of archiveDays(from, to)) {
    const prefix = `usage/v1/${day}/`;
    let cursor: string | undefined;
    do {
      const page = await storage.list({
        prefix,
        cursor,
        limit: 1000,
        abortSignal: AbortSignal.timeout(10_000),
      });
      for (const blob of page.blobs) {
        if (!blob.pathname.startsWith(prefix) || blob.size > 1024)
          throw new Error("Unexpected usage archive entry.");
        const file = await storage.get(blob.pathname, {
          access: "private",
          abortSignal: AbortSignal.timeout(10_000),
        });
        if (!file || file.statusCode !== 200)
          throw new Error("Archive entry expired during export; retry the window.");
        const row = await new Response(file.stream).json();
        const { kind, timestamp, ...event } = row;
        const parsed = parseUsage(event);
        if (
          kind !== "usage" ||
          typeof timestamp !== "string" ||
          !timestamp.startsWith(`${day}T`) ||
          !Number.isFinite(Date.parse(timestamp)) ||
          !parsed
        )
          throw new Error("Invalid usage archive record.");
        if (!excludeSessions.has(parsed.session)) yield { ...parsed, kind, timestamp };
      }
      if (!page.hasMore) break;
      if (!page.cursor || page.cursor === cursor)
        throw new Error("Invalid archive pagination.");
      cursor = page.cursor;
    } while (true);
  }
}

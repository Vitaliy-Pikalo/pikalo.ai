import { put } from "@vercel/blob";
import { parseUsage } from "./events";
import type { UsageRecord } from "./handler";

export const USAGE_TTL_DAYS = 30;

/** Private, expiring event archive. Never persist an unvalidated arbitrary object. */
export async function persistUsage(
  row: UsageRecord,
  options: {
    write?: typeof put;
    configured?: boolean;
    log?: (value: { event: string }) => void;
  } = {},
): Promise<boolean> {
  const configured =
    options.configured ??
    (process.env.VERCEL_ENV === "production" &&
      Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID));
  if (!configured) return false;
  const { kind, timestamp, ...event } = row;
  const parsed = parseUsage(event);
  if (kind !== "usage" || !parsed || !Number.isFinite(Date.parse(timestamp)))
    return false;
  const day = new Date(timestamp).toISOString().slice(0, 10);
  const log = options.log ?? ((value) => console.log(JSON.stringify(value)));
  try {
    await (options.write ?? put)(
      `usage/v1/${day}/${crypto.randomUUID()}.json`,
      JSON.stringify({ ...parsed, kind, timestamp }),
      {
        access: "private",
        ttlDays: USAGE_TTL_DAYS,
        contentType: "application/json",
        addRandomSuffix: false,
        abortSignal: AbortSignal.timeout(5_000),
      },
    );
    log({ event: "usage_persisted" });
    return true;
  } catch {
    // Storage/credentials/error bodies must never leak into runtime metrics.
    log({ event: "usage_persist_failed" });
    return false;
  }
}

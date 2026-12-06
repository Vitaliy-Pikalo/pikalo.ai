import { describe, expect, it, vi } from "vitest";
import { persistUsage } from "@/lib/analytics/storage";
import type { UsageRecord } from "@/lib/analytics/handler";
import { createUsageHandler } from "@/lib/analytics/handler";

const row: UsageRecord = {
  kind: "usage",
  event: "tool_start",
  page: "/fica",
  session: "a5843fc5-e1c4-4ce5-965a-9d81e72bdd19",
  timestamp: "2026-12-06T12:00:00.000Z",
};
const writer = () => vi.fn().mockResolvedValue({ url: "https://private.example/test" });

describe("private consented usage archive", () => {
  it("keeps preview and development events out of the production archive", async () => {
    const write = writer();
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "synthetic-test-token");
    try {
      expect(await persistUsage(row, { write })).toBe(false);
      expect(write).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllEnvs();
    }
  });
  it("stores validated records privately with expiry and unique names", async () => {
    const write = writer();
    const log = vi.fn();
    expect(await persistUsage(row, { configured: true, write, log })).toBe(true);
    expect(await persistUsage(row, { configured: true, write, log })).toBe(true);
    expect(write.mock.calls[0][0]).toMatch(/^usage\/v1\/2026-12-06\/[0-9a-f-]+\.json$/);
    expect(write.mock.calls[0][0]).not.toBe(write.mock.calls[1][0]);
    expect(JSON.parse(write.mock.calls[0][1])).toEqual(row);
    expect(write.mock.calls[0][2]).toMatchObject({
      access: "private",
      ttlDays: 30,
      contentType: "application/json",
      addRandomSuffix: false,
    });
    expect(write.mock.calls[0][2].abortSignal).toBeInstanceOf(AbortSignal);
    expect(log).toHaveBeenCalledWith({ event: "usage_persisted" });
  });
  it("does not persist arbitrary fields or invalid records", async () => {
    const write = writer();
    for (const bad of [
      { ...row, question: "never archive a question" },
      { ...row, timestamp: "invalid" },
      { ...row, session: "invalid" },
      { ...row, page: "/roth?income=1000" },
      { ...row, kind: "other" },
    ])
      expect(await persistUsage(bad as UsageRecord, { configured: true, write })).toBe(
        false,
      );
    expect(write).not.toHaveBeenCalled();
  });
  it("isolates an archive outage and logs no error body or credentials", async () => {
    const write = vi.fn().mockRejectedValue(new Error("secret token or storage URL"));
    const log = vi.fn();
    expect(await persistUsage(row, { configured: true, write, log })).toBe(false);
    expect(log).toHaveBeenCalledExactlyOnceWith({ event: "usage_persist_failed" });
  });
  it("keeps local development independent of storage credentials", async () => {
    const write = writer();
    expect(await persistUsage(row, { configured: false, write })).toBe(false);
    expect(write).not.toHaveBeenCalled();
  });
  it("only sends accepted HTTP records to the archive callback", async () => {
    const archive = vi.fn();
    const handler = createUsageHandler(archive);
    const event = { event: row.event, page: row.page, session: row.session };
    const request = (payload: object) =>
      new Request("https://pikalo.org/api/usage", {
        method: "POST",
        headers: { origin: "https://pikalo.org", "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
    expect((await handler(request({ ...event, question: "reject" }))).status).toBe(400);
    expect(archive).not.toHaveBeenCalled();
    expect((await handler(request(event))).status).toBe(204);
    expect(archive).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ kind: "usage", ...event }),
    );
  });
});

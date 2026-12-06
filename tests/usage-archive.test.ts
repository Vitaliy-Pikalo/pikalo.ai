import { describe, expect, it, vi } from "vitest";
import { archiveDays, archiveRecords } from "@/lib/analytics/archive";

const session = "12345678-1234-4123-8123-123456789abc";
const row = {
  kind: "usage",
  event: "page_view",
  page: "/",
  session,
  timestamp: "2026-12-06T12:00:00.000Z",
};
const blob = { pathname: "usage/v1/2026-12-06/record.json", size: 200 };
const collect = async (generator: AsyncGenerator) => {
  const values = [];
  for await (const row of generator) values.push(row);
  return values;
};
const file = (value: object) => ({
  statusCode: 200,
  stream: new Response(JSON.stringify(value)).body!,
});
describe("private archive export", () => {
  it("bounds exports and rejects ambiguous or invalid dates", () => {
    expect(archiveDays("2026-12-05", "2026-12-06")).toEqual(["2026-12-05", "2026-12-06"]);
    for (const [from, to] of [
      ["2026-02-30", "2026-03-01"],
      ["12/06/2026", "2026-12-06"],
      ["2026-12-07", "2026-12-06"],
      ["2026-01-01", "2026-12-06"],
    ])
      expect(() => archiveDays(from, to)).toThrow();
  });
  it("paginates private reads and excludes known QA sessions", async () => {
    const list = vi
      .fn()
      .mockResolvedValueOnce({ blobs: [blob], hasMore: true, cursor: "next" })
      .mockResolvedValueOnce({
        blobs: [{ ...blob, pathname: blob.pathname.replace("record", "qa") }],
        hasMore: false,
      });
    const get = vi
      .fn()
      .mockResolvedValueOnce(file(row))
      .mockResolvedValueOnce(
        file({ ...row, session: "a5843fc5-e1c4-4ce5-965a-9d81e72bdd19" }),
      );
    const records = await collect(
      archiveRecords(
        "2026-12-06",
        "2026-12-06",
        new Set(["a5843fc5-e1c4-4ce5-965a-9d81e72bdd19"]),
        { list, get },
      ),
    );
    expect(records).toEqual([row]);
    expect(list.mock.calls[1][0]).toMatchObject({
      cursor: "next",
      prefix: "usage/v1/2026-12-06/",
    });
    expect(get.mock.calls[0][1]).toMatchObject({ access: "private" });
  });
  it("fails the export instead of silently discarding a missing or personal-data record", async () => {
    for (const value of [null, file({ ...row, question: "do not export" })]) {
      const list = vi.fn().mockResolvedValue({ blobs: [blob], hasMore: false });
      const get = vi.fn().mockResolvedValue(value);
      await expect(
        collect(archiveRecords("2026-12-06", "2026-12-06", new Set(), { list, get })),
      ).rejects.toThrow();
    }
  });
});

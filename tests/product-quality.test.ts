import { describe, expect, it, vi } from "vitest";
import { parseUsage } from "@/lib/analytics/events";
import { createUsageHandler } from "@/lib/analytics/handler";
import { productReport } from "@/lib/analytics/report";
import { atStage, createAskHandler, PipelineFailure } from "@/lib/assistant/api";

const id = "12345678-1234-4123-8123-123456789abc";
describe("anonymous measurements", () => {
  it("rejects accidental personal data and arbitrary paths", () => {
    const event = { event: "page_view", page: "/fica", session: id };
    expect(parseUsage(event)).toEqual(event);
    expect(parseUsage({ ...event, wages: 18400 })).toBeNull();
    expect(parseUsage({ ...event, page: "/auth/callback?code=secret" })).toBeNull();
  });
  it("rejects cross-origin, oversized and invalid usage without logging", async () => {
    const log = vi.fn();
    const handler = createUsageHandler(log);
    const request = (body: string, origin = "https://pikalo.org") =>
      new Request("https://pikalo.org/api/usage", {
        method: "POST",
        headers: { origin, "content-type": "application/json" },
        body,
      });
    expect((await handler(request("{}", "https://elsewhere.test"))).status).toBe(403);
    expect((await handler(request("x".repeat(1025)))).status).toBe(413);
    expect(
      (
        await handler(
          request(
            JSON.stringify({
              event: "page_view",
              page: "/fica",
              session: id,
              ssn: "secret",
            }),
          ),
        )
      ).status,
    ).toBe(400);
    expect(log).not.toHaveBeenCalled();
    expect(
      (
        await handler(
          request(JSON.stringify({ event: "page_view", page: "/fica", session: id })),
        )
      ).status,
    ).toBe(204);
    expect(log.mock.calls[0][0]).toMatchObject({ kind: "usage", page: "/fica" });
  });
  it("reports unknowns as null and never treats absent observations as zero latency", () => {
    const r = productReport([]);
    expect(r.failureRate).toBeNull();
    expect(r.latencyMs.p95).toBeNull();
    expect(r.cost.modelUsd).toBeNull();
  });
  it("deduplicates requests, counts failures, and refuses incomplete per-success cost", () => {
    const r = productReport(
      [
        {
          event: "ask",
          requestId: id,
          status: "answered",
          ms: 100,
          model: "m",
          usage: { inputTokens: 100, outputTokens: 10 },
        },
        {
          event: "ask",
          requestId: id,
          status: "answered",
          ms: 100,
          model: "m",
          usage: { inputTokens: 100, outputTokens: 10 },
        },
        { event: "ask_failed", requestId: "other", stage: "retrieval", ms: 1000 },
        { kind: "usage", event: "tool_start", page: "/fica", session: id },
        { kind: "usage", event: "tool_complete", page: "/fica", session: id },
      ],
      { model: "m", inputPerMillion: 1, outputPerMillion: 2 },
    );
    expect(r.requests).toBe(2);
    expect(r.failureRate).toBe(0.5);
    expect(r.failureStages).toEqual({ retrieval: 1 });
    expect(r.latencyMs.p95).toBe(1000);
    expect(r.cost.modelUsd).toBeCloseTo(0.00012);
    expect(r.cost.modelUsdPerAnsweredRequest).toBeNull();
    expect(r.funnels.find((f) => f.page === "/fica")?.completed).toBe(1);
  });
  it("counts one final feedback vote only for an observed answered request", () => {
    const r = productReport([
      { event: "ask", requestId: id, status: "answered" },
      { kind: "usage", event: "answer_helpful", requestId: id },
      { kind: "usage", event: "answer_unhelpful", requestId: id },
      { kind: "usage", event: "answer_helpful", requestId: "forged" },
    ]);
    expect(r.feedback).toEqual({ responses: 1, helpful: 0 });
  });
});

describe("dependency outage boundaries", () => {
  it.each(["embedding", "retrieval", "model", "tools"] as const)(
    "returns a safe 503 for a %s outage and records the stage",
    async (stage) => {
      const log = vi.spyOn(console, "error").mockImplementation(() => {});
      try {
        const handler = createAskHandler({
          run: () =>
            atStage(stage, async () => {
              throw new Error("provider secret and personal question");
            }),
        });
        const res = await handler(
          new Request("https://pikalo.org/api/ask", {
            method: "POST",
            body: JSON.stringify({ question: "private question" }),
          }),
        );
        expect(res.status).toBe(503);
        expect(await res.text()).not.toContain("secret");
        expect(JSON.stringify(log.mock.calls)).toContain(stage);
        expect(JSON.stringify(log.mock.calls)).not.toContain("private question");
      } finally {
        log.mockRestore();
      }
    },
  );
  it("normalizes provider errors without retaining their text", async () => {
    await expect(
      atStage("model", async () => {
        throw new Error("sensitive");
      }),
    ).rejects.toEqual(new PipelineFailure("model"));
  });
});

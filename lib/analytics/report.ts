export interface LogRow {
  event?: string;
  kind?: string;
  page?: string;
  session?: string;
  requestId?: string;
  status?: string;
  ms?: number;
  model?: string;
  stage?: string;
  usage?: { inputTokens: number; outputTokens: number };
}
export interface Prices {
  model: string;
  inputPerMillion: number;
  outputPerMillion: number;
}
const percentile = (values: number[], p: number) => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil(p * sorted.length) - 1)];
};

export function productReport(rows: LogRow[], prices?: Prices) {
  // Deduplicate only server-issued request IDs. Older logs remain separate observations.
  const seen = new Set<string>();
  const requests = rows.filter((r) => {
    if (r.event !== "ask" && r.event !== "ask_failed") return false;
    if (r.requestId) {
      if (seen.has(r.requestId)) return false;
      seen.add(r.requestId);
    }
    return true;
  });
  const usage = rows.filter((r) => r.kind === "usage");
  const pages = ["/ask", "/check", "/fica", "/roth"].map((page) => {
    const events = usage.filter((r) => r.page === page);
    const unique = (event: string) =>
      new Set(
        events
          .filter((r) => r.event === event)
          .map((r) => r.session)
          .filter(Boolean),
      );
    const viewed = unique("page_view");
    const started = unique(page === "/ask" ? "ask_start" : "tool_start");
    const finished = unique(page === "/ask" ? "ask_complete" : "tool_complete");
    // Completed means a result was rendered, not that advice was correct or useful.
    const completed = [...started].filter((s) => finished.has(s)).length;
    return {
      page,
      visits: viewed.size,
      started: started.size,
      completed,
      incomplete: started.size - completed,
      completionRate: started.size ? completed / started.size : null,
    };
  });
  const answered = requests.filter((r) => r.event === "ask" && r.status === "answered");
  const failures = requests.filter(
    (r) => r.event === "ask_failed" || r.status === "error",
  );
  const durations = requests
    .map((r) => r.ms)
    .filter((n): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0);
  const costed = requests.filter(
    (r) =>
      prices &&
      r.model === prices.model &&
      r.usage &&
      Number.isFinite(r.usage.inputTokens) &&
      Number.isFinite(r.usage.outputTokens) &&
      r.usage.inputTokens >= 0 &&
      r.usage.outputTokens >= 0,
  );
  const modelCost = prices
    ? costed.reduce(
        (sum, r) =>
          sum +
          (r.usage!.inputTokens * prices.inputPerMillion +
            r.usage!.outputTokens * prices.outputPerMillion) /
            1_000_000,
        0,
      )
    : null;
  const feedback = new Map<string, string>();
  const answeredIds = new Set(answered.map((r) => r.requestId).filter(Boolean));
  for (const r of usage)
    if (
      r.requestId &&
      answeredIds.has(r.requestId) &&
      ["answer_helpful", "answer_unhelpful"].includes(r.event ?? "")
    )
      feedback.set(r.requestId, r.event!);
  return {
    requests: requests.length,
    answered: answered.length,
    blocked: requests.filter((r) => r.status === "blocked").length,
    noSources: requests.filter((r) => r.status === "no_sources").length,
    failures: failures.length,
    failureRate: requests.length ? failures.length / requests.length : null,
    latencyMs: {
      samples: durations.length,
      p50: percentile(durations, 0.5),
      p95: percentile(durations, 0.95),
    },
    failureStages: Object.fromEntries(
      [...new Set(failures.map((r) => r.stage ?? "unknown"))].map((stage) => [
        stage,
        failures.filter((r) => (r.stage ?? "unknown") === stage).length,
      ]),
    ),
    cost: {
      modelUsd: modelCost,
      requestsWithUsage: costed.length,
      unpricedRequests: requests.length - costed.length,
      modelUsdPerAnsweredRequest:
        modelCost !== null && answered.length && costed.length === requests.length
          ? modelCost / answered.length
          : null,
    },
    feedback: {
      responses: feedback.size,
      helpful: [...feedback.values()].filter((v) => v === "answer_helpful").length,
    },
    funnels: pages,
  };
}

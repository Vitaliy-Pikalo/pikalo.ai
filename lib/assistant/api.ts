/**
 * HTTP handling for POST /api/ask, separate from the route file so it can be
 * tested without Next.js. Validates input, rate-limits per IP, never logs the
 * question text (it may contain personal details), and hides internal errors.
 */

import { MAX_QUESTION_CHARS, type AskResult } from "@/lib/assistant/ask";
import type { LimitVerdict } from "@/lib/assistant/rate-limit";
import type { WithheldAnswer } from "@/lib/assistant/review-queue";

export const RATE_LIMIT_PER_MINUTE = 8;
const WINDOW_MS = 60_000;

export interface AskHandlerDeps {
  run(question: string): Promise<AskResult>;
  /** Saves withheld answers for human review (redaction happens inside). */
  record?(item: WithheldAnswer): Promise<void>;
  /** Shared (cross-instance) limiter; null = not configured. */
  limit?(ip: string): Promise<LimitVerdict | null>;
  now?: () => number;
  /** Internal factory option for isolated load tests; normal routes keep 8/minute. */
  localLimitPerMinute?: number;
}

const LIMIT_MESSAGES: Record<string, string> = {
  minute: "Too many questions. Please wait a minute.",
  day: "You've reached today's question limit. Please come back tomorrow.",
  global: "Pikalo is very busy today. Please try again tomorrow.",
};

export function createAskHandler(deps: AskHandlerDeps) {
  const localLimit = deps.localLimitPerMinute ?? RATE_LIMIT_PER_MINUTE;
  if (!Number.isSafeInteger(localLimit) || localLimit < 1)
    throw new Error("localLimitPerMinute must be a positive safe integer");
  // Per-instance limiter: a cheap first line of defense. Serverless instances
  // don't share memory, so this bounds each instance, not the whole fleet.
  const hits = new Map<string, number[]>();
  const now = deps.now ?? Date.now;

  return async function POST(request: Request): Promise<Response> {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const t = now();
    const recent = (hits.get(ip) ?? []).filter((x) => t - x < WINDOW_MS);
    if (recent.length >= localLimit) {
      const retry = Math.ceil((WINDOW_MS - (t - recent[0])) / 1000);
      return Response.json(
        { error: "Too many questions. Please wait a minute." },
        { status: 429, headers: { "retry-after": String(retry) } },
      );
    }

    let question: unknown;
    try {
      question = (await request.json())?.question;
    } catch {
      return Response.json({ error: "Invalid request." }, { status: 400 });
    }
    if (
      typeof question !== "string" ||
      !question.trim() ||
      question.length > MAX_QUESTION_CHARS
    ) {
      return Response.json(
        { error: `Ask a question between 1 and ${MAX_QUESTION_CHARS} characters.` },
        { status: 400 },
      );
    }

    recent.push(t);
    hits.set(ip, recent);
    if (hits.size > 5000) hits.clear(); // bound memory

    // Shared limiter across instances; if it's down, the local one above
    // still bounds each instance.
    if (deps.limit) {
      try {
        const v = await deps.limit(ip);
        if (v && !v.ok) {
          return Response.json(
            { error: LIMIT_MESSAGES[v.scope ?? "minute"] ?? LIMIT_MESSAGES.minute },
            { status: 429, headers: { "retry-after": String(v.retryAfter ?? 60) } },
          );
        }
      } catch (e) {
        console.error(JSON.stringify({ event: "rate_limit_failed", error: String(e) }));
      }
    }

    const started = now();
    const requestId = crypto.randomUUID();
    try {
      const r = await deps.run(question);
      if (r.status === "blocked" && deps.record) {
        // Best effort: a queue outage must never cost the user their answer.
        await deps
          .record({
            model: r.model,
            question,
            draft: r.draft ?? "",
            reason: r.unsupported,
            citations: r.citations,
            tools: r.toolCalls.map(({ name, ok }) => ({ name, ok })),
          })
          .catch((e) =>
            console.error(JSON.stringify({ event: "queue_failed", error: String(e) })),
          );
      }
      console.log(
        JSON.stringify({
          event: "ask",
          requestId,
          timestamp: new Date().toISOString(),
          status: r.status,
          model: r.model,
          questionChars: question.length,
          tools: r.toolCalls.map((c) => `${c.name}:${c.ok ? "ok" : "err"}`),
          citations: r.citations.length,
          // ~50-char snippets of the model's draft around numbers it invented
          // (numbers from the question are always allowed). Never the question.
          unsupported: r.unsupported.slice(0, 10),
          usage: r.usage,
          ms: now() - started,
        }),
      );
      return Response.json({
        requestId,
        status: r.status,
        answer: r.answer,
        citations: r.citations,
        tools: r.toolCalls.map(({ name, ok, output }) => ({ name, ok, output })),
      });
    } catch (e) {
      console.error(
        JSON.stringify({
          event: "ask_failed",
          requestId,
          timestamp: new Date().toISOString(),
          stage: e instanceof PipelineFailure ? e.stage : "unknown",
          ms: now() - started,
        }),
      );
      return Response.json(
        { error: "The assistant is unavailable right now. Please try again shortly." },
        { status: 503 },
      );
    }
  };
}

export class PipelineFailure extends Error {
  constructor(public readonly stage: "embedding" | "retrieval" | "model" | "tools") {
    super(`Assistant ${stage} unavailable`);
    this.name = "PipelineFailure";
  }
}

/** Preserve the failure boundary without logging provider errors or user text. */
export async function atStage<T>(
  stage: PipelineFailure["stage"],
  run: () => Promise<T>,
): Promise<T> {
  try {
    return await run();
  } catch {
    throw new PipelineFailure(stage);
  }
}

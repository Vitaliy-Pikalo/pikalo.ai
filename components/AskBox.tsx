"use client";

import { Fragment, useId, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import Arrow from "@/components/Arrow";
import { trackUsage } from "@/lib/analytics/client";

interface Citation {
  n: number;
  title: string;
  section: string;
  url: string;
}

interface AskResponse {
  requestId?: string;
  status: "answered" | "blocked" | "no_sources" | "error";
  answer: string;
  citations: Citation[];
  tools: { name: string; ok: boolean }[];
}

const EXAMPLES = [
  "I'm on an F-1 visa and got here in 2024. Am I a resident for tax purposes?",
  "My employer took Social Security tax from my on-campus job. Can I get it back?",
  "I'm single and earn $60,000. How much can I put in a Roth IRA in 2026?",
  "Do I need to report my bank account back home?",
];

const TOOL_LABELS: Record<string, string> = {
  check_tax_residency: "Residency calculator",
  check_fica_refund: "FICA refund calculator",
  roth_ira_limit: "Roth IRA calculator",
};

/** Renders "[2]" markers as links to the matching source. */
function withCitations(text: string, citations: Citation[]): ReactNode[] {
  const urls = new Map(citations.map((c) => [c.n, c.url]));
  return text.split(/(\[\d{1,2}\]|\*\*[^*]+\*\*)/g).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**"))
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    const n = Number(part.match(/^\[(\d{1,2})\]$/)?.[1]);
    const url = urls.get(n);
    return url ? (
      <a
        key={i}
        href={url}
        className="align-super text-xs font-semibold text-stamp underline-offset-2 hover:underline"
        aria-label={`source ${n}`}
      >
        [{n}]
      </a>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    );
  });
}

export default function AskBox({ variant = "page" }: { variant?: "page" | "panel" }) {
  const panel = variant === "panel";
  const inputId = useId();
  const [question, setQuestion] = useState("");
  const [asked, setAsked] = useState("");
  const [result, setResult] = useState<AskResponse | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function submit(e?: FormEvent, q = question) {
    e?.preventDefault();
    const text = q.trim();
    if (!text || loading) return;
    setLoading(true);
    setError("");
    setResult(null);
    setAsked(text);
    setFeedback(null);
    trackUsage("ask_start");
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question: text }),
        signal: AbortSignal.timeout(55_000),
      });
      const body = await res.json();
      if (!res.ok) setError(body.error ?? "Something went wrong.");
      else {
        setResult(body);
        trackUsage("ask_complete", body.requestId);
      }
    } catch {
      setError("Couldn't reach Pikalo. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={panel ? "" : "max-w-3xl"}>
      <form onSubmit={submit} className={panel ? "" : "ask-composer"}>
        <label htmlFor={inputId} className="font-semibold">
          Your question
        </label>
        <textarea
          id={inputId}
          rows={panel ? 2 : 3}
          maxLength={1000}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) submit(e);
          }}
          placeholder="e.g. Do I have to file anything if I had no income?"
          className="mt-2 w-full resize-y rounded-md border border-field-line bg-surface px-3 py-2 text-base text-ink placeholder:text-slate/60"
        />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate">
            Don&apos;t include your SSN, ITIN, or account numbers.
          </p>
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="button-primary disabled:opacity-50"
          >
            {loading ? "Checking IRS sources…" : "Ask"}
          </button>
        </div>
      </form>

      {!result && !loading && !error && (
        <div className="mt-6">
          <p className="text-sm font-semibold text-slate">Try one of these</p>
          <ul className={`mt-3 grid gap-3 ${panel ? "" : "sm:grid-cols-2"}`}>
            {(panel ? EXAMPLES.slice(0, 2) : EXAMPLES).map((ex) => (
              <li key={ex}>
                <button
                  type="button"
                  onClick={() => {
                    setQuestion(ex);
                    submit(undefined, ex);
                  }}
                  className="ask-example"
                >
                  {ex}
                  <Arrow className="h-4 w-4 shrink-0 text-stamp" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div aria-live="polite" className="mt-8">
        {loading && (
          <div role="status" className="answer-card">
            <p className="text-sm text-slate">Looking through IRS publications…</p>
            <div className="mt-5 space-y-3" aria-hidden="true">
              <div className="loading-bar w-full" />
              <div className="loading-bar w-5/6" />
              <div className="loading-bar w-3/5" />
            </div>
            <p className="mt-5 text-xs text-slate">
              This can take a moment. Your numbers are checked before an answer is shown.
            </p>
          </div>
        )}
        {error && (
          <div className="rounded-xl border border-amber bg-amber-soft px-5 py-4">
            <p className="text-amber">{error}</p>
            <button
              type="button"
              className="mt-3 text-sm font-semibold underline underline-offset-4"
              onClick={() => submit(undefined, asked)}
            >
              Try again
            </button>
            <p className="mt-4 text-sm text-slate">
              You can still use the{" "}
              <Link href="/check" className="underline">
                residency checker
              </Link>
              ,{" "}
              <Link href="/fica" className="underline">
                FICA refund tool
              </Link>
              , and{" "}
              <Link href="/roth" className="underline">
                Roth calculator
              </Link>
              .
            </p>
          </div>
        )}
        {result && (
          <article className="answer-card answer-enter">
            <p className="text-sm text-slate">You asked: {asked}</p>
            {result.status !== "answered" && (
              <p className="mt-3 rounded-md border border-amber bg-amber-soft px-4 py-3 text-amber">
                {result.status === "blocked"
                  ? "Held back: an answer couldn't be fully verified against IRS sources."
                  : result.status === "no_sources"
                    ? "Outside what Pikalo covers."
                    : "Couldn't finish this one."}
              </p>
            )}
            <div className="mt-4 space-y-3 leading-relaxed whitespace-pre-line">
              {withCitations(result.answer, result.citations)}
            </div>

            {result.tools.some((t) => t.ok) && (
              <p className="mt-5 text-sm text-slate">
                Numbers calculated with:{" "}
                {result.tools
                  .filter((t) => t.ok)
                  .map((t) => TOOL_LABELS[t.name] ?? t.name)
                  .join(", ")}
              </p>
            )}

            {result.citations.length > 0 && (
              <div className="mt-6 border-t border-line pt-4">
                <h2 className="text-sm font-semibold">Sources</h2>
                <ol className="mt-2 space-y-1 text-sm">
                  {result.citations.map((c) => (
                    <li key={c.n}>
                      <span className="text-slate">[{c.n}]</span>{" "}
                      <a
                        href={c.url}
                        onClick={() => trackUsage("source_open", result.requestId)}
                        className="underline underline-offset-2 hover:text-stamp"
                      >
                        {c.title}
                      </a>
                      <span className="text-slate"> — {c.section}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
            {result.status === "answered" && (
              <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line pt-4 text-xs text-slate">
                <span>Was this helpful?</span>
                {feedback ? (
                  <span role="status">Thanks for letting us know.</span>
                ) : (
                  <>
                    {["Yes", "Not quite"].map((label) => (
                      <button
                        key={label}
                        type="button"
                        className="rounded-full border border-line px-3 py-1.5 hover:border-stamp hover:bg-stamp-soft"
                        onClick={() => {
                          setFeedback(label);
                          trackUsage(
                            label === "Yes" ? "answer_helpful" : "answer_unhelpful",
                            result.requestId,
                          );
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </>
                )}
              </div>
            )}
          </article>
        )}
      </div>
    </div>
  );
}

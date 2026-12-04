/**
 * Live assistant evals. Not run in CI: they call Bedrock and cost a little.
 *
 *   # against the deployed site (no secrets needed)
 *   npm run eval:assistant -- --base https://pikalo.org
 *
 *   # locally against any allowlisted model (model bake-off); needs
 *   # EMBED_URL, EMBED_SIGNING_SECRET, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY
 *   npm run eval:assistant -- --model us.amazon.nova-lite-v1:0
 */
import { readFile, writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { ask } from "@/lib/assistant/ask";
import { converse, embedQuery } from "@/lib/assistant/embed-client";
import { retrievePassages } from "@/lib/assistant/retrieval";
import { createMcpToolRunner } from "@/lib/assistant/tools";
import {
  scoreAssistantCase,
  type AssistantCase,
  type AssistantOutput,
} from "@/lib/evals/assistant";

const { values } = parseArgs({
  options: {
    base: { type: "string" },
    model: { type: "string", default: "us.amazon.nova-micro-v1:0" },
    threshold: { type: "string", default: "1" },
    cases: { type: "string" },
    out: { type: "string" },
    only: { type: "string" },
  },
});

const cases: AssistantCase[] = JSON.parse(
  await readFile(
    values.cases ?? new URL("./gold-assistant.json", import.meta.url),
    "utf8",
  ),
).cases.filter((c: AssistantCase) => !values.only || c.id === values.only);

const threshold = Number(values.threshold);
if (!cases.length) throw new Error("No evaluation cases selected.");
if (!Number.isFinite(threshold) || threshold < 0 || threshold > 1)
  throw new Error("Threshold must be between 0 and 1.");

const tools = createMcpToolRunner();
const usage = { inputTokens: 0, outputTokens: 0 };

async function run(question: string): Promise<AssistantOutput> {
  if (values.base) {
    const res = await fetch(`${values.base}/api/ask`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ question }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }
  const r = await ask(question, {
    embed: (t) => embedQuery(t),
    retrieve: (e) => retrievePassages(e),
    converse: (req) => converse(req),
    tools,
    modelId: values.model!,
  });
  usage.inputTokens += r.usage.inputTokens;
  usage.outputTokens += r.usage.outputTokens;
  return { ...r, tools: r.toolCalls };
}

const target = values.base ?? values.model;
console.log(`Assistant evals → ${target} (${cases.length} cases)\n`);
let passed = 0;
const results: {
  id: string;
  pass: boolean;
  ms: number;
  failures: string[];
  status?: string;
}[] = [];
for (const [i, c] of cases.entries()) {
  // The site rate-limits per IP; pace requests (not counted in timings).
  if (values.base && i > 0) await new Promise((r) => setTimeout(r, 8_000));
  const started = Date.now();
  try {
    const out = await run(c.question);
    const s = scoreAssistantCase(c, out);
    if (s.pass) passed++;
    const ms = Date.now() - started;
    results.push({
      id: c.id,
      pass: s.pass,
      ms,
      failures: s.failures,
      status: out.status,
    });
    console.log(`${s.pass ? "PASS" : "FAIL"}  ${c.id}  [${out.status}, ${ms} ms]`);
    for (const f of s.failures) console.log(`      - ${f}`);
    if (!s.pass)
      console.log(`      answer: ${out.answer.slice(0, 240).replace(/\n/g, " ")}`);
  } catch (e) {
    results.push({
      id: c.id,
      pass: false,
      ms: Date.now() - started,
      failures: ["Request failed; inspect the test terminal output."],
    });
    console.log(`ERROR ${c.id}: ${e instanceof Error ? e.message : e}`);
  }
}

const rate = passed / cases.length;
console.log(`\n${passed}/${cases.length} passed (${Math.round(rate * 100)}%)`);
if (!values.base)
  console.log(`tokens: ${usage.inputTokens} in / ${usage.outputTokens} out`);
if (values.out)
  await writeFile(
    values.out,
    JSON.stringify(
      {
        target,
        generatedAt: new Date().toISOString(),
        caseFile: values.cases ?? "evals/gold-assistant.json",
        passed,
        total: cases.length,
        threshold,
        results,
      },
      null,
      2,
    ) + "\n",
  );
if (rate < threshold) process.exit(1);

import { readFile, writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { productReport, type LogRow } from "../lib/analytics/report";

const { values } = parseArgs({
  options: {
    input: { type: "string" },
    out: { type: "string" },
    model: { type: "string" },
    "input-price": { type: "string" },
    "output-price": { type: "string" },
  },
});
if (!values.input)
  throw new Error(
    "Usage: npm run report:product -- --input logs.jsonl [--out report.json] [--model ID --input-price USD_PER_MILLION --output-price USD_PER_MILLION]",
  );
const rows: LogRow[] = [];
for (const [index, line] of (await readFile(values.input, "utf8"))
  .split(/\r?\n/)
  .entries()) {
  if (!line.trim()) continue;
  try {
    const outer = JSON.parse(line);
    const row = typeof outer.message === "string" ? JSON.parse(outer.message) : outer;
    rows.push(row);
  } catch {
    throw new Error(
      `Invalid JSON log at line ${index + 1}; export structured runtime messages as JSONL.`,
    );
  }
}
const input = Number(values["input-price"]),
  output = Number(values["output-price"]);
const hasPrices =
  values.model !== undefined ||
  values["input-price"] !== undefined ||
  values["output-price"] !== undefined;
if (
  hasPrices &&
  (!values.model ||
    !Number.isFinite(input) ||
    !Number.isFinite(output) ||
    input < 0 ||
    output < 0)
)
  throw new Error("Supply a model ID and nonnegative input/output prices together.");
const report = {
  generatedAt: new Date().toISOString(),
  ...productReport(
    rows,
    hasPrices
      ? { model: values.model!, inputPerMillion: input, outputPerMillion: output }
      : undefined,
  ),
  limitations: [
    "Opt-in tab sessions are visits, not unique people or returning users.",
    "Incomplete means no observed completion in this export; blockers and consent can bias the sample.",
    "Only model tokens with complete matching usage are priced; embedding, hosting and failed-call usage are excluded.",
    "Helpful feedback is voluntary; source count does not measure citation correctness.",
    "Rates describe only the exported time window. Rejected/rate-limited requests are excluded from pipeline outcomes.",
  ],
};
const json = JSON.stringify(report, null, 2) + "\n";
if (values.out) await writeFile(values.out, json);
else process.stdout.write(json);

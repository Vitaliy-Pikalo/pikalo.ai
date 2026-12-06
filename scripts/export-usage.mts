import { writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { archiveRecords } from "../lib/analytics/archive";

const { values } = parseArgs({
  options: {
    from: { type: "string" },
    to: { type: "string" },
    out: { type: "string" },
    "exclude-sessions": {
      type: "string",
      default: "a5843fc5-e1c4-4ce5-965a-9d81e72bdd19",
    },
  },
});
if (!values.from || !values.to || !values.out)
  throw new Error(
    "Usage: npm run export:usage -- --from YYYY-MM-DD --to YYYY-MM-DD --out usage.jsonl [--exclude-sessions UUID,UUID]. Private Blob credentials must be present in the process environment.",
  );
const rows = [];
for await (const row of archiveRecords(
  values.from,
  values.to,
  new Set(values["exclude-sessions"]!.split(",").filter(Boolean)),
))
  rows.push(JSON.stringify(row));
// Write only after a complete successful read; never leave a misleading partial export.
await writeFile(values.out, rows.length ? rows.join("\n") + "\n" : "");
console.log(
  `Exported ${rows.length} consented events for ${values.from} through ${values.to} UTC. QA exclusions applied. Delete the local export after 30 days.`,
);

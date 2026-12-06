# Product quality and operations

## What is measured

The footer offers **off-by-default, tab-scoped anonymous usage sharing**. Events carry only an allowlisted page/event, a random tab ID and (for assistant outcomes) a server-generated request ID. No questions, form values, emails, account IDs or query strings. Do Not Track and Global Privacy Control suppress events. Storage/network failures never block a calculator. `/api/usage` requires same-origin JSON, rejects unknown fields, caps bodies at 1 KiB and limits each tab to 30 events/minute per instance. These are untrusted client observations, not billing or security evidence.

Calculator start means the first field change; completion means the first valid result rendered after a change, including a result that recommends further review. It does not mean someone finished filing or verified their information. Assistant completion means a response rendered, including withheld/out-of-scope responses. Pipeline request outcomes are counted separately from server logs; validation and rate-limit rejections are excluded.

## Generate a report

For consented browser events, use `npm run export:usage -- --from YYYY-MM-DD --to YYYY-MM-DD --out usage.jsonl` with private Blob credentials in the process environment. The exporter accepts UTC windows up to 31 days, reads only the usage archive, excludes the documented QA session by default, and fails on incomplete or invalid records instead of writing a partial report. Override `--exclude-sessions UUID,UUID` when more QA sessions exist. Keep credentials and exports out of Git.

For assistant pipeline latency, failures and token usage, export the hosting provider's runtime log **messages** as JSONL for the same bounded date range. Combine the usage archive with pipeline messages, avoiding duplicate browser events from runtime logs. Each line can be the JSON message itself or an object with `message` containing that JSON. Include both `console.log` and `console.error` so failures are not omitted. Deduplication uses server request IDs. Do not put logs into Git; delete exported logs after 30 days.

```sh
npm run report:product -- --input /path/to/logs.jsonl --out /path/to/report.json
# Optional model-only cost: supply current, verified per-million token prices.
npm run report:product -- --input /path/to/logs.jsonl --model MODEL_ID --input-price INPUT_USD --output-price OUTPUT_USD
```

Absent measurements remain `null`. Pricing applies only to the exact configured model. The report does not estimate embedding, hosting, tools, or unknown failed-request token usage. It withholds cost per answered request if any request lacks priced usage. Log retention/sampling is controlled by the hosting plan, so archive a complete window before it expires. Assistant pipeline logs are not a durable analytics database. Consented browser events are also archived privately in Vercel Blob with a 30-day TTL and daily expiry processing; storage failures are isolated from user flows and logged as usage_persist_failed.

## Questions this can answer

| Question                     | Evidence                                                                    | Interpretation                                                                                                               |
| ---------------------------- | --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Where do people stop?        | Per-page opt-in starts and first valid results                              | Incomplete visits, not proven abandonment. Consent, reloads, blocked events and partial exports bias the sample.             |
| What is slow or unavailable? | All pipeline outcomes, p50/p95 latency, failure stage                       | Real runtime logs only. Tests demonstrate failure behavior, not production uptime.                                           |
| Was an answer useful?        | Helpful / not quite votes linked to answered request IDs                    | Voluntary sample; not a correctness score.                                                                                   |
| What does an answer cost?    | Exact-model token usage and supplied prices                                 | Model component only; report missing usage explicitly.                                                                       |
| Are guards overblocking?     | Existing human review decisions                                             | Approved draft = guard false positive; rejected = guard justified; open = unknown. Report reviewed count alongside the rate. |
| Do citations support claims? | Human audit of each claim against the cited passage, year and applicability | Links and matching numbers alone are insufficient. No automatic correctness claim.                                           |
| Do people come back?         | Authenticated aggregate activity, if later added with disclosure            | Tab IDs cannot answer this. Waitlist signups, accounts and active users are different counts.                                |

## Review withheld answers

The existing `/review` workflow stores redacted withheld drafts and records a reviewer decision under RLS. In the correct production database, run this read-only aggregate (do not export questions):

```sql
select status, count(*) from public.withheld_answers
where created_at >= now() - interval '30 days'
group by status;
```

`approved / (approved + rejected)` is the false-positive share **among reviewed withheld drafts**. It says nothing about wrong answers that were shown. Also report open count and review coverage. The connected Supabase projects available during this change were inactive; no production review rates, account totals or traffic results were inferred.

## Citation quality and held-out evaluation

Use `evals/citation-audit.csv` for a stratified human audit: general facts, calculator-backed answers, year boundaries, ambiguous status and unsupported questions. Record the exact IRS section, relevant year, applicability, supported/unsupported claims, and the reviewer. Keep personal details out. Do not label citation correctness from a URL match or model grade.

Maintain separate development and held-out case files. Freeze the held-out file and commit before running a candidate; tune only on development failures. The runner accepts `--cases` and `--threshold 1`; never silently lower the gate or edit a held-out expectation to make a release pass. The existing live suite is a regression suite, not held-out evidence. Human-audited failures can become future development cases after the held-out run is reported.

## Failure behavior

`tests/product-quality.test.ts` injects embedding, retrieval, model and tool exceptions at the HTTP handler boundary. Every injected outage returns a generic 503, logs its stage without error text, and retains no question in metrics. The UI preserves the question, offers retry and links to the browser calculators. The client waits up to 55 seconds; provider fetches retain their own timeouts. Tool-returned `ok:false` records remain visible in the existing server metrics and are distinct from a thrown dependency outage.

Before production release, run a real staged-provider outage drill with the actual gateway and retrieval configuration. Local dependency tests cannot establish infrastructure failover or production availability.

## UI references

Reviewed [Radix Themes](https://github.com/radix-ui/themes) for consistent controls and [Vaul](https://github.com/emilkowalski/vaul) for interaction patterns. The implementation uses original CSS and existing components; no source was copied and no UI dependency was added. Motion is restrained and respects reduced-motion preferences. The landing-page W-2 is clearly marked as an example; no live refund or usage figures are invented.

## Private usage archive

Only Vercel production requests are archived; preview and development events stay out of production measurements. The collector schedules a private archive write after the HTTP response using Next.js `after`. Every write is validated again, uses a unique object name and sets `ttlDays: 30`. Expiry is processed daily by the provider. No public read endpoint is added. The provider credentials remain server-side. Runtime messages distinguish archive success from failure without including storage URLs, credentials or error bodies. A 204 response means the event was accepted, not proof that the later archive write succeeded. Monitor `usage_persist_failed` alongside store quota; collection is best effort and must never block a calculator.

The private store is `pikalo-consented-usage` in Vercel `iad1`. The QA session excluded by the exporter is `a5843fc5-e1c4-4ce5-965a-9d81e72bdd19`. Stored events still represent opt-in tab visits, not unique people or returning users. No genuine visitor results should be inferred from synthetic deployment checks.

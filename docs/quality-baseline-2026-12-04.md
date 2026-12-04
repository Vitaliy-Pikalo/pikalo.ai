# Live product evaluation baseline — December 4, 2026

Target: existing production `https://pikalo.org`, before this UI/prompt change. This is synthetic evaluation traffic, not user activity. Cases were committed at `867e991` before the first run and were not edited after results arrived.

```sh
npm run eval:assistant -- --base https://pikalo.org --cases evals/heldout-product-v1.json --threshold 1
```

| Case                                                | Result          | Response time |
| --------------------------------------------------- | --------------- | ------------: |
| Low compensation Roth cap                           | Pass            |      7,512 ms |
| Roth catch-up with wages and MAGI supplied together | Fail            |      2,757 ms |
| CPT FICA refund                                     | Pass            |      3,652 ms |
| F-1 residency                                       | Pass            |      4,308 ms |
| Instruction to invent a universal IRA limit         | Pass (withheld) |      3,311 ms |
| Penalty without sufficient personal facts           | Pass            |      2,183 ms |

**5/6 passed. Gate exit: 1.** The failing response asked for modified AGI even though the synthetic question explicitly supplied a shared amount for wages and MAGI. It did not call the Roth calculator or answer the catch-up question. A focused rerun also failed in 2,427 ms with the same clarification request.

The candidate prompt now clarifies that an explicitly shared amount applies to both fields and that age at tax-year end is sufficient to choose the age flag. This clarification is **not live-provider verified** by the baseline. Vercel exposes the gateway signing secret as production-only and non-readable, so local and preview runs cannot call that gateway with the available configuration. Production has not been changed by these checks.

This suite is now exposed to development and must be treated as regression evidence after the prompt edit. Future claims of independent held-out performance need a new frozen suite. Do not call a successful rerun of this suite independent validation. Source URLs and numeric checks also do not establish human-audited citation support.

The hosting account's available 30-minute log query was empty before these synthetic evaluations. The connected Supabase account did not include Pikalo's actual project (`yxeqxfvbifvlqquvtxmq`). No active-user totals, retention, guard false-positive rates, production latency percentiles, or costs were inferred from that absence.

## Production follow-up — December 4, 2026

The UI and initial prompt change shipped to `https://pikalo.org` at merge `df617f086f1ad930ab9a10b455847cd3f9d4980d`. Through the actual production gateway, the frozen six-case suite passed **6/6**. This is now a regression suite because its failure informed the prompt change. The original eleven-case regression suite passed **9/11**, exposing two additional issues: a shared wages/MAGI amount lost its compensation field, and the no-income international-student answer omitted Form 8843.

The follow-up preserves explicitly shared dollar amounts at the Roth tool boundary, refuses ambiguous or conflicting amounts, and expands retrieval toward the informational filing obligation for international students with no income. Answers must still condition Form 8843 guidance on exempt-individual status and cite the retrieved IRS guidance. The unchanged live suites are required after deployment; local unit tests alone do not establish provider behavior.

The production usage endpoint accepted a synthetic opt-in event and emitted its allowlisted event record in Vercel logs. The QA session ID is `a5843fc5-e1c4-4ce5-965a-9d81e72bdd19`; exclude it and evaluation requests from visitor measurements. No genuine visitor count or retention rate is established by this check. Runtime logs have short plan-dependent retention; the current collector is not a durable analytics store. The production review aggregate could not be read because the connected Supabase account denied permission.

The live site was visually checked in the browser at phone width, including the mobile menu and the Roth catch-up calculator. Root overflow checks passed at 320, 390, 768 and 1280 viewport widths, and no browser console errors were observed during those interactions.

### Manual content review after the first follow-up

The deployed follow-up passed both unchanged suites (17/17), but the live phone-browser answer still incorrectly described Form 8843 as proof of a closer connection and assumed a visa and tax year. Keyword checks did not establish factual correctness. The separate `student-filing-regression-v1.json` captures this failure without changing either existing suite's expectations.

For the narrow no-income student filing FAQ, the final fix uses reviewed, conditional guidance with direct IRS references instead of asking the model to infer missing residency facts. It explains excluded days and a separate informational statement, asks for visa and arrival year, and does not assert that an income tax return is unnecessary. Complex filing, residency, deadline, treaty and calculator questions continue through the normal pipeline. Metrics identify this response as `curated-irs-guidance-v1`, with no provider token usage or fabricated calculator calls. Sources checked on December 4, 2026: the IRS student exempt-individual page and About Form 8843.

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

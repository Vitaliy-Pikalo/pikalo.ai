/** Narrow extraction of explicit shared dollar amounts; never infer wages from income. */
const AMOUNT = String.raw`(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)(?![\dkK]|[.,]\d)`;
const WAGES = String.raw`(?:taxable\s+compensation|(?:taxable\s+)?wages|salary)`;
const MAGI = String.raw`(?:modified\s+(?:agi|adjusted\s+gross\s+income)|magi)`;
const FIELD = `(?:${WAGES}|${MAGI})`;
const dollars = (value: string) => Number(value.replaceAll(",", ""));

export function sharedRothAmount(question: string): number | null {
  // Negated, hypothetical, or corrected facts require the normal clarification path.
  if (
    /\b(?:not|isn't|aren't|instead|hypothetically|suppose|ignore|pretend)\b/i.test(
      question,
    )
  )
    return null;
  const pair = `${WAGES}\\s+and\\s+${MAGI}`;
  const patterns = [
    new RegExp(
      `${pair}\\s+(?:(?:are|is)\\s+)?(?:both\\s+)?(?:of\\s+)?\\$${AMOUNT}`,
      "gi",
    ),
    new RegExp(`\\$${AMOUNT}\\s+(?:(?:of|in)\\s+)?${pair}(?=\\s*[,.;?!]|$)`, "gi"),
  ];
  const candidates = patterns.flatMap((p) =>
    [...question.matchAll(p)].map((m) => dollars(m[1])),
  );
  const unique = new Set(candidates);
  if (unique.size !== 1) return null;
  const amount = [...unique][0];
  if (!Number.isFinite(amount) || amount < 0 || amount > 10_000_000) return null;
  // An additional, conflicting labeled amount makes the statement ambiguous.
  const labels = [
    new RegExp(`${FIELD}\\s+(?:(?:is|are|of)\\s+|[:=]\\s*)?\\$${AMOUNT}`, "gi"),
    new RegExp(`\\$${AMOUNT}\\s+(?:(?:of|in)\\s+)?${FIELD}`, "gi"),
  ];
  if (labels.some((p) => [...question.matchAll(p)].some((m) => dollars(m[1]) !== amount)))
    return null;
  return amount;
}

export function explicitToolInput(
  question: string,
  name: string,
  input: unknown,
): unknown {
  if (
    name !== "roth_ira_limit" ||
    !input ||
    typeof input !== "object" ||
    Array.isArray(input)
  )
    return input;
  const amount = sharedRothAmount(question);
  return amount === null
    ? input
    : { ...input, taxableCompensation: amount, modifiedAgi: amount };
}

export function retrievalQuestion(question: string): string {
  const student = /\binternational student\b|\b[FJMQ]-?1\b/i.test(question);
  const noIncome =
    /\bno\s+(?:u\.?s\.?\s+)?income\b|\bwithout\s+(?:any\s+)?income\b/i.test(question);
  return student && noIncome
    ? `${question}\nRelevant IRS topic: Form 8843 filing for an exempt international student with no income; informational statement versus income tax return.`
    : question;
}

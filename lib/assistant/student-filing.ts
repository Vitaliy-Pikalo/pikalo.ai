/**
 * Reviewed FAQ for a common, ambiguous filing question. Source-checked 2026-12-04.
 * A fixed conditional explanation avoids inventing visa, arrival year or residency.
 * Complex questions continue through the normal retrieval/calculator pipeline.
 */
export function studentFilingGuidance(question: string) {
  const student = /\binternational student\b|\b[FJMQ]-?1\b/i.test(question);
  const noIncome =
    /\bno\s+(?:u\.?s\.?\s+)?income\b|\bwithout\s+(?:any\s+)?income\b/i.test(question);
  const filing = /\bfil(?:e|ing)\b|\bforms?\b/i.test(question);
  const otherTopic =
    /\broth\b|\bira\b|\bfica\b|social security|medicare|\bfbar\b|treaty|spouse|married|\bresiden(?:t|cy)\b|\bdays?\b|presence|penalty|deadline|\blate\b|refund|8840|closer connection|\bstate\b|1040/i.test(
      question,
    );
  if (!student || !noIncome || !filing || otherTopic) return null;
  return {
    answer:
      "Possibly. If you qualify to exclude days in the U.S. as an exempt student, the IRS requires Form 8843 even when you are not required to file an income tax return. In that case, you send Form 8843 separately. [1]\n\n" +
      "Form 8843 explains why your days are excluded from the substantial presence test, which helps determine tax residency. It is a separate informational statement. [2]\n\n" +
      "I cannot determine all your filing obligations from no U.S. income alone. What visa status do you hold, and in what year did you first arrive in that status? Your school's international office can help check which requirements apply.",
    citations: [
      {
        n: 1,
        title: "IRS: Exempt individual – Who is a student",
        section: "Filing Form 8843 when excluding student days",
        url: "https://www.irs.gov/individuals/international-taxpayers/exempt-individual-who-is-a-student",
      },
      {
        n: 2,
        title: "IRS: About Form 8843",
        section: "Purpose of Form 8843",
        url: "https://www.irs.gov/forms-pubs/about-form-8843",
      },
    ],
  };
}

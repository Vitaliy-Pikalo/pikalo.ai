import { describe, expect, it } from "vitest";
import {
  explicitToolInput,
  retrievalQuestion,
  sharedRothAmount,
} from "@/lib/assistant/question-facts";
import { createMcpToolRunner } from "@/lib/assistant/tools";

describe("explicit shared calculator facts", () => {
  it.each([
    ["Single, wages and modified AGI of $160,000.", 160000],
    ["I have $60,000 wages and modified AGI.", 60000],
    ["Taxable wages and MAGI are both $2,000.", 2000],
    ["$2,000 of taxable wages and modified AGI. No prior IRA contributions.", 2000],
  ])("copies an explicit shared amount from %s", (q, amount) =>
    expect(sharedRothAmount(q as string)).toBe(amount),
  );
  it.each([
    "Wages $50,000 and modified AGI $160,000.",
    "$50,000 wages and modified AGI is $160,000.",
    "Wages and modified AGI of $160,000, but taxable compensation is $50,000.",
    "My wages and MAGI are not $160,000.",
    "Wages and modified AGI of $160k.",
    "My income is $160,000.",
  ])("does not infer or overwrite ambiguous facts: %s", (q) =>
    expect(sharedRothAmount(q)).toBeNull(),
  );
  it("corrects a dropped compensation field before the real MCP calculator runs", async () => {
    const input = explicitToolInput(
      "Single filer, age 30, wages and modified AGI of $160,000, no other IRA contributions.",
      "roth_ira_limit",
      {
        taxYear: 2026,
        filingStatus: "single",
        age50OrOlder: false,
        taxableCompensation: 0,
        modifiedAgi: 160000,
        otherIraContributions: 0,
      },
    );
    const result = await createMcpToolRunner().call("roth_ira_limit", input);
    expect(result.ok).toBe(true);
    expect(result.output).toMatchObject({ maxContribution: 4000 });
  });
  it("leaves other tools and distinct amounts alone", () => {
    const input = { taxableCompensation: 50000, modifiedAgi: 160000 };
    expect(
      explicitToolInput(
        "Wages $50,000 and modified AGI $160,000.",
        "roth_ira_limit",
        input,
      ),
    ).toBe(input);
    expect(
      explicitToolInput("Wages and MAGI of $60,000.", "check_fica_refund", input),
    ).toBe(input);
  });
});
describe("student filing retrieval", () => {
  it("retrieves informational filing obligations alongside the unchanged question", () => {
    const question =
      "I'm an international student with no U.S. income. Do I still need to file anything?";
    expect(retrievalQuestion(question)).toContain(question);
    expect(retrievalQuestion(question)).toContain("Form 8843");
  });
  it("does not broaden unrelated or domestic-student questions", () => {
    for (const q of [
      "I am a student with no income.",
      "I'm an international student with income.",
      "What is a Roth IRA?",
    ])
      expect(retrievalQuestion(q)).toBe(q);
  });
});

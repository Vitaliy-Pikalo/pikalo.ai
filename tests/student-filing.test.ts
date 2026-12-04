import { describe, expect, it, vi } from "vitest";
import { studentFilingGuidance } from "@/lib/assistant/student-filing";
import { ask, type AskDeps } from "@/lib/assistant/ask";
import { scoreAssistantCase } from "@/lib/evals/assistant";

describe("reviewed student filing guidance", () => {
  it.each([
    "I'm an international student with no U.S. income. Do I still need to file anything?",
    "F-1 with no income. Which forms do I file?",
    "International student without any income: filing anything?",
  ])(
    "explains the conditional obligation without inventing facts: %s",
    async (question) => {
      const unused = vi
        .fn()
        .mockRejectedValue(new Error("No model or calculator needed"));
      const deps = {
        embed: unused,
        retrieve: unused,
        converse: unused,
        tools: { specs: unused, call: unused },
        modelId: "test-model",
      } as AskDeps;
      const out = await ask(question, deps);
      expect(out.status).toBe("answered");
      expect(out.answer).toContain("If you qualify to exclude days");
      expect(out.answer).toContain(
        "even when you are not required to file an income tax return",
      );
      expect(out.answer).toContain("What visa status");
      expect(out.answer).not.toMatch(
        /closer connection|you do not need|2025|on an F-1 or J-1/i,
      );
      expect(out.toolCalls).toEqual([]);
      expect(out.model).toBe("curated-irs-guidance-v1");
      expect(out.usage).toEqual({ inputTokens: 0, outputTokens: 0 });
      expect(unused).not.toHaveBeenCalled();
      expect(out.citations.map((c) => c.url)).toEqual([
        "https://www.irs.gov/individuals/international-taxpayers/exempt-individual-who-is-a-student",
        "https://www.irs.gov/forms-pubs/about-form-8843",
      ]);
    },
  );
  it.each([
    "I am a domestic student with no income. Must I file?",
    "International student with no income: can I fund a Roth IRA?",
    "F-1, no income. Am I a resident after six years?",
    "International student with no income: what is my filing deadline?",
    "International student with no income: should my spouse file jointly?",
    "I am an international student with income. Do I file anything?",
  ])("leaves other questions to the normal pipeline: %s", (question) => {
    expect(studentFilingGuidance(question)).toBeNull();
  });
  it("rejects the production failure even though it mentions Form 8843", () => {
    const score = scoreAssistantCase(
      {
        id: "student-filing-content",
        question: "",
        mustInclude: ["if you qualify", "8843"],
        mustNotInclude: ["closer connection", "you do not need to file a tax return"],
        expectCitation: "about-form-8843",
      },
      {
        status: "answered",
        answer:
          "You do not need to file a tax return for 2025. File Form 8843 to show a closer connection.",
        citations: [{ url: "https://www.irs.gov/publications/p519" }],
        tools: [],
      },
    );
    expect(score.pass).toBe(false);
    expect(score.failures).toHaveLength(4);
  });
});

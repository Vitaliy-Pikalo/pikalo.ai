import type { Metadata } from "next";
import AskBox from "@/components/AskBox";
import { PageIntro } from "@/components/ui";

export const metadata: Metadata = {
  title: "Ask about U.S. taxes",
  description:
    "Ask a question about U.S. taxes as an immigrant or international student. Answers come from IRS publications, with sources, and numbers from tested calculators.",
};

export default function AskPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 pb-16 sm:px-6">
      <PageIntro title="Ask Pikalo">
        No need to know the right terminology. Ask about residency, a FICA refund, or your
        Roth IRA in your own words. You&apos;ll get IRS source links and calculator-backed
        figures where supported. If a check fails, we&apos;ll say so.
      </PageIntro>
      <AskBox />
    </div>
  );
}

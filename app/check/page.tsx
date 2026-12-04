import type { Metadata } from "next";
import { Suspense } from "react";
import ResidencyChecker from "@/components/ResidencyChecker";
import { getMyFacts } from "@/lib/profile/load";
import { PageIntro } from "@/components/ui";

export const metadata: Metadata = {
  title: "U.S. tax residency checker",
  description:
    "Find out if you're a resident or nonresident alien for U.S. taxes using the substantial presence test from IRS Publication 519.",
};

export default function CheckPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 pb-16 sm:px-6">
      <PageIntro title="U.S. tax residency checker">
        Answer a few questions to see whether you&apos;re likely a resident or nonresident
        alien under the green card and substantial presence tests. Nothing you enter is
        sent to us unless you sign in and save it.
      </PageIntro>
      <Suspense fallback={<ResidencyChecker />}>
        <WithSaved />
      </Suspense>
    </div>
  );
}

/** Signed in: start from saved answers. Signed out: the plain calculator. */
async function WithSaved() {
  const me = await getMyFacts();
  return <ResidencyChecker initial={me.facts} signedIn={me.signedIn} />;
}

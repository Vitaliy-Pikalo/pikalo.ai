import Link from "next/link";
import Arrow from "@/components/Arrow";
import SituationPicker from "@/components/SituationPicker";
import W2Example from "@/components/W2Example";
import WaitlistForm from "@/components/WaitlistForm";

const TOOLS = [
  {
    n: "01",
    href: "/check",
    title: "Know where you stand.",
    label: "Tax residency",
    body: "Resident or nonresident? Understand which rules apply to you before you file.",
    tag: "Start here",
    icon: "◎",
  },
  {
    n: "02",
    href: "/fica",
    title: "Check what’s yours.",
    label: "FICA refund",
    body: "Find out whether Social Security and Medicare taxes were withheld when they shouldn’t have been.",
    tag: "Have your W-2 handy",
    icon: "↗",
  },
  {
    n: "03",
    href: "/roth",
    title: "Plan a little ahead.",
    label: "Roth IRA",
    body: "See your 2026 contribution limit, with the income and filing rules explained along the way.",
    tag: "Look ahead",
    icon: "◷",
  },
];

export default function Home() {
  return (
    <>
      <section className="hero-section">
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 pt-14 pb-16 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:gap-20 lg:pt-24 lg:pb-24">
          <div className="hero-copy">
            <span className="eyebrow">
              <span className="h-1.5 w-1.5 rounded-full bg-stamp" /> A fresh start. A
              clearer picture.
            </span>
            <h1 className="hero-title mt-7">
              New here?
              <br />
              Make yourself
              <br />
              <em>at home.</em>
            </h1>
            <p className="mt-7 max-w-[43ch] text-[17px] leading-[1.8] text-slate">
              U.S. taxes can feel like a whole new language. We help you understand your
              status, check for a refund, and take your next step with confidence.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="#start" className="button-primary">
                Find my starting point <Arrow />
              </Link>
              <Link href="/ask" className="button-secondary">
                Ask Pikalo <span aria-hidden="true">↗</span>
              </Link>
            </div>
            <p className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate">
              <span>✓ Free to use</span>
              <span>✓ No SSN needed</span>
              <span>✓ IRS sources included</span>
            </p>
          </div>
          <W2Example />
        </div>
      </section>

      <section aria-label="Sources" className="border-y border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-5 px-5 py-6 sm:px-6">
          <p className="text-xs font-semibold tracking-wide text-slate">
            A clear answer starts with a reliable source.
          </p>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-slate">
            {[
              {
                label: "IRS Publication 519",
                url: "https://www.irs.gov/publications/p519",
              },
              {
                label: "IRS Publication 590-A",
                url: "https://www.irs.gov/publications/p590a",
              },
              { label: "IRS Form 843", url: "https://www.irs.gov/instructions/i843" },
            ].map((s) => (
              <a
                key={s.url}
                href={s.url}
                className="inline-flex items-center gap-1.5 hover:text-stamp"
              >
                {s.label} <span aria-hidden="true">↗</span>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-6 lg:py-24">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="section-kicker">Less guesswork. More clarity.</p>
            <h2 className="section-title mt-3">Small steps. Real peace of mind.</h2>
          </div>
          <p className="max-w-[31ch] text-sm leading-relaxed text-slate">
            Simple tools for the questions you didn’t know who to ask.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {TOOLS.map((t) => (
            <Link key={t.href} href={t.href} className="tool-card group">
              <div className="flex items-center justify-between">
                <span className="tool-icon" aria-hidden="true">
                  {t.icon}
                </span>
                <span className="text-xs text-slate">{t.n} /</span>
              </div>
              <p className="mt-8 text-xs font-semibold text-stamp">{t.label}</p>
              <h3 className="mt-2 text-xl font-semibold tracking-tight">{t.title}</h3>
              <p className="mt-3 text-sm leading-[1.8] text-slate">{t.body}</p>
              <div className="mt-7 flex items-center justify-between border-t border-line pt-4">
                <span className="text-xs text-slate">{t.tag}</span>
                <Arrow className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section id="start" className="scroll-mt-24 border-y border-line bg-surface">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-6">
          <p className="section-kicker">Your story matters</p>
          <h2 className="section-title mt-3">Let’s start with you.</h2>
          <p className="mt-4 mb-9 max-w-[54ch] leading-relaxed text-slate">
            Different paths come with different rules. Choose what sounds like you, and
            we’ll point you in the right direction.
          </p>
          <SituationPicker />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-6 lg:py-24">
        <div className="trust-panel grid gap-12 p-7 sm:p-12 lg:grid-cols-2">
          <div>
            <p className="section-kicker">Meet your guide</p>
            <h2 className="section-title mt-4">
              A question is always
              <br />a good place to start.
            </h2>
            <p className="mt-5 max-w-[42ch] text-sm leading-[1.9] text-slate">
              Ask in your own words. Pikalo looks through IRS publications, uses
              calculators for your figures, and links the sources so you can check them
              yourself.
            </p>
            <Link href="/ask" className="button-primary mt-7">
              Let’s talk it through <Arrow />
            </Link>
          </div>
          <div className="space-y-5">
            {[
              {
                n: "01",
                title: "Sources you can open",
                body: "Follow the IRS links behind an answer and read the original guidance.",
              },
              {
                n: "02",
                title: "Calculations you can check",
                body: "Purpose-built calculators handle your numbers using the rules they support.",
              },
              {
                n: "03",
                title: "Room to say “I’m not sure”",
                body: "When a check fails, Pikalo holds the draft back and points you toward a useful next step.",
              },
            ].map((c) => (
              <div
                className="flex gap-4 border-b border-line pb-5 last:border-0 last:pb-0"
                key={c.n}
              >
                <span className="pt-1 text-xs font-medium text-stamp">{c.n}</span>
                <div>
                  <h3 className="text-sm font-semibold">{c.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate">{c.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-5 pb-12 sm:px-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-line bg-surface p-7 sm:p-9">
          <p className="section-kicker">A place to pick up where you left off</p>
          <h2 className="mt-4 text-2xl font-semibold tracking-tight">
            Your details. Your next step.
          </h2>
          <p className="mt-4 text-sm leading-[1.8] text-slate">
            Save the answers you choose to share and prefill your calculators next time.
            Sign in with an email link. Stay in control of what you keep.
          </p>
          <Link
            href="/login?next=%2Faccount"
            className="mt-6 inline-flex items-center gap-3 text-sm font-semibold"
          >
            Create your free account <Arrow />
          </Link>
        </div>
        <div
          id="waitlist"
          className="scroll-mt-24 rounded-3xl border border-line p-7 sm:p-9"
        >
          <p className="section-kicker">One less thing to remember</p>
          <h2 className="mt-4 text-2xl font-semibold tracking-tight">
            A heads-up for tax season.
          </h2>
          <p className="mt-3 mb-6 text-sm leading-relaxed text-slate">
            Get occasional updates and reminders from Pikalo.
          </p>
          <WaitlistForm />
        </div>
      </section>
    </>
  );
}

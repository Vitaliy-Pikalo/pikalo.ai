"use client";

import { useState } from "react";
import Link from "next/link";
import Arrow from "@/components/Arrow";

const BOXES = [
  { n: "1", label: "Wages, tips, other compensation", value: "18,400.00" },
  { n: "2", label: "Federal income tax withheld", value: "1,212.00" },
  { n: "3", label: "Social security wages", value: "18,400.00" },
  { n: "4", label: "Social security tax withheld", value: "1,140.80", hit: true },
  { n: "5", label: "Medicare wages and tips", value: "18,400.00" },
  { n: "6", label: "Medicare tax withheld", value: "266.80", hit: true },
];

export default function W2Example() {
  const [highlight, setHighlight] = useState(true);
  return (
    <figure className="w2-scene">
      <div className="w2-orbit" aria-hidden="true" />
      <div className="w2-document">
        <div className="mb-6 flex items-center justify-between gap-3">
          <span className="text-[10px] font-semibold tracking-[0.13em] text-slate uppercase">
            A little clarity goes a long way
          </span>
          <span className="rounded-full border border-line px-2 py-1 text-[10px] text-slate">
            EXAMPLE
          </span>
        </div>
        <div className="flex items-end justify-between border-b border-line pb-4">
          <div>
            <p className="text-2xl font-bold tracking-tight">Your W-2, decoded.</p>
            <p className="mt-1 text-xs text-slate">Wage and Tax Statement · 2026</p>
          </div>
          <span className="text-3xl text-stamp" aria-hidden="true">
            ↗
          </span>
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-2.5">
          {BOXES.map((b) => (
            <div
              key={b.n}
              className={`w2-box ${highlight && b.hit ? "w2-box-active" : ""}`}
            >
              <dt className="text-[10px] leading-relaxed text-slate">
                <span className="mr-1 font-bold">{b.n}</span>
                {b.label}
              </dt>
              <dd className="mt-2 text-lg font-semibold tracking-tight tabular-nums">
                {b.value}
              </dd>
            </div>
          ))}
        </dl>
        <button
          type="button"
          aria-pressed={highlight}
          onClick={() => setHighlight(!highlight)}
          className="mt-5 flex w-full items-center justify-between rounded-xl bg-paper px-3 py-3 text-left text-xs font-medium"
        >
          Highlight the taxes to check{" "}
          <span className={`toggle ${highlight ? "toggle-on" : ""}`} aria-hidden="true">
            <span />
          </span>
        </button>
      </div>
      <div className="w2-refund">
        <div className="flex items-center gap-2 text-xs font-semibold text-stamp">
          <span
            className="flex h-5 w-5 items-center justify-center rounded-full bg-stamp-soft"
            aria-hidden="true"
          >
            ✓
          </span>{" "}
          A refund worth checking
        </div>
        <p className="mt-2 text-[2.5rem] leading-tight font-semibold tracking-[-0.05em]">
          $1,407.60
        </p>
        <p className="mt-1 text-xs leading-relaxed text-slate">
          Potential FICA refund in this example.
        </p>
        <Link
          href="/fica"
          className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs font-semibold"
        >
          Check your own W-2 <Arrow />
        </Link>
      </div>
      <figcaption className="mt-5 max-w-[34ch] text-xs leading-relaxed text-slate">
        Illustration: an eligible nonresident F-1 student on CPT in their second calendar
        year. Your result depends on your circumstances.
      </figcaption>
    </figure>
  );
}

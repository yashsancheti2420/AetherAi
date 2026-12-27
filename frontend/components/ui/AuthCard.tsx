"use client";

import React from "react";
import Link from "next/link";
import { AetherLogo } from "./primitives";

export function AuthShell({
  badge,
  headline,
  subtitle,
  switchLabel,
  switchHref,
  children,
}: {
  badge: string;
  headline: string;
  subtitle: string;
  switchLabel: string;
  switchHref: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-bg text-ink relative flex flex-col">
      <div className="auth-glow" />
      <header className="relative z-10 px-4 sm:px-6 md:px-10 min-h-[76px] py-3 flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="hover:opacity-80">
          <AetherLogo size={20} />
        </Link>
        <Link href={switchHref} className="aether-pill">
          {switchLabel}
        </Link>
      </header>

      {/* Hairline with centered + mark matching the landing reference */}
      <div className="relative mx-4 sm:mx-6 md:mx-10 h-px bg-line">
        <span className="absolute left-1/2 -translate-x-1/2 -top-3 bg-bg px-2 font-mono text-sm text-mid">
          +
        </span>
      </div>

      <main className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-6 py-8 sm:py-12">
        <div className="w-full max-w-xl">
          <div className="mb-6 flex justify-start">
            <img
              src="/aether-logo-full.png"
              alt="AETHER AI — Educational Intelligence System"
              className="w-56 sm:w-64 h-auto rounded-xl border border-line"
            />
          </div>
          <div className="mono-meta uppercase mb-3">{badge}</div>
          <h1 className="text-[36px] sm:text-[46px] md:text-[56px] font-normal tracking-[-0.045em] leading-[1.04]">
            {headline}
          </h1>
          <p className="mt-3 text-base text-mid leading-relaxed">{subtitle}</p>
          <div className="mt-7 sm:mt-9 aether-card p-6 sm:p-8 md:p-9">{children}</div>
        </div>
      </main>
    </div>
  );
}

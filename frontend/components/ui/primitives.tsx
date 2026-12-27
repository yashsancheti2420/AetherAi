"use client";

import React from "react";

export function AetherLogo({ size = 23 }: { size?: number }) {
  const iconSize = Math.max(28, Math.round(size * 1.55));
  return (
    <span className="inline-flex items-center gap-3 select-none">
      <img
        src="/aether-mark.png"
        alt="AETHER AI"
        width={iconSize}
        height={iconSize}
        className="rounded-lg object-cover shrink-0"
        style={{ width: iconSize, height: iconSize }}
      />
      <span
        className="font-semibold tracking-[0.09em]"
        style={{ fontSize: size }}
      >
        AETHER
      </span>
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; color: string }> = {
    mastered: { label: "Mastered", color: "var(--mastered)" },
    in_progress: { label: "In progress", color: "var(--progress)" },
    needs_work: { label: "Needs focus", color: "var(--warn)" },
    not_started: { label: "Not started", color: "var(--mid)" },
    overdue: { label: "Overdue", color: "var(--err)" },
    due: { label: "Due today", color: "var(--warn)" },
    scheduled: { label: "Scheduled", color: "var(--progress)" },
    completed: { label: "Completed", color: "var(--mastered)" },
    active: { label: "Active", color: "var(--mastered)" },
    paused: { label: "Paused", color: "var(--warn)" },
    archived: { label: "Archived", color: "var(--mid)" },
    suspended: { label: "Suspended", color: "var(--err)" },
    draft: { label: "Draft", color: "var(--mid)" },
    published: { label: "Published", color: "var(--mastered)" },
    submitted: { label: "Pending review", color: "var(--warn)" },
    returned: { label: "Returned", color: "var(--mastered)" },
    open: { label: "Open", color: "var(--warn)" },
    investigating: { label: "Investigating", color: "var(--progress)" },
    resolved: { label: "Resolved", color: "var(--mastered)" },
  };
  const info = map[status] || { label: status.replace(/_/g, " "), color: "var(--mid)" };
  return (
    <span
      className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[14px] font-mono border whitespace-nowrap"
      style={{ borderColor: info.color, color: info.color }}
    >
      <span
        className="w-2.5 h-2.5 rounded-full"
        style={{ background: info.color }}
      />
      {info.label}
    </span>
  );
}

export function MasteryBar({ value, color }: { value: number; color?: string }) {
  const pct = Math.max(0, Math.min(100, value));
  const barColor =
    color ||
    (pct >= 80 ? "var(--mastered)" : pct >= 45 ? "var(--progress)" : "var(--warn)");
  return (
    <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: "var(--line)" }}>
      <div
        className="h-full rounded-full transition-all duration-300"
        style={{ width: `${pct}%`, background: barColor }}
      />
    </div>
  );
}

export function MetricCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: string | number;
  sub?: string;
}) {
  return (
    <div className="aether-card p-6 sm:p-7">
      <div className="mono-meta uppercase">{label}</div>
      <div className="mt-3 text-[36px] sm:text-[42px] font-normal tracking-[-0.03em] leading-none">
        {value}
      </div>
      {sub && <div className="mt-3 text-sm text-mid">{sub}</div>}
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-6 pb-8 mb-8 border-b border-line">
      <div className="min-w-0">
        {eyebrow && <div className="mono-meta uppercase mb-2.5">{eyebrow}</div>}
        <h1 className="text-[32px] sm:text-[40px] md:text-[48px] font-normal tracking-[-0.04em] leading-[1.08] break-words">
          {title}
        </h1>
        {subtitle && <p className="mt-3 text-base text-mid max-w-3xl leading-relaxed">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">{actions}</div>}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="aether-card p-12 text-center">
      <div className="text-xl font-medium">{title}</div>
      <p className="text-base text-mid mt-2 max-w-lg mx-auto">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function SimpleMarkdown({ text }: { text: string }) {
  const blocks = text.split(/```[\w]*\n?/);
  return (
    <div className="space-y-4 text-[18px] leading-[1.72]">
      {blocks.map((block, bi) => {
        if (bi % 2 === 1) {
          return (
            <pre
              key={bi}
              className="p-5 rounded-lg border border-line font-mono text-[14.5px] leading-relaxed overflow-x-auto"
              style={{ background: "var(--bg)" }}
            >
              <code>{block.trim()}</code>
            </pre>
          );
        }
        return (
          <div key={bi} className="space-y-3">
            {block
              .split("\n")
              .filter((ln) => ln.trim() !== "")
              .map((line, li) => {
                if (line.startsWith("### ")) {
                  return (
                    <h3 key={li} className="text-[22px] font-medium tracking-[-0.02em] pt-3">
                      {line.slice(4)}
                    </h3>
                  );
                }
                if (line.trim() === "---") {
                  return <hr key={li} className="border-line my-4" />;
                }
                if (line.startsWith("> ")) {
                  return (
                    <blockquote
                      key={li}
                      className="pl-4 border-l-2 border-line text-mid italic text-[15.5px]"
                    >
                      {line.slice(2)}
                    </blockquote>
                  );
                }
                if (line.startsWith("- ") || /^\d+\.\s/.test(line)) {
                  return (
                    <div key={li} className="flex gap-3 pl-1">
                      <span className="text-mid font-mono text-sm mt-0.5 shrink-0">
                        {line.startsWith("- ") ? "·" : line.match(/^\d+\./)?.[0]}
                      </span>
                      <span>{renderInline(line.replace(/^(-\s+|\d+\.\s+)/, ""))}</span>
                    </div>
                  );
                }
                return <p key={li}>{renderInline(line)}</p>;
              })}
          </div>
        );
      })}
    </div>
  );
}

function renderInline(line: string): React.ReactNode {
  const parts = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return parts.map((p, i) => {
    if (p.startsWith("**") && p.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-ink">
          {p.slice(2, -2)}
        </strong>
      );
    }
    if (p.startsWith("*") && p.endsWith("*")) {
      return (
        <em key={i} className="italic">
          {p.slice(1, -1)}
        </em>
      );
    }
    if (p.startsWith("`") && p.endsWith("`")) {
      return (
        <code
          key={i}
          className="px-2 py-0.5 rounded font-mono text-[14px] border border-line"
        >
          {p.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={i}>{p}</React.Fragment>;
  });
}

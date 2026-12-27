"use client";

import React, { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiFetch } from "@/lib/api";
import { PageHeader, StatusBadge } from "@/components/ui/primitives";

export default function RevisionCenterPage() {
  const [data, setData] = useState<any>(null);
  const [feedback, setFeedback] = useState("");
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});

  const load = () => {
    apiFetch("/student/revision").then(setData).catch(() => {});
  };
  useEffect(load, []);

  const complete = async (id: string, score: number) => {
    const res = await apiFetch(`/student/revision/${id}/complete`, {
      method: "POST",
      body: JSON.stringify({ score }),
    });
    setFeedback(
      `Revision recorded. Mastery updated ${res.mastery_before_pct}% → ${res.mastery_after_pct}%. Next review in ${res.next_interval_days} days.`
    );
    load();
  };

  const reschedule = async (id: string, days: number) => {
    await apiFetch(`/student/revision/${id}/reschedule`, {
      method: "POST",
      body: JSON.stringify({ days }),
    });
    setFeedback(`Rescheduled review for ${days} days from now.`);
    load();
  };

  if (!data) return <div className="mono-meta py-12">LOADING REVISION CENTER…</div>;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Retention Intelligence"
        title="Forget nothing."
        subtitle="Performance-adaptive spaced repetition guided by exponential forgetting curves and Bayesian mastery updates."
      />

      {feedback && (
        <div className="aether-card p-4 text-sm border-ink">{feedback}</div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 aether-card divide-y divide-line">
          <div className="p-5 mono-meta uppercase">Revision Queue</div>
          {data.items.map((item: any) => (
            <div key={item.id} className="p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-medium text-lg">{item.concept_name}</span>
                    <StatusBadge status={item.status} />
                  </div>
                  <div className="mt-1.5 mono-meta">
                    {item.subject} · Est. recall {Math.round(item.recall_probability_pct)}% · Mastery {Math.round(item.mastery_pct)}% · Interval {item.interval_days}d
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setRevealed((r) => ({ ...r, [item.id]: !r[item.id] }))}
                    className="aether-pill"
                  >
                    {revealed[item.id] ? "Hide Prompt" : "Quick Recall"}
                  </button>
                  <button
                    onClick={() => reschedule(item.id, 2)}
                    className="text-sm text-mid hover:text-ink px-2"
                  >
                    +2d
                  </button>
                </div>
              </div>

              {revealed[item.id] && (
                <div className="p-4 rounded-lg border border-line bg-bg text-sm space-y-3">
                  <p>
                    Without looking at notes: state the core invariant or rule of <strong>{item.concept_name}</strong> and name one common mistake.
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button onClick={() => complete(item.id, 0.35)} className="aether-pill">
                      Hard — Review Tomorrow
                    </button>
                    <button onClick={() => complete(item.id, 0.75)} className="aether-pill">
                      Good
                    </button>
                    <button onClick={() => complete(item.id, 0.95)} className="aether-pill aether-pill-solid">
                      Easy
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="aether-card p-6 h-fit">
          <div className="mono-meta uppercase mb-1.5">Estimated forgetting curve</div>
          <p className="text-sm text-mid mb-5">Projected recall probability without review.</p>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.forgetting_curve}>
                <CartesianGrid stroke="rgba(244,241,234,0.08)" vertical={false} />
                <XAxis dataKey="day" stroke="#9c9a94" fontSize={13} unit="d" />
                <YAxis domain={[0, 100]} stroke="#9c9a94" fontSize={13} unit="%" />
                <Tooltip
                  contentStyle={{
                    background: "var(--surface)",
                    border: "1px solid var(--line)",
                    color: "var(--ink)",
                    fontSize: 14,
                  }}
                />
                <Area type="monotone" dataKey="recall" stroke="#f4f1ea" fill="rgba(244,241,234,0.14)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

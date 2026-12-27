"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Trash2 } from "lucide-react";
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
import { MetricCard, PageHeader } from "@/components/ui/primitives";

export default function DigitalTwinPage() {
  const [sims, setSims] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [compare, setCompare] = useState<any>(null);
  const [dailyHours, setDailyHours] = useState(2);
  const [horizonDays, setHorizonDays] = useState(30);
  const [targetPct, setTargetPct] = useState(80);
  const [name, setName] = useState("Focused 2h / Day Plan");
  const [busy, setBusy] = useState(false);

  const load = () => {
    apiFetch("/student/digital-twin")
      .then((d) => {
        setSims(d.simulations);
        if (!selected && d.simulations[0]) setSelected(d.simulations[0]);
      })
      .catch(() => {});
  };
  useEffect(load, []);

  const runSim = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiFetch("/student/digital-twin/run", {
        method: "POST",
        body: JSON.stringify({
          name,
          daily_hours: dailyHours,
          horizon_days: horizonDays,
          target_mastery_pct: targetPct,
        }),
      });
      setSelected(res);
      load();
    } finally {
      setBusy(false);
    }
  };

  const removeSim = async (id: string) => {
    await apiFetch(`/student/digital-twin/${id}`, { method: "DELETE" });
    if (selected?.id === id) setSelected(null);
    if (compare?.id === id) setCompare(null);
    load();
  };

  const chartData = useMemo(() => {
    if (!selected?.results?.timeline) return [];
    return selected.results.timeline.map((pt: any, i: number) => ({
      ...pt,
      compare_median: compare?.results?.timeline?.[i]?.median ?? null,
    }));
  }, [selected, compare]);

  const res = selected?.results;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Academic Digital Twin"
        title="Simulate learning trajectories."
        subtitle="Probabilistic projections built from your current mastery profile. All outputs are estimates, never guaranteed academic outcomes."
      />

      <div className="grid lg:grid-cols-[360px_1fr] gap-6">
        <form onSubmit={runSim} className="aether-card p-6 space-y-5 h-fit">
          <div className="mono-meta uppercase">Scenario inputs</div>
          <div>
            <label className="aether-label">Scenario name</label>
            <input className="aether-input" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="aether-label">Daily study hours: {dailyHours}h</label>
            <input type="range" min={0.5} max={6} step={0.5} value={dailyHours} onChange={(e) => setDailyHours(Number(e.target.value))} className="w-full accent-[var(--ink)]" />
          </div>
          <div>
            <label className="aether-label">Horizon: {horizonDays} days</label>
            <input type="range" min={7} max={90} step={1} value={horizonDays} onChange={(e) => setHorizonDays(Number(e.target.value))} className="w-full accent-[var(--ink)]" />
          </div>
          <div>
            <label className="aether-label">Target proficiency: {targetPct}%</label>
            <input type="range" min={60} max={95} step={5} value={targetPct} onChange={(e) => setTargetPct(Number(e.target.value))} className="w-full accent-[var(--ink)]" />
          </div>
          <button type="submit" disabled={busy} className="w-full aether-pill aether-pill-solid">
            {busy ? "Simulating…" : "Run Simulation"}
          </button>

          <div className="pt-4 border-t border-line space-y-2.5">
            <div className="mono-meta uppercase">Saved scenarios</div>
            {sims.map((s) => (
              <div
                key={s.id}
                className={`flex items-start justify-between gap-2 p-3 rounded-lg border transition-colors ${
                  selected?.id === s.id ? "border-ink bg-bg" : "border-transparent hover:border-line"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelected(s)}
                  className="text-left flex-1 min-w-0"
                >
                  <div className="font-medium text-sm truncate">{s.name}</div>
                  <div className="mono-meta mt-0.5">
                    {s.inputs.daily_hours}h/day · {s.inputs.horizon_days}d
                  </div>
                </button>
                <div className="flex items-center gap-1.5">
                  {selected?.id !== s.id && (
                    <button
                      type="button"
                      onClick={() => setCompare(compare?.id === s.id ? null : s)}
                      className={`text-xs px-2 py-0.5 rounded border ${compare?.id === s.id ? "border-ink text-ink" : "border-line text-mid hover:text-ink"}`}
                    >
                      {compare?.id === s.id ? "Comparing" : "Compare"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removeSim(s.id)}
                    className="text-mid hover:text-err p-1"
                    aria-label="Delete scenario"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </form>

        <div className="space-y-6">
          {res && (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <MetricCard label="Current Avg" value={`${res.summary.current_mastery_pct}%`} />
                <MetricCard label="Est. Final Median" value={`${res.summary.projected_mastery_pct}%`} sub="Estimate" />
                <MetricCard label="Est. Readiness Prob." value={`${res.summary.readiness_probability_pct}%`} sub="Projected" />
                <MetricCard label="Est. Revisions" value={res.summary.estimated_revision_sessions} sub="Scheduled checks" />
              </div>

              <div className="aether-card p-7">
                <div className="flex flex-wrap justify-between gap-2 mb-5">
                  <div className="mono-meta uppercase">
                    Projected mastery range
                    {compare ? ` · vs ${compare.name}` : ""}
                  </div>
                </div>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <CartesianGrid stroke="rgba(244,241,234,0.08)" vertical={false} />
                      <XAxis dataKey="label" stroke="#9c9a94" fontSize={13} />
                      <YAxis domain={[0, 100]} stroke="#9c9a94" fontSize={13} unit="%" />
                      <Tooltip
                        contentStyle={{
                          background: "var(--surface)",
                          border: "1px solid var(--line)",
                          color: "var(--ink)",
                          fontSize: 14,
                        }}
                      />
                      <Area type="monotone" dataKey="high" stroke="#9db4d6" fill="rgba(157,180,214,0.12)" name="Optimistic" />
                      <Area type="monotone" dataKey="median" stroke="#f4f1ea" fill="rgba(244,241,234,0.12)" strokeWidth={2.5} name="Expected" />
                      <Area type="monotone" dataKey="low" stroke="#e0b36a" fill="transparent" strokeDasharray="4 4" name="Conservative" />
                      {compare && (
                        <Area type="monotone" dataKey="compare_median" stroke="#8fbf9f" fill="transparent" strokeWidth={2} name={`Compare: ${compare.name}`} />
                      )}
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
                <p className="mt-4 mono-meta">{res.disclaimer}</p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

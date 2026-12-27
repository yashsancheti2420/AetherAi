"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { PageHeader, StatusBadge } from "@/components/ui/primitives";

export default function LessonPlannerPage() {
  const [plans, setPlans] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [form, setForm] = useState({
    subject: "Data Structures",
    topic: "Tracing Recursive Call Stacks",
    class_level: "Undergraduate",
    duration_minutes: 60,
    approach: "Interactive & Problem-Based",
  });
  const [busy, setBusy] = useState(false);

  const load = () => {
    apiFetch<any[]>("/teacher/lesson-plans")
      .then((d) => {
        setPlans(d);
        if (!selected && d[0]) setSelected(d[0]);
      })
      .catch(() => {});
  };
  useEffect(load, []);

  const generate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiFetch("/teacher/lesson-plans/generate", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setSelected(res);
      load();
    } finally {
      setBusy(false);
    }
  };

  const publish = async (id: string) => {
    await apiFetch(`/teacher/lesson-plans/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: "published" }),
    });
    setSelected((s: any) => (s ? { ...s, status: "published" } : s));
    load();
  };

  const remove = async (id: string) => {
    await apiFetch(`/teacher/lesson-plans/${id}`, { method: "DELETE" });
    if (selected?.id === id) setSelected(null);
    load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="AI Lesson Planner"
        title="Draft lessons, keep full human control."
        subtitle="Generate structured lesson outlines tailored to duration and approach, then inspect and approve before publishing."
      />

      <div className="grid lg:grid-cols-[340px_1fr] gap-6">
        <form onSubmit={generate} className="aether-card p-5 space-y-3.5 h-fit">
          <div>
            <label className="aether-label">Subject</label>
            <input className="aether-input text-xs" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
          </div>
          <div>
            <label className="aether-label">Topic</label>
            <input className="aether-input text-xs" value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="aether-label">Level</label>
              <input className="aether-input text-xs" value={form.class_level} onChange={(e) => setForm({ ...form, class_level: e.target.value })} />
            </div>
            <div>
              <label className="aether-label">Duration (min)</label>
              <input type="number" className="aether-input text-xs" value={form.duration_minutes} onChange={(e) => setForm({ ...form, duration_minutes: Number(e.target.value) })} />
            </div>
          </div>
          <div>
            <label className="aether-label">Approach</label>
            <select className="aether-input text-xs bg-bg" value={form.approach} onChange={(e) => setForm({ ...form, approach: e.target.value })}>
              <option>Interactive & Problem-Based</option>
              <option>Visual & Intuition-First</option>
              <option>Lecture + Guided Lab</option>
            </select>
          </div>
          <button type="submit" disabled={busy} className="w-full aether-pill aether-pill-solid">
            {busy ? "Drafting…" : "Generate Lesson Plan"}
          </button>

          <div className="pt-3 border-t border-line space-y-1.5">
            <div className="mono-meta text-[10px] uppercase">Saved plans</div>
            {plans.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelected(p)}
                className={`w-full text-left p-2 rounded border text-xs ${
                  selected?.id === p.id ? "border-ink bg-bg" : "border-transparent text-mid hover:border-line"
                }`}
              >
                <div className="font-medium truncate">{p.topic}</div>
                <div className="font-mono text-[10px] text-mid">{p.status}</div>
              </button>
            ))}
          </div>
        </form>

        <div className="aether-card p-6 space-y-5">
          {!selected ? (
            <div className="text-sm text-mid py-12 text-center">Generate or select a lesson plan.</div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-line">
                <div>
                  <div className="mono-meta uppercase text-[10.5px]">{selected.subject}</div>
                  <h2 className="text-2xl font-normal mt-1">{selected.topic}</h2>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={selected.status} />
                  {selected.status !== "published" && (
                    <button onClick={() => publish(selected.id)} className="aether-pill aether-pill-solid">
                      Approve & Publish
                    </button>
                  )}
                  <button onClick={() => remove(selected.id)} className="aether-pill" style={{ borderColor: "var(--err)", color: "var(--err)" }}>
                    Delete
                  </button>
                </div>
              </div>

              <div>
                <div className="mono-meta uppercase text-[10px] mb-2">Learning objectives</div>
                <ul className="space-y-1 text-sm">
                  {(selected.objectives || []).map((o: string, i: number) => (
                    <li key={i} className="text-mid">· <span className="text-ink">{o}</span></li>
                  ))}
                </ul>
              </div>

              <div className="space-y-3">
                <div className="mono-meta uppercase text-[10px]">Lesson structure</div>
                {(selected.sections || []).map((sec: any, i: number) => (
                  <div key={i} className="p-4 rounded border border-line bg-bg">
                    <div className="flex justify-between text-xs font-medium mb-1">
                      <span>{sec.phase}</span>
                      <span className="font-mono text-mid">{sec.duration_minutes} min</span>
                    </div>
                    <p className="text-xs text-mid leading-relaxed">{sec.content}</p>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

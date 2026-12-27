"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { PageHeader, StatusBadge } from "@/components/ui/primitives";

export default function AssessmentsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [active, setActive] = useState<any>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [showHints, setShowHints] = useState<Record<string, boolean>>({});
  const [result, setResult] = useState<any>(null);
  const [subject, setSubject] = useState("Machine Learning");
  const [busy, setBusy] = useState(false);

  const load = () => {
    apiFetch<any[]>("/student/assessments").then(setItems).catch(() => {});
  };
  useEffect(load, []);

  const start = async (id: string) => {
    const d = await apiFetch(`/student/assessments/${id}`);
    setActive(d);
    setAnswers({});
    setShowHints({});
    setResult(null);
  };

  const generate = async () => {
    setBusy(true);
    try {
      const res = await apiFetch("/student/assessments/generate", {
        method: "POST",
        body: JSON.stringify({ subject, difficulty: "intermediate", question_count: 3 }),
      });
      await load();
      await start(res.id);
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    if (!active) return;
    setBusy(true);
    try {
      const res = await apiFetch(`/student/assessments/${active.id}/submit`, {
        method: "POST",
        body: JSON.stringify({ answers }),
      });
      setResult(res);
      setActive(null);
      load();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Adaptive Assessment Engine"
        title="Measure understanding, not just marks."
        subtitle="Every response updates your Bayesian Knowledge Tracing mastery and triggers Misconception Autopsy on errors."
        actions={
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <select value={subject} onChange={(e) => setSubject(e.target.value)} className="aether-input bg-bg w-full sm:w-52">
              <option>Machine Learning</option>
              <option>Data Structures</option>
              <option>Mathematics</option>
            </select>
            <button onClick={generate} disabled={busy} className="aether-pill aether-pill-solid w-full sm:w-auto">
              Generate Assessment
            </button>
          </div>
        }
      />

      {active ? (
        <div className="aether-card p-6 md:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-line">
            <div>
              <div className="mono-meta text-[10.5px] uppercase">{active.subject} · {active.difficulty}</div>
              <h2 className="text-2xl font-normal mt-1">{active.title}</h2>
            </div>
            <button onClick={() => setActive(null)} className="text-xs text-mid hover:text-ink">Cancel</button>
          </div>

          <div className="space-y-6">
            {active.questions.map((q: any, idx: number) => (
              <div key={q.id} className="p-5 rounded-md border border-line space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="mono-meta text-[10.5px]">Q{idx + 1} · {q.concept_name}</span>
                  {q.hint && (
                    <button
                      type="button"
                      onClick={() => setShowHints((h) => ({ ...h, [q.id]: !h[q.id] }))}
                      className="text-mid hover:text-ink"
                    >
                      {showHints[q.id] ? "Hide Hint" : "Get Hint"}
                    </button>
                  )}
                </div>
                <p className="text-[15px] leading-relaxed">{q.prompt}</p>
                {showHints[q.id] && (
                  <div className="text-xs text-mid border-l-2 border-line pl-3">{q.hint}</div>
                )}

                {q.options?.length > 0 ? (
                  <div className="grid sm:grid-cols-2 gap-2 pt-1">
                    {q.options.map((opt: string) => {
                      const sel = answers[q.id] === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setAnswers((a) => ({ ...a, [q.id]: opt }))}
                          className={`text-left p-3 rounded border text-xs transition-colors ${
                            sel ? "border-ink bg-ink text-bg font-medium" : "border-line hover:border-ink"
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <input
                    className="aether-input font-mono text-sm max-w-xs"
                    placeholder="Type your answer…"
                    value={answers[q.id] || ""}
                    onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
                  />
                )}
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-line flex justify-end">
            <button onClick={submit} disabled={busy} className="aether-pill aether-pill-solid px-8">
              {busy ? "Evaluating…" : "Submit Test"}
            </button>
          </div>
        </div>
      ) : result ? (
        <div className="space-y-5">
          <div className="aether-card p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="mono-meta uppercase text-[10.5px]">Evaluation Summary</div>
              <div className="text-4xl font-normal mt-1 tracking-[-0.03em]">
                {result.score} / {result.max_score} <span className="text-lg text-mid">({result.percent}%)</span>
              </div>
            </div>
            <button onClick={() => setResult(null)} className="aether-pill">Back to Assessments</button>
          </div>

          {result.mastery_changes?.length > 0 && (
            <div className="aether-card p-5">
              <div className="mono-meta uppercase mb-3">Estimated mastery updates</div>
              <div className="grid sm:grid-cols-3 gap-3">
                {result.mastery_changes.map((mc: any, i: number) => (
                  <div key={i} className="border border-line rounded p-3">
                    <div className="text-xs font-medium">{mc.concept}</div>
                    <div className="font-mono text-sm mt-1">
                      {mc.before_pct}% → <span className="text-ink">{mc.after_pct}%</span>
                    </div>
                    <div className="mt-2"><StatusBadge status={mc.status} /></div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-3">
            {result.review.map((r: any, i: number) => (
              <div key={i} className="aether-card p-5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium">{r.prompt}</span>
                  <span className="font-mono" style={{ color: r.is_correct ? "var(--mastered)" : "var(--err)" }}>
                    {r.is_correct ? "CORRECT" : "INCORRECT"}
                  </span>
                </div>
                <div className="text-xs text-mid">
                  Your answer: <span className="text-ink">{r.your_answer || "(blank)"}</span> · Expected: <span className="text-ink">{r.answer_key}</span>
                </div>
                <div className="text-xs text-mid">{r.explanation}</div>
                {r.misconception && (
                  <div className="mt-2 p-2.5 rounded border text-xs" style={{ borderColor: "var(--warn)", color: "var(--warn)" }}>
                    Autopsy ({r.misconception.error_category}): {r.misconception.hypothesis}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {items.map((a) => (
            <div key={a.id} className="aether-card p-6 flex flex-col justify-between">
              <div>
                <div className="mono-meta uppercase text-[10px]">
                  {a.assessment_type} · {a.subject} · {a.duration_minutes} min
                </div>
                <h3 className="text-xl font-medium mt-2">{a.title}</h3>
                <div className="text-xs text-mid mt-1">
                  {a.question_count} questions · Difficulty: {a.difficulty}
                </div>
              </div>
              <div className="mt-5 flex items-center justify-between">
                <span className="font-mono text-xs text-mid">
                  {a.last_score !== null ? `Last score: ${a.last_score}/${a.max_score}` : "Not attempted"}
                </span>
                <button onClick={() => start(a.id)} className="aether-pill aether-pill-solid !h-8">
                  Start Assessment
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

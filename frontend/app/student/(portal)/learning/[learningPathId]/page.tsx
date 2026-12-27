"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Lock, Sparkles } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { MasteryBar, SimpleMarkdown, StatusBadge } from "@/components/ui/primitives";

export default function LearningWorkspacePage() {
  const params = useParams();
  const pathId = String(params.learningPathId);
  const [workspace, setWorkspace] = useState<any>(null);
  const [activeConceptId, setActiveConceptId] = useState<string | null>(null);
  const [lesson, setLesson] = useState<any>(null);
  const [mode, setMode] = useState("standard");
  const [notice, setNotice] = useState("");
  const [loadingLesson, setLoadingLesson] = useState(false);

  const loadWorkspace = async () => {
    const data = await apiFetch(`/student/learning-paths/${pathId}`);
    setWorkspace(data);
    if (!activeConceptId) {
      const first = data.chapters?.[0]?.topics?.[0]?.concept_id;
      if (first) setActiveConceptId(first);
    }
  };

  useEffect(() => {
    loadWorkspace().catch(() => {});
  }, [pathId]);

  useEffect(() => {
    if (!activeConceptId) return;
    setLoadingLesson(true);
    setNotice("");
    apiFetch(`/student/concepts/${activeConceptId}/lesson?mode=${mode}`)
      .then(setLesson)
      .catch(() => {})
      .finally(() => setLoadingLesson(false));
  }, [activeConceptId, mode]);

  if (!workspace) return <div className="mono-meta py-12">LOADING WORKSPACE…</div>;

  const flatTopics: any[] = workspace.chapters.flatMap((ch: any) => ch.topics);
  const curIdx = flatTopics.findIndex((t) => t.concept_id === activeConceptId);

  const sendSignal = async (signal: "understand" | "confused" | "mark_revision") => {
    if (!activeConceptId) return;
    const res = await apiFetch(`/student/concepts/${activeConceptId}/signal`, {
      method: "POST",
      body: JSON.stringify({ signal }),
    });
    setNotice(res.message);
    setLesson((prev: any) =>
      prev
        ? {
            ...prev,
            self_reported_understood: res.self_reported_understood,
            marked_for_revision: res.marked_for_revision,
          }
        : prev
    );
  };

  const modes: Array<[string, string]> = [
    ["standard", "Lesson"],
    ["simply", "Explain Simply"],
    ["detail", "Explain in Detail"],
    ["analogy", "Give an Analogy"],
    ["examples", "Show Examples"],
    ["challenge", "Give Me a Challenge"],
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-line">
        <div>
          <Link href="/student/learning" className="mono-meta hover:text-ink">
            ← MY LEARNING
          </Link>
          <h1 className="text-2xl font-normal tracking-[-0.03em] mt-1">{workspace.path.title}</h1>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/student/tutor" className="aether-pill">
            <Sparkles className="w-3.5 h-3.5" /> Ask AETHER
          </Link>
          <Link href="/student/assessments" className="aether-pill aether-pill-solid">
            Generate Practice
          </Link>
        </div>
      </div>

      {/* 3-column workspace */}
      <div className="grid xl:grid-cols-[290px_1fr_310px] gap-6 items-start">
        {/* Left: Learning Structure */}
        <aside className="aether-card p-4 space-y-4 max-h-[75vh] overflow-y-auto">
          <div className="mono-meta uppercase text-[10px]">Structure</div>
          {workspace.chapters.map((ch: any, ci: number) => (
            <div key={ci} className="space-y-1.5">
              <div className="text-xs font-medium text-ink">{ch.chapter}</div>
              {ch.topics.map((t: any) => {
                const active = t.concept_id === activeConceptId;
                return (
                  <button
                    key={t.concept_id}
                    type="button"
                    onClick={() => {
                      setActiveConceptId(t.concept_id);
                      setMode("standard");
                    }}
                    className={`w-full text-left px-2.5 py-2 rounded border text-xs transition-colors flex items-center justify-between gap-2 ${
                      active ? "border-ink bg-bg text-ink" : "border-transparent text-mid hover:border-line hover:text-ink"
                    }`}
                  >
                    <span className="truncate">{t.title}</span>
                    {t.weak_prerequisites?.length > 0 ? (
                      <Lock className="w-3 h-3 shrink-0" style={{ color: "var(--warn)" }} />
                    ) : (
                      <span className="font-mono text-[10px] shrink-0">{Math.round(t.mastery_pct)}%</span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </aside>

        {/* Center: Learning Environment */}
        <section className="aether-card p-6 md:p-8 min-h-[540px] flex flex-col justify-between">
          <div>
            {/* Mode Switcher */}
            <div className="flex flex-wrap gap-1.5 pb-5 mb-6 border-b border-line">
              {modes.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setMode(key)}
                  className={`px-4 min-h-[40px] rounded-full border text-sm transition-colors ${
                    mode === key ? "bg-ink text-bg border-ink" : "border-line text-mid hover:text-ink"
                  }`}
                >
                  {label}
                </button>
              ))}
              <Link
                href="/student/learning-lab"
                className="px-4 min-h-[40px] inline-flex items-center rounded-full border border-line text-sm text-mid hover:text-ink"
              >
                Visualize in Lab ↗
              </Link>
            </div>

            {loadingLesson || !lesson ? (
              <div className="mono-meta py-16 text-center">PREPARING LESSON…</div>
            ) : (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <span className="mono-meta text-[10.5px] uppercase">
                    Est. {lesson.estimated_minutes} min · {lesson.mode}
                  </span>
                  <StatusBadge status={lesson.status} />
                </div>
                <SimpleMarkdown text={lesson.content} />
              </div>
            )}

            {notice && (
              <div className="mt-6 p-3 rounded border border-line text-xs text-ink bg-bg">
                {notice}
              </div>
            )}
          </div>

          <div className="mt-8 pt-5 border-t border-line space-y-4">
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => sendSignal("understand")} className="aether-pill">
                I Understand
              </button>
              <button type="button" onClick={() => sendSignal("confused")} className="aether-pill">
                Still Confused
              </button>
              <button type="button" onClick={() => sendSignal("mark_revision")} className="aether-pill">
                Mark for Revision
              </button>
            </div>
            <p className="text-[11px] font-mono text-mid">
              Note: clicking “I Understand” logs self-reported confidence only. Actual mastery requires assessment evidence.
            </p>
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={curIdx <= 0}
                onClick={() => setActiveConceptId(flatTopics[curIdx - 1]?.concept_id)}
                className="aether-pill disabled:opacity-30"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Previous Topic
              </button>
              <button
                type="button"
                disabled={curIdx < 0 || curIdx >= flatTopics.length - 1}
                onClick={() => setActiveConceptId(flatTopics[curIdx + 1]?.concept_id)}
                className="aether-pill disabled:opacity-30"
              >
                Next Topic <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </section>

        {/* Right: AETHER Intelligence */}
        <aside className="aether-card p-5 space-y-5">
          <div>
            <div className="mono-meta uppercase text-[10px]">AETHER Intelligence</div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-3xl font-normal tracking-[-0.03em]">
                {lesson ? `${Math.round(lesson.mastery_pct)}%` : "—"}
              </span>
              <span className="text-[11px] font-mono text-mid">
                {lesson?.evidence_count ?? 0} evidence checks
              </span>
            </div>
            <div className="mt-2">
              <MasteryBar value={lesson?.mastery_pct ?? 0} />
            </div>
            {lesson?.self_reported_understood && lesson.status !== "mastered" && (
              <div className="mt-2 text-[11px]" style={{ color: "var(--warn)" }}>
                Self-reported confident · awaiting assessment verification
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-line">
            <div className="mono-meta uppercase text-[10px] mb-2.5">Prerequisites</div>
            {!lesson?.prerequisites?.length ? (
              <div className="text-xs text-mid">Foundational concept — no prerequisites required.</div>
            ) : (
              <div className="space-y-2">
                {lesson.prerequisites.map((p: any) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setActiveConceptId(p.id)}
                    className="w-full text-left p-2.5 rounded border border-line hover:border-ink transition-colors"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium">{p.name}</span>
                      <span className="font-mono text-[10.5px]">{Math.round(p.mastery_pct)}%</span>
                    </div>
                    <div className="mt-1.5">
                      <MasteryBar value={p.mastery_pct} />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-line">
            <div className="mono-meta uppercase text-[10px] mb-2">Revision Status</div>
            <p className="text-xs text-mid">
              {lesson?.marked_for_revision
                ? "Queued in your Revision Center for spaced recall."
                : "Automatic forgetting-curve schedule active."}
            </p>
            <Link href="/student/revision" className="mt-3 w-full aether-pill !h-8">
              Open Revision Center
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}

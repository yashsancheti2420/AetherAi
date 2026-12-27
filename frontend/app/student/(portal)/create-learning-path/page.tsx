"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { FileUp, Plus, Sparkles, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { PageHeader } from "@/components/ui/primitives";

interface TopicDraft {
  title: string;
  slug?: string;
  summary?: string;
}

interface ChapterDraft {
  chapter: string;
  topics: TopicDraft[];
}

function CreateLearningPathInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialMode = searchParams.get("mode") === "curriculum" ? "curriculum" : "goal";
  const [mode, setMode] = useState<"goal" | "curriculum">(initialMode);
  const [goal, setGoal] = useState("I want to learn Machine Learning from scratch and build neural models.");
  const [subject, setSubject] = useState("Machine Learning");
  const [title, setTitle] = useState("");
  const [currentLevel, setCurrentLevel] = useState("Beginner");
  const [targetLevel, setTargetLevel] = useState("Intermediate");
  const [dailyMinutes, setDailyMinutes] = useState(45);
  const [syllabusText, setSyllabusText] = useState(
    "Unit 1: Foundations\nLinear Algebra Essentials\nFunctions and Mappings\nUnit 2: Optimization\nDifferentiation and Derivatives\nGradient Descent"
  );
  const [chapters, setChapters] = useState<ChapterDraft[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const m = searchParams.get("mode");
    if (m === "curriculum" || m === "goal") setMode(m);
  }, [searchParams]);

  const previewGoal = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await apiFetch("/student/learning-paths/preview-goal", {
        method: "POST",
        body: JSON.stringify({ goal, current_level: currentLevel, target_level: targetLevel }),
      });
      setChapters(res.chapters);
      if (!title) setTitle(res.suggested_title);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const previewCurriculum = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await apiFetch("/student/learning-paths/preview-curriculum", {
        method: "POST",
        body: JSON.stringify({ title: title || "Custom Syllabus", text: syllabusText }),
      });
      setChapters(res.chapters);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("title", file.name);
      const res = await apiFetch("/documents/upload", { method: "POST", body: fd });
      setTitle(res.title);
      setChapters(res.chapters || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const confirmPath = async (startDiagnostic = false) => {
    setBusy(true);
    setError("");
    try {
      const res = await apiFetch("/student/learning-paths/confirm", {
        method: "POST",
        body: JSON.stringify({
          title: title || (mode === "goal" ? goal.slice(0, 48) : "Uploaded Curriculum"),
          subject,
          mode,
          goal,
          current_level: currentLevel,
          target_level: targetLevel,
          daily_minutes: dailyMinutes,
          chapters,
        }),
      });
      if (startDiagnostic) {
        await apiFetch("/student/assessments/generate", {
          method: "POST",
          body: JSON.stringify({ subject, difficulty: "intermediate", question_count: 3 }),
        });
        router.push("/student/assessments");
      } else {
        router.push(`/student/learning/${res.id}`);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="New Learning Path"
        title="Start curriculum-driven or goal-driven."
        subtitle="Review and edit extracted chapters and concepts before AETHER locks in your roadmap."
      />

      <div className="grid md:grid-cols-2 gap-5 mb-7">
        <button
          type="button"
          onClick={() => setMode("goal")}
          className={`aether-card p-7 text-left transition-colors ${mode === "goal" ? "border-ink" : "opacity-75 hover:opacity-100"}`}
        >
          <Sparkles className="w-6 h-6 mb-3" />
          <div className="text-xl font-medium">Goal-based learning</div>
          <p className="text-sm text-mid mt-1.5">Describe anything you want to master. AETHER breaks it into competencies and prerequisites.</p>
        </button>

        <button
          type="button"
          onClick={() => setMode("curriculum")}
          className={`aether-card p-7 text-left transition-colors ${mode === "curriculum" ? "border-ink" : "opacity-75 hover:opacity-100"}`}
        >
          <FileUp className="w-6 h-6 mb-3" />
          <div className="text-xl font-medium">Curriculum-based learning</div>
          <p className="text-sm text-mid mt-1.5">Upload your syllabus document or enter chapters directly.</p>
        </button>
      </div>

      {error && (
        <div className="p-4 mb-5 rounded border text-sm" style={{ borderColor: "var(--err)", color: "var(--err)" }}>
          {error}
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="aether-card p-7 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="aether-label">Path title</label>
              <input className="aether-input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Applied ML" />
            </div>
            <div>
              <label className="aether-label">Subject</label>
              <input className="aether-input" value={subject} onChange={(e) => setSubject(e.target.value)} />
            </div>
          </div>

          {mode === "goal" ? (
            <>
              <div>
                <label className="aether-label">Learning objective</label>
                <textarea rows={3} className="aether-input" value={goal} onChange={(e) => setGoal(e.target.value)} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="aether-label">Current level</label>
                  <select className="aether-input bg-bg" value={currentLevel} onChange={(e) => setCurrentLevel(e.target.value)}>
                    <option>Beginner</option>
                    <option>Intermediate</option>
                    <option>Advanced</option>
                  </select>
                </div>
                <div>
                  <label className="aether-label">Target level</label>
                  <select className="aether-input bg-bg" value={targetLevel} onChange={(e) => setTargetLevel(e.target.value)}>
                    <option>Intermediate</option>
                    <option>Proficient</option>
                    <option>Exam Ready</option>
                  </select>
                </div>
                <div>
                  <label className="aether-label">Min / day</label>
                  <input type="number" min={15} max={240} className="aether-input" value={dailyMinutes} onChange={(e) => setDailyMinutes(Number(e.target.value))} />
                </div>
              </div>
              <button type="button" onClick={previewGoal} disabled={busy} className="aether-pill aether-pill-solid">
                {busy ? "Generating…" : "Generate Learning Roadmap"}
              </button>
            </>
          ) : (
            <>
              <div>
                <label className="aether-label">Upload syllabus document</label>
                <input type="file" accept=".pdf,.docx,.txt,.md" onChange={handleFileUpload} className="aether-input" />
              </div>
              <div>
                <label className="aether-label">Or enter chapters & topics</label>
                <textarea rows={6} className="aether-input text-sm" value={syllabusText} onChange={(e) => setSyllabusText(e.target.value)} />
              </div>
              <button type="button" onClick={previewCurriculum} disabled={busy} className="aether-pill aether-pill-solid">
                {busy ? "Extracting…" : "Extract Syllabus Preview"}
              </button>
            </>
          )}
        </div>

        {/* Editable Roadmap Preview */}
        <div className="aether-card p-7 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-5">
              <div className="mono-meta uppercase">Editable Roadmap Preview</div>
              <button
                type="button"
                onClick={() =>
                  setChapters((cs) => [...cs, { chapter: `Module ${cs.length + 1}`, topics: [{ title: "New Topic" }] }])
                }
                className="text-sm text-mid hover:text-ink inline-flex items-center gap-1"
              >
                <Plus className="w-4 h-4" /> Add Chapter
              </button>
            </div>
            {chapters.length === 0 ? (
              <div className="py-16 text-center text-sm text-mid border border-dashed border-line rounded-lg px-4">
                Generate a roadmap or upload a syllabus to review and edit extracted topics here.
              </div>
            ) : (
              <div className="space-y-4 max-h-[420px] overflow-y-auto pr-1">
                {chapters.map((ch, ci) => (
                  <div key={ci} className="border border-line rounded-lg p-4 space-y-2.5">
                    <div className="flex items-center gap-2">
                      <input
                        className="flex-1 bg-transparent font-medium text-base outline-none border-b border-transparent focus:border-ink"
                        value={ch.chapter}
                        onChange={(e) => {
                          const next = [...chapters];
                          next[ci] = { ...ch, chapter: e.target.value };
                          setChapters(next);
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...chapters];
                          next[ci].topics = [...ch.topics, { title: "New Topic" }];
                          setChapters(next);
                        }}
                        className="text-xs text-mid hover:text-ink"
                      >
                        + Topic
                      </button>
                      <button
                        type="button"
                        onClick={() => setChapters(chapters.filter((_, i) => i !== ci))}
                        className="text-mid hover:text-err p-1"
                        aria-label="Remove chapter"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    {ch.topics.map((t, ti) => (
                      <div key={ti} className="flex items-center gap-2 pl-2">
                        <span className="text-mid font-mono">—</span>
                        <input
                          className="flex-1 bg-transparent text-sm outline-none border-b border-transparent focus:border-line"
                          value={t.title}
                          onChange={(e) => {
                            const next = [...chapters];
                            next[ci].topics[ti] = { ...t, title: e.target.value };
                            setChapters(next);
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const next = [...chapters];
                            next[ci].topics = ch.topics.filter((_, idx) => idx !== ti);
                            setChapters(next);
                          }}
                          className="text-mid hover:text-err text-lg leading-none px-1"
                          aria-label="Remove topic"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-6 pt-5 border-t border-line flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              disabled={busy || chapters.length === 0}
              onClick={() => confirmPath(true)}
              className="aether-pill"
            >
              Confirm & Start Diagnostic
            </button>
            <button
              type="button"
              disabled={busy || chapters.length === 0}
              onClick={() => confirmPath(false)}
              className="aether-pill aether-pill-solid"
            >
              Confirm & Open Workspace
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CreateLearningPathPage() {
  return (
    <Suspense fallback={<div className="mono-meta py-12">LOADING…</div>}>
      <CreateLearningPathInner />
    </Suspense>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { EmptyState, PageHeader, StatusBadge } from "@/components/ui/primitives";

export default function StudentAssignmentsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  const load = () => {
    apiFetch<any[]>("/student/assignments")
      .then((rows) => {
        setItems(rows);
        const init: Record<string, string> = {};
        rows.forEach((r) => {
          if (r.submission?.content) init[r.id] = r.submission.content;
        });
        setDrafts((prev) => ({ ...init, ...prev }));
      })
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const submit = async (assignmentId: string) => {
    const content = (drafts[assignmentId] || "").trim();
    if (!content) return;
    setBusyId(assignmentId);
    setMessage("");
    try {
      await apiFetch(`/student/assignments/${assignmentId}/submit`, {
        method: "POST",
        body: JSON.stringify({ content }),
      });
      setMessage("Submission saved and sent to your educator for review.");
      load();
    } catch (err: any) {
      setMessage(err.message || "Could not submit assignment.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Classroom Assignments"
        title="Your coursework & feedback."
        subtitle="Submit written or code solutions directly and review educator-confirmed marks and notes once returned."
      />

      {message && (
        <div className="aether-card p-4 border-ink text-sm">{message}</div>
      )}

      {loading ? (
        <div className="mono-meta py-12">LOADING ASSIGNMENTS…</div>
      ) : items.length === 0 ? (
        <EmptyState
          title="No classroom assignments yet"
          description="Join a classroom using your teacher’s code from the dashboard to view and submit coursework."
        />
      ) : (
        <div className="space-y-6">
          {items.map((a) => (
            <div key={a.id} className="aether-card p-7 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-line">
                <div>
                  <div className="mono-meta uppercase">
                    {a.classroom_name} · Due {a.due_at || "Open"} · {a.max_marks} marks
                  </div>
                  <h2 className="text-2xl font-medium mt-1.5">{a.title}</h2>
                  <p className="text-sm text-mid mt-1.5 max-w-3xl">{a.description}</p>
                </div>
                <StatusBadge status={a.submission?.status || "open"} />
              </div>

              {a.tasks?.length > 0 && (
                <div className="space-y-1.5">
                  <div className="mono-meta uppercase">Tasks</div>
                  <ul className="space-y-1.5 text-sm">
                    {a.tasks.map((t: string, i: number) => (
                      <li key={i} className="text-mid">· <span className="text-ink">{t}</span></li>
                    ))}
                  </ul>
                </div>
              )}

              {a.submission?.status === "returned" && (
                <div className="p-4 rounded-lg border border-mastered bg-bg space-y-1.5">
                  <div className="mono-meta" style={{ color: "var(--mastered)" }}>
                    CONFIRMED MARKS: {a.submission.marks} / {a.max_marks}
                  </div>
                  <p className="text-sm">{a.submission.teacher_feedback || "Reviewed and returned."}</p>
                </div>
              )}

              <div className="space-y-3">
                <label className="aether-label">Your solution ({a.submission_format})</label>
                <textarea
                  rows={5}
                  className="aether-input font-mono text-sm"
                  placeholder="Write your code, trace, or explanation here…"
                  value={drafts[a.id] || ""}
                  onChange={(e) => setDrafts((d) => ({ ...d, [a.id]: e.target.value }))}
                />
                <div className="flex items-center justify-between gap-3">
                  <span className="mono-meta">
                    {a.submission ? `Last submitted ${a.submission.submitted_at}` : "Not submitted yet"}
                  </span>
                  <button
                    type="button"
                    disabled={busyId === a.id || !(drafts[a.id] || "").trim()}
                    onClick={() => submit(a.id)}
                    className="aether-pill aether-pill-solid"
                  >
                    {busyId === a.id
                      ? "Submitting…"
                      : a.submission
                      ? "Update Submission"
                      : "Submit Assignment"}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

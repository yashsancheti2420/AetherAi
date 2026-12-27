"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { PageHeader, StatusBadge } from "@/components/ui/primitives";

export default function TeacherAssignmentsPage() {
  const [assignments, setAssignments] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ classroom_id: "", title: "", description: "", due_at: "2027-01-15", max_marks: 20 });
  const [gradeDraft, setGradeDraft] = useState<Record<string, { marks: string; feedback: string }>>({});

  const load = async () => {
    const [asg, cls] = await Promise.all([
      apiFetch<any[]>("/teacher/assignments"),
      apiFetch<any[]>("/teacher/classrooms"),
    ]);
    setAssignments(asg);
    setClasses(cls);
    if (!form.classroom_id && cls[0]) setForm((f) => ({ ...f, classroom_id: cls[0].id }));
  };
  useEffect(() => {
    load().catch(() => {});
  }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/teacher/assignments", { method: "POST", body: JSON.stringify(form) });
    setOpen(false);
    setForm((f) => ({ ...f, title: "", description: "" }));
    load();
  };

  const grade = async (subId: string, maxMarks: number, suggested?: number) => {
    const draft = gradeDraft[subId] || { marks: String(suggested ?? maxMarks), feedback: "Reviewed by educator." };
    await apiFetch(`/teacher/submissions/${subId}/grade`, {
      method: "PATCH",
      body: JSON.stringify({ marks: Number(draft.marks), teacher_feedback: draft.feedback }),
    });
    load();
  };

  const removeAssignment = async (id: string) => {
    if (!window.confirm("Delete this assignment and its submissions?")) return;
    await apiFetch(`/teacher/assignments/${id}`, { method: "DELETE" });
    load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Assignment Management"
        title="Assignments & human-reviewed grading."
        subtitle="AI suggestions stay strictly reviewable and editable — teachers confirm all final marks and feedback."
        actions={
          <button onClick={() => setOpen((v) => !v)} className="aether-pill aether-pill-solid">
            Create Assignment
          </button>
        }
      />

      {open && (
        <form onSubmit={create} className="aether-card p-6 grid sm:grid-cols-2 gap-4">
          <div>
            <label className="aether-label">Classroom</label>
            <select className="aether-input bg-bg" value={form.classroom_id} onChange={(e) => setForm({ ...form, classroom_id: e.target.value })}>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="aether-label">Title</label>
            <input required className="aether-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Remedial Tracing Lab" />
          </div>
          <div className="sm:col-span-2">
            <label className="aether-label">Description</label>
            <textarea rows={2} className="aether-input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div>
            <label className="aether-label">Due date</label>
            <input type="date" className="aether-input" value={form.due_at} onChange={(e) => setForm({ ...form, due_at: e.target.value })} />
          </div>
          <div>
            <label className="aether-label">Max marks</label>
            <input type="number" className="aether-input" value={form.max_marks} onChange={(e) => setForm({ ...form, max_marks: Number(e.target.value) })} />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="aether-pill">Cancel</button>
            <button type="submit" className="aether-pill aether-pill-solid">Publish Assignment</button>
          </div>
        </form>
      )}

      <div className="space-y-5">
        {assignments.map((a) => (
          <div key={a.id} className="aether-card p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-line">
              <div>
                <div className="mono-meta text-[10px] uppercase">{a.classroom_name} · Due {a.due_at} · {a.max_marks} marks</div>
                <h2 className="text-xl font-medium mt-1">{a.title}</h2>
                <p className="text-xs text-mid mt-1">{a.description}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={a.status} />
                <button onClick={() => removeAssignment(a.id)} className="text-sm text-mid hover:text-err px-2">
                  Delete
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {a.submissions.length === 0 ? (
                <div className="text-xs text-mid">No student submissions yet.</div>
              ) : (
                a.submissions.map((s: any) => (
                  <div key={s.id} className="p-4 rounded border border-line bg-bg space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">{s.student_name}</span>
                      <StatusBadge status={s.status} />
                    </div>
                    <pre className="p-3 rounded border border-line font-mono text-[11.5px] overflow-x-auto whitespace-pre-wrap">
                      {s.content}
                    </pre>
                    {s.ai_suggestion?.notes && (
                      <div className="text-xs text-mid border-l-2 border-line pl-3">
                        <span className="font-mono text-ink uppercase text-[10px] mr-1.5">AI suggestion ({s.ai_suggestion.suggested_marks}/{a.max_marks}):</span>
                        {s.ai_suggestion.notes}
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="number"
                        placeholder="Marks"
                        className="aether-input w-24 !py-1.5 text-xs font-mono"
                        value={gradeDraft[s.id]?.marks ?? (s.marks ?? s.ai_suggestion?.suggested_marks ?? "")}
                        onChange={(e) =>
                          setGradeDraft((g) => ({
                            ...g,
                            [s.id]: { marks: e.target.value, feedback: g[s.id]?.feedback ?? s.teacher_feedback ?? "" },
                          }))
                        }
                      />
                      <input
                        placeholder="Teacher feedback…"
                        className="aether-input flex-1 min-w-[200px] !py-1.5 text-xs"
                        value={gradeDraft[s.id]?.feedback ?? s.teacher_feedback ?? ""}
                        onChange={(e) =>
                          setGradeDraft((g) => ({
                            ...g,
                            [s.id]: { marks: g[s.id]?.marks ?? String(s.marks ?? s.ai_suggestion?.suggested_marks ?? ""), feedback: e.target.value },
                          }))
                        }
                      />
                      <button
                        onClick={() => grade(s.id, a.max_marks, s.ai_suggestion?.suggested_marks)}
                        className="aether-pill aether-pill-solid !h-8"
                      >
                        Confirm & Return
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

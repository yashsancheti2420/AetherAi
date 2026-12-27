"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { PageHeader, StatusBadge } from "@/components/ui/primitives";

export default function TeacherAssessmentsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("Data Structures");
  const [prompt, setPrompt] = useState("");
  const [answerKey, setAnswerKey] = useState("");

  const load = () => {
    apiFetch<any[]>("/teacher/assessments").then(setItems).catch(() => {});
  };
  useEffect(load, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/teacher/assessments", {
      method: "POST",
      body: JSON.stringify({
        title,
        subject,
        published: true,
        questions: prompt ? [{ prompt, question_type: "short_answer", answer_key: answerKey }] : [],
      }),
    });
    setOpen(false);
    setTitle("");
    setPrompt("");
    setAnswerKey("");
    load();
  };

  const togglePublish = async (a: any) => {
    await apiFetch(`/teacher/assessments/${a.id}`, {
      method: "PATCH",
      body: JSON.stringify({ published: !a.published }),
    });
    load();
  };

  const remove = async (id: string) => {
    if (!window.confirm("Delete this assessment?")) return;
    await apiFetch(`/teacher/assessments/${id}`, { method: "DELETE" });
    load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Teacher Assessments"
        title="Examinations & answer key inspection."
        subtitle="Inspect every question and key before publishing to students."
        actions={
          <button onClick={() => setOpen((v) => !v)} className="aether-pill aether-pill-solid">
            Create Assessment
          </button>
        }
      />

      {open && (
        <form onSubmit={create} className="aether-card p-6 grid sm:grid-cols-2 gap-4">
          <div>
            <label className="aether-label">Assessment title</label>
            <input required className="aether-input" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div>
            <label className="aether-label">Subject</label>
            <input className="aether-input" value={subject} onChange={(e) => setSubject(e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className="aether-label">Initial question prompt</label>
            <input required className="aether-input" value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Explain why pointer rewiring order matters…" />
          </div>
          <div className="sm:col-span-2">
            <label className="aether-label">Answer key</label>
            <input required className="aether-input" value={answerKey} onChange={(e) => setAnswerKey(e.target.value)} />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="aether-pill">Cancel</button>
            <button type="submit" className="aether-pill aether-pill-solid">Publish Assessment</button>
          </div>
        </form>
      )}

      <div className="space-y-4">
        {items.map((a) => (
          <div key={a.id} className="aether-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="mono-meta text-[10px] uppercase">{a.subject} · {a.difficulty} · {a.duration_minutes} min</div>
                <h3 className="text-lg font-medium mt-0.5">{a.title}</h3>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={a.published ? "published" : "draft"} />
                <button onClick={() => togglePublish(a)} className="aether-pill">
                  {a.published ? "Unpublish" : "Publish"}
                </button>
                <button onClick={() => remove(a.id)} className="text-sm text-mid hover:text-err px-2">
                  Delete
                </button>
              </div>
            </div>
            <div className="space-y-2 pt-2 border-t border-line">
              {a.questions.map((q: any, i: number) => (
                <div key={q.id} className="text-xs p-2.5 rounded border border-line bg-bg">
                  <div className="font-medium">Q{i + 1}: {q.prompt}</div>
                  <div className="font-mono text-[11px] text-mid mt-1">Key: {q.answer_key}</div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

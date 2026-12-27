"use client";

import React, { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { PageHeader, StatusBadge } from "@/components/ui/primitives";

export default function TeacherContentPage() {
  const [docs, setDocs] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [title, setTitle] = useState("");
  const [classroomId, setClassroomId] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const [d, c] = await Promise.all([
      apiFetch<any[]>("/teacher/content"),
      apiFetch<any[]>("/teacher/classrooms"),
    ]);
    setDocs(d);
    setClasses(c);
  };
  useEffect(() => {
    load().catch(() => {});
  }, []);

  const upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("title", title || file.name);
      if (classroomId) fd.append("classroom_id", classroomId);
      await apiFetch("/documents/upload", { method: "POST", body: fd });
      setTitle("");
      load();
    } finally {
      setBusy(false);
    }
  };

  const togglePublish = async (doc: any) => {
    await apiFetch(`/teacher/content/${doc.id}`, {
      method: "PATCH",
      body: JSON.stringify({ published: !doc.published }),
    });
    load();
  };

  const remove = async (id: string) => {
    await apiFetch(`/teacher/content/${id}`, { method: "DELETE" });
    load();
  };

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Content Library"
        title="Teaching materials & topic extraction."
        subtitle="Upload notes, slides, or handouts. Review extracted summaries and topics before publishing to classrooms."
      />
      <div className="aether-card p-6 grid md:grid-cols-3 gap-4 items-end">
        <div>
          <label className="aether-label">Material title</label>
          <input className="aether-input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Week 5 — Recursion Tracing" />
        </div>
        <div>
          <label className="aether-label">Publish to classroom (optional)</label>
          <select className="aether-input bg-bg" value={classroomId} onChange={(e) => setClassroomId(e.target.value)}>
            <option value="">Draft only</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="aether-label">Upload teaching material</label>
          <input type="file" accept=".pdf,.docx,.txt,.md" onChange={upload} disabled={busy} className="aether-input" />
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        {docs.map((d) => (
          <div key={d.id} className="aether-card p-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="mono-meta">{d.created_at}</span>
              <StatusBadge status={d.published ? "published" : "draft"} />
            </div>
            <h3 className="text-xl font-medium">{d.title}</h3>
            <p className="text-sm text-mid leading-relaxed">{d.summary}</p>
            <div className="flex flex-wrap gap-2 pt-2">
              {(d.extracted_topics || []).map((t: string) => (
                <span key={t} className="font-mono text-xs border border-line rounded-full px-3 py-1 text-mid">
                  {t}
                </span>
              ))}
            </div>
            <div className="pt-4 border-t border-line flex items-center justify-between">
              <button onClick={() => togglePublish(d)} className="aether-pill">
                {d.published ? "Unpublish" : "Publish to Classroom"}
              </button>
              <button onClick={() => remove(d.id)} className="text-mid hover:text-err p-1.5" aria-label="Delete resource">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

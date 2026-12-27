"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Copy, Plus } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { PageHeader } from "@/components/ui/primitives";

export default function TeacherClassroomsPage() {
  const [classes, setClasses] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", subject: "Data Structures", academic_level: "Undergraduate", description: "" });
  const [copied, setCopied] = useState("");

  const load = () => {
    apiFetch<any[]>("/teacher/classrooms").then(setClasses).catch(() => {});
  };
  useEffect(load, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/teacher/classrooms", { method: "POST", body: JSON.stringify(form) });
    setForm({ name: "", subject: "Data Structures", academic_level: "Undergraduate", description: "" });
    setOpen(false);
    load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Classroom Management"
        title="Classrooms & join codes."
        subtitle="Create sections, invite students using generated codes, and inspect collective mastery."
        actions={
          <button onClick={() => setOpen((v) => !v)} className="aether-pill aether-pill-solid">
            <Plus className="w-3.5 h-3.5" /> Create Classroom
          </button>
        }
      />

      {open && (
        <form onSubmit={create} className="aether-card p-6 grid sm:grid-cols-2 gap-4">
          <div>
            <label className="aether-label">Classroom name</label>
            <input required className="aether-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Algorithms — Section B" />
          </div>
          <div>
            <label className="aether-label">Subject</label>
            <input required className="aether-input" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
          </div>
          <div>
            <label className="aether-label">Academic level</label>
            <input className="aether-input" value={form.academic_level} onChange={(e) => setForm({ ...form, academic_level: e.target.value })} />
          </div>
          <div>
            <label className="aether-label">Description</label>
            <input className="aether-input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="sm:col-span-2 flex gap-2 justify-end">
            <button type="button" onClick={() => setOpen(false)} className="aether-pill">Cancel</button>
            <button type="submit" className="aether-pill aether-pill-solid">Create Classroom</button>
          </div>
        </form>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        {classes.map((c) => (
          <div key={c.id} className="aether-card p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="mono-meta text-[10px] uppercase">{c.subject} · {c.academic_year}</span>
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(c.join_code);
                    setCopied(c.id);
                    setTimeout(() => setCopied(""), 1500);
                  }}
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] border border-line rounded-full px-2.5 py-0.5 hover:border-ink"
                >
                  <Copy className="w-3 h-3" /> {copied === c.id ? "COPIED" : c.join_code}
                </button>
              </div>
              <h2 className="text-xl font-medium">{c.name}</h2>
              <p className="text-xs text-mid mt-1">{c.description}</p>
            </div>
            <div className="mt-5 pt-4 border-t border-line flex items-center justify-between">
              <div className="text-xs font-mono text-mid">
                {c.student_count} students · {c.assignment_count} assignments
              </div>
              <Link href={`/teacher/classrooms/${c.id}`} className="aether-pill !h-8">
                Open Classroom →
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

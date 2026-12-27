"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Edit3, Plus, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { EmptyState, MasteryBar, PageHeader, StatusBadge } from "@/components/ui/primitives";

export default function MyLearningPage() {
  const [paths, setPaths] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<any>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editGoal, setEditGoal] = useState("");

  const load = () => {
    apiFetch<any[]>("/student/learning-paths")
      .then(setPaths)
      .catch(() => setPaths([]))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const setStatus = async (id: string, status: string) => {
    await apiFetch(`/student/learning-paths/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    load();
  };

  const remove = async (id: string, title: string) => {
    if (!window.confirm(`Delete learning path "${title}"?`)) return;
    await apiFetch(`/student/learning-paths/${id}`, { method: "DELETE" });
    load();
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    await apiFetch(`/student/learning-paths/${editing.id}`, {
      method: "PATCH",
      body: JSON.stringify({ title: editTitle, goal: editGoal }),
    });
    setEditing(null);
    load();
  };

  return (
    <div>
      <PageHeader
        eyebrow="My Learning"
        title="Active & completed paths."
        subtitle="Each learning path tracks independent progress while reusing verified mastery across subjects."
        actions={
          <Link href="/student/create-learning-path" className="aether-pill aether-pill-solid">
            <Plus className="w-4 h-4" /> Create New Learning Path
          </Link>
        }
      />

      {editing && (
        <form onSubmit={saveEdit} className="aether-card p-6 mb-6 space-y-4">
          <div className="mono-meta uppercase">Edit Learning Goal</div>
          <div>
            <label className="aether-label">Path title</label>
            <input required className="aether-input" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
          </div>
          <div>
            <label className="aether-label">Goal description</label>
            <textarea rows={2} className="aether-input" value={editGoal} onChange={(e) => setEditGoal(e.target.value)} />
          </div>
          <div className="flex gap-3 justify-end">
            <button type="button" onClick={() => setEditing(null)} className="aether-pill">Cancel</button>
            <button type="submit" className="aether-pill aether-pill-solid">Save Changes</button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="mono-meta py-12">LOADING PATHS…</div>
      ) : paths.length === 0 ? (
        <EmptyState
          title="No learning paths yet"
          description="Upload a syllabus or enter a learning goal to generate a prerequisite-aware roadmap."
          action={
            <Link href="/student/create-learning-path" className="aether-pill aether-pill-solid">
              Start a Learning Path
            </Link>
          }
        />
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          {paths.map((p) => (
            <div key={p.id} className="aether-card p-7 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="mono-meta uppercase">{p.mode} · {p.subject}</span>
                  <StatusBadge status={p.status} />
                </div>
                <h2 className="text-2xl font-medium tracking-[-0.02em]">{p.title}</h2>
                <p className="text-sm text-mid mt-2 leading-relaxed">{p.goal}</p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 text-sm border-y border-line py-4">
                  <div>
                    <div className="mono-meta">LEVEL</div>
                    <div className="mt-1">{p.current_level}</div>
                  </div>
                  <div>
                    <div className="mono-meta">CONCEPTS</div>
                    <div className="mt-1">{p.completed_concepts} / {p.total_concepts}</div>
                  </div>
                  <div>
                    <div className="mono-meta">PRIVACY</div>
                    <div className="mt-1">{p.is_private ? "Private" : "Classroom"}</div>
                  </div>
                </div>

                <div className="mt-5">
                  <div className="flex justify-between mono-meta mb-2">
                    <span>Estimated progress</span>
                    <span>{p.progress}%</span>
                  </div>
                  <MasteryBar value={p.progress} />
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                <Link href={`/student/learning/${p.id}`} className="aether-pill aether-pill-solid">
                  Continue
                </Link>
                <Link href="/student/knowledge-graph" className="aether-pill">
                  Graph
                </Link>
                <button
                  onClick={() => {
                    setEditing(p);
                    setEditTitle(p.title);
                    setEditGoal(p.goal);
                  }}
                  className="aether-pill"
                  title="Edit goal"
                >
                  <Edit3 className="w-4 h-4" /> Edit
                </button>
                <div className="ml-auto flex items-center gap-3">
                  {p.status === "active" ? (
                    <button onClick={() => setStatus(p.id, "paused")} className="text-sm text-mid hover:text-ink">
                      Pause
                    </button>
                  ) : (
                    <button onClick={() => setStatus(p.id, "active")} className="text-sm text-ink">
                      Resume
                    </button>
                  )}
                  <button onClick={() => setStatus(p.id, "archived")} className="text-sm text-mid hover:text-ink">
                    Archive
                  </button>
                  <button
                    onClick={() => remove(p.id, p.title)}
                    className="text-mid hover:text-err p-1"
                    aria-label="Delete learning path"
                  >
                    <Trash2 className="w-4 h-4" />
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

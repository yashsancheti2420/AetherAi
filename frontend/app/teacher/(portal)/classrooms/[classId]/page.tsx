"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { MasteryBar, PageHeader, StatusBadge } from "@/components/ui/primitives";

const TABS = ["Overview", "Students", "Curriculum", "Assignments", "Assessments", "Analytics", "Resources", "Settings"] as const;

export default function ClassroomDetailPage() {
  const { classId } = useParams();
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Overview");
  const [msg, setMsg] = useState("");

  const load = () => {
    apiFetch(`/teacher/classrooms/${classId}`).then(setData).catch(() => {});
  };
  useEffect(load, [classId]);

  const removeStudent = async (studentId: string, name: string) => {
    if (!window.confirm(`Remove ${name} from this classroom?`)) return;
    await apiFetch(`/teacher/classrooms/${classId}/students/${studentId}`, { method: "DELETE" });
    setMsg(`Removed ${name}.`);
    load();
  };

  const regenerateCode = async () => {
    const res = await apiFetch(`/teacher/classrooms/${classId}`, {
      method: "PATCH",
      body: JSON.stringify({ regenerate_code: true }),
    });
    setMsg(`Generated new join code: ${res.join_code}`);
    load();
  };

  const deleteClassroom = async () => {
    if (!window.confirm(`Delete classroom "${data.classroom.name}"?`)) return;
    await apiFetch(`/teacher/classrooms/${classId}`, { method: "DELETE" });
    router.push("/teacher/classrooms");
  };

  if (!data) return <div className="mono-meta py-12">LOADING CLASSROOM…</div>;
  const cl = data.classroom;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`${cl.subject} · Join code ${cl.join_code}`}
        title={cl.name}
        subtitle={cl.description}
        actions={
          <Link href="/teacher/intelligence" className="aether-pill aether-pill-solid">
            View Class Intelligence
          </Link>
        }
      />

      {msg && <div className="aether-card p-4 text-sm border-ink">{msg}</div>}

      <div className="flex flex-wrap gap-2 border-b border-line pb-4">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 h-10 rounded-full border text-sm transition-colors ${
              tab === t ? "bg-ink text-bg border-ink" : "border-transparent text-mid hover:text-ink hover:border-line"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "Overview" && (
        <div className="grid md:grid-cols-3 gap-5">
          <div className="aether-card p-6">
            <div className="mono-meta">STUDENTS</div>
            <div className="text-4xl mt-2">{data.students.length}</div>
          </div>
          <div className="aether-card p-6">
            <div className="mono-meta">ASSIGNMENTS</div>
            <div className="text-4xl mt-2">{data.assignments.length}</div>
          </div>
          <div className="aether-card p-6">
            <div className="mono-meta">RESOURCES</div>
            <div className="text-4xl mt-2">{data.resources.length}</div>
          </div>
        </div>
      )}

      {tab === "Students" && (
        <div className="aether-card overflow-x-auto">
          <table className="w-full text-left">
            <thead className="border-b border-line font-mono text-mid uppercase">
              <tr>
                <th>Student</th>
                <th>Enrolled</th>
                <th className="w-52">Avg Mastery</th>
                <th>Focus Areas</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.students.map((s: any) => (
                <tr key={s.id}>
                  <td>
                    <div className="font-medium">{s.full_name}</div>
                    <div className="text-sm text-mid">{s.email}</div>
                  </td>
                  <td className="font-mono text-mid">{s.enrolled_at}</td>
                  <td>
                    <div className="flex items-center gap-3">
                      <MasteryBar value={s.avg_mastery_pct} />
                      <span className="font-mono w-12 text-right">{Math.round(s.avg_mastery_pct)}%</span>
                    </div>
                  </td>
                  <td className="text-mid">{s.knowledge_gaps.join(", ") || "On track"}</td>
                  <td>
                    <div className="flex items-center gap-2">
                      <Link href={`/teacher/classrooms/${cl.id}/students/${s.id}`} className="aether-pill">
                        View Profile
                      </Link>
                      <button onClick={() => removeStudent(s.id, s.full_name)} className="text-sm text-mid hover:text-err px-2">
                        Remove
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "Curriculum" && (
        <div className="aether-card p-7 space-y-4">
          <div className="mono-meta uppercase">Curriculum flow</div>
          <p className="text-base">{cl.curriculum_summary || "No curriculum uploaded yet."}</p>
          <div className="grid sm:grid-cols-2 gap-3 pt-2">
            {data.concepts.map((c: any) => (
              <div key={c.id} className="p-4 rounded-lg border border-line text-sm flex justify-between">
                <span>{c.name}</span>
                <span className="font-mono text-mid">diff {c.difficulty}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "Assignments" && (
        <div className="aether-card divide-y divide-line">
          {data.assignments.map((a: any) => (
            <div key={a.id} className="p-5 flex items-center justify-between">
              <div>
                <div className="font-medium text-base">{a.title}</div>
                <div className="mono-meta mt-1">Due {a.due_at} · {a.max_marks} marks</div>
              </div>
              <StatusBadge status={a.status} />
            </div>
          ))}
        </div>
      )}

      {tab === "Assessments" && (
        <div className="aether-card divide-y divide-line">
          {data.assessments.map((a: any) => (
            <div key={a.id} className="p-5 flex items-center justify-between">
              <div>
                <div className="font-medium text-base">{a.title}</div>
                <div className="mono-meta mt-1">{a.difficulty} · {a.duration_minutes} min</div>
              </div>
              <StatusBadge status={a.published ? "published" : "draft"} />
            </div>
          ))}
        </div>
      )}

      {tab === "Analytics" && (
        <div className="aether-card p-7 text-base text-mid">
          Detailed collective confusion detection and concept heatmaps live in{" "}
          <Link href="/teacher/intelligence" className="text-ink underline underline-offset-4">
            Teacher Intelligence
          </Link>
          .
        </div>
      )}

      {tab === "Resources" && (
        <div className="aether-card divide-y divide-line">
          {data.resources.length === 0 ? (
            <div className="p-7 text-sm text-mid">No resources published yet.</div>
          ) : (
            data.resources.map((r: any) => (
              <div key={r.id} className="p-5">
                <div className="font-medium text-base">{r.title}</div>
                <p className="text-sm text-mid mt-1">{r.summary}</p>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "Settings" && (
        <div className="aether-card p-7 space-y-5 text-sm">
          <div><span className="mono-meta mr-2">JOIN CODE:</span> <span className="font-mono text-base">{cl.join_code}</span></div>
          <div><span className="mono-meta mr-2">ACADEMIC YEAR:</span> {cl.academic_year}</div>
          <div><span className="mono-meta mr-2">LEVEL:</span> {cl.academic_level}</div>
          <div className="flex flex-wrap gap-3 pt-3 border-t border-line">
            <button onClick={regenerateCode} className="aether-pill">Regenerate Join Code</button>
            <button onClick={deleteClassroom} className="aether-pill" style={{ borderColor: "var(--err)", color: "var(--err)" }}>
              Delete Classroom
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

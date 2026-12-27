"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { MasteryBar, PageHeader, StatusBadge } from "@/components/ui/primitives";

export default function StudentMonitoringPage() {
  const { classId, studentId } = useParams();
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    apiFetch(`/teacher/classrooms/${classId}/students/${studentId}`).then(setData).catch(() => {});
  }, [classId, studentId]);

  if (!data) return <div className="mono-meta py-12">LOADING STUDENT OVERVIEW…</div>;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={data.classroom.name}
        title={data.student.full_name}
        subtitle={data.student.email}
        actions={
          <Link href={`/teacher/classrooms/${classId}`} className="aether-pill">
            ← Back to Classroom
          </Link>
        }
      />

      <div className="aether-card p-4 text-xs text-mid border-line">
        <span className="font-mono text-ink uppercase mr-2">Privacy boundary:</span>
        {data.privacy_notice}
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <div className="aether-card p-5 space-y-3">
          <div className="mono-meta uppercase text-[10.5px]">Demonstrated concept mastery</div>
          {data.concept_mastery.map((c: any) => (
            <div key={c.name} className="space-y-1.5 pb-2 border-b border-line last:border-b-0">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium">{c.name}</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono">{Math.round(c.mastery_pct)}%</span>
                  <StatusBadge status={c.status} />
                </div>
              </div>
              <MasteryBar value={c.mastery_pct} />
            </div>
          ))}
        </div>

        <div className="space-y-5">
          <div className="aether-card p-5 space-y-3">
            <div className="mono-meta uppercase text-[10.5px]">Classroom misconception signals</div>
            {data.misconceptions.length === 0 ? (
              <div className="text-xs text-mid">No active classroom misconceptions recorded.</div>
            ) : (
              data.misconceptions.map((m: any, i: number) => (
                <div key={i} className="p-3 rounded border border-line text-xs">
                  <div className="font-mono uppercase text-[10px]" style={{ color: "var(--warn)" }}>
                    {m.category}
                  </div>
                  <div className="mt-1">{m.hypothesis}</div>
                </div>
              ))
            )}
          </div>

          <div className="aether-card p-5 space-y-2">
            <div className="mono-meta uppercase text-[10.5px]">Assignment history</div>
            {data.submissions.length === 0 ? (
              <div className="text-xs text-mid">No submissions yet.</div>
            ) : (
              data.submissions.map((s: any) => (
                <div key={s.id} className="p-3 rounded border border-line text-xs flex justify-between">
                  <span>{s.feedback || "Submitted for review"}</span>
                  <span className="font-mono">{s.marks !== null ? `${s.marks} pts` : s.status}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

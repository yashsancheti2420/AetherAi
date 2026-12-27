"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { MetricCard, PageHeader, StatusBadge } from "@/components/ui/primitives";

export default function TeacherDashboardPage() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    apiFetch("/teacher/dashboard").then(setData).catch(() => {});
  }, []);

  if (!data) return <div className="mono-meta py-12">LOADING EDUCATOR WORKSPACE…</div>;

  const ov = data.overview;
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Educator workspace"
        title={`Welcome, ${data.teacher.full_name}.`}
        subtitle="Track classroom mastery, spot collective confusion early, and review AI-suggested evaluations before returning work."
        actions={
          <>
            <Link href="/teacher/classrooms" className="aether-pill aether-pill-solid">
              <Plus className="w-3.5 h-3.5" /> Create Classroom
            </Link>
            <Link href="/teacher/assignments" className="aether-pill">
              Create Assignment
            </Link>
            <Link href="/teacher/intelligence" className="aether-pill">
              View Intelligence
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <MetricCard label="Students" value={ov.total_students} />
        <MetricCard label="Classrooms" value={ov.active_classrooms} />
        <MetricCard label="Assignments" value={ov.active_assignments} />
        <MetricCard label="Pending Review" value={ov.pending_submissions} />
        <MetricCard label="Avg Mastery" value={`${ov.avg_performance_pct}%`} />
        <MetricCard label="Focus Topics" value={ov.concepts_needing_attention} sub="Below 50% avg" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-medium">AETHER classroom insights</h2>
              <Link href="/teacher/intelligence" className="mono-meta hover:text-ink">
                FULL INTELLIGENCE →
              </Link>
            </div>
            <div className="space-y-3">
              {data.insights.map((ins: any, i: number) => (
                <div key={i} className="aether-card p-5">
                  <div className="text-[15px] font-medium">{ins.title}</div>
                  <p className="text-xs text-mid mt-1 leading-relaxed">{ins.detail}</p>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-lg font-medium mb-3">Active classrooms</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {data.classrooms.map((c: any) => (
                <Link
                  key={c.id}
                  href={`/teacher/classrooms/${c.id}`}
                  className="aether-card p-5 hover:border-ink transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="mono-meta text-[10px] uppercase">{c.subject}</span>
                    <span className="font-mono text-[11px] text-mid">{c.join_code}</span>
                  </div>
                  <div className="mt-2 text-lg font-medium">{c.name}</div>
                  <div className="mt-3 flex items-center justify-between text-xs text-mid">
                    <span>{c.student_count} enrolled students</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="aether-card p-5 h-fit">
          <div className="mono-meta uppercase text-[10.5px] mb-3">Recent submissions</div>
          <div className="divide-y divide-line">
            {data.recent_submissions.map((s: any) => (
              <Link
                key={s.id}
                href="/teacher/assignments"
                className="py-3 flex items-center justify-between hover:opacity-80"
              >
                <div>
                  <div className="text-xs font-medium">{s.student_name}</div>
                  <div className="text-[11px] font-mono text-mid">{s.submitted_at}</div>
                </div>
                <StatusBadge status={s.status} />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

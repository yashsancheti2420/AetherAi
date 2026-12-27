"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Plus, Upload, Users } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { MasteryBar, MetricCard, PageHeader } from "@/components/ui/primitives";

export default function StudentDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [joinOpen, setJoinOpen] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [joinMsg, setJoinMsg] = useState("");

  const load = () => {
    apiFetch("/student/dashboard").then(setData).catch(() => {});
  };

  useEffect(load, []);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoinMsg("");
    try {
      const res = await apiFetch("/student/classrooms/join", {
        method: "POST",
        body: JSON.stringify({ join_code: joinCode }),
      });
      setJoinMsg(`Joined ${res.classroom.name}.`);
      setJoinCode("");
      load();
    } catch (err: any) {
      setJoinMsg(err.message);
    }
  };

  if (!data) return <div className="mono-meta py-12">LOADING DASHBOARD…</div>;

  const ov = data.overview;
  const firstName = (data.user.full_name || "Learner").split(" ")[0];

  return (
    <div>
      <PageHeader
        eyebrow="Student Dashboard"
        title={`Good day, ${firstName}.`}
        subtitle="Ready to continue your learning journey? Every session updates your evolving knowledge model."
        actions={
          <>
            <Link href="/student/create-learning-path?mode=goal" className="aether-pill aether-pill-solid">
              <Plus className="w-3.5 h-3.5" /> Start New Goal
            </Link>
            <Link href="/student/create-learning-path?mode=curriculum" className="aether-pill">
              <Upload className="w-4 h-4" /> Upload Curriculum
            </Link>
            <Link href="/student/assignments" className="aether-pill">
              Assignments
            </Link>
            <button onClick={() => setJoinOpen((v) => !v)} className="aether-pill">
              <Users className="w-4 h-4" /> Join Classroom
            </button>
          </>
        }
      />

      {joinOpen && (
        <form onSubmit={handleJoin} className="aether-card p-4 mb-6 flex flex-wrap items-center gap-3">
          <input
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value)}
            placeholder="Enter classroom code"
            className="aether-input max-w-xs font-mono uppercase"
          />
          <button type="submit" className="aether-pill aether-pill-solid">Join</button>
          {joinMsg && <span className="text-xs text-mid">{joinMsg}</span>}
        </form>
      )}

      {/* Overview 6-metric grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 mb-8">
        <MetricCard label="Active Paths" value={ov.active_paths} />
        <MetricCard label="Mastered" value={`${ov.concepts_mastered}/${ov.total_concepts}`} sub="Evidence verified" />
        <MetricCard label="Progress" value={`${ov.overall_progress}%`} />
        <MetricCard label="Assessments" value={ov.assessments_completed} sub="Completed" />
        <MetricCard label="Streak" value={`${ov.streak_days}d`} sub="Keep momentum" />
        <MetricCard label="Revisions Due" value={ov.upcoming_revisions} sub="Spaced recall" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Continue Learning */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-medium tracking-[-0.02em]">Continue learning</h2>
            <Link href="/student/learning" className="mono-meta hover:text-ink">
              VIEW ALL COURSES →
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            {data.continue_learning.map((p: any) => (
              <div key={p.id} className="aether-card p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="mono-meta text-[10px] uppercase">{p.mode} · {p.subject}</span>
                    {p.is_private && (
                      <span className="text-[10px] font-mono text-mid border border-line rounded-full px-2 py-0.5">
                        Private
                      </span>
                    )}
                  </div>
                  <h3 className="text-[17px] font-medium leading-snug">{p.title}</h3>
                  <p className="text-xs text-mid mt-1">{p.current_chapter}</p>
                  <div className="mt-4">
                    <div className="flex justify-between text-[11px] font-mono text-mid mb-1.5">
                      <span>Progress</span>
                      <span>{p.progress}%</span>
                    </div>
                    <MasteryBar value={p.progress} />
                  </div>
                </div>
                <div className="mt-5 flex items-center justify-between">
                  <Link href={`/student/learning/${p.id}`} className="aether-pill !h-8 !text-[11.5px]">
                    Continue Learning <ArrowRight className="w-3 h-3" />
                  </Link>
                  <Link href="/student/knowledge-graph" className="text-xs text-mid hover:text-ink">
                    Graph
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {/* AETHER Recommendations */}
          <div className="pt-4">
            <h2 className="text-lg font-medium tracking-[-0.02em] mb-3">AETHER recommendations</h2>
            <div className="space-y-3">
              {data.recommendations.map((rec: any, i: number) => (
                <div key={i} className="aether-card p-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="max-w-xl">
                    <div className="text-[15px] font-medium">{rec.title}</div>
                    <p className="text-xs text-mid mt-1 leading-relaxed">{rec.reason}</p>
                  </div>
                  <Link href={rec.href} className="aether-pill shrink-0">
                    {rec.action_label} →
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Today's Plan */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-medium tracking-[-0.02em]">Today’s learning plan</h2>
            <Link href="/student/revision" className="mono-meta hover:text-ink">
              REVIEW NOW
            </Link>
          </div>
          <div className="aether-card divide-y divide-line">
            {data.today_plan.map((item: any, i: number) => (
              <Link
                key={i}
                href={item.href}
                className="flex items-center justify-between p-4 hover:bg-bg transition-colors"
              >
                <div>
                  <div className="text-[13.5px] font-medium">{item.title}</div>
                  <div className="text-[11px] font-mono text-mid mt-0.5">{item.meta}</div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-mid shrink-0" />
              </Link>
            ))}
          </div>

          {/* Enrolled Classrooms */}
          <div className="aether-card p-5">
            <div className="mono-meta uppercase text-[10.5px] mb-3">Enrolled classrooms</div>
            {data.classrooms.length === 0 ? (
              <p className="text-xs text-mid">Learning independently. Join a classroom any time with your teacher’s code.</p>
            ) : (
              <div className="space-y-2.5">
                {data.classrooms.map((c: any) => (
                  <div key={c.id} className="flex items-center justify-between text-xs border border-line rounded px-3 py-2">
                    <div>
                      <div className="font-medium text-ink">{c.name}</div>
                      <div className="text-mid">{c.subject}</div>
                    </div>
                    <span className="font-mono text-[10.5px] text-mid">{c.join_code}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

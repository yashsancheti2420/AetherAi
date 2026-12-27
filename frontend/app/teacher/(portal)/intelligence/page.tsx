"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiFetch } from "@/lib/api";
import { PageHeader } from "@/components/ui/primitives";

export default function TeacherIntelligencePage() {
  const [data, setData] = useState<any>(null);
  const [classId, setClassId] = useState("");

  useEffect(() => {
    const q = classId ? `?class_id=${classId}` : "";
    apiFetch(`/teacher/intelligence${q}`).then(setData).catch(() => {});
  }, [classId]);

  if (!data) return <div className="mono-meta py-12">COMPUTING CLASS INTELLIGENCE…</div>;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Teacher Intelligence Dashboard"
        title="Collective confusion detection."
        subtitle="Surface shared knowledge gaps and recurring misconceptions early — phrased for constructive intervention, never labelling students as incapable."
        actions={
          <select
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            className="aether-input bg-bg w-full sm:w-64"
          >
            <option value="">All classrooms</option>
            {data.classes.map((c: any) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        }
      />

      <div className="grid lg:grid-cols-2 gap-5">
        <div className="aether-card p-6">
          <div className="mono-meta uppercase text-[10.5px] mb-4">Concept mastery heatmap (class average %)</div>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.heatmap} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid stroke="rgba(244,241,234,0.08)" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} stroke="#8d8b86" fontSize={11} />
                <YAxis type="category" dataKey="name" width={140} stroke="#8d8b86" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    background: "var(--surface)",
                    border: "1px solid var(--line)",
                    color: "var(--ink)",
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="avg_mastery_pct" fill="#f4f1ea" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="aether-card p-6 space-y-4">
          <div className="mono-meta uppercase text-[10.5px]">Teaching recommendations</div>
          {data.recommendations.length === 0 ? (
            <div className="text-xs text-mid">All tracked concepts are progressing well.</div>
          ) : (
            data.recommendations.map((rec: any, i: number) => (
              <div key={i} className="p-4 rounded border border-line bg-bg space-y-1.5">
                <div className="text-sm font-medium">{rec.title}</div>
                <p className="text-xs text-mid">{rec.detail}</p>
              </div>
            ))
          )}
          <div className="pt-2 flex gap-2">
            <Link href="/teacher/lesson-planner" className="aether-pill aether-pill-solid !h-8">
              Plan Remedial Lesson
            </Link>
            <Link href="/teacher/assignments" className="aether-pill !h-8">
              Assign Practice
            </Link>
          </div>
        </div>
      </div>

      {/* Distribution breakdown */}
      <div className="aether-card overflow-x-auto">
        <div className="p-4 border-b border-line mono-meta uppercase text-[10.5px]">
          Student distribution per concept
        </div>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-line font-mono text-[10.5px] text-mid uppercase">
            <tr>
              <th className="p-3.5">Concept</th>
              <th className="p-3.5">Solid (≥65%)</th>
              <th className="p-3.5">Developing</th>
              <th className="p-3.5">Needs Support (&lt;45%)</th>
              <th className="p-3.5">Class Avg</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {data.heatmap.map((h: any) => (
              <tr key={h.concept_id}>
                <td className="p-3.5 font-medium">{h.name}</td>
                <td className="p-3.5 font-mono" style={{ color: "var(--mastered)" }}>{h.understood}</td>
                <td className="p-3.5 font-mono" style={{ color: "var(--progress)" }}>{h.developing}</td>
                <td className="p-3.5 font-mono" style={{ color: "var(--warn)" }}>{h.needs_support}</td>
                <td className="p-3.5 font-mono">{h.avg_mastery_pct}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Supportive early-intervention indicators */}
      <div className="grid md:grid-cols-2 gap-5">
        <div className="aether-card p-5 space-y-3">
          <div className="mono-meta uppercase text-[10.5px]">Early support indicators</div>
          {data.risk_indicators.length === 0 ? (
            <div className="text-xs text-mid">No students currently flagged for extra support.</div>
          ) : (
            data.risk_indicators.map((r: any) => (
              <div key={r.student_id} className="p-3 rounded border border-line text-xs">
                <div className="flex justify-between font-medium">
                  <span>{r.student_name}</span>
                  <span className="font-mono">{r.avg_mastery_pct}% avg</span>
                </div>
                <p className="text-mid mt-1">{r.support_note}</p>
              </div>
            ))
          )}
        </div>

        <div className="aether-card p-5 space-y-3">
          <div className="mono-meta uppercase text-[10.5px]">Common misconceptions</div>
          {data.common_misconceptions.map((m: any, i: number) => (
            <div key={i} className="p-3 rounded border border-line text-xs">
              <div className="font-medium">{m.concept} <span className="mono-meta text-[10px]">· {m.category}</span></div>
              <p className="text-mid mt-1">{m.hypothesis}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

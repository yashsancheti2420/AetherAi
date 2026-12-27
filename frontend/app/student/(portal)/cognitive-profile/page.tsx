"use client";

import React, { useEffect, useState } from "react";
import { Download } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiFetch } from "@/lib/api";
import { MasteryBar, PageHeader, StatusBadge } from "@/components/ui/primitives";

export default function CognitiveProfilePage() {
  const [data, setData] = useState<any>(null);
  const [autopsy, setAutopsy] = useState({
    concept_name: "Linked Lists",
    prompt: "Inserting a new node at the front of a linked list",
    student_answer: "Move the head pointer first, then link the new node",
    answer_key: "Link the new node to the current head first, then move head",
  });
  const [diagnosis, setDiagnosis] = useState<any>(null);
  const [busy, setBusy] = useState(false);

  const load = () => {
    apiFetch("/student/cognitive-profile").then(setData).catch(() => {});
  };

  useEffect(load, []);

  const analyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiFetch("/student/misconceptions/analyze", {
        method: "POST",
        body: JSON.stringify(autopsy),
      });
      setDiagnosis(res);
      load();
    } finally {
      setBusy(false);
    }
  };

  const toggleMisconception = async (id: string, currentStatus: string) => {
    const next = currentStatus === "resolved" ? "open" : "resolved";
    await apiFetch(`/student/misconceptions/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: next }),
    });
    load();
  };

  const exportReport = () => {
    if (!data) return;
    const rows = [
      ["Concept", "Subject", "Mastery %", "Retention %", "Evidence Count", "Status"],
      ...data.concepts.map((c: any) => [
        c.name,
        c.subject,
        c.mastery_pct,
        c.retention_pct,
        c.evidence_count,
        c.status,
      ]),
    ];
    const csv = rows.map((r) => r.map((v: any) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "aether_cognitive_profile.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!data) return <div className="mono-meta py-12">LOADING COGNITIVE PROFILE…</div>;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Cognitive Fingerprint"
        title="Observable knowledge & misconceptions."
        subtitle="AETHER models demonstrated understanding and recurring error patterns — never fixed learning styles or personality labels."
        actions={
          <button onClick={exportReport} className="aether-pill">
            <Download className="w-4 h-4" /> Export Report
          </button>
        }
      />

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="aether-card p-7">
          <div className="mono-meta uppercase mb-5">Average mastery by subject (%)</div>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.subjects}>
                <CartesianGrid stroke="rgba(244,241,234,0.08)" vertical={false} />
                <XAxis dataKey="subject" stroke="#9c9a94" fontSize={13} />
                <YAxis domain={[0, 100]} stroke="#9c9a94" fontSize={13} />
                <Tooltip
                  contentStyle={{
                    background: "var(--surface)",
                    border: "1px solid var(--line)",
                    color: "var(--ink)",
                    fontSize: 14,
                  }}
                />
                <Bar dataKey="avg_mastery" fill="#f4f1ea" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Misconception Autopsy tool */}
        <form onSubmit={analyze} className="aether-card p-7 space-y-4">
          <div className="mono-meta uppercase">Misconception Autopsy</div>
          <p className="text-sm text-mid">
            Investigate why an error occurred — distinguishing conceptual, calculation, implementation, careless, and insufficient answers.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="aether-label">Concept</label>
              <input className="aether-input" value={autopsy.concept_name} onChange={(e) => setAutopsy({ ...autopsy, concept_name: e.target.value })} />
            </div>
            <div>
              <label className="aether-label">Question summary</label>
              <input className="aether-input" value={autopsy.prompt} onChange={(e) => setAutopsy({ ...autopsy, prompt: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="aether-label">Your answer</label>
              <input className="aether-input text-sm" value={autopsy.student_answer} onChange={(e) => setAutopsy({ ...autopsy, student_answer: e.target.value })} />
            </div>
            <div>
              <label className="aether-label">Expected answer</label>
              <input className="aether-input text-sm" value={autopsy.answer_key} onChange={(e) => setAutopsy({ ...autopsy, answer_key: e.target.value })} />
            </div>
          </div>
          <button type="submit" disabled={busy} className="aether-pill aether-pill-solid">
            {busy ? "Diagnosing…" : "Analyze My Mistake"}
          </button>
          {diagnosis && (
            <div className="p-4 rounded-lg border border-line bg-bg text-sm space-y-1.5">
              <div className="mono-meta uppercase" style={{ color: "var(--warn)" }}>
                {diagnosis.error_category} · confidence {Math.round(diagnosis.confidence * 100)}%
              </div>
              <div>{diagnosis.hypothesis}</div>
              <div className="text-mid">Next step: {diagnosis.recommended_action}</div>
            </div>
          )}
        </form>
      </div>

      {/* Mastery History chart */}
      {data.history?.length > 0 && (
        <div className="aether-card p-7">
          <div className="mono-meta uppercase mb-5">Recent mastery progression (%)</div>
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.history}>
                <CartesianGrid stroke="rgba(244,241,234,0.08)" vertical={false} />
                <XAxis dataKey="date" stroke="#9c9a94" fontSize={13} />
                <YAxis domain={[0, 100]} stroke="#9c9a94" fontSize={13} />
                <Tooltip
                  contentStyle={{
                    background: "var(--surface)",
                    border: "1px solid var(--line)",
                    color: "var(--ink)",
                    fontSize: 14,
                  }}
                />
                <Line type="monotone" dataKey="after" stroke="#f4f1ea" strokeWidth={2.5} dot={{ r: 4 }} name="After check" />
                <Line type="monotone" dataKey="before" stroke="#8d8b86" strokeDasharray="4 4" strokeWidth={1.5} name="Before check" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Concept-level mastery table */}
      <div className="aether-card overflow-x-auto">
        <div className="p-5 border-b border-line mono-meta uppercase">
          Concept-level mastery & retention estimates
        </div>
        <table className="w-full text-left">
          <thead className="border-b border-line font-mono text-mid uppercase">
            <tr>
              <th>Concept</th>
              <th>Subject</th>
              <th className="w-56">Est. Mastery</th>
              <th>Recall</th>
              <th>Evidence</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {data.concepts.map((c: any) => (
              <tr key={c.id}>
                <td className="font-medium">{c.name}</td>
                <td className="text-mid">{c.subject}</td>
                <td>
                  <div className="flex items-center gap-3">
                    <MasteryBar value={c.mastery_pct} />
                    <span className="font-mono w-12 text-right">{Math.round(c.mastery_pct)}%</span>
                  </div>
                </td>
                <td className="font-mono text-mid">{Math.round(c.retention_pct)}%</td>
                <td className="font-mono text-mid">{c.evidence_count}</td>
                <td><StatusBadge status={c.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Misconception history */}
      <div className="aether-card p-7">
        <div className="mono-meta uppercase mb-5">Misconception history</div>
        <div className="space-y-4">
          {data.misconceptions.map((m: any) => (
            <div key={m.id} className="p-5 rounded-lg border border-line flex flex-wrap items-center justify-between gap-4">
              <div className="max-w-3xl">
                <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
                  <span className="font-medium text-base">{m.concept}</span>
                  <span className="mono-meta uppercase">· {m.error_category}</span>
                </div>
                <p className="text-sm text-mid">{m.hypothesis}</p>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge status={m.status} />
                <button
                  onClick={() => toggleMisconception(m.id, m.status)}
                  className="aether-pill"
                >
                  {m.status === "resolved" ? "Reopen" : "Mark Resolved"}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import { Download, Printer } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { PageHeader } from "@/components/ui/primitives";

export default function TeacherReportsPage() {
  const [classes, setClasses] = useState<any[]>([]);
  const [classId, setClassId] = useState("");

  useEffect(() => {
    apiFetch<any[]>("/teacher/classrooms").then(setClasses).catch(() => {});
  }, []);

  const exportCsv = async () => {
    const q = classId ? `?class_id=${classId}` : "";
    const csv = await apiFetch<string>(`/teacher/reports/csv${q}`);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "aether_classroom_report.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const reportCards = [
    ["Classroom Performance Report", "Overall concept mastery, completion rates, and trend deltas."],
    ["Concept Mastery Report", "Verified progress and mastery estimates per topic."],
    ["Knowledge Gap Report", "Shared bottlenecks and prerequisite readiness breakdown."],
    ["Assessment & Assignment Report", "Submission statuses, confirmed marks, and feedback summary."],
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Reporting System"
        title="Downloadable academic reports."
        subtitle="Export live classroom analytics or print clean report summaries directly."
        actions={
          <>
            <select value={classId} onChange={(e) => setClassId(e.target.value)} className="aether-input bg-bg w-full sm:w-64">
              <option value="">All classrooms</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <button onClick={exportCsv} className="aether-pill aether-pill-solid">
              <Download className="w-3.5 h-3.5" /> Export Spreadsheet
            </button>
            <button onClick={() => window.print()} className="aether-pill">
              <Printer className="w-3.5 h-3.5" /> Print Report
            </button>
          </>
        }
      />

      <div className="grid sm:grid-cols-2 gap-4">
        {reportCards.map(([title, desc]) => (
          <div key={title} className="aether-card p-6 flex flex-col justify-between">
            <div>
              <div className="text-lg font-medium">{title}</div>
              <p className="text-xs text-mid mt-1.5">{desc}</p>
            </div>
            <div className="mt-5">
              <button onClick={exportCsv} className="aether-pill !h-8">
                Download Report
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

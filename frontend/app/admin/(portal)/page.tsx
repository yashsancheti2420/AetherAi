"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { MetricCard, PageHeader, StatusBadge } from "@/components/ui/primitives";

export default function AdminDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [instName, setInstName] = useState("");
  const [instType, setInstType] = useState("university");

  const load = () => {
    apiFetch("/admin/overview").then(setData).catch(() => {});
  };
  useEffect(load, []);

  const toggleStatus = async (u: any) => {
    const next = u.status === "active" ? "suspended" : "active";
    if (
      next === "suspended" &&
      !window.confirm(`Suspend ${u.email}? They will not be able to sign in until reactivated.`)
    ) {
      return;
    }
    await apiFetch(`/admin/users/${u.id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status: next }),
    });
    load();
  };

  const addInstitution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!instName.trim()) return;
    await apiFetch("/admin/institutions", {
      method: "POST",
      body: JSON.stringify({ name: instName, institution_type: instType }),
    });
    setInstName("");
    load();
  };

  if (!data) return <div className="mono-meta py-12">LOADING PLATFORM OVERVIEW…</div>;
  const m = data.metrics;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Administrator Portal"
        title="Platform operations."
        subtitle="Manage accounts, institutions, AI orchestrator runs, and the security audit trail."
      />

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <MetricCard label="Users" value={m.total_users} />
        <MetricCard label="Students" value={m.students} />
        <MetricCard label="Teachers" value={m.teachers} />
        <MetricCard label="Institutions" value={m.institutions} />
        <MetricCard label="Classrooms" value={m.classrooms} />
        <MetricCard label="Activity Runs" value={m.agent_runs} />
      </div>

      <div className="aether-card overflow-x-auto">
        <div className="p-5 border-b border-line mono-meta uppercase">Accounts & permissions</div>
        <table className="w-full text-left">
          <thead className="border-b border-line font-mono text-mid uppercase">
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {data.users.map((u: any) => (
              <tr key={u.id}>
                <td className="font-medium">{u.full_name}</td>
                <td className="font-mono text-mid">{u.email}</td>
                <td className="font-mono uppercase">{u.role}</td>
                <td><StatusBadge status={u.status} /></td>
                <td>
                  {u.role !== "admin" && (
                    <button onClick={() => toggleStatus(u)} className="aether-pill">
                      {u.status === "active" ? "Suspend" : "Activate"}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="aether-card p-6 space-y-4">
          <div className="mono-meta uppercase">Institutions</div>
          <form onSubmit={addInstitution} className="flex flex-wrap gap-3">
            <input
              className="aether-input flex-1 min-w-[200px]"
              placeholder="New institution name…"
              value={instName}
              onChange={(e) => setInstName(e.target.value)}
            />
            <select className="aether-input bg-bg w-40" value={instType} onChange={(e) => setInstType(e.target.value)}>
              <option value="university">University</option>
              <option value="school">School</option>
              <option value="bootcamp">Academy</option>
            </select>
            <button type="submit" className="aether-pill aether-pill-solid">Add</button>
          </form>
          <div className="divide-y divide-line">
            {data.institutions.map((i: any) => (
              <div key={i.id} className="py-3 flex justify-between text-sm">
                <span className="font-medium">{i.name}</span>
                <span className="mono-meta uppercase">{i.type}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="aether-card p-6 space-y-3">
          <div className="mono-meta uppercase">Recent activity</div>
          {data.audit_logs.map((l: any) => (
            <div key={l.id} className="flex justify-between gap-3 text-sm border-b border-line pb-2.5 last:border-b-0">
              <span className="truncate capitalize">
                <span className="text-ink">{String(l.action || "").replace(/_/g, " ").toLowerCase()}</span>{" "}
                <span className="text-mid">· {l.target}</span>
              </span>
              <span className="mono-meta shrink-0">{l.created_at}</span>
            </div>
          ))}
        </div>
      </div>

      {data.agent_runs?.length > 0 && (
        <div className="aether-card p-6 space-y-3">
          <div className="mono-meta uppercase">Recent tutoring activity</div>
          {data.agent_runs.map((r: any) => (
            <div key={r.id} className="flex justify-between text-sm border-b border-line pb-2.5 last:border-b-0">
              <span className="capitalize">{String(r.workflow || "").replace(/_/g, " ").toLowerCase()}</span>
              <span className="mono-meta">Completed</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

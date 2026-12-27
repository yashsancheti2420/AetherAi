"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Background,
  Controls,
  MarkerType,
  ReactFlow,
  type Edge,
  type Node,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { apiFetch } from "@/lib/api";
import { MasteryBar, PageHeader, StatusBadge } from "@/components/ui/primitives";

const STATUS_COLORS: Record<string, string> = {
  mastered: "#8fbf9f",
  in_progress: "#9db4d6",
  needs_work: "#e0b36a",
  not_started: "#8d8b86",
};

export default function KnowledgeGraphPage() {
  const [data, setData] = useState<{ nodes: any[]; edges: any[]; subjects: string[] }>({
    nodes: [],
    edges: [],
    subjects: [],
  });
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<any>(null);
  const [viewMode, setViewMode] = useState<"graph" | "list">("graph");

  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth < 640) {
      setViewMode("list");
    }
    apiFetch(`/student/knowledge-graph`)
      .then((d) => {
        setData(d);
        if (d.nodes[0]) setSelected(d.nodes[4] || d.nodes[0]);
      })
      .catch(() => {});
  }, []);

  const filteredNodes = useMemo(() => {
    return data.nodes.filter((n) => {
      if (subjectFilter !== "all" && n.subject !== subjectFilter) return false;
      if (statusFilter !== "all" && n.status !== statusFilter) return false;
      if (search && !n.name.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [data.nodes, subjectFilter, statusFilter, search]);

  const { flowNodes, flowEdges } = useMemo(() => {
    const visibleIds = new Set(filteredNodes.map((n) => n.id));
    // Deterministic layered layout grouped by subject column
    const bySubj: Record<string, any[]> = {};
    filteredNodes.forEach((n) => {
      (bySubj[n.subject] = bySubj[n.subject] || []).push(n);
    });
    const subjects = Object.keys(bySubj);

    const nodes: Node[] = [];
    subjects.forEach((subj, colIdx) => {
      bySubj[subj].forEach((n, rowIdx) => {
        const col = STATUS_COLORS[n.status] || "#8d8b86";
        const isSel = selected?.id === n.id;
        nodes.push({
          id: n.id,
          position: { x: colIdx * 320 + 40, y: rowIdx * 135 + 30 },
          data: {
            label: (
              <div className="text-left px-1 py-0.5">
                <div className="text-[10px] font-mono uppercase tracking-wider opacity-70">{n.subject}</div>
                <div className="text-[13px] font-medium mt-0.5 leading-snug">{n.name}</div>
                <div className="mt-1.5 flex items-center justify-between text-[11px] font-mono">
                  <span style={{ color: col }}>{Math.round(n.mastery_pct)}%</span>
                  <span className="opacity-65">{n.status.replace("_", " ")}</span>
                </div>
              </div>
            ),
          },
          style: {
            width: 230,
            background: "var(--surface)",
            color: "var(--ink)",
            border: `1.5px solid ${isSel ? "var(--ink)" : col}`,
            borderRadius: 8,
            padding: 8,
            cursor: "pointer",
          },
        });
      });
    });

    const edges: Edge[] = data.edges
      .filter((e) => visibleIds.has(e.source) && visibleIds.has(e.target))
      .map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        animated: selected && (e.source === selected.id || e.target === selected.id),
        style: {
          stroke:
            selected && (e.source === selected.id || e.target === selected.id)
              ? "var(--ink)"
              : e.type === "cross_subject"
              ? "#9db4d6"
              : "rgba(244,241,234,0.28)",
          strokeDasharray: e.type === "cross_subject" ? "5 4" : undefined,
        },
        markerEnd: { type: MarkerType.ArrowClosed, color: "#8d8b86" },
      }));

    return { flowNodes: nodes, flowEdges: edges };
  }, [filteredNodes, data.edges, selected]);

  const incomingPrereqs = useMemo(() => {
    if (!selected) return [];
    const srcIds = data.edges.filter((e) => e.target === selected.id).map((e) => e.source);
    return data.nodes.filter((n) => srcIds.includes(n.id));
  }, [selected, data]);

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Living Knowledge Graph"
        title="Connected concepts & prerequisites."
        subtitle="Explore cross-subject dependencies, inspect mastery evidence, or switch to the accessible list view."
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={() => setViewMode("graph")}
              className={`aether-pill !h-8 ${viewMode === "graph" ? "aether-pill-solid" : ""}`}
            >
              Graph View
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`aether-pill !h-8 ${viewMode === "list" ? "aether-pill-solid" : ""}`}
            >
              List View
            </button>
          </div>
        }
      />

      {/* Filter toolbar */}
      <div className="aether-card p-3 flex flex-wrap items-center gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search concept…"
          className="aether-input w-full sm:max-w-[230px]"
        />
        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="aether-input w-full sm:max-w-[210px] bg-bg"
        >
          <option value="all">All subjects</option>
          {data.subjects.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="aether-input w-full sm:max-w-[200px] bg-bg"
        >
          <option value="all">All statuses</option>
          <option value="mastered">Mastered</option>
          <option value="in_progress">In progress</option>
          <option value="needs_work">Needs focus</option>
          <option value="not_started">Not started</option>
        </select>
        <button
          onClick={() => {
            setSearch("");
            setSubjectFilter("all");
            setStatusFilter("all");
          }}
          className="text-xs text-mid hover:text-ink ml-auto"
        >
          Reset Graph
        </button>
      </div>

      <div className="grid lg:grid-cols-[1fr_310px] gap-5">
        {viewMode === "graph" ? (
          <div className="aether-card h-[440px] sm:h-[580px] overflow-hidden">
            <ReactFlow
              nodes={flowNodes}
              edges={flowEdges}
              fitView
              onNodeClick={(_evt, node) => {
                const found = data.nodes.find((n) => n.id === node.id);
                if (found) setSelected(found);
              }}
            >
              <Background gap={24} color="rgba(244,241,234,0.08)" />
              <Controls />
            </ReactFlow>
          </div>
        ) : (
          <div className="aether-card overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-line font-mono text-[10.5px] uppercase text-mid">
                <tr>
                  <th className="p-3.5">Concept</th>
                  <th className="p-3.5">Subject</th>
                  <th className="p-3.5">Mastery</th>
                  <th className="p-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredNodes.map((n) => (
                  <tr
                    key={n.id}
                    onClick={() => setSelected(n)}
                    className="cursor-pointer hover:bg-bg transition-colors"
                  >
                    <td className="p-3.5 font-medium">{n.name}</td>
                    <td className="p-3.5 text-mid">{n.subject}</td>
                    <td className="p-3.5 font-mono">{Math.round(n.mastery_pct)}%</td>
                    <td className="p-3.5"><StatusBadge status={n.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Inspector */}
        <aside className="aether-card p-5 space-y-4">
          {!selected ? (
            <div className="text-xs text-mid">Select a concept node to inspect prerequisites and mastery evidence.</div>
          ) : (
            <>
              <div>
                <div className="mono-meta uppercase text-[10px]">{selected.subject}</div>
                <h2 className="text-xl font-medium mt-1 leading-snug">{selected.name}</h2>
                <p className="text-xs text-mid mt-2 leading-relaxed">{selected.description}</p>
              </div>

              <div className="pt-3 border-t border-line">
                <div className="flex items-center justify-between mb-2">
                  <span className="mono-meta text-[10.5px]">EST. MASTERY</span>
                  <StatusBadge status={selected.status} />
                </div>
                <div className="text-3xl font-normal tracking-[-0.03em] mb-2">
                  {Math.round(selected.mastery_pct)}%
                </div>
                <MasteryBar value={selected.mastery_pct} />
                <div className="mt-2 text-[11px] font-mono text-mid">
                  {selected.evidence_count} evidence observations
                  {selected.next_revision ? ` · Next rev ${selected.next_revision}` : ""}
                </div>
              </div>

              <div className="pt-3 border-t border-line">
                <div className="mono-meta uppercase text-[10px] mb-2">Prerequisites</div>
                {incomingPrereqs.length === 0 ? (
                  <div className="text-xs text-mid">Root foundational concept.</div>
                ) : (
                  <div className="space-y-2">
                    {incomingPrereqs.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => setSelected(p)}
                        className="w-full text-left flex items-center justify-between text-xs p-2 rounded border border-line hover:border-ink"
                      >
                        <span>{p.name}</span>
                        <span className="font-mono text-[10.5px]">{Math.round(p.mastery_pct)}%</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-line flex flex-col gap-2">
                <Link href="/student/tutor" className="aether-pill aether-pill-solid !h-8">
                  Ask AI Tutor
                </Link>
                <Link href="/student/assessments" className="aether-pill !h-8">
                  Practice Concept
                </Link>
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}

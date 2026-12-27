"use client";

import React, { useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeader } from "@/components/ui/primitives";

export default function LearningLabPage() {
  const [lab, setLab] = useState<"gd" | "ll">("gd");
  const [lr, setLr] = useState(0.2);
  const [startW, setStartW] = useState(-4.0);
  const [steps, setSteps] = useState(14);
  const [activeStep, setActiveStep] = useState(14);

  // Linked list stepper state
  const [llMode, setLlMode] = useState<"safe" | "bug">("safe");
  const [llStep, setLlStep] = useState(0);

  const { history, converged } = useMemo(() => {
    const h: Array<{ step: number; w: number; loss: number; grad: number }> = [];
    let w = startW;
    for (let i = 0; i <= steps; i++) {
      const loss = (w - 3) ** 2;
      const grad = 2 * (w - 3);
      h.push({
        step: i,
        w: Number(w.toFixed(3)),
        loss: Number(Math.min(180, loss).toFixed(3)),
        grad: Number(grad.toFixed(3)),
      });
      w = w - lr * grad;
      if (Math.abs(w) > 50) w = Math.sign(w) * 50;
    }
    const lastLoss = h[h.length - 1]?.loss ?? 99;
    return { history: h, converged: lastLoss < 0.25 };
  }, [lr, startW, steps]);

  const idx = Math.min(activeStep, history.length - 1);
  const current = history[idx];

  // Build SVG parabola path for L(w) = (w - 3)^2 over w in [-6, 11]
  const svgX = (w: number) => ((w + 6) / 17) * 540 + 30;
  const svgY = (l: number) => 210 - (Math.min(100, l) / 100) * 180;
  const parabolaPoints = useMemo(() => {
    const pts: string[] = [];
    for (let w = -6; w <= 11; w += 0.25) {
      pts.push(`${svgX(w).toFixed(1)},${svgY((w - 3) ** 2).toFixed(1)}`);
    }
    return pts.join(" ");
  }, []);

  const safeSteps = [
    { line: "Initial state", desc: "The list starts at 10, followed by 20. A new node holds 5.", nodes: ["10", "20", "End"], detached: "5" },
    { line: "Connect the new node first", desc: "Point 5 to 10 before changing the start so the original list stays intact.", nodes: ["5", "10", "20", "End"], detached: null },
    { line: "Update the start pointer", desc: "Move the front marker to 5. Every item is preserved cleanly.", nodes: ["5", "10", "20", "End"], detached: null },
  ];
  const bugSteps = [
    { line: "Initial state", desc: "The list starts at 10, followed by 20. A new node holds 5.", nodes: ["10", "20", "End"], detached: "5" },
    { line: "Replace start too early", desc: "Moving the start marker before connecting drops 10 and 20 completely.", nodes: ["5"], detached: "10 → 20 (lost)" },
    { line: "Self-loop error", desc: "Connecting now points node 5 back to itself instead of the rest of the list.", nodes: ["5", "loop"], detached: "10 → 20 (lost)" },
  ];
  const activeLl = (llMode === "safe" ? safeSteps : bugSteps)[llStep];

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="AETHER Learning Lab"
        title="Interactive concept simulations."
        subtitle="Controlled, tested visual experiments designed to build intuition for mathematical optimization and pointer memory safety."
        actions={
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setLab("gd")}
              className={`aether-pill ${lab === "gd" ? "aether-pill-solid" : ""}`}
            >
              Gradient Descent
            </button>
            <button
              onClick={() => setLab("ll")}
              className={`aether-pill ${lab === "ll" ? "aether-pill-solid" : ""}`}
            >
              Linked List Pointers
            </button>
          </div>
        }
      />

      {lab === "gd" ? (
        <div className="grid lg:grid-cols-[340px_1fr] gap-6">
          <div className="aether-card p-6 space-y-6 h-fit">
            <div>
              <label className="aether-label">Learning rate: {lr.toFixed(2)}</label>
              <input type="range" min={0.02} max={1.08} step={0.02} value={lr} onChange={(e) => setLr(Number(e.target.value))} className="w-full accent-[var(--ink)]" />
              <div className="flex justify-between mono-meta mt-1.5">
                <span>Slow</span>
                <span>Balanced</span>
                <span>Too large</span>
              </div>
            </div>

            <div>
              <label className="aether-label">Starting value: {startW.toFixed(1)}</label>
              <input type="range" min={-5} max={9} step={0.5} value={startW} onChange={(e) => setStartW(Number(e.target.value))} className="w-full accent-[var(--ink)]" />
            </div>

            <div>
              <label className="aether-label">Inspect step: {idx} / {steps}</label>
              <input type="range" min={0} max={steps} step={1} value={idx} onChange={(e) => setActiveStep(Number(e.target.value))} className="w-full accent-[var(--ink)]" />
            </div>

            <div className="pt-4 border-t border-line space-y-1.5 text-sm font-mono">
              <div>Current value: <span className="text-ink">{current.w}</span> (target 3.0)</div>
              <div>Error: <span className="text-ink">{current.loss}</span></div>
              <div>Slope: <span className="text-ink">{current.grad}</span></div>
              <div className="pt-2" style={{ color: lr > 1 ? "var(--err)" : converged ? "var(--mastered)" : "var(--warn)" }}>
                {lr > 1
                  ? "Overshooting — lower the learning rate."
                  : converged
                  ? "Reached near the target smoothly."
                  : "Still moving — increase steps or adjust learning rate."}
              </div>
            </div>

            <button
              onClick={() => {
                setLr(0.2);
                setStartW(-4.0);
                setSteps(14);
                setActiveStep(14);
              }}
              className="w-full aether-pill"
            >
              Reset Experiment
            </button>
          </div>

          <div className="grid gap-6">
            <div className="aether-card p-6">
              <div className="mono-meta uppercase mb-4">Error Curve</div>
              <svg viewBox="0 0 600 230" className="w-full h-auto">
                <line x1="30" y1="210" x2="570" y2="210" stroke="rgba(244,241,234,0.2)" />
                <line x1={svgX(3)} y1="20" x2={svgX(3)} y2="210" stroke="rgba(143,191,159,0.45)" strokeDasharray="4 4" />
                <polyline fill="none" stroke="#9c9a94" strokeWidth="2" points={parabolaPoints} />
                {history.slice(0, idx + 1).map((pt, i) => (
                  <circle
                    key={i}
                    cx={svgX(pt.w)}
                    cy={svgY(pt.loss)}
                    r={i === idx ? 8 : 4}
                    fill={i === idx ? "#f4f1ea" : "#9db4d6"}
                    opacity={i === idx ? 1 : 0.7}
                  />
                ))}
                <text x={svgX(3) + 6} y="34" fill="#8fbf9f" fontSize="13" fontFamily="IBM Plex Mono">
                  target
                </text>
              </svg>
            </div>

            <div className="aether-card p-6">
              <div className="mono-meta uppercase mb-4">Loss convergence over iterations</div>
              <div className="h-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={history}>
                    <CartesianGrid stroke="rgba(244,241,234,0.08)" vertical={false} />
                    <XAxis dataKey="step" stroke="#9c9a94" fontSize={13} />
                    <YAxis stroke="#9c9a94" fontSize={13} />
                    <Tooltip
                      contentStyle={{
                        background: "var(--surface)",
                        border: "1px solid var(--line)",
                        color: "var(--ink)",
                        fontSize: 14,
                      }}
                    />
                    <Line type="monotone" dataKey="loss" stroke="#f4f1ea" strokeWidth={2.5} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="aether-card p-7 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex gap-2.5">
              <button onClick={() => { setLlMode("safe"); setLlStep(0); }} className={`aether-pill ${llMode === "safe" ? "aether-pill-solid" : ""}`}>
                Safe Insertion Order
              </button>
              <button onClick={() => { setLlMode("bug"); setLlStep(0); }} className={`aether-pill ${llMode === "bug" ? "aether-pill-solid" : ""}`}>
                Broken Overwrite Bug
              </button>
            </div>
            <div className="flex gap-2.5">
              <button disabled={llStep === 0} onClick={() => setLlStep((s) => s - 1)} className="aether-pill">
                ← Prev Step
              </button>
              <button disabled={llStep === 2} onClick={() => setLlStep((s) => s + 1)} className="aether-pill aether-pill-solid">
                Next Step →
              </button>
            </div>
          </div>

          <div className="p-6 rounded-lg border border-line bg-bg space-y-2">
            <div className="font-mono text-base" style={{ color: llMode === "bug" && llStep > 0 ? "var(--err)" : "var(--mastered)" }}>
              Step {llStep + 1} / 3 — {activeLl.line}
            </div>
            <p className="text-base text-mid">{activeLl.desc}</p>
          </div>

          <div className="flex flex-wrap items-center gap-4 py-6">
            <span className="font-mono text-sm px-3 py-1.5 rounded border border-ink">Start</span>
            <span className="text-mid font-mono">→</span>
            {activeLl.nodes.map((n, i) => (
              <React.Fragment key={i}>
                <div className="px-6 py-4 rounded-lg border border-line-strong bg-bg font-mono text-lg font-medium">
                  {n}
                </div>
                {i < activeLl.nodes.length - 1 && <span className="text-mid font-mono">→</span>}
              </React.Fragment>
            ))}
          </div>

          {activeLl.detached && (
            <div className="p-4 rounded-lg border border-dashed text-sm font-mono" style={{ borderColor: llMode === "bug" && llStep > 0 ? "var(--err)" : "var(--line)", color: llMode === "bug" && llStep > 0 ? "var(--err)" : "var(--mid)" }}>
              Detached / separate node: {activeLl.detached}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

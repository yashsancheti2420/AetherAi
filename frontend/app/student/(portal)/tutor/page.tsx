"use client";

import React, { useEffect, useState } from "react";
import { Send, Sparkles, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { PageHeader, SimpleMarkdown } from "@/components/ui/primitives";

const SUGGESTED = [
  "Why does Gradient Descent work?",
  "Explain my mistake with Linked Lists insertion",
  "Show prerequisites for Neural Networks",
  "Give an analogy for Pointers & References",
];

export default function TutorPage() {
  const [threads, setThreads] = useState<any[]>([]);
  const [concepts, setConcepts] = useState<any[]>([]);
  const [conceptId, setConceptId] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  const loadThreads = async () => {
    const data = await apiFetch<any[]>("/student/tutor/threads");
    setThreads(data);
    if (!activeId && data[0]) setActiveId(data[0].id);
  };

  useEffect(() => {
    loadThreads().catch(() => {});
    apiFetch<{ nodes: any[] }>("/student/knowledge-graph")
      .then((d) => setConcepts(d.nodes || []))
      .catch(() => {});
  }, []);

  const activeThread = threads.find((t) => t.id === activeId);

  const send = async (textOverride?: string) => {
    const msg = (textOverride ?? input).trim();
    if (!msg || sending) return;
    setSending(true);
    setInput("");
    try {
      const res = await apiFetch("/student/tutor/message", {
        method: "POST",
        body: JSON.stringify({ thread_id: activeId, message: msg, concept_id: conceptId || null }),
      });
      setActiveId(res.thread_id);
      await loadThreads();
    } finally {
      setSending(false);
    }
  };

  const removeThread = async (id: string) => {
    await apiFetch(`/student/tutor/threads/${id}`, { method: "DELETE" });
    if (activeId === id) setActiveId(null);
    loadThreads();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Autonomous AI Tutor"
        title="Contextual, prerequisite-aware tutoring."
        subtitle="AETHER inspects your knowledge graph and misconceptions first — detouring to missing prerequisites before returning to your question."
        actions={
          <button onClick={() => setActiveId(null)} className="aether-pill aether-pill-solid">
            New Conversation
          </button>
        }
      />

      <div className="grid lg:grid-cols-[290px_1fr] gap-6 min-h-[620px]">
        <aside className="aether-card p-5 space-y-2.5">
          <div className="mono-meta uppercase mb-3">History (Private)</div>
          {threads.length === 0 ? (
            <div className="text-sm text-mid">No conversations yet.</div>
          ) : (
            threads.map((t) => (
              <div
                key={t.id}
                className={`flex items-start justify-between gap-2 p-3 rounded-lg border transition-colors ${
                  activeId === t.id ? "border-ink bg-bg text-ink" : "border-transparent text-mid hover:border-line hover:text-ink"
                }`}
              >
                <button
                  onClick={() => setActiveId(t.id)}
                  className="text-left flex-1 min-w-0"
                >
                  <div className="truncate font-medium text-sm">{t.title}</div>
                  <div className="mono-meta mt-0.5">{t.messages.length} msgs</div>
                </button>
                <button
                  onClick={() => removeThread(t.id)}
                  className="text-mid hover:text-err p-1 shrink-0"
                  aria-label="Delete conversation"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </aside>

        <section className="aether-card flex flex-col overflow-hidden">
          <div className="flex-1 p-6 md:p-7 overflow-y-auto space-y-6 max-h-[540px]">
            {!activeThread ? (
              <div className="py-16 text-center space-y-5">
                <Sparkles className="w-7 h-7 mx-auto text-mid" />
                <div className="text-2xl font-medium">Ask anything you’re studying</div>
                <p className="text-sm text-mid max-w-lg mx-auto">
                  Try asking “Why does Gradient Descent work?” to see AETHER detect a prerequisite gap in Differentiation and guide you back seamlessly.
                </p>
                <div className="flex flex-wrap justify-center gap-2.5 pt-2">
                  {SUGGESTED.map((s) => (
                    <button key={s} onClick={() => send(s)} className="aether-pill">
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              activeThread.messages.map((m: any) => (
                <div
                  key={m.id}
                  className={`flex ${m.sender === "student" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-xl p-5 border ${
                      m.sender === "student"
                        ? "bg-ink text-bg border-ink"
                        : "bg-bg text-ink border-line"
                    }`}
                  >
                    <div className="mono-meta uppercase mb-2 opacity-75">
                      {m.sender === "student" ? "You" : "AETHER AI"}
                    </div>
                    {m.sender === "student" ? (
                      <p className="text-base">{m.content}</p>
                    ) : (
                      <>
                        <SimpleMarkdown text={m.content} />
                        {m.metadata?.agent_trace?.length > 0 && (
                          <div className="mt-5 pt-4 border-t border-line space-y-1.5">
                            <div className="mono-meta uppercase">Reasoning steps</div>
                            {m.metadata.agent_trace.map((st: any, i: number) => (
                              <div key={i} className="text-[13px] font-mono text-mid">
                                · <span className="text-ink">{st.agent}</span> — {st.action}
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
            {sending && <div className="mono-meta">COORDINATING AGENTS…</div>}
          </div>

          <div className="p-5 border-t border-line space-y-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={conceptId}
                onChange={(e) => setConceptId(e.target.value)}
                className="aether-input bg-bg max-w-[260px] !py-2 text-sm"
              >
                <option value="">Auto-detect concept</option>
                {concepts.map((c) => (
                  <option key={c.id} value={c.id}>Focus: {c.name}</option>
                ))}
              </select>
              {SUGGESTED.slice(0, 2).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => send(s)}
                  className="text-xs px-3 py-1.5 rounded-full border border-line text-mid hover:text-ink hover:border-ink transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
              className="flex items-center gap-3"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask a question, paste code, or request a prerequisite check…"
                className="aether-input flex-1"
              />
              <button type="submit" disabled={sending} className="aether-pill aether-pill-solid px-6">
                <Send className="w-4 h-4" /> Send
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}

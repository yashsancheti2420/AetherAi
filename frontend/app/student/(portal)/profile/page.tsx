"use client";

import React, { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { apiFetch } from "@/lib/api";
import { PageHeader } from "@/components/ui/primitives";

export default function StudentProfilePage() {
  const { user, theme, toggleTheme, refreshUser } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [language, setLanguage] = useState(user?.preferred_language || "English");
  const [dailyGoal, setDailyGoal] = useState(user?.profile?.daily_goal_minutes || 60);
  const [shareAnalytics, setShareAnalytics] = useState(user?.profile?.share_classroom_analytics ?? true);
  const [msg, setMsg] = useState("");
  const [curPw, setCurPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [pwMsg, setPwMsg] = useState("");

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/student/profile", {
      method: "PATCH",
      body: JSON.stringify({
        full_name: fullName,
        preferred_language: language,
        daily_goal_minutes: dailyGoal,
        share_classroom_analytics: shareAnalytics,
        theme,
      }),
    });
    await refreshUser();
    setMsg("Preferences saved.");
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg("");
    try {
      const res = await apiFetch("/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ current_password: curPw, new_password: newPw }),
      });
      setPwMsg(res.message);
      setCurPw("");
      setNewPw("");
    } catch (err: any) {
      setPwMsg(err.message);
    }
  };

  return (
    <div className="space-y-8 max-w-3xl">
      <PageHeader
        eyebrow="Profile & Privacy"
        title="Account preferences."
        subtitle="Your independent learning goals and private AI tutor conversations are never shared with teachers by default."
      />
      <form onSubmit={save} className="aether-card p-7 space-y-5">
        <div>
          <label className="aether-label">Full name</label>
          <input className="aether-input" value={fullName} onChange={(e) => setFullName(e.target.value)} />
        </div>
        <div className="grid sm:grid-cols-2 gap-5">
          <div>
            <label className="aether-label">Language</label>
            <select className="aether-input bg-bg" value={language} onChange={(e) => setLanguage(e.target.value)}>
              <option>English</option>
              <option>Hindi</option>
              <option>Spanish</option>
            </select>
          </div>
          <div>
            <label className="aether-label">Daily goal (minutes)</label>
            <input type="number" className="aether-input" value={dailyGoal} onChange={(e) => setDailyGoal(Number(e.target.value))} />
          </div>
        </div>
        <div className="flex items-center justify-between py-4 border-y border-line">
          <div>
            <div className="text-base font-medium">Appearance theme</div>
            <div className="text-sm text-mid">Currently {theme} mode.</div>
          </div>
          <button type="button" onClick={toggleTheme} className="aether-pill">
            Switch to {theme === "dark" ? "Light" : "Dark"}
          </button>
        </div>
        <label className="flex items-start gap-3 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={shareAnalytics}
            onChange={(e) => setShareAnalytics(e.target.checked)}
            className="mt-1 accent-[var(--ink)] w-4 h-4"
          />
          <span>
            <strong className="text-ink">Share classroom-relevant mastery with enrolled teachers.</strong>
            <span className="block text-mid mt-1">Private learning goals, independent paths, and tutor chats remain isolated regardless of this setting.</span>
          </span>
        </label>
        <div className="flex items-center gap-4 pt-2">
          <button type="submit" className="aether-pill aether-pill-solid">Save Settings</button>
          {msg && <span className="text-sm" style={{ color: "var(--mastered)" }}>{msg}</span>}
        </div>
      </form>

      <form onSubmit={changePassword} className="aether-card p-7 space-y-4">
        <div className="mono-meta uppercase">Security — Change Password</div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="aether-label">Current password</label>
            <input type="password" required className="aether-input" value={curPw} onChange={(e) => setCurPw(e.target.value)} />
          </div>
          <div>
            <label className="aether-label">New password</label>
            <input type="password" required minLength={6} className="aether-input" value={newPw} onChange={(e) => setNewPw(e.target.value)} />
          </div>
        </div>
        <div className="flex items-center gap-4">
          <button type="submit" className="aether-pill">Update Password</button>
          {pwMsg && <span className="text-sm text-mid">{pwMsg}</span>}
        </div>
      </form>
    </div>
  );
}

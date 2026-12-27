"use client";

import React, { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { apiFetch } from "@/lib/api";
import { PageHeader } from "@/components/ui/primitives";

export default function TeacherSettingsPage() {
  const { user, theme, toggleTheme, refreshUser } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [institution, setInstitution] = useState(user?.profile?.institution_name || "Independent Educator");
  const [department, setDepartment] = useState(user?.profile?.department || "Computer Science");
  const [designation, setDesignation] = useState(user?.profile?.designation || "Educator");
  const [msg, setMsg] = useState("");
  const [curPw, setCurPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [pwMsg, setPwMsg] = useState("");

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/teacher/profile", {
      method: "PATCH",
      body: JSON.stringify({
        full_name: fullName,
        institution_name: institution,
        department,
        designation,
        theme,
      }),
    });
    await refreshUser();
    setMsg("Educator profile updated.");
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
        eyebrow="Educator Settings"
        title="Workspace preferences."
        subtitle="Manage your educator profile, institutional affiliation, theme, and password."
      />
      <form onSubmit={save} className="aether-card p-7 space-y-5">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="aether-label">Full name</label>
            <input className="aether-input" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </div>
          <div>
            <label className="aether-label">Designation</label>
            <input className="aether-input" value={designation} onChange={(e) => setDesignation(e.target.value)} />
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="aether-label">Institution</label>
            <input className="aether-input" value={institution} onChange={(e) => setInstitution(e.target.value)} />
          </div>
          <div>
            <label className="aether-label">Department</label>
            <input className="aether-input" value={department} onChange={(e) => setDepartment(e.target.value)} />
          </div>
        </div>
        <div className="py-4 border-y border-line flex items-center justify-between">
          <div>
            <div className="font-medium text-base">Appearance theme</div>
            <div className="text-sm text-mid">Currently {theme} mode.</div>
          </div>
          <button type="button" onClick={toggleTheme} className="aether-pill">
            Switch to {theme === "dark" ? "Light" : "Dark"}
          </button>
        </div>
        <div className="flex items-center gap-4">
          <button type="submit" className="aether-pill aether-pill-solid">Save Profile</button>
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

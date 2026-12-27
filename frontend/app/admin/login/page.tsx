"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { AuthShell } from "@/components/ui/AuthCard";

export default function AdminLoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("admin123@gmail.com");
  const [password, setPassword] = useState("Admin123!");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(email, password, "admin");
      router.push("/admin");
    } catch (err: any) {
      setError(err.message || "Could not sign in.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      badge="Administrator Portal"
      headline="Platform control."
      subtitle="Inspect accounts, institutions, agent runs, and security audit logs."
      switchLabel="Student Login"
      switchHref="/student/login"
    >
      <form onSubmit={onSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded border text-xs" style={{ borderColor: "var(--err)", color: "var(--err)" }}>
            {error}
          </div>
        )}
        <div>
          <label className="aether-label">Admin email</label>
          <input type="email" required className="aether-input" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label className="aether-label">Password</label>
          <input type="password" required className="aether-input" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <button type="submit" disabled={submitting} className="w-full aether-pill aether-pill-solid !h-10">
          {submitting ? "Signing in…" : "Enter Admin Portal"}
        </button>
      </form>
    </AuthShell>
  );
}

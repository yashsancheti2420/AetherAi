"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { AuthShell } from "@/components/ui/AuthCard";

export default function TeacherLoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("teacher123@gmail.com");
  const [password, setPassword] = useState("Teacher123!");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(email, password, "teacher");
      router.push("/teacher/dashboard");
    } catch (err: any) {
      setError(err.message || "Could not sign in.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      badge="Educator workspace"
      headline="Teach with clarity."
      subtitle="Manage classrooms, uncover collective confusion, and turn learning evidence into targeted action."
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
          <label className="aether-label">Professional email</label>
          <input type="email" required className="aether-input" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label className="aether-label">Password</label>
          <div className="relative">
            <input type={showPw ? "text" : "password"} required className="aether-input pr-10" value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" onClick={() => setShowPw((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-mid hover:text-ink">
              {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>
        <button type="submit" disabled={submitting} className="w-full aether-pill aether-pill-solid !h-10">
          {submitting ? "Signing in…" : "Teacher Login"}
        </button>
        <div className="pt-3 border-t border-line flex items-center justify-between text-xs">
          <Link href="/teacher/register" className="text-ink underline underline-offset-4">
            Create teacher account
          </Link>
          <Link href="/student/login" className="text-mid hover:text-ink">
            Student portal →
          </Link>
        </div>
      </form>
    </AuthShell>
  );
}

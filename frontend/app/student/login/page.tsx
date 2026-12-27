"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { AuthShell } from "@/components/ui/AuthCard";

export default function StudentLoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("student123@gmail.com");
  const [password, setPassword] = useState("Studdent123!");
  const [showPw, setShowPw] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(email, password, "student");
      router.push("/student/dashboard");
    } catch (err: any) {
      setError(err.message || "Could not sign in.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      badge="Student Portal"
      headline="Welcome back."
      subtitle="Continue your personalized learning journey where your knowledge graph left off."
      switchLabel="Teacher Login"
      switchHref="/teacher/login"
    >
      <form onSubmit={onSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded border text-xs" style={{ borderColor: "var(--err)", color: "var(--err)" }}>
            {error}
          </div>
        )}
        <div>
          <label className="aether-label">Email address</label>
          <input
            type="email"
            required
            className="aether-input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@university.edu"
          />
        </div>
        <div>
          <label className="aether-label">Password</label>
          <div className="relative">
            <input
              type={showPw ? "text" : "password"}
              required
              className="aether-input pr-10"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
            />
            <button
              type="button"
              onClick={() => setShowPw((s) => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-mid hover:text-ink"
              aria-label={showPw ? "Hide password" : "Show password"}
            >
              {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>
        <div className="flex items-center justify-between text-xs text-mid">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="accent-[var(--ink)]"
            />
            Remember me
          </label>
        </div>
        <button type="submit" disabled={submitting} className="w-full aether-pill aether-pill-solid !h-10">
          {submitting ? "Signing in…" : "Login"}
        </button>
        <div className="pt-3 border-t border-line flex items-center justify-between text-xs">
          <Link href="/student/register" className="text-ink underline underline-offset-4">
            Create student account
          </Link>
          <Link href="/teacher/login" className="text-mid hover:text-ink">
            Educator portal →
          </Link>
        </div>
      </form>
    </AuthShell>
  );
}

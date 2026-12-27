"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { AuthShell } from "@/components/ui/AuthCard";

export default function StudentRegisterPage() {
  const { registerStudent } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    confirm_password: "",
    education_level: "University",
    institution_name: "",
    preferred_language: "English",
    learning_interests: "Machine Learning, Data Structures",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirm_password) {
      setError("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      await registerStudent({
        full_name: form.full_name,
        email: form.email,
        password: form.password,
        education_level: form.education_level,
        institution_name: form.institution_name,
        preferred_language: form.preferred_language,
        learning_interests: form.learning_interests
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      });
      router.push("/student/onboarding");
    } catch (err: any) {
      setError(err.message || "Registration failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      badge="Student Registration"
      headline="Start learning."
      subtitle="Build an evolving knowledge graph tailored to your goals or curriculum."
      switchLabel="Already have an account"
      switchHref="/student/login"
    >
      <form onSubmit={onSubmit} className="space-y-3.5">
        {error && (
          <div className="p-3 rounded border text-xs" style={{ borderColor: "var(--err)", color: "var(--err)" }}>
            {error}
          </div>
        )}
        <div>
          <label className="aether-label">Full name</label>
          <input required className="aether-input" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} placeholder="Alex Rivera" />
        </div>
        <div>
          <label className="aether-label">Email</label>
          <input type="email" required className="aether-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="alex@example.com" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="aether-label">Password</label>
            <input type="password" required minLength={6} className="aether-input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
          <div>
            <label className="aether-label">Confirm</label>
            <input type="password" required minLength={6} className="aether-input" value={form.confirm_password} onChange={(e) => setForm({ ...form, confirm_password: e.target.value })} />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="aether-label">Education level</label>
            <select className="aether-input bg-bg" value={form.education_level} onChange={(e) => setForm({ ...form, education_level: e.target.value })}>
              <option value="School">School</option>
              <option value="University">University</option>
              <option value="Independent">Independent learner</option>
            </select>
          </div>
          <div>
            <label className="aether-label">Language</label>
            <select className="aether-input bg-bg" value={form.preferred_language} onChange={(e) => setForm({ ...form, preferred_language: e.target.value })}>
              <option value="English">English</option>
              <option value="Hindi">Hindi</option>
              <option value="Spanish">Spanish</option>
            </select>
          </div>
        </div>
        <div>
          <label className="aether-label">Institution (optional)</label>
          <input className="aether-input" value={form.institution_name} onChange={(e) => setForm({ ...form, institution_name: e.target.value })} placeholder="Optional" />
        </div>
        <div>
          <label className="aether-label">Learning interests</label>
          <input className="aether-input" value={form.learning_interests} onChange={(e) => setForm({ ...form, learning_interests: e.target.value })} placeholder="Machine Learning, Calculus" />
        </div>
        <button type="submit" disabled={submitting} className="w-full aether-pill aether-pill-solid !h-10 mt-2">
          {submitting ? "Creating account…" : "Create Account"}
        </button>
        <div className="text-center text-xs text-mid pt-2">
          <Link href="/student/login" className="hover:text-ink underline underline-offset-4">
            Already have an account? Sign in
          </Link>
        </div>
      </form>
    </AuthShell>
  );
}

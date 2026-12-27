"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { AuthShell } from "@/components/ui/AuthCard";

export default function TeacherRegisterPage() {
  const { registerTeacher } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    institution_name: "Independent Educator",
    department: "Computer Science",
    teaching_subjects: "Data Structures, Machine Learning",
    designation: "Professor",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await registerTeacher({
        full_name: form.full_name,
        email: form.email,
        password: form.password,
        institution_name: form.institution_name,
        department: form.department,
        teaching_subjects: form.teaching_subjects.split(",").map((s) => s.trim()).filter(Boolean),
        designation: form.designation,
      });
      router.push("/teacher/dashboard");
    } catch (err: any) {
      setError(err.message || "Could not create account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      badge="Educator Registration"
      headline="Create workspace."
      subtitle="Launch classrooms with join codes, AI lesson plans, and collective mastery analytics."
      switchLabel="Already have an account"
      switchHref="/teacher/login"
    >
      <form onSubmit={onSubmit} className="space-y-3.5">
        {error && (
          <div className="p-3 rounded border text-xs" style={{ borderColor: "var(--err)", color: "var(--err)" }}>
            {error}
          </div>
        )}
        <div>
          <label className="aether-label">Full name</label>
          <input required className="aether-input" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} placeholder="Dr. Sarah Chen" />
        </div>
        <div>
          <label className="aether-label">Professional email</label>
          <input type="email" required className="aether-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <div>
          <label className="aether-label">Password</label>
          <input type="password" required minLength={6} className="aether-input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="aether-label">Institution</label>
            <input className="aether-input" value={form.institution_name} onChange={(e) => setForm({ ...form, institution_name: e.target.value })} />
          </div>
          <div>
            <label className="aether-label">Designation</label>
            <input className="aether-input" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="aether-label">Department</label>
            <input className="aether-input" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
          </div>
          <div>
            <label className="aether-label">Subjects</label>
            <input className="aether-input" value={form.teaching_subjects} onChange={(e) => setForm({ ...form, teaching_subjects: e.target.value })} />
          </div>
        </div>
        <button type="submit" disabled={submitting} className="w-full aether-pill aether-pill-solid !h-10 mt-2">
          {submitting ? "Creating workspace…" : "Create Teacher Account"}
        </button>
      </form>
    </AuthShell>
  );
}

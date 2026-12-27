"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { AuthShell } from "@/components/ui/AuthCard";

export default function StudentOnboardingPage() {
  const router = useRouter();
  const [joinCode, setJoinCode] = useState("");
  const [dailyGoal, setDailyGoal] = useState(60);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (skip: boolean) => {
    setError("");
    setLoading(true);
    try {
      await apiFetch("/auth/onboarding", {
        method: "POST",
        body: JSON.stringify({
          join_code: skip ? null : joinCode,
          skip_classroom: skip,
          daily_goal_minutes: dailyGoal,
        }),
      });
      router.push("/student/dashboard");
    } catch (err: any) {
      setError(err.message || "Could not complete onboarding.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      badge="Onboarding"
      headline="How are you learning?"
      subtitle="Join a teacher's classroom or start learning independently right away."
      switchLabel="Skip to Dashboard"
      switchHref="/student/dashboard"
    >
      <div className="space-y-5">
        {error && (
          <div className="p-3 rounded border text-xs" style={{ borderColor: "var(--err)", color: "var(--err)" }}>
            {error}
          </div>
        )}
        <div>
          <label className="aether-label">Enter classroom code (optional)</label>
          <input
            className="aether-input font-mono uppercase"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value)}
            placeholder="Enter classroom code"
          />
          <p className="text-[11.5px] text-mid mt-1.5">
            Independent learners can skip this step — your private goals remain yours alone.
          </p>
        </div>
        <div>
          <label className="aether-label">Daily study target: {dailyGoal} min</label>
          <input
            type="range"
            min={15}
            max={180}
            step={15}
            value={dailyGoal}
            onChange={(e) => setDailyGoal(Number(e.target.value))}
            className="w-full accent-[var(--ink)]"
          />
        </div>
        <div className="flex flex-col gap-2.5 pt-2">
          <button
            type="button"
            disabled={loading || !joinCode.trim()}
            onClick={() => submit(false)}
            className="aether-pill aether-pill-solid !h-10 disabled:opacity-40"
          >
            Join Classroom & Continue
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => submit(true)}
            className="aether-pill !h-10"
          >
            Skip for Now — Start Independently
          </button>
        </div>
      </div>
    </AuthShell>
  );
}

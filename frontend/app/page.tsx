import Link from "next/link";
import RibbonHero from "@/components/landing/RibbonHero/RibbonHero";

export default function LandingPage() {
  return (
    <div className="bg-[#0a0a0b] text-[#f4f1ea] w-full overflow-x-clip">
      <RibbonHero />

      {/* Portal launcher */}
      <section className="border-t border-line px-6 md:px-12 py-24 max-w-6xl mx-auto">
        <div className="flex flex-wrap items-end justify-between gap-6 mb-14">
          <div>
            <div className="mono-meta uppercase mb-3">Continuous Knowledge Evolution</div>
            <h2 className="text-[36px] md:text-[54px] font-normal tracking-[-0.045em] leading-[1.02]">
              One intelligence.<br />Separate workspaces.
            </h2>
          </div>
          <p className="text-sm text-mid max-w-md leading-relaxed">
            Every lesson, diagnostic, mistake, and revision updates a shared learner knowledge model — while keeping private learning goals strictly isolated from classrooms.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <Link href="/student/login" className="aether-card p-7 hover:border-ink transition-colors group flex flex-col justify-between min-h-[210px]">
            <div>
              <div className="mono-meta uppercase text-[10.5px]">01 / Learner</div>
              <h3 className="mt-3 text-2xl font-normal tracking-[-0.03em]">Student Portal</h3>
              <p className="mt-2 text-sm text-mid">
                Curriculum & goal-driven roadmaps, prerequisite-aware AI Tutor, interactive Knowledge Graph, Assessments, Retention Center, Digital Twin, and Learning Lab.
              </p>
            </div>
            <div className="mt-6 mono-meta text-ink group-hover:translate-x-1 transition-transform">
              ENTER STUDENT PORTAL →
            </div>
          </Link>

          <Link href="/teacher/login" className="aether-card p-7 hover:border-ink transition-colors group flex flex-col justify-between min-h-[210px]">
            <div>
              <div className="mono-meta uppercase text-[10.5px]">02 / Educator</div>
              <h3 className="mt-3 text-2xl font-normal tracking-[-0.03em]">Teacher Portal</h3>
              <p className="mt-2 text-sm text-mid">
                Classrooms with join codes, collective confusion heatmaps, AI lesson planner, reviewable submission suggestions, and performance reports.
              </p>
            </div>
            <div className="mt-6 mono-meta text-ink group-hover:translate-x-1 transition-transform">
              ENTER EDUCATOR WORKSPACE →
            </div>
          </Link>

          <Link href="/admin/login" className="aether-card p-7 hover:border-ink transition-colors group flex flex-col justify-between min-h-[210px]">
            <div>
              <div className="mono-meta uppercase text-[10.5px]">03 / Operations</div>
              <h3 className="mt-3 text-2xl font-normal tracking-[-0.03em]">Administrator Portal</h3>
              <p className="mt-2 text-sm text-mid">
                Manage institutions, accounts, security permissions, AI agent execution traces, and audit logs across the platform.
              </p>
            </div>
            <div className="mt-6 mono-meta text-ink group-hover:translate-x-1 transition-transform">
              ENTER ADMIN PORTAL →
            </div>
          </Link>
        </div>

        <div className="mt-10 pt-8 border-t border-line flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-mid">
          <div>AETHER AI</div>
          <div>LEARN ANYTHING · MASTER EVERYTHING · FORGET NOTHING</div>
        </div>
      </section>
    </div>
  );
}

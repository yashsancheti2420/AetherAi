"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  BookOpen,
  Brain,
  CalendarClock,
  ClipboardCheck,
  ClipboardList,
  FileText,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Network,
  Search,
  Settings,
  Sparkles,
  Sun,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { apiFetch } from "@/lib/api";
import { AetherLogo } from "./primitives";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const STUDENT_NAV: NavItem[] = [
  { label: "Dashboard", href: "/student/dashboard", icon: LayoutDashboard },
  { label: "My Learning", href: "/student/learning", icon: BookOpen },
  { label: "Assignments", href: "/student/assignments", icon: ClipboardList },
  { label: "AI Tutor", href: "/student/tutor", icon: Sparkles },
  { label: "Knowledge Graph", href: "/student/knowledge-graph", icon: Network },
  { label: "Cognitive Profile", href: "/student/cognitive-profile", icon: Brain },
  { label: "Revision Center", href: "/student/revision", icon: CalendarClock },
  { label: "Assessments", href: "/student/assessments", icon: ClipboardCheck },
  { label: "Digital Twin", href: "/student/digital-twin", icon: TrendingUp },
  { label: "Learning Lab", href: "/student/learning-lab", icon: FlaskConical },
  { label: "Profile & Privacy", href: "/student/profile", icon: Settings },
];

const TEACHER_NAV: NavItem[] = [
  { label: "Dashboard", href: "/teacher/dashboard", icon: LayoutDashboard },
  { label: "Classrooms", href: "/teacher/classrooms", icon: Users },
  { label: "Content Library", href: "/teacher/content", icon: FileText },
  { label: "Lesson Planner", href: "/teacher/lesson-planner", icon: Sparkles },
  { label: "Assignments", href: "/teacher/assignments", icon: BookOpen },
  { label: "Assessments", href: "/teacher/assessments", icon: ClipboardCheck },
  { label: "Intelligence", href: "/teacher/intelligence", icon: Brain },
  { label: "Reports", href: "/teacher/reports", icon: TrendingUp },
  { label: "Settings", href: "/teacher/settings", icon: Settings },
];

export function AppShell({
  portal,
  children,
}: {
  portal: "student" | "teacher" | "admin";
  children: React.ReactNode;
}) {
  const { user, loading, logout, theme, toggleTheme } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifs, setNotifs] = useState<any[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<any[]>([]);

  useEffect(() => {
    if (!loading && !user) {
      router.replace(portal === "teacher" ? "/teacher/login" : portal === "admin" ? "/admin/login" : "/student/login");
    } else if (!loading && user && portal !== "admin" && user.role !== portal && user.role !== "admin") {
      router.replace(`/${user.role}/dashboard`);
    }
  }, [loading, user, portal, router]);

  useEffect(() => {
    if (!user) return;
    apiFetch<any[]>("/notifications").then(setNotifs).catch(() => {});
  }, [user, pathname]);

  // Global Ctrl+K / Cmd+K search shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        setNotifOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!searchOpen || query.trim().length < 2) {
      setResults([]);
      return;
    }
    const id = setTimeout(() => {
      apiFetch<{ results: any[] }>(`/search?q=${encodeURIComponent(query)}`)
        .then((d) => setResults(d.results))
        .catch(() => {});
    }, 180);
    return () => clearTimeout(id);
  }, [query, searchOpen]);

  const unread = notifs.filter((n) => !n.is_read).length;
  const navItems =
    portal === "teacher"
      ? TEACHER_NAV
      : portal === "admin"
      ? [{ label: "Platform Overview", href: "/admin", icon: LayoutDashboard }]
      : STUDENT_NAV;

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg text-ink">
        <div className="mono-meta">LOADING WORKSPACE…</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-bg text-ink">
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/70 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar — wider and roomier */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[min(290px,86vw)] border-r border-line bg-bg flex flex-col transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="h-20 px-6 border-b border-line flex items-center justify-between">
          <Link href="/" className="hover:opacity-80">
            <AetherLogo size={19} />
          </Link>
          <button
            className="lg:hidden p-1.5 text-mid hover:text-ink"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-3.5 border-b border-line">
          <div className="mono-meta uppercase">
            {portal === "teacher"
              ? "Educator workspace"
              : portal === "admin"
              ? "Administrator portal"
              : "Student portal"}
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 py-5 space-y-1.5">
          {navItems.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/admin" && pathname.startsWith(item.href + "/"));
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3.5 px-4 py-3 rounded-lg text-[16.5px] min-h-[46px] transition-colors ${
                  active
                    ? "bg-ink text-bg font-medium"
                    : "text-mid hover:text-ink hover:bg-surface"
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-5 border-t border-line space-y-3.5">
          <div className="min-w-0">
            <div className="text-[15px] font-medium truncate">{user.full_name}</div>
            <div className="text-[13px] font-mono text-mid truncate">{user.email}</div>
          </div>
          <button
            onClick={() => {
              logout();
              router.push("/");
            }}
            className="w-full aether-pill justify-center"
          >
            <LogOut className="w-4 h-4" /> Sign out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 lg:pl-[290px] flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-20 px-4 sm:px-6 md:px-10 border-b border-line bg-bg/95 backdrop-blur flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              className="lg:hidden h-11 w-11 rounded-full border border-line flex items-center justify-center text-ink shrink-0"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2.5 px-4 h-11 rounded-full border border-line text-[15px] text-mid hover:text-ink hover:border-ink transition-colors min-w-0"
            >
              <Search className="w-4 h-4 shrink-0" />
              <span className="truncate">Search…</span>
            </button>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={toggleTheme}
              className="h-11 w-11 rounded-full border border-line flex items-center justify-center text-mid hover:text-ink hover:border-ink transition-colors"
              aria-label="Toggle theme"
              title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <div className="relative">
              <button
                onClick={() => setNotifOpen((v) => !v)}
                className="h-11 w-11 rounded-full border border-line flex items-center justify-center text-mid hover:text-ink hover:border-ink transition-colors relative"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unread > 0 && (
                  <span
                    className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full"
                    style={{ background: "var(--warn)" }}
                  />
                )}
              </button>
              {notifOpen && (
                <div className="fixed sm:absolute right-4 sm:right-0 left-4 sm:left-auto top-[76px] sm:top-auto sm:mt-3 sm:w-[380px] aether-card p-5 z-50">
                  <div className="flex items-center justify-between pb-3 mb-3 border-b border-line">
                    <span className="mono-meta uppercase">Notifications</span>
                    <button
                      onClick={async () => {
                        await apiFetch("/notifications/read-all", { method: "POST" });
                        setNotifs((ns) => ns.map((n) => ({ ...n, is_read: true })));
                      }}
                      className="text-[13px] text-mid hover:text-ink"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto space-y-2.5">
                    {notifs.length === 0 ? (
                      <div className="text-sm text-mid py-6 text-center">All caught up.</div>
                    ) : (
                      notifs.map((n) => (
                        <Link
                          key={n.id}
                          href={n.link || "#"}
                          onClick={async () => {
                            setNotifOpen(false);
                            if (!n.is_read) {
                              await apiFetch(`/notifications/${n.id}/read`, { method: "POST" }).catch(() => {});
                              setNotifs((ns) => ns.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)));
                            }
                          }}
                          className={`block p-3 rounded-lg border border-line hover:border-ink transition-colors ${
                            n.is_read ? "opacity-60" : ""
                          }`}
                        >
                          <div className="text-sm font-medium">{n.title}</div>
                          <div className="text-[13.5px] text-mid mt-1">{n.message}</div>
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-7 sm:py-8 md:px-10 md:py-10 max-w-[1440px] w-full mx-auto min-w-0">
          {children}
        </main>
      </div>

      {/* Global Search Modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-start justify-center pt-24 px-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-xl aether-card p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 pb-4 border-b border-line">
              <Search className="w-5 h-5 text-mid" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search concepts, learning paths, classrooms…"
                className="flex-1 bg-transparent text-base outline-none text-ink placeholder:text-mid"
              />
              <button onClick={() => setSearchOpen(false)} className="text-mid hover:text-ink">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-4 max-h-80 overflow-y-auto space-y-1.5">
              {results.length === 0 ? (
                <div className="text-sm text-mid py-8 text-center">
                  {query.length < 2 ? "Type at least 2 characters…" : "No matching records."}
                </div>
              ) : (
                results.map((r, i) => (
                  <Link
                    key={i}
                    href={r.href}
                    onClick={() => setSearchOpen(false)}
                    className="flex items-center justify-between p-3.5 rounded-lg hover:bg-bg border border-transparent hover:border-line"
                  >
                    <div>
                      <div className="text-base font-medium">{r.title}</div>
                      <div className="text-sm text-mid">{r.subtitle}</div>
                    </div>
                    <span className="mono-meta uppercase">{r.type}</span>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import { AppShell } from "@/components/ui/AppShell";

export default function TeacherPortalLayout({ children }: { children: React.ReactNode }) {
  return <AppShell portal="teacher">{children}</AppShell>;
}

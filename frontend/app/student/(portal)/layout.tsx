import { AppShell } from "@/components/ui/AppShell";

export default function StudentPortalLayout({ children }: { children: React.ReactNode }) {
  return <AppShell portal="student">{children}</AppShell>;
}

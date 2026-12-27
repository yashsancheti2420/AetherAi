import { AppShell } from "@/components/ui/AppShell";

export default function AdminPortalLayout({ children }: { children: React.ReactNode }) {
  return <AppShell portal="admin">{children}</AppShell>;
}

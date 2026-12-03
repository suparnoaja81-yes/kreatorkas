import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSessionContext();
  if (!session) {
    redirect("/login");
  }

  return (
    <AppShell
      userName={session.user.name}
      userEmail={session.user.email}
      workspaceName={session.workspace.name}
    >
      {children}
    </AppShell>
  );
}

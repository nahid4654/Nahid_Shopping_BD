import "./glass-theme.css";
import { redirect } from "next/navigation";
import { getCurrentStaff } from "@/lib/auth";
import AdminApp from "@/components/AdminApp";
import { AdminThemeProvider } from "@/components/admin/AdminThemeProvider";
import { PulseDashboard } from "@/components/admin/PulseDashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const staff = await getCurrentStaff();
  if (!staff) {
    redirect("/admin/login");
  }

  return (
    <AdminThemeProvider>
      <AdminApp initialUser={staff} dashboardSlot={<PulseDashboard />} />
    </AdminThemeProvider>
  );
}

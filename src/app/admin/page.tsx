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
      <div className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
        <div className="ns-solid-surface rounded-2xl p-4 sm:p-5">
          <AdminApp initialUser={staff} />
        </div>
        <PulseDashboard />
      </div>
    </AdminThemeProvider>
  );
}

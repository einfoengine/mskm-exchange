import type { Metadata } from "next";
import AdminLogin from "@/components/AdminLogin";
import AdminPanel from "@/components/AdminPanel";
import { adminConfigured, isAdmin } from "@/lib/auth";
import { getAlerts, getCurrencies, getHistory, getInquiries, getSettings, storageMode } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default async function AdminPage() {
  if (!(await isAdmin())) {
    return <AdminLogin configured={adminConfigured()} />;
  }
  const [currencies, settings, history, inquiries, alerts] = await Promise.all([
    getCurrencies(),
    getSettings(),
    getHistory(),
    getInquiries(),
    getAlerts(),
  ]);
  return (
    <AdminPanel
      currencies={currencies}
      settings={settings}
      history={history}
      inquiries={inquiries}
      alerts={alerts}
      storage={storageMode()}
    />
  );
}

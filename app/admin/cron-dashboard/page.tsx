import { isAdmin } from "@/lib/auth/isAdmin";
import { redirect } from "next/navigation";
import { CronDashboardClient } from "./cron-dashboard-client";

export const dynamic = "force-dynamic";

export default async function CronDashboardPage() {
  if (!(await isAdmin())) redirect("/admin/login");

  return <CronDashboardClient />;
}

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export async function GET() {
  (await cookies()).set("ADMIN_SECRET", "", { path: "/", maxAge: 0 });
  redirect("/admin/login");
}


import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { isAdmin } from "@/lib/auth/isAdmin";
import AdminLoginForm from "./AdminLoginForm";

export default async function AdminLoginPage() {
  if (await isAdmin()) redirect("/admin/intelligence");

  async function loginAction(formData: FormData): Promise<void> {
    "use server";

    const input = formData.get("password");
    const real = process.env.ADMIN_SECRET;

    if (!real) throw new Error("Missing ADMIN_SECRET in environment");

    if (input === real) {
      (await cookies()).set("ADMIN_SECRET", real, {
        httpOnly: true,
        secure: true,
        sameSite: "strict",
        path: "/",
        maxAge: 60 * 60 * 24 * 7, // 7 days
      });
      redirect("/admin/intelligence");
    }

    // If password is wrong, throw an error that will be caught by the form
    throw new Error("Invalid admin password");
  }

  return (
    <div className="max-w-md mx-auto mt-20 p-8 rounded-xl border bg-neutral-900 border-neutral-700">
      <h1 className="text-xl font-semibold mb-4">Admin Login</h1>
      <AdminLoginForm loginAction={loginAction} />
    </div>
  );
}

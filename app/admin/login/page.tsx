import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { isAdmin } from "@/lib/auth/isAdmin";

export default async function AdminLoginPage() {
  if (await isAdmin()) redirect("/admin/intelligence");

  async function loginAction(formData: FormData) {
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

    return { error: "Invalid admin password" };
  }

  return (
    <div className="max-w-md mx-auto mt-20 p-8 rounded-xl border bg-neutral-900 border-neutral-700">
      <h1 className="text-xl font-semibold mb-4">Admin Login</h1>

      <form action={loginAction} className="space-y-4">
        <input
          type="password"
          name="password"
          placeholder="Admin password"
          className="w-full px-3 py-2 rounded bg-neutral-800 border border-neutral-700"
          required
        />

        <button
          type="submit"
          className="w-full py-2 rounded bg-emerald-600 hover:bg-emerald-700"
        >
          Login
        </button>
      </form>
    </div>
  );
}


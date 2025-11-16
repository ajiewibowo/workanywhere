"use server";

import { cookies } from "next/headers";

export async function isAdmin() {
  const cookieVal = (await cookies()).get("ADMIN_SECRET")?.value;
  const real = process.env.ADMIN_SECRET;

  if (!cookieVal || !real) return false;
  return cookieVal === real;
}

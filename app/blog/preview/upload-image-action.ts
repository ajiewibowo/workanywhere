"use server";

import { createClient } from "@/lib/supabase/server-admin";
import { randomUUID } from "crypto";

export async function uploadBlogImageAction(formData: FormData) {
  const file = formData.get("file") as File;
  if (!file || file.size === 0) throw new Error("No file");

  const supa = createClient();
  const bucket = "blog-images";
  const ext = file.name.split(".").pop()?.toLowerCase() || "png";
  const key = `${new Date().toISOString().slice(0, 10)}/${randomUUID()}.${ext}`;

  // ensure bucket exists (idempotent)
  // @ts-ignore
  await supa.storage.createBucket(bucket, { public: true }).catch(() => {});

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const { error } = await supa.storage
    .from(bucket)
    .upload(key, buffer, { upsert: true, contentType: file.type });

  if (error) throw new Error(error.message);

  const { data } = supa.storage.from(bucket).getPublicUrl(key);
  return { ok: true, url: data.publicUrl };
}

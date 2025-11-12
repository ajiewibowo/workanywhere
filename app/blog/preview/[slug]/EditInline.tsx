"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateArticleAction } from "../update-article-action";
import { uploadBlogImageAction } from "../upload-image-action";
import { toast } from "sonner";

export default function EditInline({
  slug,
  initialTitle,
  initialMarkdown,
}: {
  slug: string;
  initialTitle?: string | null;
  initialMarkdown: string;
}) {
  const [title, setTitle] = useState(initialTitle ?? "");
  const [md, setMd] = useState(initialMarkdown);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function onSave() {
    try {
      setBusy(true);
      const res = await updateArticleAction({ slug, markdown: md, title });
      toast.success(`Saved. WC ${res.wordCount}, Flesch ${res.flesch}`);
      router.refresh();
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to save");
    } finally {
      setBusy(false);
    }
  }

  async function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const fileInput = e.currentTarget;
    try {
      setBusy(true);
      const formData = new FormData();
      formData.append("file", f);
      const { url } = await uploadBlogImageAction(formData);
      const insert = `\n\n![image](${url})\n\n`;
      setMd((prev) => prev + insert);
      toast.success("Uploaded. URL inserted to markdown.");
    } catch (err: any) {
      toast.error(err?.message ?? "Upload failed");
    } finally {
      setBusy(false);
      fileInput.value = "";
    }
  }

  return (
    <div className="space-y-3 border rounded-xl p-4">
      <div className="flex gap-2 items-center">
        <input
          className="w-full rounded-md bg-neutral-900 border px-3 py-2"
          placeholder="Title (optional, fallback H1)"
          value={title ?? ""}
          onChange={(e) => setTitle(e.target.value)}
        />
        <label className="text-sm cursor-pointer bg-neutral-800 rounded px-3 py-2">
          Upload image
          <input
            type="file"
            className="hidden"
            onChange={onUpload}
            accept="image/*"
          />
        </label>
        <button
          className="bg-emerald-600 rounded px-3 py-2 disabled:opacity-50"
          disabled={busy}
          onClick={onSave}
        >
          {busy ? "Saving..." : "Save Draft"}
        </button>
      </div>
      <textarea
        className="w-full min-h-[320px] rounded-md bg-neutral-950 border px-3 py-2 font-mono text-sm"
        value={md}
        onChange={(e) => setMd(e.target.value)}
      />
      <p className="text-xs opacity-70">
        Tip: gunakan tombol Upload untuk menyisipkan gambar (otomatis jadi
        Markdown).
      </p>
    </div>
  );
}

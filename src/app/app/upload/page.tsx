"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function UploadPage() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function createDocument(storagePath: string, filename: string) {
    const res = await fetch("/api/documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ filename, storagePath }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error ?? "Failed to create document");
    return json.document as { id: string };
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    setError(null);

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not signed in.");

      const path = `${user.id}/${crypto.randomUUID()}.pdf`;
      const { error: uploadErr } = await supabase.storage
        .from("documents")
        .upload(path, file, {
          contentType: "application/pdf",
          cacheControl: "3600",
        });
      if (uploadErr) throw new Error("Upload failed: " + uploadErr.message);

      const doc = await createDocument(path, file.name);
      router.push(`/app/documents/${doc.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
      setUploading(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-2xl font-bold text-zinc-900">Upload your lease</h1>
      <p className="mt-1 text-sm text-zinc-500">
        PDF only. Your document is securely stored and only visible to you.
      </p>

      {error && (
        <div className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <label className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-zinc-300 bg-white p-12 text-center transition-colors hover:border-indigo-300">
          {file ? (
            <div className="text-lg">
              <span className="text-3xl">📄</span>
              <p className="mt-2 font-medium text-zinc-900">{file.name}</p>
              <p className="text-sm text-zinc-500">
                {(file.size / 1024 / 1024).toFixed(2)} MB
              </p>
            </div>
          ) : (
            <div>
              <span className="text-3xl">🗂️</span>
              <p className="mt-2 font-medium text-zinc-700">
                Click to choose your lease PDF
              </p>
              <p className="text-sm text-zinc-500">or drag & drop here</p>
            </div>
          )}
          <input
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </label>

        <button
          type="submit"
          disabled={!file || uploading}
          className="w-full rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-zinc-300"
        >
          {uploading ? "Uploading…" : "Upload & analyze"}
        </button>
      </form>
    </div>
  );
}
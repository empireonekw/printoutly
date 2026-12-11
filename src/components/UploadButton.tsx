"use client";
import { Upload as UploadIcon } from "lucide-react";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
export default function UploadButton() {
  const ref = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <div className="flex items-center gap-3">
      {err && <span className="text-sm text-red-600">{err}</span>}
      <button onClick={() => ref.current?.click()} disabled={busy} className="btn-mint">{busy ? "Uploading…" : <span className="flex items-center gap-2"><UploadIcon className="h-4 w-4" />Upload</span>}</button>
      <input ref={ref} type="file" hidden accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={async (e) => {
        const f = e.target.files?.[0]; if (!f) return; setBusy(true); setErr("");
        const fd = new FormData(); fd.append("file", f);
        const r = await fetch("/api/upload", { method: "POST", body: fd });
        if (!r.ok) setErr((await r.json()).error ?? "Upload failed");
        setBusy(false); router.refresh();
      }} />
    </div>
  );
}

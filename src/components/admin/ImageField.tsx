"use client";

import { useState, useTransition } from "react";
import { uploadImageAction } from "@/app/admin/actions";

export function ImageField({
  id,
  label,
  value,
  onChange,
  error,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (url: string) => void;
  error?: string;
}) {
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  return (
    <div>
      <label htmlFor={id} className="field-label">{label}</label>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={value || "/images/destinasi/generic.svg"} alt="" className="h-24 w-36 shrink-0 rounded-lg border object-cover" />
        <div className="flex-1 space-y-2">
          <input id={id} className="field" value={value} onChange={(e) => onChange(e.target.value)} placeholder="/images/... atau https://..." aria-invalid={error ? true : undefined} />
          <div>
            <label className="btn btn-outline btn-sm cursor-pointer">
              {pending ? "Mengunggah…" : "Unggah gambar"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                disabled={pending}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const fd = new FormData();
                  fd.append("file", file);
                  setMsg("");
                  start(async () => {
                    const res = await uploadImageAction(fd);
                    if (res.url) {
                      onChange(res.url);
                      setMsg("Gambar terunggah.");
                    } else setMsg(res.error || "Gagal mengunggah.");
                  });
                  e.target.value = "";
                }}
              />
            </label>
            <p className="field-hint">JPG, PNG, atau WebP, maks. 2 MB. Gunakan foto milik sendiri atau berlisensi bebas.</p>
            {msg && <p role="status" className="text-sm font-semibold text-brand-700">{msg}</p>}
            {error && <p className="field-error">{error}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

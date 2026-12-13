"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/**
 * Membaca token undangan dari URL (bagian # atau ?token_hash=), mengirimkannya ke server
 * untuk dijadikan sesi login, lalu menghapusnya dari bilah alamat.
 */
export function AcceptInvite() {
  const [state, setState] = useState<{ status: "loading" | "error"; message: string }>({ status: "loading", message: "Memeriksa undangan…" });

  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const query = new URLSearchParams(window.location.search);
    window.history.replaceState(null, "", window.location.pathname); // jangan biarkan token tertinggal di riwayat
    const payload: Record<string, string> = {};
    if (query.get("token_hash")) {
      payload.token_hash = query.get("token_hash")!;
      payload.type = query.get("type") || "invite";
    } else if (hash.get("access_token") && hash.get("refresh_token")) {
      payload.access_token = hash.get("access_token")!;
      payload.refresh_token = hash.get("refresh_token")!;
    }
    const linkError = hash.get("error_description") || query.get("error_description");
    if (!Object.keys(payload).length) {
      queueMicrotask(() =>
        setState({
          status: "error",
          message: linkError
            ? "Tautan undangan tidak valid atau sudah kedaluwarsa. Minta Admin mengirim ulang undangan."
            : "Tautan undangan tidak lengkap. Buka tautan langsung dari email undangan.",
        }),
      );
      return;
    }
    fetch("/api/auth/sesi", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) })
      .then(async (r) => {
        const data = (await r.json().catch(() => ({}))) as { ok?: boolean; next?: string; error?: string };
        if (r.ok && data.ok) window.location.replace(data.next || "/admin");
        else setState({ status: "error", message: data.error || "Undangan gagal diproses." });
      })
      .catch(() => setState({ status: "error", message: "Koneksi bermasalah. Muat ulang halaman ini dari tautan email." }));
  }, []);

  return state.status === "loading" ? (
    <p role="status" className="adm-lead">{state.message}</p>
  ) : (
    <div className="mt-3 space-y-4">
      <p role="alert" className="adm-alert adm-alert-error">{state.message}</p>
      <Link href="/admin/login" className="btn btn-outline btn-sm">Ke halaman login</Link>
    </div>
  );
}

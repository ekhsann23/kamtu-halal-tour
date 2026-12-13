import { NextResponse, type NextRequest } from "next/server";
import { getDataMode } from "@/config/site";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const OTP_TYPES = ["invite", "recovery", "magiclink", "email"] as const;
type OtpType = (typeof OTP_TYPES)[number];

/**
 * Menerima tautan undangan Supabase dan membuat sesi login (cookie httpOnly).
 * Dua bentuk didukung:
 *  - { token_hash, type }        — templat email berisi {{ .TokenHash }} (disarankan)
 *  - { access_token, refresh_token } — tautan bawaan Supabase (token di bagian # URL)
 * Hanya akun yang terdaftar di admin_users yang dibiarkan login. Setelah itu admin
 * diarahkan ke /admin, yang meminta pengguna baru membuat kata sandi.
 */
export async function POST(req: NextRequest) {
  const json = (status: number, body: object) =>
    NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });

  if (getDataMode() !== "supabase") return json(400, { error: "Undangan hanya tersedia di mode Supabase." });
  const origin = req.headers.get("origin");
  const hosts = [req.headers.get("x-forwarded-host"), req.headers.get("host"), req.nextUrl.host].filter(Boolean);
  if (!origin || !hosts.includes(new URL(origin).host)) return json(403, { error: "Permintaan ditolak." });

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return json(400, { error: "Data tidak valid." });
  }
  const s = (k: string) => (typeof body[k] === "string" ? (body[k] as string).slice(0, 4096) : "");

  const supabase = await createSupabaseServerClient();
  let error: { message: string } | null = null;
  if (s("token_hash")) {
    const type = s("type") as OtpType;
    if (!OTP_TYPES.includes(type)) return json(400, { error: "Jenis tautan tidak dikenal." });
    ({ error } = await supabase.auth.verifyOtp({ token_hash: s("token_hash"), type }));
  } else if (s("access_token") && s("refresh_token")) {
    ({ error } = await supabase.auth.setSession({ access_token: s("access_token"), refresh_token: s("refresh_token") }));
  } else {
    return json(400, { error: "Tautan tidak lengkap." });
  }
  if (error) return json(401, { error: "Tautan undangan tidak valid atau sudah kedaluwarsa. Minta Admin mengirim ulang undangan." });

  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (isAdmin !== true) {
    await supabase.auth.signOut();
    return json(403, { error: "Akun ini belum diberi akses admin. Hubungi Admin Kamtu." });
  }
  return json(200, { ok: true, next: "/admin" });
}

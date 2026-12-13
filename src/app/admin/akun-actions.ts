"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { changeOwnPassword, requireAdmin, requireFullAdmin } from "@/lib/auth";
import { addUser, removeUser, setUserRole } from "@/lib/auth/users";
import type { FormState } from "./actions";

function str(fd: FormData, k: string) {
  return String(fd.get(k) ?? "");
}

// ---------- Kata sandi sendiri ----------
export async function changePasswordAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin({ allowMustChange: true });
  const current = str(fd, "current");
  const next = str(fd, "next");
  const confirm = str(fd, "confirm");
  if (next !== confirm) return { ok: false, message: "Konfirmasi kata sandi tidak sama.", errors: { confirm: "Ketik ulang kata sandi baru yang sama." } };
  const res = await changeOwnPassword(admin, current, next);
  if (!res.ok) {
    return { ok: false, message: res.error, errors: res.field ? { [res.field]: res.error } : {} };
  }
  revalidatePath("/admin", "layout");
  if (admin.mustChangePassword) redirect("/admin?sandi=dibuat");
  return { ok: true, message: "Kata sandi berhasil diganti.", errors: {}, savedAt: Date.now() };
}

// ---------- Pengguna (khusus Admin) ----------
export async function addUserAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireFullAdmin();
  const res = await addUser(admin, {
    email: str(fd, "email"),
    role: str(fd, "role"),
    method: str(fd, "method"),
    tempPassword: str(fd, "tempPassword"),
  });
  if (!res.ok) return { ok: false, message: res.error, errors: res.field ? { [res.field]: res.error } : {} };
  revalidatePath("/admin/pengguna");
  return { ok: true, message: res.message, errors: {}, savedAt: Date.now() };
}

export async function setUserRoleAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireFullAdmin();
  const res = await setUserRole(admin, str(fd, "id"), str(fd, "role"));
  revalidatePath("/admin/pengguna");
  return res.ok ? { ok: true, message: res.message, errors: {}, savedAt: Date.now() } : { ok: false, message: res.error, errors: {} };
}

export async function removeUserAction(fd: FormData) {
  const admin = await requireFullAdmin();
  const res = await removeUser(admin, str(fd, "id"));
  revalidatePath("/admin/pengguna");
  redirect("/admin/pengguna?" + new URLSearchParams(res.ok ? { ok: res.message } : { galat: res.error }).toString());
}

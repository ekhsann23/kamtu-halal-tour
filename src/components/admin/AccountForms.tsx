"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { addUserAction, changePasswordAction, setUserRoleAction } from "@/app/admin/akun-actions";
import type { FormState } from "@/app/admin/actions";
import { PASSWORD_MIN, ROLE_DESCRIPTION, ROLE_LABEL, ROLES, type Role } from "@/lib/auth/roles";
import { submitKeep } from "./SimpleForms";
import { FormMessage, SubmitButton } from "./ui";

const init: FormState = { ok: false, message: "", errors: {} };

function FieldError({ id, msg }: { id: string; msg?: string }) {
  return msg ? <p id={id} className="field-error">{msg}</p> : null;
}

/** Ganti kata sandi akun sendiri. Pada akun baru (wajib ganti), kata sandi saat ini tidak diminta. */
export function PasswordForm({ email, mustChange }: { email: string; mustChange: boolean }) {
  const [state, action, pending] = useActionState(changePasswordAction, init);
  const [show, setShow] = useState(false);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);
  const type = show ? "text" : "password";
  const err = state.errors;
  return (
    <form ref={ref} onSubmit={submitKeep(action)} className="space-y-4" aria-label="Ganti kata sandi">
      {/* Untuk pengelola kata sandi (password manager): akun mana yang diganti. */}
      <input type="text" name="username" value={email} autoComplete="username" readOnly hidden />
      {!mustChange && (
        <div>
          <label htmlFor="pw-current" className="field-label">Kata sandi saat ini</label>
          <input
            id="pw-current" name="current" type={type} autoComplete="current-password" required className="field"
            aria-invalid={err.current ? true : undefined} aria-describedby={err.current ? "pw-current-err" : undefined}
          />
          <FieldError id="pw-current-err" msg={err.current} />
        </div>
      )}
      <div>
        <label htmlFor="pw-next" className="field-label">Kata sandi baru</label>
        <input
          id="pw-next" name="next" type={type} autoComplete="new-password" required minLength={PASSWORD_MIN} maxLength={72}
          className="field" aria-invalid={err.next ? true : undefined} aria-describedby={`pw-next-hint${err.next ? " pw-next-err" : ""}`}
        />
        <p id="pw-next-hint" className="field-hint">
          Minimal {PASSWORD_MIN} karakter. Frasa panjang yang mudah Anda ingat lebih aman daripada kata pendek yang rumit.
        </p>
        <FieldError id="pw-next-err" msg={err.next} />
      </div>
      <div>
        <label htmlFor="pw-confirm" className="field-label">Ulangi kata sandi baru</label>
        <input
          id="pw-confirm" name="confirm" type={type} autoComplete="new-password" required className="field"
          aria-invalid={err.confirm ? true : undefined} aria-describedby={err.confirm ? "pw-confirm-err" : undefined}
        />
        <FieldError id="pw-confirm-err" msg={err.confirm} />
      </div>
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} className="h-5 w-5 accent-brand-700" />
        Tampilkan kata sandi
      </label>
      <FormMessage state={{ ...state, errors: {} }} />
      <SubmitButton disabled={pending} pendingText="Menyimpan…">{mustChange ? "Simpan kata sandi" : "Ganti kata sandi"}</SubmitButton>
    </form>
  );
}

/** Tambah akun Admin/Manager. */
export function AddUserForm({ inviteAvailable, localMode }: { inviteAvailable: boolean; localMode: boolean }) {
  const [state, action, pending] = useActionState(addUserAction, init);
  const [method, setMethod] = useState<"undangan" | "sementara">(localMode ? "sementara" : "undangan");
  const [role, setRole] = useState<Role>("manager");
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);
  const err = state.errors;
  const canCreate = inviteAvailable || localMode;
  return (
    <form ref={ref} onSubmit={submitKeep(action)} className="space-y-4" aria-label="Tambah pengguna">
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="u-email" className="field-label">Email</label>
          <input
            id="u-email" name="email" type="email" autoComplete="off" required className="field"
            aria-invalid={err.email ? true : undefined} aria-describedby={err.email ? "u-email-err" : undefined}
          />
          <FieldError id="u-email-err" msg={err.email} />
        </div>
        <fieldset>
          <legend className="field-label">Peran</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {ROLES.map((r) => (
              <label
                key={r}
                className={`flex cursor-pointer items-start gap-2 rounded-xl border p-3 text-sm ${role === r ? "border-brand-600 bg-brand-50" : "border-slate-200"}`}
              >
                <input type="radio" name="role" value={r} checked={role === r} onChange={() => setRole(r)} className="mt-0.5 h-4 w-4 accent-brand-700" />
                <span className="font-bold">{ROLE_LABEL[r]}</span>
              </label>
            ))}
          </div>
          <p className="field-hint">{ROLE_DESCRIPTION[role]}</p>
        </fieldset>
      </div>

      {canCreate ? (
        <fieldset>
          <legend className="field-label">Cara membuat akun</legend>
          <div className="grid gap-2 md:grid-cols-2">
            <label className={`flex items-start gap-2 rounded-xl border p-3 text-sm ${method === "undangan" ? "border-brand-600 bg-brand-50" : "border-slate-200"} ${localMode ? "opacity-60" : "cursor-pointer"}`}>
              <input
                type="radio" name="method" value="undangan" checked={method === "undangan"} disabled={localMode}
                onChange={() => setMethod("undangan")} className="mt-0.5 h-4 w-4 accent-brand-700"
              />
              <span>
                <span className="block font-bold">Kirim email undangan</span>
                <span className="text-slate-600">
                  {localMode ? "Hanya tersedia di mode Supabase." : "Pengguna membuka tautan di email lalu membuat kata sandinya sendiri."}
                </span>
              </span>
            </label>
            <label className={`flex cursor-pointer items-start gap-2 rounded-xl border p-3 text-sm ${method === "sementara" ? "border-brand-600 bg-brand-50" : "border-slate-200"}`}>
              <input
                type="radio" name="method" value="sementara" checked={method === "sementara"}
                onChange={() => setMethod("sementara")} className="mt-0.5 h-4 w-4 accent-brand-700"
              />
              <span>
                <span className="block font-bold">Kata sandi sementara</span>
                <span className="text-slate-600">Anda menentukan kata sandi awal; pengguna wajib menggantinya saat login pertama.</span>
              </span>
            </label>
          </div>
          {err.method && <p className="field-error">{err.method}</p>}
        </fieldset>
      ) : (
        <input type="hidden" name="method" value="undangan" />
      )}

      {canCreate && method === "sementara" && (
        <div className="max-w-md">
          <label htmlFor="u-temp" className="field-label">Kata sandi sementara</label>
          <input
            id="u-temp" name="tempPassword" type="password" autoComplete="new-password" required minLength={PASSWORD_MIN} maxLength={72}
            className="field" aria-invalid={err.tempPassword ? true : undefined}
            aria-describedby={`u-temp-hint${err.tempPassword ? " u-temp-err" : ""}`}
          />
          <p id="u-temp-hint" className="field-hint">
            Minimal {PASSWORD_MIN} karakter. Sampaikan langsung ke orangnya (bukan lewat grup), dan jangan simpan di catatan bersama.
          </p>
          <FieldError id="u-temp-err" msg={err.tempPassword} />
        </div>
      )}

      <FormMessage state={{ ...state, errors: {} }} />
      <SubmitButton disabled={pending} pendingText="Memproses…">
        {!canCreate ? "Beri akses" : method === "undangan" ? "Kirim undangan" : "Buat akun"}
      </SubmitButton>
    </form>
  );
}

/** Ubah peran pengguna lain. */
export function RoleForm({ id, role, email }: { id: string; role: Role; email: string }) {
  const [state, action] = useActionState(setUserRoleAction, init);
  const selectId = `role-${id}`;
  return (
    <form onSubmit={submitKeep(action)} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <label htmlFor={selectId} className="sr-only">Peran {email}</label>
      <select id={selectId} name="role" defaultValue={role} className="field w-auto py-2">
        {ROLES.map((r) => (
          <option key={r} value={r}>{ROLE_LABEL[r]}</option>
        ))}
      </select>
      <SubmitButton className="btn btn-outline btn-sm" pendingText="…">Simpan peran</SubmitButton>
      {state.message && (
        <span role={state.ok ? "status" : "alert"} className={`text-sm font-semibold ${state.ok ? "text-emerald-700" : "text-accent-600"}`}>
          {state.message}
        </span>
      )}
    </form>
  );
}

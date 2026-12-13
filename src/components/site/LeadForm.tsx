"use client";

import Link from "next/link";
import { useActionState, useEffect, useId, useRef } from "react";
import { submitLead, type LeadState } from "@/app/actions/leads";
import { WhatsAppIcon } from "./icons";
import { TurnstileWidget } from "./TurnstileWidget";
import { getAttribution, track } from "@/lib/analytics";

interface Props {
  kind: "minat" | "kontak";
  packages: { id: string; title: string }[];
  defaultPackageId?: string;
  consentText: string;
  preview?: boolean;
  title?: string;
  /** Tingkat heading judul formulir, mengikuti struktur halaman (default h3). */
  headingLevel?: 2 | 3;
  /** Label jadwal keberangkatan paket ini (mis. "19–21 Maret 2027"). */
  departures?: string[];
  submitLabel?: string;
}

const initial: LeadState = { ok: false, message: "", errors: {} };

export function LeadForm({ kind, packages, defaultPackageId, consentText, preview, title, departures, submitLabel, headingLevel = 3 }: Props) {
  const [state, action, pending] = useActionState(submitLead, initial);
  const uid = useId();
  const id = (n: string) => `${uid}-${n}`;

  const started = useRef(false);
  const counted = useRef(false);
  const pkgTitle = (id?: string) => packages.find((p) => p.id === id)?.title;

  // Sumber kunjungan (UTM iklan, gclid, halaman pertama, domain asal) dibaca saat formulir dikirim.
  // URL sumber disimpan TANPA query string agar parameter lain tidak ikut tersimpan.
  const submit = (fd: FormData) => {
    const a = getAttribution();
    fd.set("source_url", (window.location.origin + window.location.pathname).slice(0, 500));
    for (const [k, v] of Object.entries(a)) fd.set(k, v);
    action(fd);
  };

  // generate_lead HANYA setelah server berhasil menyimpan data (state.ok) — satu kali per kiriman.
  useEffect(() => {
    if (state.ok && !counted.current) {
      counted.current = true;
      track("generate_lead", { form_kind: kind, package_title: pkgTitle(defaultPackageId), page_path: window.location.pathname });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.ok]);

  const onStart = () => {
    if (started.current || preview) return;
    started.current = true;
    track("form_start", { form_kind: kind, page_path: window.location.pathname });
  };

  if (state.ok) {
    return (
      <div role="status" className="rounded-2xl border border-brand-200 bg-brand-50 p-5">
        <p className="font-serif text-lg font-semibold text-brand-800">Berhasil terkirim</p>
        <p className="mt-1 text-slate-700">{state.message}</p>
        {state.waUrl && (
          <a href={state.waUrl} target="_blank" rel="noopener noreferrer" className="btn btn-wa mt-4" data-track="setelah_formulir">
            <WhatsAppIcon /> Lanjutkan chat di WhatsApp
          </a>
        )}
      </div>
    );
  }

  const v = state.values || {};
  const err = state.errors;
  const errProps = (name: string) =>
    err[name] ? { "aria-invalid": true as const, "aria-describedby": id(name + "-err") } : {};

  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <form action={submit} onFocus={onStart} noValidate className="space-y-4" aria-labelledby={title ? id("title") : undefined}>
      {title && (
        <Heading id={id("title")} className="text-xl text-brand-900">
          {title}
        </Heading>
      )}
      <input type="hidden" name="kind" value={kind} />
      <div aria-hidden="true" className="hidden">
        <label htmlFor={id("website")}>Jangan diisi</label>
        <input id={id("website")} name="website" tabIndex={-1} autoComplete="off" />
      </div>

      {state.message && !state.ok && (
        <p role="alert" className="rounded-lg border border-accent-500 bg-red-50 p-3 text-sm text-accent-600">
          {state.message}
        </p>
      )}

      <div>
        <label htmlFor={id("name")} className="field-label">Nama lengkap</label>
        <input id={id("name")} name="name" className="field" autoComplete="name" required defaultValue={v.name} {...errProps("name")} />
        {err.name && <p id={id("name-err")} className="field-error">{err.name}</p>}
      </div>
      <div>
        <label htmlFor={id("whatsapp")} className="field-label">Nomor WhatsApp</label>
        <input
          id={id("whatsapp")}
          name="whatsapp"
          className="field"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="08xxxxxxxxxx"
          required
          defaultValue={v.whatsapp}
          {...errProps("whatsapp")}
        />
        {err.whatsapp && <p id={id("whatsapp-err")} className="field-error">{err.whatsapp}</p>}
      </div>
      {kind === "minat" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={id("participants")} className="field-label">Jumlah peserta</label>
            <input
              id={id("participants")}
              name="participants"
              className="field"
              type="number"
              min={1}
              max={100}
              inputMode="numeric"
              defaultValue={v.participants || "1"}
              {...errProps("participants")}
            />
            {err.participants && <p id={id("participants-err")} className="field-error">{err.participants}</p>}
          </div>
          <div>
            <label htmlFor={id("package_id")} className="field-label">Paket pilihan</label>
            <select
              id={id("package_id")}
              name="package_id"
              className="field"
              defaultValue={v.package_id ?? defaultPackageId ?? ""}
              {...errProps("package_id")}
            >
              <option value="">Belum menentukan</option>
              {packages.map((p) => (
                <option key={p.id} value={p.id}>{p.title}</option>
              ))}
            </select>
          </div>
        </div>
      )}
      {kind === "minat" && departures && departures.length > 0 && (
        <div>
          <label htmlFor={id("departure_label")} className="field-label">Jadwal pilihan</label>
          <select id={id("departure_label")} name="departure_label" className="field" defaultValue={v.departure_label ?? (departures.length === 1 ? departures[0] : "")}>
            <option value="">Belum menentukan</option>
            {departures.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
      )}
      <div>
        <label htmlFor={id("message")} className="field-label">
          {kind === "kontak" ? "Pesan" : "Pertanyaan"} <span className="font-normal text-slate-600">(opsional)</span>
        </label>
        <textarea id={id("message")} name="message" rows={3} className="field" maxLength={2000} defaultValue={v.message} {...errProps("message")} />
        {err.message && <p id={id("message-err")} className="field-error">{err.message}</p>}
      </div>
      <div>
        <div className="flex items-start gap-3">
          <input
            id={id("consent")}
            name="consent"
            type="checkbox"
            className="mt-1 h-5 w-5 shrink-0 accent-brand-700"
            required
            {...errProps("consent")}
          />
          <label htmlFor={id("consent")} className="text-sm text-slate-700">
            {consentText}{" "}
            <Link href="/kebijakan-privasi" className="font-semibold text-brand-700 underline" target="_blank">
              Baca kebijakan privasi
            </Link>
          </label>
        </div>
        {err.consent && <p id={id("consent-err")} className="field-error">{err.consent}</p>}
      </div>
      {!preview && <TurnstileWidget resetKey={state} />}
      <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={pending || preview}>
        {preview ? "Formulir nonaktif di pratinjau" : pending ? "Mengirim…" : submitLabel || (kind === "kontak" ? "Kirim pesan" : "Kirim data minat")}
      </button>
    </form>
  );
}

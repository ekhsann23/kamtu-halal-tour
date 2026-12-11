import { CONFIRM } from "@/lib/types";

/** Menampilkan teks dan menyorot penanda [PERLU DIKONFIRMASI] agar mudah ditemukan admin. */
export function Marked({ text }: { text: string }) {
  if (!text.includes(CONFIRM)) return <>{text}</>;
  const parts = text.split(CONFIRM);
  return (
    <>
      {parts.map((p, i) => (
        <span key={i}>
          {p}
          {i < parts.length - 1 && <span className="confirm-mark">{CONFIRM}</span>}
        </span>
      ))}
    </>
  );
}

export function MultiLine({ text }: { text: string }) {
  return (
    <>
      {text.split(/\n+/).map((line, i) => (
        <p key={i} className="mb-2 last:mb-0">
          <Marked text={line} />
        </p>
      ))}
    </>
  );
}

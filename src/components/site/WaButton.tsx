import { WhatsAppIcon } from "./icons";

/**
 * Tombol WhatsApp. Bila nomor belum diatur admin, tombol diarahkan ke formulir/kontak
 * (fallbackHref) agar pengunjung tetap bisa menghubungi.
 */
export function WaButton({
  href,
  label,
  fallbackHref = "/kontak",
  fallbackLabel = "Hubungi Kami",
  className = "btn btn-wa",
  ariaLabel,
}: {
  href: string | null;
  label: string;
  fallbackHref?: string;
  fallbackLabel?: string;
  className?: string;
  ariaLabel?: string;
}) {
  if (!href) {
    return (
      <a href={fallbackHref} className={className.replace("btn-wa", "btn-primary")} data-wa="unset">
        {fallbackLabel}
      </a>
    );
  }
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      aria-label={ariaLabel ? `${ariaLabel} (membuka WhatsApp di tab baru)` : `${label} (membuka WhatsApp di tab baru)`}
      data-wa="set"
    >
      <WhatsAppIcon />
      <span>{label}</span>
    </a>
  );
}

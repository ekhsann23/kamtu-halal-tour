import Image from "next/image";
import { photoFor } from "@/lib/brand-photos";

type Props = {
  src: string;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  fill?: boolean;
  width?: number;
  height?: number;
};

/** Pembungkus next/image: SVG lokal tidak dioptimasi (sudah ringan). Ilustrasi bawaan diganti foto (lihat brand-photos). */
export function Img({ src: rawSrc, alt: rawAlt, className, sizes, priority, fill = true, width, height }: Props) {
  const { src: safe, alt } = photoFor(rawSrc || "/images/destinasi/generic.svg", rawAlt);
  const unoptimized = safe.endsWith(".svg");
  if (fill) {
    return (
      <Image
        src={safe}
        alt={alt}
        fill
        sizes={sizes || "(max-width: 768px) 100vw, 50vw"}
        className={className || "object-cover"}
        priority={priority}
        unoptimized={unoptimized}
      />
    );
  }
  return (
    <Image src={safe} alt={alt} width={width} height={height} className={className} priority={priority} unoptimized={unoptimized} />
  );
}

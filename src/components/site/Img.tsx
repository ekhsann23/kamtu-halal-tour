import Image from "next/image";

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

/** Pembungkus next/image: SVG lokal tidak dioptimasi (sudah ringan). */
export function Img({ src, alt, className, sizes, priority, fill = true, width, height }: Props) {
  const safe = src || "/images/destinasi/generic.svg";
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

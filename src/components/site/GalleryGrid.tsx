import type { GalleryItem } from "@/lib/types";
import { Img } from "./Img";

export function GalleryGrid({ items }: { items: GalleryItem[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4" data-testid="gallery">
      {items.map((g, i) => (
        <li key={g.id} className={`group relative overflow-hidden rounded-3xl bg-brand-100 ${i === 0 ? "col-span-2 row-span-2 aspect-square md:aspect-auto" : "aspect-[4/3]"}`}>
          <figure className="h-full">
            <Img src={g.url} alt={g.alt} sizes={i === 0 ? "(max-width: 768px) 100vw, 50vw" : "(max-width: 768px) 50vw, 25vw"} className="object-cover transition duration-500 group-hover:scale-105" />
            {(g.caption || g.destination) && (
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-kamtu-950/80 to-transparent p-3 pt-8 text-sm font-semibold text-white">
                {g.caption || g.destination}
              </figcaption>
            )}
          </figure>
        </li>
      ))}
    </ul>
  );
}

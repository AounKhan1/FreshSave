import type { Metadata } from "next";
import Link from "next/link";
import { getApprovedBakeries } from "@/lib/queries";
import { Photo, Stars } from "@/components/ui";

export const metadata: Metadata = { title: "Bakeries" };
export const dynamic = "force-dynamic";

export default async function BakeriesPage() {
  const list = await getApprovedBakeries();
  const cities = [...new Set(list.map(b => b.city))];
  return (
    <div className="mx-auto max-w-7xl px-4 pt-8 md:px-8">
      <h1 className="display text-4xl md:text-5xl">Bakeries</h1>
      <p className="mt-2 max-w-xl text-[15px] text-stone">Every bakery lists its own surplus and sets its own pickup window. Ratings come from FreshSave customers.</p>
      {cities.map(city => (
        <section key={city} className="mt-12" aria-labelledby={`c-${city}`}>
          <h2 id={`c-${city}`} className="text-[15px] font-semibold text-stone">{city}</h2>
          <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {list.filter(b => b.city === city).map(b => (
              <Link key={b.id} href={`/bakeries/${b.slug}`} className="group panel overflow-hidden">
                <div className="aspect-[16/9] overflow-hidden bg-cream">
                  <Photo src={b.coverImage} alt={`${b.name} counter`} w={720} className="size-full transition-transform duration-700 group-hover:scale-[1.03]" />
                </div>
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="display text-2xl leading-tight">{b.name}</h3>
                    <Stars rating={b.rating} count={b.ratingCount} />
                  </div>
                  <p className="mt-1 text-[15px] text-stone">{b.area}</p>
                  <div className="mt-4 flex items-center justify-between text-[14px]">
                    <span>Pickup {b.pickupStart}–{b.pickupEnd}</span>
                    <span className="font-semibold">{b.liveCount ? `${b.liveCount} live deals` : "No deals right now"}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

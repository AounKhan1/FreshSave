import Link from "next/link";
import { Logo } from "./shop-chrome";
import { Photo } from "./ui";

export function AuthShell({ title, intro, children, photo = "https://images.unsplash.com/photo-1763207291707-e2cf471ed72b", caption }: {
  title: string; intro?: React.ReactNode; children: React.ReactNode; photo?: string; caption?: string;
}) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col px-5 py-6 md:px-12">
        <Link href="/" aria-label="FreshSave home"><Logo /></Link>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <h1 className="display text-4xl leading-tight md:text-5xl">{title}</h1>
          {intro && <div className="mt-3 text-[15px] text-stone">{intro}</div>}
          <div className="mt-8">{children}</div>
        </div>
      </div>
      <div className="relative hidden lg:block bg-ink">
        <Photo src={photo} alt="" w={1400} className="absolute inset-0 size-full opacity-85" priority />
        {caption && <p className="absolute bottom-10 left-10 right-10 display text-3xl leading-snug text-paper drop-shadow-[0_2px_16px_rgba(0,0,0,.5)]">{caption}</p>}
      </div>
    </div>
  );
}

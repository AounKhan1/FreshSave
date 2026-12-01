import Link from "next/link";
import { Logo } from "@/components/shop-chrome";

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <Link href="/" aria-label="FreshSave home"><Logo /></Link>
        <h1 className="display mt-10 text-5xl md:text-6xl">This one’s gone.</h1>
        <p className="mx-auto mt-4 max-w-md text-stone">The page or listing you’re looking for has sold out, expired, or never existed.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/browse" className="btn-dark">Browse deals</Link>
          <Link href="/" className="btn-light">Home</Link>
        </div>
      </div>
    </div>
  );
}

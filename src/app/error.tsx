"use client";

import Link from "next/link";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="grid min-h-[70dvh] place-items-center px-6 text-center">
      <div>
        <h1 className="display text-4xl md:text-5xl">Something went wrong on our side.</h1>
        <p className="mx-auto mt-4 max-w-md text-stone">Your cart is safe. Try again, and if it keeps happening, come back in a few minutes.</p>
        <div className="mt-8 flex justify-center gap-3">
          <button onClick={reset} className="btn-dark">Try again</button>
          <Link href="/" className="btn-light">Home</Link>
        </div>
      </div>
    </div>
  );
}

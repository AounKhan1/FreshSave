export const pkr = (n: number) => "Rs " + Math.round(n).toLocaleString("en-PK");

export const discountPct = (original: number, discounted: number) =>
  original > 0 ? Math.round(((original - discounted) / original) * 100) : 0;

export function slugify(s: string) {
  return s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
}

export function orderCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "FS-";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  for (const b of bytes) s += alphabet[b % alphabet.length];
  return s;
}

/** Unsplash images are requested at a sensible size; uploaded images are served from /api/images. */
export function img(url: string | null | undefined, w = 640) {
  if (!url) return null;
  if (url.startsWith("https://images.unsplash.com/")) {
    const base = url.split("?")[0];
    return `${base}?auto=format&fit=crop&w=${w}&q=70`;
  }
  return url;
}

export const ORDER_STATUS_LABEL: Record<string, string> = {
  pending: "Awaiting bakery",
  confirmed: "Confirmed",
  ready: "Ready for pickup",
  completed: "Collected",
  cancelled: "Cancelled",
};
export const plural = (n: number, word: string, many = `${word}s`) => `${n.toLocaleString("en-PK")} ${n === 1 ? word : many}`;

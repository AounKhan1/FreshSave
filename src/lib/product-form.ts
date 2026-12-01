import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { toLocalPKT } from "./time";

export async function productFormContext() {
  const cats = await db.select({ id: categories.id, name: categories.name }).from(categories).where(eq(categories.active, true)).orderBy(asc(categories.sort));
  const now = Date.now();
  const today = toLocalPKT(new Date(now)).slice(0, 10);
  const tomorrow = toLocalPKT(new Date(now + 86400_000)).slice(0, 10);
  const quick = [
    { label: "In 3 hours", value: toLocalPKT(new Date(Math.ceil((now + 3 * 3600_000) / 900_000) * 900_000)) },
    { label: "Tonight, 11 pm", value: `${today}T23:00` },
    { label: "Tomorrow, 10 am", value: `${tomorrow}T10:00` },
    { label: "Tomorrow, 9 pm", value: `${tomorrow}T21:00` },
  ].filter(q => new Date(`${q.value}:00+05:00`).getTime() > now + 15 * 60_000);
  return { cats, quick };
}

"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { adjustQuantity, saveProduct, setProductStatus, uploadImage } from "@/app/actions/bakery";
import { useConfirm, useToast } from "./providers";
import { Countdown, Photo, Spinner, SubmitButton , useFormAction } from "./ui";
import { discountPct, pkr } from "@/lib/format";

export type Row = {
  id: number; name: string; imageUrl: string | null; category: string; originalPrice: number; discountPrice: number;
  quantity: number; soldCount: number; expiresAt: string; status: "active" | "hidden" | "removed"; state: "live" | "expired" | "soldout" | "hidden";
};

const STATE_LABEL = { live: "Live", expired: "Expired, hidden", soldout: "Sold out", hidden: "Hidden" };

export function ProductTable({ rows }: { rows: Row[] }) {
  if (!rows.length) return null;
  return (
    <div className="panel overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-[14px]">
          <thead className="border-b border-line bg-cream/50 text-[13px] text-stone">
            <tr>
              <th className="px-4 py-3 font-medium">Product</th>
              <th className="px-4 py-3 font-medium">Price</th>
              <th className="px-4 py-3 font-medium">Stock</th>
              <th className="px-4 py-3 font-medium">Expires</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">{rows.map(r => <ProductRow key={r.id} r={r} />)}</tbody>
        </table>
      </div>
    </div>
  );
}

function ProductRow({ r }: { r: Row }) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const [pending, start] = useTransition();
  const [qty, setQty] = useState(r.quantity);
  useEffect(() => setQty(r.quantity), [r.quantity]);

  const run = (fn: () => Promise<{ error?: string }>, ok: string) => start(async () => {
    const res = await fn();
    toast(res.error ? { message: res.error, tone: "error" } : { message: ok, tone: "success" });
    router.refresh();
  });

  return (
    <tr className={pending ? "opacity-60" : ""}>
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <Photo src={r.imageUrl} alt="" w={120} className="size-12 shrink-0 rounded-lg" />
          <div className="min-w-0">
            <Link href={`/dashboard/products/${r.id}/edit`} className="block max-w-[260px] truncate font-semibold hover:underline underline-offset-4">{r.name}</Link>
            <div className="text-[13px] text-stone">{r.category}, {r.soldCount} sold</div>
          </div>
        </div>
      </td>
      <td className="px-4 py-3 num">
        <div className="font-semibold">{pkr(r.discountPrice)}</div>
        <div className="text-[13px] text-stone"><s>{pkr(r.originalPrice)}</s> <span className="ml-1">{discountPct(r.originalPrice, r.discountPrice)}% off</span></div>
      </td>
      <td className="px-4 py-3">
        <form className="flex items-center gap-1.5" onSubmit={e => { e.preventDefault(); if (qty !== r.quantity) run(() => adjustQuantity(r.id, qty), `Stock for ${r.name} set to ${qty}`); }}>
          <label className="sr-only" htmlFor={`q-${r.id}`}>Quantity for {r.name}</label>
          <input id={`q-${r.id}`} type="number" min={0} max={500} value={qty} onChange={e => setQty(Math.max(0, Math.min(500, Number(e.target.value) || 0)))} className="input h-9 w-20 num" />
          {qty !== r.quantity && <button className="btn-dark btn-sm">Save</button>}
        </form>
      </td>
      <td className="px-4 py-3 num">{r.state === "expired" ? <span className="text-stone">Passed</span> : <Countdown to={r.expiresAt} />}</td>
      <td className="px-4 py-3">
        <span className={`badge ${r.state === "live" ? "bg-ink text-paper" : r.state === "soldout" ? "bg-gold/15 text-gold" : "bg-cream text-stone"}`}>{STATE_LABEL[r.state]}</span>
      </td>
      <td className="px-4 py-3">
        <div className="flex justify-end gap-1">
          <Link href={`/dashboard/products/${r.id}/edit`} className="btn-ghost btn-sm">{r.state === "expired" ? "Relist" : "Edit"}</Link>
          {r.status === "active"
            ? <button className="btn-ghost btn-sm" onClick={() => run(() => setProductStatus(r.id, "hidden"), `${r.name} hidden from customers`)}>Hide</button>
            : <button className="btn-ghost btn-sm" onClick={() => run(() => setProductStatus(r.id, "active"), `${r.name} is visible again`)}>Show</button>}
          <button className="btn-ghost btn-sm text-danger" aria-label={`Delete ${r.name}`} onClick={async () => {
            if (await confirm({ title: `Delete “${r.name}”?`, body: "It disappears from your store and the marketplace. Past orders keep their record.", confirmLabel: "Delete product", tone: "danger" }))
              run(() => setProductStatus(r.id, "removed"), `${r.name} deleted`);
          }}>{pending ? <Spinner /> : "Delete"}</button>
        </div>
      </td>
    </tr>
  );
}

/* ---------------- product form ---------------- */
type Cat = { id: number; name: string };
type Initial = { id?: number; name: string; description: string; categoryId: number | ""; imageUrl: string; originalPrice: number | ""; discountPrice: number | ""; quantity: number | ""; expiresAt: string };

export function ProductForm({ initial, categories, minDiscount, quickTimes }: { initial: Initial; categories: Cat[]; minDiscount: number; quickTimes: { label: string; value: string }[] }) {
  const [state, onSubmit, pending] = useFormAction(saveProduct);
  const f = state?.fields;
  const [image, setImage] = useState(f?.imageUrl ?? initial.imageUrl);
  const [orig, setOrig] = useState<string>(f?.originalPrice ?? String(initial.originalPrice));
  const [disc, setDisc] = useState<string>(f?.discountPrice ?? String(initial.discountPrice));
  const [expires, setExpires] = useState(f?.expiresAt ?? initial.expiresAt);
  const [categoryId, setCategoryId] = useState<string>(String(f?.categoryId ?? initial.categoryId));
  const [uploading, setUploading] = useState(false);
  const [uploadErr, setUploadErr] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const errRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (state?.error) errRef.current?.focus(); }, [state]);

  const pct = useMemo(() => {
    const o = Number(orig), d = Number(disc);
    return o > 0 && d > 0 && d < o ? Math.round(((o - d) / o) * 100) : null;
  }, [orig, disc]);

  const onFile = async (file: File) => {
    setUploadErr(null);
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { setUploadErr("Choose a JPG, PNG or WebP photo."); return; }
    setUploading(true);
    try {
      const dataUrl = await resizeImage(file, 1200);
      const res = await uploadImage(dataUrl);
      if (res.error) setUploadErr(res.error); else setImage(res.url!);
    } catch { setUploadErr("That photo couldn’t be read. Try another file."); }
    setUploading(false);
  };

  return (
    <form onSubmit={onSubmit} className="grid gap-8 lg:grid-cols-[1fr_340px]" noValidate>
      <div className="space-y-6">
        {state?.error && <div ref={errRef} tabIndex={-1} role="alert" className="rounded-xl border border-danger/40 bg-danger/5 px-4 py-3 text-[15px] text-danger">{state.error}</div>}
        {initial.id && <input type="hidden" name="id" value={initial.id} />}
        <input type="hidden" name="imageUrl" value={image} />

        <div className="panel space-y-5 p-6">
          <div>
            <label className="field-label" htmlFor="name">Product name</label>
            <input id="name" name="name" className="input" defaultValue={f?.name ?? initial.name} placeholder="e.g. Chocolate fudge cake, 2 lb" required />
          </div>
          <div>
            <label className="field-label" htmlFor="categoryId">Category</label>
            <select id="categoryId" name="categoryId" className="input" value={categoryId} onChange={e => setCategoryId(e.target.value)} required>
              <option value="" disabled>Choose a category</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="description">Description <span className="font-normal text-stone">(optional)</span></label>
            <textarea id="description" name="description" className="input" maxLength={600} defaultValue={f?.description ?? initial.description} placeholder="What it is, when it was baked, how to store or reheat it." />
          </div>
        </div>

        <div className="panel grid gap-5 p-6 sm:grid-cols-3">
          <div>
            <label className="field-label" htmlFor="originalPrice">Original price (Rs)</label>
            <input id="originalPrice" name="originalPrice" inputMode="numeric" className="input num" value={orig} onChange={e => setOrig(e.target.value.replace(/\D/g, ""))} required />
          </div>
          <div>
            <label className="field-label" htmlFor="discountPrice">FreshSave price (Rs)</label>
            <input id="discountPrice" name="discountPrice" inputMode="numeric" className="input num" value={disc} onChange={e => setDisc(e.target.value.replace(/\D/g, ""))} required />
            <p className={`mt-1 text-[13px] ${pct != null && pct < minDiscount ? "text-danger" : "text-stone"}`}>
              {pct == null ? `At least ${minDiscount}% off` : `${pct}% off${pct < minDiscount ? `, needs ${minDiscount}%` : ""}`}
            </p>
          </div>
          <div>
            <label className="field-label" htmlFor="quantity">Quantity available</label>
            <input id="quantity" name="quantity" type="number" min={0} max={500} className="input num" defaultValue={f?.quantity ?? initial.quantity} required />
          </div>
        </div>

        <div className="panel p-6">
          <label className="field-label" htmlFor="expiresAt">Exact expiry, Pakistan time</label>
          <input id="expiresAt" name="expiresAt" type="datetime-local" className="input num max-w-xs" value={expires} onChange={e => setExpires(e.target.value)} required />
          <div className="mt-3 flex flex-wrap gap-2">
            {quickTimes.map(q => <button key={q.label} type="button" className="chip" data-active={expires === q.value} onClick={() => setExpires(q.value)}>{q.label}</button>)}
          </div>
          <p className="mt-3 text-[13px] text-stone">Customers can’t buy it after this time, and it disappears from the marketplace automatically.</p>
        </div>
      </div>

      <div className="space-y-4 lg:sticky lg:top-8 self-start">
        <div className="panel p-5">
          <div className="text-[15px] font-semibold">Photo</div>
          <div className="mt-3 aspect-[4/5] overflow-hidden rounded-xl bg-cream">
            {image ? <Photo src={image} alt="Product photo preview" w={600} className="size-full" /> : <div className="grid size-full place-items-center px-6 text-center text-[14px] text-stone">A clear, well-lit photo sells surplus faster.</div>}
          </div>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" id="photo" onChange={e => e.target.files?.[0] && onFile(e.target.files[0])} />
          <div className="mt-3 flex gap-2">
            <label htmlFor="photo" className="btn-light btn-sm cursor-pointer">{uploading ? <><Spinner /> Uploading…</> : image ? "Replace photo" : "Upload photo"}</label>
            {image && <button type="button" className="btn-ghost btn-sm" onClick={() => setImage("")}>Remove</button>}
          </div>
          {uploadErr && <p className="field-error">{uploadErr}</p>}
          <details className="mt-3 text-[13px]">
            <summary className="cursor-pointer text-stone">Or paste an image link</summary>
            <label className="sr-only" htmlFor="imgurl">Image link</label>
            <input id="imgurl" className="input mt-2 h-9 text-[13px]" placeholder="https://…" value={image.startsWith("/api/") ? "" : image} onChange={e => setImage(e.target.value.trim())} />
          </details>
        </div>
        <SubmitButton pending={pending} className="btn-dark w-full" pendingLabel="Saving…" disabled={uploading}>{initial.id ? "Save changes" : "Publish listing"}</SubmitButton>
        <Link href="/dashboard/products" className="btn-ghost w-full">Cancel</Link>
      </div>
    </form>
  );
}

async function resizeImage(file: File, max: number): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.82);
}

export function SavedToast({ name }: { name?: string }) {
  const toast = useToast();
  const router = useRouter();
  const shown = useRef(false);
  useEffect(() => {
    if (name && !shown.current) { shown.current = true; toast({ message: `“${name}” saved`, tone: "success" }); router.replace("/dashboard/products", { scroll: false }); }
  }, [name, toast, router]);
  return null;
}

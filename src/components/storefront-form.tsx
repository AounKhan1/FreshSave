"use client";

import { useEffect, useState } from "react";
import { saveStorefront, uploadImage } from "@/app/actions/bakery";
import { useToast } from "./providers";
import { Photo, Spinner, SubmitButton , useFormAction } from "./ui";

type S = { tagline: string; description: string; address: string; area: string; phone: string; pickupStart: string; pickupEnd: string; coverImage: string };

export function StorefrontForm({ initial }: { initial: S }) {
  const [state, onSubmit, pending] = useFormAction(saveStorefront);
  const toast = useToast();
  const [cover, setCover] = useState(initial.coverImage);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const f = (state?.fields ?? initial) as S;
  useEffect(() => { if (state?.ok) toast({ message: state.message ?? "Saved", tone: "success" }); }, [state, toast]);

  const onFile = async (file: File) => {
    setErr(null); setUploading(true);
    try {
      const bmp = await createImageBitmap(file);
      const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
      const c = document.createElement("canvas");
      c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
      c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
      const r = await uploadImage(c.toDataURL("image/jpeg", 0.8));
      if (r.error) setErr(r.error); else setCover(r.url!);
    } catch { setErr("That photo couldn’t be read. Try another file."); }
    setUploading(false);
  };

  return (
    <form onSubmit={onSubmit} className="grid gap-6 lg:grid-cols-[1fr_360px]" noValidate>
      <div className="panel space-y-5 p-6">
        {state?.error && <div role="alert" className="rounded-xl border border-danger/40 bg-danger/5 px-4 py-3 text-[15px] text-danger">{state.error}</div>}
        <input type="hidden" name="coverImage" value={cover} />
        <div>
          <label className="field-label" htmlFor="tagline">Tagline</label>
          <input id="tagline" name="tagline" maxLength={90} className="input" defaultValue={f.tagline} placeholder="e.g. Artisan breads, slow-fermented" />
        </div>
        <div>
          <label className="field-label" htmlFor="description">About</label>
          <textarea id="description" name="description" maxLength={600} className="input" defaultValue={f.description} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="field-label" htmlFor="area">Area</label><input id="area" name="area" className="input" defaultValue={f.area} /></div>
          <div><label className="field-label" htmlFor="phone">Phone</label><input id="phone" name="phone" className="input" defaultValue={f.phone} /></div>
        </div>
        <div><label className="field-label" htmlFor="address">Pickup address</label><input id="address" name="address" className="input" defaultValue={f.address} /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="field-label" htmlFor="pickupStart">Pickup opens</label><input id="pickupStart" name="pickupStart" type="time" className="input" defaultValue={f.pickupStart} /></div>
          <div><label className="field-label" htmlFor="pickupEnd">Pickup closes</label><input id="pickupEnd" name="pickupEnd" type="time" className="input" defaultValue={f.pickupEnd} /></div>
        </div>
        <SubmitButton pending={pending} pendingLabel="Saving…">Save storefront</SubmitButton>
      </div>
      <div className="panel self-start p-5">
        <div className="text-[15px] font-semibold">Cover photo</div>
        <div className="mt-3 aspect-[16/10] overflow-hidden rounded-xl bg-cream">
          {cover ? <Photo src={cover} alt="Cover preview" w={800} className="size-full" /> : <div className="grid size-full place-items-center text-[14px] text-stone">Your counter or shopfront</div>}
        </div>
        <input type="file" id="cover" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={e => e.target.files?.[0] && onFile(e.target.files[0])} />
        <label htmlFor="cover" className="btn-light btn-sm mt-3 cursor-pointer">{uploading ? <><Spinner /> Uploading…</> : "Upload cover"}</label>
        {err && <p className="field-error">{err}</p>}
        <p className="mt-2 text-[13px] text-stone">Remember to save after changing the photo.</p>
      </div>
    </form>
  );
}

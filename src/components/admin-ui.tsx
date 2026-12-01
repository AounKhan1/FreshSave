"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { adminCancelOrder, adminSetProductStatus, reviewBakery, saveCategory, saveSettings, setCategoryActive, setFeatured, setUserStatus } from "@/app/actions/admin";
import { useConfirm, useToast } from "./providers";
import { Spinner, SubmitButton , useFormAction } from "./ui";
import type { Campaign, ListingRules } from "@/lib/queries";

type Res = { error?: string };

function useRun() {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<Res>, ok: string) => start(async () => {
    const r = await fn();
    toast(r.error ? { message: r.error, tone: "error" } : { message: ok, tone: "success" });
    router.refresh();
  });
  return { pending, run };
}

export function BakeryReview({ id, name, status, featured }: { id: number; name: string; status: string; featured: boolean }) {
  const { pending, run } = useRun();
  const confirm = useConfirm();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");

  if (rejecting) {
    return (
      <div className="flex w-full flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor={`r-${id}`}>Reason</label>
        <input id={`r-${id}`} className="input h-9 flex-1 min-w-48" placeholder={status === "approved" ? "Reason for suspension" : "Reason shown to the bakery"} value={reason} onChange={e => setReason(e.target.value)} />
        <button className="btn-danger btn-sm" disabled={pending || reason.trim().length < 4} onClick={() => run(() => reviewBakery(id, status === "approved" ? "suspended" : "rejected", reason), status === "approved" ? `${name} suspended` : `${name} rejected`)}>
          {pending && <Spinner />}{status === "approved" ? "Suspend" : "Reject"}
        </button>
        <button className="btn-ghost btn-sm" onClick={() => setRejecting(false)}>Back</button>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap gap-2">
      {status !== "approved" && (
        <button className="btn-dark btn-sm" disabled={pending} onClick={async () => {
          if (await confirm({ title: `Approve ${name}?`, body: "They can list products immediately and appear on the marketplace.", confirmLabel: "Approve bakery" }))
            run(() => reviewBakery(id, "approved"), `${name} approved`);
        }}>{pending && <Spinner />}{status === "pending" ? "Approve" : "Reinstate"}</button>
      )}
      {status === "pending" && <button className="btn-light btn-sm" onClick={() => setRejecting(true)}>Reject</button>}
      {status === "approved" && (
        <>
          <button className="btn-light btn-sm" disabled={pending} onClick={() => run(() => setFeatured(id, !featured), featured ? `${name} removed from featured` : `${name} is now featured`)}>
            {featured ? "Unfeature" : "Feature on homepage"}
          </button>
          <button className="btn-ghost btn-sm text-danger" onClick={() => setRejecting(true)}>Suspend</button>
        </>
      )}
    </div>
  );
}

export function UserStatusButton({ id, name, status }: { id: number; name: string; status: "active" | "suspended" }) {
  const { pending, run } = useRun();
  const confirm = useConfirm();
  return status === "active" ? (
    <button className="btn-ghost btn-sm text-danger" disabled={pending} onClick={async () => {
      if (await confirm({ title: `Suspend ${name}?`, body: "They’re signed out everywhere and can’t place orders until reactivated.", confirmLabel: "Suspend account", tone: "danger" }))
        run(() => setUserStatus(id, "suspended"), `${name} suspended`);
    }}>Suspend</button>
  ) : (
    <button className="btn-light btn-sm" disabled={pending} onClick={() => run(() => setUserStatus(id, "active"), `${name} reactivated`)}>Reactivate</button>
  );
}

export function ListingToggle({ id, name, status }: { id: number; name: string; status: string }) {
  const { pending, run } = useRun();
  return status === "active"
    ? <button className="btn-ghost btn-sm" disabled={pending} onClick={() => run(() => adminSetProductStatus(id, "hidden"), `${name} taken down`)}>Take down</button>
    : <button className="btn-light btn-sm" disabled={pending} onClick={() => run(() => adminSetProductStatus(id, "active"), `${name} restored`)}>Restore</button>;
}

export function AdminCancel({ id, code }: { id: number; code: string }) {
  const { pending, run } = useRun();
  const confirm = useConfirm();
  return (
    <button className="btn-ghost btn-sm text-danger" disabled={pending} onClick={async () => {
      if (await confirm({ title: `Cancel ${code}?`, body: "Stock is returned to the bakery and online payments are refunded (simulated).", confirmLabel: "Cancel order", tone: "danger" }))
        run(() => adminCancelOrder(id, "Cancelled by FreshSave support"), `${code} cancelled`);
    }}>Cancel</button>
  );
}

export function CategoryRow({ id, name, active, count }: { id: number; name: string; active: boolean; count: number }) {
  const { pending, run } = useRun();
  const [state, onSubmit, saving] = useFormAction(saveCategory);
  const toast = useToast();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    if (state?.ok) { toast({ message: state.message!, tone: "success" }); setEditing(false); router.refresh(); }
    if (state?.error) toast({ message: state.error, tone: "error" });
  }, [state, toast, router]);
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      {editing ? (
        <form onSubmit={onSubmit} className="flex flex-1 gap-2">
          <input type="hidden" name="id" value={id} />
          <label className="sr-only" htmlFor={`cat-${id}`}>Category name</label>
          <input id={`cat-${id}`} name="name" defaultValue={name} className="input h-9 max-w-xs" autoFocus />
          <SubmitButton pending={saving} className="btn-dark btn-sm">Save</SubmitButton>
          <button type="button" className="btn-ghost btn-sm" onClick={() => setEditing(false)}>Cancel</button>
        </form>
      ) : (
        <div>
          <span className={`font-semibold ${active ? "" : "text-stone line-through"}`}>{name}</span>
          <span className="ml-3 text-[13px] text-stone num">{count} live listings</span>
        </div>
      )}
      {!editing && (
        <div className="flex gap-1">
          <button className="btn-ghost btn-sm" onClick={() => setEditing(true)}>Rename</button>
          <button className="btn-ghost btn-sm" disabled={pending} onClick={() => run(() => setCategoryActive(id, !active), active ? `${name} hidden` : `${name} shown`)}>
            {active ? "Hide" : "Show"}
          </button>
        </div>
      )}
    </li>
  );
}

export function NewCategory() {
  const [state, onSubmit, pending] = useFormAction(saveCategory);
  const toast = useToast();
  const router = useRouter();
  const [key, setKey] = useState(0);
  useEffect(() => { if (state?.ok) { toast({ message: state.message!, tone: "success" }); setKey(k => k + 1); router.refresh(); } }, [state, toast, router]);
  return (
    <form key={key} onSubmit={onSubmit} className="flex flex-wrap items-start gap-2">
      <div className="flex-1 min-w-52">
        <label className="sr-only" htmlFor="new-cat">New category name</label>
        <input id="new-cat" name="name" className="input" placeholder="New category, e.g. Desi Sweets" aria-invalid={!!state?.error} />
        {state?.error && <p className="field-error">{state.error}</p>}
      </div>
      <SubmitButton pending={pending} pendingLabel="Adding…">Add category</SubmitButton>
    </form>
  );
}

export function SettingsForm({ campaign, rules }: { campaign: Campaign; rules: ListingRules }) {
  const [state, onSubmit, pending] = useFormAction(saveSettings);
  const toast = useToast();
  const router = useRouter();
  useEffect(() => { if (state?.ok) { toast({ message: state.message!, tone: "success" }); router.refresh(); } }, [state, toast, router]);
  return (
    <form onSubmit={onSubmit} className="space-y-6" noValidate>
      {state?.error && <div role="alert" className="rounded-xl border border-danger/40 bg-danger/5 px-4 py-3 text-[15px] text-danger">{state.error}</div>}
      <section className="panel space-y-5 p-6">
        <div>
          <h2 className="display text-2xl">Platform-wide offer</h2>
          <p className="text-[14px] text-stone">An extra discount FreshSave funds at checkout, on top of bakery prices. Shown on the homepage and cart.</p>
        </div>
        <label className="flex items-center gap-3">
          <input type="checkbox" name="enabled" defaultChecked={campaign.enabled} className="size-5 accent-ink" />
          <span className="font-semibold">Offer is running</span>
        </label>
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label className="field-label" htmlFor="percent">Extra discount (%)</label><input id="percent" name="percent" type="number" min={1} max={50} defaultValue={campaign.percent} className="input num" /></div>
          <div><label className="field-label" htmlFor="minOrder">Minimum order (Rs)</label><input id="minOrder" name="minOrder" type="number" min={0} defaultValue={campaign.minOrder} className="input num" /></div>
        </div>
        <div><label className="field-label" htmlFor="label">Label customers see</label><input id="label" name="label" maxLength={80} defaultValue={campaign.label} className="input" /></div>
      </section>
      <section className="panel space-y-5 p-6">
        <div>
          <h2 className="display text-2xl">Listing rules</h2>
          <p className="text-[14px] text-stone">Applied whenever a bakery creates or edits a product.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="field-label" htmlFor="minDiscount">Minimum discount (%)</label><input id="minDiscount" name="minDiscount" type="number" min={0} max={90} defaultValue={rules.minDiscount} className="input num" /></div>
          <div><label className="field-label" htmlFor="maxHoursAhead">Latest expiry allowed (hours ahead)</label><input id="maxHoursAhead" name="maxHoursAhead" type="number" min={6} max={168} defaultValue={rules.maxHoursAhead} className="input num" /></div>
        </div>
      </section>
      <SubmitButton pending={pending} pendingLabel="Saving…">Save settings</SubmitButton>
    </form>
  );
}

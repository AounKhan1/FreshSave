"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { login, registerBakery, registerCustomer, type FormState } from "@/app/actions/auth";
import { SubmitButton , useFormAction } from "./ui";

const CITIES = ["Lahore", "Karachi", "Islamabad", "Rawalpindi", "Faisalabad", "Multan", "Peshawar"];

function ErrorBox({ state }: { state: FormState }) {
  if (!state?.error) return null;
  return <div role="alert" className="rounded-xl border border-danger/40 bg-danger/5 px-4 py-3 text-[15px] text-danger">{state.error}</div>;
}

export function LoginForm({ portal, next, demo }: { portal: "customer" | "admin"; next?: string; demo: { label: string; email: string; password: string }[] }) {
  const [state, onSubmit, pending] = useFormAction(login);
  const formRef = useRef<HTMLFormElement>(null);
  const fill = (email: string, password: string) => {
    const f = formRef.current;
    if (!f) return;
    (f.elements.namedItem("email") as HTMLInputElement).value = email;
    (f.elements.namedItem("password") as HTMLInputElement).value = password;
  };
  return (
    <>
      <form ref={formRef} onSubmit={onSubmit} className="space-y-4" noValidate>
        <ErrorBox state={state} />
        <input type="hidden" name="portal" value={portal} />
        {next && <input type="hidden" name="next" value={next} />}
        <div>
          <label className="field-label" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" required className="input" defaultValue={state?.fields?.email} aria-invalid={!!state?.error} />
        </div>
        <div>
          <label className="field-label" htmlFor="password">Password</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required className="input" aria-invalid={!!state?.error} />
        </div>
        <SubmitButton pending={pending} className="btn-dark w-full" pendingLabel="Signing in…">Sign in</SubmitButton>
      </form>
      {demo.length > 0 && (
        <div className="mt-8 rounded-2xl bg-cream p-4">
          <p className="text-[14px] font-semibold">Demo accounts</p>
          <p className="text-[13px] text-stone">Tap one to fill the form, then sign in.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {demo.map(d => (
              <button key={d.email} type="button" onClick={() => fill(d.email, d.password)} className="chip bg-paper">{d.label}</button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

export function CustomerRegisterForm({ next }: { next?: string }) {
  const [state, onSubmit, pending] = useFormAction(registerCustomer);
  const f = state?.fields ?? {};
  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <ErrorBox state={state} />
      {next && <input type="hidden" name="next" value={next} />}
      <div>
        <label className="field-label" htmlFor="name">Full name</label>
        <input id="name" name="name" autoComplete="name" required className="input" defaultValue={f.name} />
      </div>
      <div>
        <label className="field-label" htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required className="input" defaultValue={f.email} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="field-label" htmlFor="phone">Mobile number</label>
          <input id="phone" name="phone" inputMode="tel" autoComplete="tel" placeholder="0300-1234567" required className="input" defaultValue={f.phone} />
        </div>
        <div>
          <label className="field-label" htmlFor="city">City</label>
          <CitySelect initial={f.city} />
        </div>
      </div>
      <div>
        <label className="field-label" htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required className="input" />
        <p className="mt-1 text-[13px] text-stone">At least 8 characters.</p>
      </div>
      <SubmitButton pending={pending} className="btn-dark w-full" pendingLabel="Creating account…">Create account</SubmitButton>
      <p className="text-center text-[14px] text-stone">Already have an account? <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-ink underline underline-offset-4">Sign in</Link></p>
    </form>
  );
}

export function BakeryRegisterForm() {
  const [state, onSubmit, pending] = useFormAction(registerBakery);
  const f = state?.fields ?? {};
  return (
    <form onSubmit={onSubmit} className="space-y-8" noValidate>
      <ErrorBox state={state} />
      <fieldset className="space-y-4">
        <legend className="display text-2xl">Your account</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="field-label" htmlFor="owner">Owner or manager name</label>
            <input id="owner" name="owner" required className="input" defaultValue={f.owner} autoComplete="name" />
          </div>
          <div>
            <label className="field-label" htmlFor="email">Work email</label>
            <input id="email" name="email" type="email" required className="input" defaultValue={f.email} autoComplete="email" />
          </div>
        </div>
        <div>
          <label className="field-label" htmlFor="password">Password</label>
          <input id="password" name="password" type="password" minLength={8} required className="input" autoComplete="new-password" />
          <p className="mt-1 text-[13px] text-stone">At least 8 characters.</p>
        </div>
      </fieldset>
      <fieldset className="space-y-4">
        <legend className="display text-2xl">Your bakery</legend>
        <div>
          <label className="field-label" htmlFor="bakeryName">Bakery name</label>
          <input id="bakeryName" name="bakeryName" required className="input" defaultValue={f.bakeryName} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="field-label" htmlFor="city">City</label>
            <CitySelect initial={f.city} />
          </div>
          <div>
            <label className="field-label" htmlFor="area">Area</label>
            <input id="area" name="area" placeholder="e.g. Gulberg III" required className="input" defaultValue={f.area} />
          </div>
        </div>
        <div>
          <label className="field-label" htmlFor="address">Pickup address</label>
          <input id="address" name="address" required className="input" defaultValue={f.address} autoComplete="street-address" />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="field-label" htmlFor="phone">Phone</label>
            <input id="phone" name="phone" inputMode="tel" placeholder="042-35761000" required className="input" defaultValue={f.phone} />
          </div>
          <div>
            <label className="field-label" htmlFor="pickupStart">Pickup opens</label>
            <input id="pickupStart" name="pickupStart" type="time" required className="input" defaultValue={f.pickupStart || "17:00"} />
          </div>
          <div>
            <label className="field-label" htmlFor="pickupEnd">Pickup closes</label>
            <input id="pickupEnd" name="pickupEnd" type="time" required className="input" defaultValue={f.pickupEnd || "23:00"} />
          </div>
        </div>
        <div>
          <label className="field-label" htmlFor="description">About your bakery <span className="font-normal text-stone">(optional)</span></label>
          <textarea id="description" name="description" maxLength={500} className="input" defaultValue={f.description} />
        </div>
      </fieldset>
      <SubmitButton pending={pending} className="btn-dark w-full" pendingLabel="Submitting…">Submit for approval</SubmitButton>
      <p className="text-center text-[13px] text-stone">FreshSave reviews new bakeries, usually within one working day. You can complete your storefront profile while you wait.</p>
    </form>
  );
}

/** Controlled so React's post-action form reset doesn't clear the choice. */
function CitySelect({ initial }: { initial?: string }) {
  const [v, setV] = useState(initial ?? "");
  useEffect(() => { if (initial) setV(initial); }, [initial]);
  return (
    <select id="city" name="city" required className="input" value={v} onChange={e => setV(e.target.value)}>
      <option value="" disabled>Choose city</option>
      {CITIES.map(c => <option key={c}>{c}</option>)}
    </select>
  );
}

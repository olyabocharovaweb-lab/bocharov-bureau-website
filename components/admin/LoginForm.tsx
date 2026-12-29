"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ds/Button";
import { Field, Input } from "./fields";

const post = (path: string, body: object) =>
  fetch(`/api/auth/${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

/** Step 1: e-mail → a code is sent. Step 2: the code → a session. */
export function LoginForm() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async (request: () => Promise<Response>, done: () => void, wrong: string) => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await request();
      if (res.ok) return done();
      setError(res.status === 429 ? "Too many attempts. Wait a few minutes and try again." : res.status >= 500 ? "Something went wrong. Try again." : wrong);
    } catch {
      setError("No connection. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const send = () =>
    run(() => post("email-otp/send-verification-otp", { email, type: "sign-in" }), () => setSent(true), "Enter a valid e-mail address.");

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!sent) return void send();
    const otp = String(new FormData(e.currentTarget).get("code") ?? "").replace(/\D/g, "");
    void run(
      () => post("sign-in/email-otp", { email, otp }),
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full load drops the client cache
      () => window.location.assign("/admin"),
      "The code is wrong or has expired.",
    );
  };

  return (
    <form onSubmit={onSubmit} className="flex w-full flex-col items-start gap-24">
      {sent ? (
        <Field label="Code from the e-mail" hint={`If ${email} has access, an 8-digit code is on its way. It works for 10 minutes.`}>
          <Input key="code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={12} required autoFocus />
        </Field>
      ) : (
        <Field label="E-mail">
          <Input key="email" type="email" name="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value.trim())} required />
        </Field>
      )}
      <div className="flex flex-wrap items-center gap-12">
        <Button type="submit" label={busy ? "One moment…" : sent ? "Sign in" : "Send the code"} disabled={busy} />
        {sent && <Button variant="Secondary" label="Start over" onClick={() => { setSent(false); setError(""); }} />}
      </div>
      <p role="alert" className="text-text-primary body-s">{error}</p>
    </form>
  );
}

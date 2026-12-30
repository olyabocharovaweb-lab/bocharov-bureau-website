"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AdminButton, Field, Input } from "./fields";

const post = (path: string, body: object) =>
  fetch(`/api/auth/${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

/** Step 1: e-mail → a code is sent. Step 2: the code → a session. */
export function LoginForm() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  /** Seconds until another code can be asked for */
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (!wait) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const run = async (request: () => Promise<Response>, done: () => void, wrong: string) => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await request();
      if (res.ok) return done();
      if (res.status === 429) setError("Too many attempts. Wait a few minutes and try again.");
      // 403 = the request was refused, whatever was typed
      else if (res.status >= 500 || res.status === 403) setError("Sign-in doesn't work right now. Reload the page and try again.");
      else setError(wrong);
    } catch {
      setError("No connection. Try again.");
    }
    setBusy(false);
  };

  const send = () =>
    run(
      () => post("email-otp/send-verification-otp", { email, type: "sign-in" }),
      () => {
        setSent(true);
        setCode("");
        setWait(30);
        setBusy(false);
      },
      "Enter a valid e-mail address.",
    );
  const signIn = (otp: string) =>
    run(
      () => post("sign-in/email-otp", { email, otp }),
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full load drops the client cache
      () => window.location.assign("/admin"),
      "The code is wrong or has expired. Check it or send a new one.",
    );

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void (sent ? signIn(code) : send());
  };

  return (
    <form onSubmit={onSubmit} className="flex w-full flex-col items-stretch gap-24">
      <div className="flex flex-col gap-8">
        <h1 className="heading-h4">{sent ? "Check your e-mail" : "Sign in"}</h1>
        <p className="wrap-anywhere text-adm-muted body-xs">
          {sent ? `If ${email} has access, an 8-digit code is on its way. It works for 10 minutes.` : "Enter your e-mail and we'll send you a code. No password needed."}
        </p>
      </div>
      {sent ? (
        <Field label="Code" error={error}>
          <Input
            key="code"
            big
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            required
            autoFocus
            value={code}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, "").slice(0, 8);
              setCode(digits);
              if (digits.length === 8 && code.length < 8) void signIn(digits);
            }}
            className="tabular-nums"
          />
        </Field>
      ) : (
        <Field label="E-mail" error={error}>
          <Input key="email" type="email" name="email" autoComplete="email" autoFocus value={email} onChange={(e) => setEmail(e.target.value.trim())} required />
        </Field>
      )}
      <AdminButton type="submit" look="primary" busy={busy} disabled={sent && code.length < 8}>
        {sent ? "Sign in" : "Send the code"}
      </AdminButton>
      {sent && (
        <div className="flex flex-wrap justify-between gap-8">
          <AdminButton look="quiet" onClick={() => { setSent(false); setError(""); }} className="-ml-14">Change e-mail</AdminButton>
          <AdminButton look="quiet" disabled={busy || wait > 0} onClick={() => void send()} className="-mr-14">{wait ? `Send again in ${wait} s` : "Send again"}</AdminButton>
        </div>
      )}
    </form>
  );
}

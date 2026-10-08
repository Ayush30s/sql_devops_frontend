"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

/** Register and sign in share everything except one field and the endpoint. */
export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const form = new FormData(e.currentTarget);
    const payload = mode === "register" ? { name: form.get("name"), email: form.get("email"), password: form.get("password") } : { email: form.get("email"), password: form.get("password") };
    try {
      const res = await fetch(`/api/auth/${mode}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "That didn't work.");
      router.push("/");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-sm px-5 py-16">
      <h1 className="text-2xl font-semibold tracking-tight">{mode === "register" ? "Create your account" : "Welcome back"}</h1>
      <p className="mt-2 text-sm text-ink-soft">
        {mode === "register" ? "Your progress, XP and labs are saved as you go." : "Pick up where you left off."}
      </p>

      <form onSubmit={submit} className="mt-7 space-y-4">
        {mode === "register" && (
          <Field label="Name" name="name" type="text" autoComplete="name" required />
        )}
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete={mode === "register" ? "new-password" : "current-password"}
          required
          hint={mode === "register" ? "At least 8 characters." : undefined}
        />

        {error && (
          <p role="alert" className="rounded-md bg-bad-soft px-3 py-2 text-sm text-bad">
            {error}
          </p>
        )}

        <button type="submit" disabled={busy} className="w-full rounded-md bg-accent px-4 py-2 font-medium text-white hover:opacity-90 disabled:opacity-60">
          {busy ? "One moment…" : mode === "register" ? "Create account" : "Sign in"}
        </button>
      </form>

      <p className="mt-6 text-sm text-ink-soft">
        {mode === "register" ? (
          <>
            Already have an account?{" "}
            <Link href="/login" className="text-accent underline">
              Sign in
            </Link>
          </>
        ) : (
          <>
            New here?{" "}
            <Link href="/register" className="text-accent underline">
              Create an account
            </Link>
          </>
        )}
      </p>
    </div>
  );
}

function Field({ label, name, type, autoComplete, required, hint }: { label: string; name: string; type: string; autoComplete?: string; required?: boolean; hint?: string }) {
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-medium">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        autoComplete={autoComplete}
        required={required}
        aria-describedby={hint ? `${name}-hint` : undefined}
        className="mt-1 w-full rounded-md border bg-surface px-3 py-2"
      />
      {hint && (
        <p id={`${name}-hint`} className="mt-1 text-xs text-ink-faint">
          {hint}
        </p>
      )}
    </div>
  );
}

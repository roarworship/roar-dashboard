"use client";
import { useActionState } from "react";
import { signIn } from "./actions";

export default function SignInForm() {
  const [err, action, pending] = useActionState(signIn, null);
  return (
    <form action={action}>
      <label className="fld">Email<input name="email" type="email" autoComplete="email" required /></label>
      <label className="fld">Password<input name="password" type="password" autoComplete="current-password" required /></label>
      {err && <p className="err">{err}</p>}
      <button className="btn b-sa" disabled={pending}>{pending ? "Signing In…" : "Sign In"}</button>
    </form>
  );
}

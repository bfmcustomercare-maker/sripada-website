"use client";

import Link from "next/link";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, type User } from "firebase/auth";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { auth } from "../../lib/firebase";

const adminEmail = (process.env.NEXT_PUBLIC_ADMIN_EMAIL?.trim() || "saibalajimalisetty@gmail.com").toLowerCase();

export default function AdminAuthGate({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => onAuthStateChanged(auth, (currentUser) => {
    if (currentUser && adminEmail && currentUser.email?.toLowerCase() !== adminEmail) {
      setError("This account does not have admin access.");
      void signOut(auth);
      setUser(null);
    } else {
      setUser(currentUser);
    }
    setChecking(false);
  }, () => {
    setUser(null);
    setChecking(false);
  }), []);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!adminEmail) {
      setError("Admin sign-in is not configured. Set NEXT_PUBLIC_ADMIN_EMAIL in the deployment environment and redeploy.");
      return;
    }
    setBusy(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (cause) {
      const code = cause && typeof cause === "object" && "code" in cause ? String(cause.code) : "";
      setError(code.includes("invalid-credential") || code.includes("user-not-found") || code.includes("wrong-password")
        ? "Email or password is incorrect."
        : "Could not sign in. Check that Email/Password sign-in is enabled in Firebase Authentication.");
    } finally {
      setBusy(false);
    }
  }

  if (checking) return <main className="admin-auth-page"><p>Checking admin access…</p></main>;

  if (!user) return <main className="admin-auth-page">
    <form className="admin-auth-card" onSubmit={login}>
      <Link className="admin-auth-brand" href="/">Sripada</Link>
      <p className="admin-auth-eyebrow">ADMIN ACCESS</p>
      <h1>Sign in</h1>
      <p className="admin-auth-intro">Use your admin account to manage Sripada content.</p>
      <label>Email<input type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
      <label>Password<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
      {error && <p className="admin-auth-error" role="alert">{error}</p>}
      <button type="submit" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      <small>Admin accounts are created in Firebase Authentication. Sign-up is disabled here.</small>
    </form>
  </main>;

  return <>
    <div className="admin-session-bar"><span>Signed in as {user.email}</span><button type="button" onClick={() => void signOut(auth)}>Sign out</button></div>
    {children}
  </>;
}

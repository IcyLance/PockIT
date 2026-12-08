import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { supabase } from "../lib/supabaseClient";
import { useSession } from "../hooks/useSession";
import "../Login.css";
import { useBudgetStore } from "../ts/store";
import SiteHeader from "../components/SiteHeader";

export default function Login() {
  const { session, loading } = useSession();
  const navigate = useNavigate();
  const [message, setMessage] = useState("");
  const [isSigningIn, setIsSigningIn] = useState(false);
  const loadUserData = useBudgetStore((state) => state.loadUserData);

  // Once a session exists (fresh login or already signed in), leave this page
  useEffect(() => {
    if (session){
      loadUserData()
      navigate("/dashboard", { replace: true });
    }
  }, [session, navigate]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (!supabase) {
      setMessage("Supabase is missing its project URL or publishable key.");
      return;
    }

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");

    setIsSigningIn(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setMessage(error.message);
    setIsSigningIn(false);
    // On success there's nothing else to do: useSession picks up the new
    // session and the effect above redirects.
  }

  if (loading) return null; // avoid flashing the form for already-signed-in users

  return (
    <div className="login-layout">
      <SiteHeader />
      <main className="login-page">
        <section className="login-card" aria-labelledby="login-title">
          <p className="pockit-logo">PockIt</p>
          <h1 id="login-title" className="login-brand">Welcome back</h1>
          <p className="login-intro">Log in to manage your budget.</p>

          <form className="login-form" onSubmit={handleSubmit}>
            <label htmlFor="login-email">Email</label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              required
            />

            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />

            <button type="submit" disabled={isSigningIn}>
              {isSigningIn ? "Logging in…" : "Log in"}
            </button>

            {message && (
              <p className="login-message" role="alert">
                {message}
              </p>
            )}
          </form>
        </section>
        <p style={{color: "var(--text-color)"}}> New here? <Link to="/register" style={{color: "var(--text-color)"}}>Create an account</Link> </p>
      </main>
    </div>
  );
}
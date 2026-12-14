import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { supabase } from "../lib/supabaseClient";
import { useSession } from "../hooks/useSession";
import SiteHeader from "../components/SiteHeader";
import ConfirmationDialog from "../components/ConfirmationDialog";
import "@styles/Login.css";

export default function RegisterPage() {
  const { session, loading } = useSession();
  const navigate = useNavigate();
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showEmailPopup, setShowEmailPopup] = useState(false);

  // If signup creates a session (email confirmation off), leave this page
  useEffect(() => {
    if (session) navigate("/", { replace: true });
  }, [session, navigate]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (!supabase) {
      setMessage("Supabase is missing its project URL or publishable key.");
      return;
    }

    const form = new FormData(event.currentTarget);
    const username = String(form.get("username") ?? "").trim();
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const confirm = String(form.get("confirm") ?? "");

    if (!username) {
      setMessage("Please enter a username.");
      return;
    }

    if (password !== confirm) {
      setMessage("Passwords don't match.");
      return;
    }

    setIsSubmitting(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { username } },
      });

      if (error) {
        setMessage(error.message);
      } else if (!data.session) {
        // email confirmation is on: no session until they click the link
        setShowEmailPopup(true);
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to create account.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (loading) return null;

  return (
    <div className="login-layout">
      <SiteHeader />
      <main className="login-page">
      <section className="login-card" aria-labelledby="register-title">
        <p className="pockit-logo">PockIt</p>
        <h1 id="register-title">Create your account</h1>
        <p className="login-intro">Sign up to start managing your budget.</p>

        <form className="login-form" onSubmit={handleSubmit}>
          <label htmlFor="register-username">Username</label>
          <input id="register-username" name="username" type="text" autoComplete="username" placeholder="Choose a username" required />

          <label htmlFor="register-email">Email</label>
          <input id="register-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />

          <label htmlFor="register-password">Password</label>
          <input id="register-password" name="password" type="password" autoComplete="new-password" minLength={8} required />

          <label htmlFor="register-confirm">Confirm password</label>
          <input id="register-confirm" name="confirm" type="password" autoComplete="new-password" minLength={8} required />

          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Creating account…" : "Create account"}
          </button>

          {message && <p className="login-message" role="alert">{message}</p>}
        </form>
        <p className="login-switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </section>
      </main>

      {showEmailPopup && (
        <ConfirmationDialog
          title="Check your email"
          description="Please confirm your account using the link in your email, then sign in."
          confirmLabel="OK"
          showCancel={false}
          onConfirm={() => navigate("/login")}
          onCancel={() => navigate("/login")}
        />
      )} 

    </div>
  );
}
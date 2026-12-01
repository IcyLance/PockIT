import { useState } from "react";
import type { FormEvent } from "react";
import { supabase } from "../lib/supabaseClient";

type DatabaseAuthProps = {
  signedIn: boolean;
};

function DatabaseAuth({ signedIn }: DatabaseAuthProps) {
  const [authMessage, setAuthMessage] = useState("");
  const [authBusy, setAuthBusy] = useState(false);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) {
      setAuthMessage("Set the Supabase environment variables and restart Vite.");
      return;
    }

    const form = event.currentTarget;
    const fields = new FormData(form);
    const email = String(fields.get("email") ?? "");
    const password = String(fields.get("password") ?? "");
    form.reset();
    setAuthBusy(true);
    setAuthMessage("");
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setAuthMessage(error ? `Sign-in failed: ${error.message}` : "Signed in.");
    } catch (error) {
      setAuthMessage(`Sign-in failed: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setAuthBusy(false);
    }
  }

  async function signOut() {
    if (!supabase) return;
    setAuthBusy(true);
    try {
      const { error } = await supabase.auth.signOut();
      setAuthMessage(error ? `Sign-out failed: ${error.message}` : "Signed out.");
    } catch (error) {
      setAuthMessage(`Sign-out failed: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setAuthBusy(false);
    }
  }

  return (
    <>
      {signedIn ? (
        <button type="button" onClick={signOut} disabled={authBusy}>Sign out</button>
      ) : (
        <form onSubmit={signIn}>
          <label>
            Email
            <input name="email" type="email" autoComplete="email" required />
          </label>
          <label>
            Password
            <input name="password" type="password" autoComplete="current-password" required />
          </label>
          <button type="submit" disabled={authBusy}>Sign in</button>
        </form>
      )}
      {authMessage && <p role="status">{authMessage}</p>}
    </>
  );
}

export default DatabaseAuth;

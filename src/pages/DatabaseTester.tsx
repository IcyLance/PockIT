import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { supabase } from "../lib/supabaseClient";

type TestResult =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "complete"; response: unknown };

function DatabaseTester() {
  const [result, setResult] = useState<TestResult>({ status: "idle" });
  const [signedIn, setSignedIn] = useState(false);
  const [authMessage, setAuthMessage] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const authVersion = useRef(0);

  useEffect(() => {
    if (!supabase) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        authVersion.current += 1;
        setSignedIn(!!session);
        setResult({ status: "idle" });
      },
    );
    return () => subscription.unsubscribe();
  }, []);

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

  async function testRead() {
    if (!supabase) {
      setResult({
        status: "error",
        message:
          "Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.local, then restart Vite.",
      });
      return;
    }

    setResult({ status: "loading" });
    const requestAuthVersion = authVersion.current;

    try {
      const response = await supabase.from("profiles").select("*").limit(5);
      if (requestAuthVersion !== authVersion.current) return;
      setResult({ status: "complete", response });
    } catch (error) {
      if (requestAuthVersion !== authVersion.current) return;
      setResult({
        status: "error",
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }

  return (
    <section style={{ padding: "1.5rem" }}>
      <h1>Database tester</h1>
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
      <p>Read up to five profiles using the current session.</p>
      <button type="button" onClick={testRead} disabled={result.status === "loading"}>
        {result.status === "loading" ? "Reading..." : "Read profiles"}
      </button>

      {result.status === "error" && <p role="alert">Read failed: {result.message}</p>}
      {result.status === "complete" && (
        <section aria-label="Profile read results">
          <pre style={{ overflowX: "auto" }}>
            {JSON.stringify(result.response, null, 2)}
          </pre>
        </section>
      )}
    </section>
  );
}

export default DatabaseTester;

import { useEffect, useRef, useState } from "react";
import DatabaseAuth from "../components/DatabaseAuth";
import { supabase } from "../lib/supabaseClient";

type TestResult =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "complete"; response: unknown };

function DatabaseTester() {
  const [result, setResult] = useState<TestResult>({ status: "idle" });
  const [signedIn, setSignedIn] = useState(false);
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
      <DatabaseAuth signedIn={signedIn} />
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

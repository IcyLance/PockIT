import { useEffect, useRef, useState } from "react";
import DatabaseAuth from "../components/DatabaseAuth";
import { supabase } from "../lib/supabaseClient";
import { useSession } from "../hooks/useSession";
import { apiFetch } from "../lib/api";
import "@styles/Workspace.css";

type TestResult =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "complete"; response: unknown };

function DatabaseTester() {
  const [result, setResult] = useState<TestResult>({ status: "idle" });
  const { session } = useSession();
  const authVersion = useRef(0);
  const userId = session?.user.id;

  useEffect(() => {
    authVersion.current += 1;
    setResult({ status: "idle" });
  }, [userId]);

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

  async function testWorker() {
    setResult({ status: "loading" });
    try {
      const res = await apiFetch("/api/transactions");
      console.log(userId)
      setResult({ status: "complete", response: { status: res.status, body: await res.json() } });
    } catch (error) {
      setResult({ status: "error", message: error instanceof Error ? error.message : String(error) });
    }
  }

  return (
    <section className="workspace-page">
      <h1 className="workspace-title">Database tester</h1>
      <p className="workspace-description">Read up to five profiles using the current session.</p>
      <div className="workspace-card">
        <DatabaseAuth/>
        <div className="workspace-form-actions database-test-actions">
          <button type="button" className="workspace-button workspace-button-primary" onClick={testRead} disabled={result.status === "loading"}>
            {result.status === "loading" ? "Reading..." : "Read profiles"}
          </button>
          <button type="button" className="workspace-button" onClick={testWorker}>Test worker</button>
        </div>

        {result.status === "error" && <p role="alert">Read failed: {result.message}</p>}
        {result.status === "complete" && (
          <section aria-label="Profile read results">
            <pre className="database-test-results">
              {JSON.stringify(result.response, null, 2)}
            </pre>
          </section>
        )}
      </div>
    </section>
  );
}

export default DatabaseTester;

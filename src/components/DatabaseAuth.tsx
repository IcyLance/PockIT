import { useState } from "react";
import type { FormEvent } from "react";
import { supabase } from "../lib/supabaseClient";
import { useSession } from "../hooks/useSession";
import { useBudgetStore } from "../ts/store";

export default function DatabaseAuth() {
  const { session } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const loadUserData = useBudgetStore((state) => state.loadUserData);

  async function signIn(e: FormEvent) {
    e.preventDefault();
    const { error } = await supabase!.auth.signInWithPassword({ email, password });
    setMessage(error ? error.message : "");
    if (!error){
      setPassword("")
      loadUserData()
    }
  }

  if (session) {
    return <button type="button" className="workspace-button" onClick={() => supabase!.auth.signOut()}>Sign out</button>;
  }

  return (
    <form className="workspace-form" onSubmit={signIn}>
      <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" required />
      <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" required />
      <button type="submit" className="workspace-button workspace-button-primary">Log in</button>
      {message && <p role="alert">{message}</p>}
    </form>
  );
}
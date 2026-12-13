import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../lib/supabaseClient";

export function useSession() {
  const [auth, setAuth] = useState<{
    session: Session | null;
    loading: boolean;
    signedOut: boolean;
  }>({ session: null, loading: true, signedOut: false });

  useEffect(() => {
    let authEventReceived = false;

    // Read the stored session on first load
    supabase.auth.getSession().then(({ data }) => {
      if (!authEventReceived) {
        setAuth({ session: data.session, loading: false, signedOut: false });
      }
    });

    // Stay in sync with sign-in, sign-out, and token refreshes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, newSession) => {
        authEventReceived = true;
        setAuth({ session: newSession, loading: false, signedOut: event === "SIGNED_OUT" });
      },
    );

    return () => {
      authEventReceived = true;
      subscription.unsubscribe();
    };
  }, []);

  return auth;
}
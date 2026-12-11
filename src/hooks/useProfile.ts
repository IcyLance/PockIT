import { useEffect, useState } from "react";
import { apiFetch } from "../lib/supabaseClient";
import { useSession } from "./useSession";

type Profile = {
  name: string | null;
  email: string | null;
  profileError: string | null;
};

function isProfile(value: unknown): value is Profile {
  if (!value || typeof value !== "object") return false;
  if (!("name" in value) || !("email" in value) || !("profileError" in value)) return false;
  return (value.name === null || typeof value.name === "string")
    && (value.email === null || typeof value.email === "string")
    && (value.profileError === null || typeof value.profileError === "string");
}

export function useProfile() {
  const { session, loading: sessionLoading } = useSession();
  const userId = session?.user.id;
  const [result, setResult] = useState<{
    userId: string;
    profile: Profile | null;
    error: string | null;
  } | null>(null);
  const [fullName, setFullName] = useState("");
  const [savedFullName, setSavedFullName] = useState("");

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;

    async function loadProfile(id: string) {
      try {
        const response = await apiFetch("/api/profile", {}, id);
        if (!response.ok) {
          throw new Error(response.status === 401
            ? "Not authenticated."
            : `Unable to load profile (HTTP ${response.status}).`);
        }
        const profile: unknown = await response.json();
        if (!isProfile(profile)) throw new Error("The profile response was invalid.");
        if (cancelled) return;
        const name = profile.name ?? "";
        setFullName(name);
        setSavedFullName(name);
        setResult({ userId: id, profile, error: null });
      } catch (error) {
        if (cancelled) return;
        setFullName("");
        setSavedFullName("");
        setResult({
          userId: id,
          profile: null,
          error: error instanceof Error ? error.message : "Unable to load profile.",
        });
      }
    }

    void loadProfile(userId);
    return () => { cancelled = true; };
  }, [userId]);

  const current = result?.userId === userId ? result : null;
  return {
    fullName,
    setFullName,
    savedFullName,
    setSavedFullName,
    email: current?.profile?.email ?? null,
    loading: sessionLoading || (!!userId && !current),
    error: current?.profile?.profileError ?? current?.error ?? (!userId && !sessionLoading ? "Not logged in." : null),
    authError: current?.error ?? (!userId && !sessionLoading ? "Not logged in." : null),
  };
}

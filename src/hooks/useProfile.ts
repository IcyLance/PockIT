import { useEffect, useState } from "react";
import { apiFetch, supabase } from "../lib/supabaseClient";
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

export async function updateProfileName(userId: string, name: string): Promise<string> {
  const response = await apiFetch("/api/profile", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: name.trim() }),
  }, userId);

  if (!response.ok) {
    throw new Error(response.status === 404
      ? "Your profile was not found."
      : `Unable to update username (HTTP ${response.status}).`);
  }

  const profile: unknown = await response.json();
  if (!profile || typeof profile !== "object"
    || !("user_id" in profile) || profile.user_id !== userId
    || !("name" in profile) || typeof profile.name !== "string" || !profile.name.trim()) {
    throw new Error("The updated profile response was invalid.");
  }
  return profile.name;
}

export async function updateProfileEmail(userId: string, email: string): Promise<string> {
  const { data: { session }, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  if (!session) throw new Error("Please sign in to change your email.");
  if (session.user.id !== userId) throw new Error("The authenticated user changed.");

  const requestedEmail = email.trim();
  const { data, error } = await supabase.auth.updateUser({ email: requestedEmail });
  if (error) throw error;
  if (data.user?.id !== userId) throw new Error("The authenticated user changed.");
  if (!data.user.email || data.user.email.toLowerCase() !== requestedEmail.toLowerCase()) {
    throw new Error("The email change was requested but has not been applied. Check your authentication settings.");
  }
  return data.user.email;
}

export async function deleteAccount(userId: string): Promise<void> {
  const response = await apiFetch("/api/account", { method: "DELETE" }, userId);
  if (response.status !== 204) {
    throw new Error(response.status === 401
      ? "Please sign in again to delete your account."
      : "Unable to delete account. Please try again.");
  }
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
  function setEmail(id: string, email: string) {
    setResult((previous) => {
      if (!previous || previous.userId !== id || !previous.profile) return previous;
      return { ...previous, profile: { ...previous.profile, email } };
    });
  }

  return {
    userId,
    fullName,
    setFullName,
    savedFullName,
    setSavedFullName,
    email: current?.profile?.email ?? null,
    setEmail,
    loading: sessionLoading || (!!userId && !current),
    error: current?.profile?.profileError ?? current?.error ?? (!userId && !sessionLoading ? "Not logged in." : null),
    authError: current?.error ?? (!userId && !sessionLoading ? "Not logged in." : null),
  };
}

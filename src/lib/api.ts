import { supabase } from "./supabaseClient";

export async function apiFetch(path: string, init: RequestInit = {}) {
  const { data: { session } } = await supabase!.auth.getSession();
  if (!session) throw new Error("Not signed in");

  return fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init.headers,
      Authorization: `Bearer ${session.access_token}`,
    },
  });
}
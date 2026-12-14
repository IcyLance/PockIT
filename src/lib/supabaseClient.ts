import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://fzeesekfnobuhjioprhy.supabase.co";
const supabasePublishableKey = "sb_publishable_COH2EpdSHwnTYMicCh5ALg_1YAlbz55";

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error("Missing Supabase environment variables");
}

export const supabase = createClient(supabaseUrl, supabasePublishableKey);

// function to add supabase session token to api request
export async function apiFetch(
  url: string,
  options: RequestInit = {},
  expectedUserId?: string,
) {
  const { data: { session }, error } =
    await supabase.auth.getSession();

  if (error || !session) {
    throw new Error("Not authenticated");
  }
  if (expectedUserId && session.user.id !== expectedUserId) {
    throw new Error("The authenticated user changed");
  }

  return fetch(url, {
    ...options,
    headers: {
      ...options.headers,
      Authorization: `Bearer ${session.access_token}`,
    },
  });
}
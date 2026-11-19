import { createClient } from "@supabase/supabase-js";

interface Env {
  ASSETS: Fetcher;
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api/categories" && request.method === "GET") {
      const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY);
      const { data, error } = await supabase
        .from("categories")
        .select("*");

      if (error) {
        console.error("Supabase error:", error.message);
        return Response.json({ error: "Failed to load categories" }, { status: 500 });
      }
      console.log(env.SUPABASE_URL, env.SUPABASE_ANON_KEY); // DEBUG
      return Response.json(data);
    }

    if (url.pathname.startsWith("/api/")) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }

    return env.ASSETS.fetch(request);
  },
};
import { Hono } from "hono";
import { createClient, SupabaseClient } from "@supabase/supabase-js";

type Variables = { supabase: SupabaseClient };

const app = new Hono<{ Bindings: Env; Variables: Variables }>();

// Middleware: create the Supabase client once per request
app.use("/api/*", async (c, next) => {
  c.set("supabase", createClient(c.env.SUPABASE_URL, c.env.SUPABASE_ANON_KEY));
  await next();
});

// GET /api/categories
app.get("/api/categories", async (c) => {
  const { data, error } = await c.get("supabase")
    .from("categories")
    .select("*")
    .order("name", { ascending: true });

  if (error) {
    console.error("Supabase error:", error.message);
    return c.json({ error: "Failed to load categories" }, 500);
  }
  return c.json(data);
});

// POST /api/categories
app.post("/api/categories", async (c) => {
  const body = await c.req.json<{ name: string }>();
  if (!body.name) return c.json({ error: "name is required" }, 400);

  const { data, error } = await c.get("supabase")
    .from("categories")
    .insert({ name: body.name })
    .select()
    .single();

  if (error) return c.json({ error: "Failed to create category" }, 500);
  return c.json(data, 201);
});

// Unknown /api routes return JSON 404
app.notFound((c) => c.json({ error: "Not found" }, 404));

// Catch unexpected errors
app.onError((err, c) => {
  console.error(err);
  return c.json({ error: "Internal server error" }, 500);
});

export default app;
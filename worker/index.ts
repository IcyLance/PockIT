import { Hono } from "hono";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import type { Category, CategoryTarget, Transaction } from "../src/ts/interfaces";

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
    .order("name", { ascending: true })
    .overrideTypes<Category[]>();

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
    .single()
    .overrideTypes<Category>();

  if (error) return c.json({ error: "Failed to create category" }, 500);
  return c.json(data, 201);
});

app.post("/api/transactions", async (c) => {
  const body = await c.req.json<Transaction>();
  //if (!body.name) return c.json({ error: "name is required" }, 400);

  const { data, error } = await c.get("supabase")
    .from("transactions")
    .insert({
        account_id: body.accountID,
        payee: body.payee,
        amount: body.amount,
        transaction_type: body.transactionType,
        date: body.date,
        is_locked: body.locked,
        is_dupe: body.duplicate,
        category_id: body.categoryID,
        memo: body.memo,
      user_id: null})
    .select()
    .single()
    .overrideTypes<Transaction>();

    console.log(data)
    console.log(error)
  if (error) return c.json({ error: "Failed to create category" }, 500);
  return c.json(data, 201);
});

app.get("/api/transactions", async (c) => {
  const { data, error } = await c.get("supabase")
    .from("transactions")
    .select("*")
    .overrideTypes<Transaction[]>();

  if (error) {
    console.error("Supabase error:", error.message);
    return c.json({ error: "Failed to load transactions" }, 500);
  }
  return c.json(data);
});


// GET /api/category-targets
app.get("/api/category-targets", async (c) => {
  const { data, error } = await c.get("supabase")
    .from("category-targets")
    .select("*")
    .order("categoryID", { ascending: true })
    .overrideTypes<CategoryTarget[]>();

  if (error) {
    console.error("Supabase error:", error.message);
    return c.json({ error: "Failed to load category targets" }, 500);
  }
  return c.json(data);
});

// POST /api/category-targets
app.post("/api/categories", async (c) => {
  const body = await c.req.json<{ categoryID: String, target: string }>();
  if (!body.target) return c.json({ error: "target field is required" }, 400);
  if (!body.categoryID) return c.json({ error: "categoryID is required" }, 400);

  const { data, error } = await c.get("supabase")
    .from("category-targets")
    .insert({ categoryID: body.categoryID, target: Number(body.target) })
    .select()
    .single()
    .overrideTypes<CategoryTarget>();

  if (error) return c.json({ error: "Failed to create category targets" }, 500);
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
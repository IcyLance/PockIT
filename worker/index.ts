import { Hono } from "hono";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import type { Category, CategoryTarget, Folder, Transaction } from "../src/ts/interfaces";

type Bindings = { SUPABASE_URL: string; SUPABASE_SECRET_KEY: string };
type Variables = { supabase: SupabaseClient, userId: string };

const app = new Hono<{ Bindings: Bindings; Variables: Variables }>();

// Middleware: create the Supabase client once per request
app.use("/api/*", async (c, next) => {
  if (!c.env.SUPABASE_URL || !c.env.SUPABASE_SECRET_KEY) {
    return c.json({ error: "Server misconfigured" }, 500);
  }

  // Create Supabase client first
  const supabase = createClient(
    c.env.SUPABASE_URL,
    c.env.SUPABASE_SECRET_KEY
  );

  // Get bearer token
  const authHeader = c.req.header("Authorization");

  if (!authHeader?.startsWith("Bearer ")) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const token = authHeader.slice(7);

  // Verify token
  const { data: { user }, error } =
    await supabase.auth.getUser(token);

  if (error || !user) {
    return c.json({ error: "Invalid token" }, 401);
  }

  // Store user ID and Supabase client
  c.set("userId", user.id);
  c.set("supabase", supabase);

  await next();
});


// ------ Load User Data ----------
app.get("/api/load-user", async (c) => {
  const supabase = c.get("supabase");
  const userId = c.get("userId");

  console.log(`userID: ${userId}`);

  // Get user's budget
  const { data: budget, error: budgetError } = await supabase
    .from("budgets")
    .select("*")
    .eq("owner_id", userId)
    .maybeSingle();

    console.log(`error: ${budgetError}`)

  if (budgetError) return c.json({ error: "Failed to load budget" }, 500);;

  // Load budget data simultaneously
  const [
    accounts,
    categories,
    folders,
    targets,
    transactions,
  ] = await Promise.all([
    supabase.from("accounts").select("*").eq("user_id", userId),
    supabase.from("categories").select("id, budgetID:budget_id, folderID:folder_id, name, color").eq("user_id", userId),
    supabase.from("folders").select("id, budgetID:budget_id, name").eq("user_id", userId),
    supabase.from("category-targets").select("categoryID:category_id, amount:allocated_amount, period, repeat:does_repeat").eq("user_id", userId),
    supabase.from("transactions")
      .select("*")
      .eq("user_id", userId)
      .order("date", { ascending: false })
      .limit(100),
  ]);

    // Check errors
  if (
    accounts.error ||
    categories.error ||
    folders.error ||
    targets.error ||
    transactions.error
  ) {
    return c.json({ error: "Failed to load budget data" }, 500);
  }

  return c.json({
    budgetID: budget.id,
    accounts: accounts.data,
    categories: categories.data,
    folders: folders.data,
    categoryTargets: targets.data,
    transactions: transactions.data,
  });
});

// Helper functions
const toCategory = (r: any): Category => ({
  id: r.id,
  name: r.name,
  folderID: r.folder_id,
  budgetID: r.budget_id,
});

const toCategoryTarget = (r: any): CategoryTarget => ({
  categoryID: r.category_id,
  amount: r.allocated_amount,
});


// ------ CATEGORY API REQUESTS --------

// GET /api/categories 
app.get("/api/:budgetID/categories", async (c) => {
  const budgetID = c.req.param('budgetID')
  const { data, error } = await c.get("supabase")
    .from("categories")
    .select("*")
    .eq("budget_id", budgetID)
    .order("name", { ascending: true })
    .overrideTypes<Category[]>();

  if (error) {
    console.error("Supabase error:", error.message);
    return c.json({ error: "Failed to load categories" }, 500);
  }
  return c.json(data.map(toCategory));
});
 
// POST /api/categories
// create a category
app.post("/api/:budgetID/categories", async (c) => {
  const body = await c.req.json<{ name: string, folderID?: string | null;}>();
  if (!body.name) return c.json({ error: "name is required" }, 400);
  const budgetID = c.req.param('budgetID');
  const userId = c.get("userId");
 
  const { data, error } = await c.get("supabase")
    .from("categories")
    .insert({ name: body.name, budget_id: budgetID, folder_id: body.folderID, user_id: userId })
    .select()
    .single()
    .overrideTypes<Category>();

  if (error) return c.json({ error: "Failed to create category" }, 500);
  return c.json(data, 201);
});

// PATCH req to update a category on budgetID
app.patch("/api/:budgetID/categories", async (c) => {
  const body = await c.req.json<{ id: string, name: string, folderID?: string | null;}>();
  if (!body.name) return c.json({ error: "name is required" }, 400);
  const budgetID = c.req.param('budgetID');
  const userId = c.get("userId");
 
  const { data, error } = await c.get("supabase")
    .from("categories")
    .update({ name: body.name, folder_id: body.folderID })
    .eq("id", body.id)
    .select()
    .single()
    .overrideTypes<Category>();

  if (error) return c.json({ error: "Failed to create category" }, 500);
  return c.json(toCategory(data), 200);
});

// DELETE /api/categories 
// delete a category & associated category target
// NOTE: make sure we enable ON DELETE CASCADE on the foreign key categoryID for this to work as expected
app.delete("/api/categories/:id", async (c) => {
  const id = c.req.param('id');
  if (!id) return c.json({ error: "Bad Request: Unable to delete category" }, 400);

  const { data, error } = await c.get("supabase")
    .from("categories")
    .delete()
    .eq('id', id);

  if (error) return c.json({ error: "Failed to delete category" }, 500);
  return c.json(204);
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

// -------  CATEGORY TARGET API REQUESTS  -----------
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
  return c.json(data.map(toCategoryTarget));
});

// POST /api/category-targets
app.post("/api/category-targets", async (c) => {
  const body = await c.req.json<{ categoryID: string, amount: number }>();
  if (!body.amount) return c.json({ error: "target field is required" }, 400);
  if (!body.categoryID) return c.json({ error: "categoryID is required" }, 400);
  const userId = c.get("userId");

  const { data, error } = await c.get("supabase")
    .from("category-targets")
    .insert({ category_id: body.categoryID, allocated_amount: body.amount, user_id: userId })
    .select()
    .single()
    .overrideTypes<CategoryTarget>();

  if (error) return c.json({ error: "Failed to create category targets" }, 500);
  return c.json(toCategoryTarget(data), 201);
});

// PATCH /api/category-targets
app.patch("/api/category-targets", async (c) => {
  const body = await c.req.json<{ categoryID: string, amount: number }>();
  if (!body.amount) return c.json({ error: "target field is required" }, 400);
  if (!body.categoryID) return c.json({ error: "categoryID is required" }, 400);
  

  const { data, error } = await c.get("supabase")
    .from("category-targets")
    .update({ allocated_amount: body.amount })
    .eq("category_id", body.categoryID)
    .select()
    .single()
    .overrideTypes<CategoryTarget>();

  if (error) return c.json({ error: "Failed to create category targets" }, 500);
  return c.json(toCategoryTarget(data), 200);
});

// DELETE /api/category-targets
app.delete("/api/category-targets", async (c) => {
  const body = await c.req.json<{ categoryID: string }>();
  if (!body.categoryID) return c.json({ error: "Bad Request: Unable to delete category target" }, 400);

  const { data, error } = await c.get("supabase")
    .from("categoryTargets")
    .delete()
    .eq('categoryID', body.categoryID)

  if (error) return c.json({ error: "Failed to delete category target" }, 500);
  return c.json(204);
});


// --------  FOLDER API REQUESTS  ----------

// GET /api/folders
app.get("/api/folders", async (c) => {
  const { data, error } = await c.get("supabase")
    .from("folders")
    .select("*")
    .order("folderID", { ascending: true })
    .overrideTypes<Folder[]>();

  if (error) {
    console.error("Supabase error:", error.message);
    return c.json({ error: "Failed to load folders" }, 500);
  }
  return c.json(data);
});

// POST /api/folders
app.post("/api/:budgetID/folders", async (c) => {
  const body = await c.req.json<{ name: string }>();
  const budgetID = c.req.param('budgetID');
  if (!body.name) return c.json({ error: "name is required" }, 400);
  const userId = c.get("userId");

  const { data, error } = await c.get("supabase")
    .from("folders")
    .insert({ name: body.name, user_id: userId, budget_id: budgetID })
    .select()
    .single()
    .overrideTypes<Folder>();

  if (error) return c.json({ error: "Failed to create folder" }, 500);
  return c.json(data, 201);
});

// PATCH /api/folders
app.patch("/api/folders", async (c) => {
  const body = await c.req.json<{ name: string, id: string }>();
  const budgetID = c.req.param('budgetID');
  if (!body.name) return c.json({ error: "name is required" }, 400);
  if (!body.id) return c.json({ error: "id is required" }, 400);

  const { data, error } = await c.get("supabase")
    .from("folders")
    .update({ name: body.name })
    .eq("id", body.id)
    .single()
    .overrideTypes<Folder>();

  if (error) return c.json({ error: "Failed to create folder" }, 500);
  return c.json(data, 201);
});

// DELETE /api/folders
app.delete("/api/folders", async (c) => {
  const body = await c.req.json<{ fikderID: string }>();
  if (!body.fikderID) return c.json({ error: "Bad Request: Unable to delete folder" }, 400);

  const { data, error } = await c.get("supabase")
    .from("folders")
    .delete()
    .eq('folderID', body.fikderID)

  if (error) return c.json({ error: "Failed to delete folder" }, 500);
  return c.json(204);
});


// -------  OTHER API REQUESTS  ---------

// Unknown /api routes return JSON 404
app.notFound((c) => c.json({ error: "Not found" }, 404));

// Catch unexpected errors
app.onError((err, c) => {
  console.error(err);
  return c.json({ error: "Internal server error" }, 500);
});

export default app;
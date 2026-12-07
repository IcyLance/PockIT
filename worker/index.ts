import { Hono } from "hono";
import { createClient, SupabaseClient, type User } from "@supabase/supabase-js";
import type { Category, CategoryTarget, Folder, Transaction } from "../src/ts/interfaces";
import { fromTransaction } from "../src/ts/mappers"

type Bindings = { SUPABASE_URL: string; SUPABASE_PUBLISHABLE_KEY: string };
type Variables = { supabase: SupabaseClient, user: User };

const app = new Hono<{ Bindings: Bindings; Variables: Variables }>();

// Middleware: create the Supabase client once per request
app.use("/api/*", async (c, next) => {
  const token = c.req.header("Authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return c.json({ error: "Unauthorized" }, 401);

  const supabase = createClient(c.env.SUPABASE_URL, c.env.SUPABASE_PUBLISHABLE_KEY, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user) return c.json({ error: "Unauthorized" }, 401);

  c.set("supabase", supabase);
  c.set("user", user);
  await next();
});


// ------ Load User Data ----------
app.get("/api/load-user", async (c) => {
  const supabase = c.get("supabase");
  const userId = c.get("user").id;

  console.log(`userID: ${userId}`);

  // Get user's budget
  const { data: budget, error: budgetError } = await supabase
    .from("budgets")
    .select("*")
    .eq("owner_id", userId)
    .maybeSingle();

    //console.log(`error: ${budgetError}`)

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
    supabase.from("categories").select("*").eq("user_id", userId),
    supabase.from("folders").select("*").eq("user_id", userId),
    supabase.from("category-targets").select("*").eq("user_id", userId),
    supabase.from("transactions")
      .select("*")
      // .eq("user_id", userId)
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
  return c.json(data);
});

// POST /api/categories
app.post("/api/:budgetID/categories", async (c) => {
  const body = await c.req.json<{ name: string, folderID?: string | null;}>();
  if (!body.name) return c.json({ error: "name is required" }, 400);
  const budgetID = c.req.param('budgetID')

  const { data, error } = await c.get("supabase")
    .from("categories")
    .insert({ name: body.name, budget_id: budgetID, folder_id: body.folderID })
    .select()
    .single()
    .overrideTypes<Category>();

  if (error) return c.json({ error: "Failed to create category" }, 500);
  return c.json(data, 201);
});

// DELETE /api/categories
// deletes category & associated category target
// NOTE: make sure we enable ON DELETE CASCADE on the foreign key categoryID for this to work as expected
app.delete("/api/:budgetID/categories", async (c) => {
  const body = await c.req.json<{ categoryID: string }>();
  if (!body.categoryID) return c.json({ error: "Bad Request: Unable to delete category" }, 400);

  const { data, error } = await c.get("supabase")
    .from("categories")
    .delete()
    .eq('categoryID', body.categoryID)

  if (error) return c.json({ error: "Failed to delete category" }, 500);
  return c.json(204);
});



// -------  CATEGORY TARGET API REQUESTS  -----------
app.post("/api/transactions", async (c) => {
  const body = await c.req.json<Transaction>();
  const userId = c.get("user").id;

  if (!body.accountID || body.amount === undefined) {
    return c.json({ error: "accountID and amount are required" }, 400);
  }

  const { data, error } = await c.get("supabase")
    .from("transactions")
    .insert({
      account_id: body.accountID,
      payee: body.payee,
      amount: body.amount,
      transaction_type: body.transactionType,
      date: body.date,
      is_locked: body.locked,
      split_id: body.splitID,
      category_id: body.categoryID,
      memo: body.memo,
      user_id: userId,
    })
    .select()
    .single();

  if (error) {
    console.error("Insert failed:", error.message);
    return c.json({ error: "Failed to create transaction" }, 500);
  }
  return c.json(data, 201);
});


// POST /api/transactions/replace
// Atomically deletes `removeIDs` and inserts `rows` (used for editing/creating splits)
app.post("/api/transactions/replace", async (c) => {
  const body = await c.req.json<{ removeIDs: string[]; rows: Transaction[] }>();
  const dbRows = body.rows.map(fromTransaction)

  if (!Array.isArray(body.removeIDs) || !Array.isArray(body.rows) || body.rows.length === 0) {
    return c.json({ error: "removeIDs and rows are required" }, 400);
  }
  if (dbRows.length > 50) {
    return c.json({ error: "Too many lines" }, 400);
  }

  // Split invariants: multiple lines must share a split_id, account, payee and date
  if (dbRows.length > 1) {
    const [first] = dbRows;
    const consistent = dbRows.every(
      (r) =>
        r.split_id &&
        r.split_id === first.split_id &&
        r.account_id === first.account_id &&
        r.payee === first.payee &&
        r.date === first.date
    );
    if (!consistent) return c.json({ error: "Split lines must share split, account, payee and date" }, 400);
  }

  const { error } = await c.get("supabase").rpc("replace_transactions", {
    remove_ids: body.removeIDs,
    new_rows: dbRows,
  });

  if (error) {
    console.error("replace_transactions failed:", error);
    return c.json({ error: "Failed to save transactions" }, 500);
  }
  return c.body(null, 204);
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
app.post("/api/categories-targets", async (c) => {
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
app.post("/api/folders", async (c) => {
  const body = await c.req.json<{ name: string }>();
  if (!body.name) return c.json({ error: "name is required" }, 400);

  const { data, error } = await c.get("supabase")
    .from("folders")
    .insert({ name: body.name })
    .select()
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
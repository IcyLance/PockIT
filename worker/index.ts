import { Hono } from "hono";
import { createClient, SupabaseClient, type User } from "@supabase/supabase-js";
import type { Category, CategoryTarget, Folder, Transaction } from "../src/ts/interfaces";
import { fromTransaction } from "../src/ts/mappers"

type Bindings = { SUPABASE_URL: string; SUPABASE_PUBLISHABLE_KEY: string; SUPABASE_SECRET_KEY?: string };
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

  // Get user's budget
  const { data: budget, error: budgetError } = await supabase
    .from("budgets")
    .select("*")
    .eq("owner_id", userId)
    .maybeSingle();


  if (budgetError) return c.json({ error: "Failed to load budget" }, 500);;
  if (!budget) return c.json({ error: "Budget not found" }, 404);

  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const fmt = (d: Date) => d.toISOString().slice(0, 10);

  // Load budget data simultaneously
  const [
    accounts,
    categories,
    folders,
    targets,
    transactions,
    spending,
    balances,
  ] = await Promise.all([
    supabase.from("accounts").select("*").eq("user_id", userId),
    supabase.from("categories").select("id, budget_id, folder_id, name, color").eq("user_id", userId),
    supabase.from("folders").select("id, budget_id, name").eq("user_id", userId),
    supabase.from("category-targets").select("category_id, allocated_amount, period, does_repeat").eq("user_id", userId),
    (async () => {
      const rows: Record<string, unknown>[] = [];
      let total: number;
      do {
        const page = await supabase.from("transactions")
          .select("*", { count: "exact" })
          .eq("user_id", userId)
          .order("date", { ascending: false })
          .order("id", { ascending: false })
          .range(rows.length, rows.length + 999);
        if (page.error) return { data: null, error: page.error };
        if (page.count === null || (!page.data.length && rows.length < page.count)) {
          return { data: null, error: new Error("Unable to load all transactions") };
        }
        rows.push(...page.data);
        total = page.count;
      } while (rows.length < total);
      return { data: rows, error: null };
    })(),
      supabase.rpc("category_spending", {
        p_user_id: userId,
        start_date: fmt(start),
        end_date: fmt(now),
      }),
    supabase.from("account_balances").select("account_id, balance"),
  ]);

    // Check errors
  if (
    accounts.error ||
    categories.error ||
    folders.error ||
    targets.error ||
    transactions.error ||
    spending.error ||
    balances.error
  ) {
    console.error("Failed to load budget data", {
      accounts: accounts.error,
      categories: categories.error,
      folders: folders.error,
      targets: targets.error,
      transactions: transactions.error,
      spending: spending.error,
      balances: balances.error,
    });
    return c.json({ error: "Failed to load budget data" }, 500);
  }

  return c.json({
    budgetID: budget.id,
    accounts: accounts.data,
    categories: categories.data,
    folders: folders.data,
    categoryTargets: targets.data,
    transactions: transactions.data,
    categorySpending: spending.data,
    balances: balances.data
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
// create a category
app.post("/api/:budgetID/categories", async (c) => {
  const body = await c.req.json<{ name: string, folderID?: string | null;}>();
  if (!body.name) return c.json({ error: "name is required" }, 400);
  const budgetID = c.req.param('budgetID');
  const userId = c.get("user").id;
 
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
  const body = await c.req.json<{ categoryID: string, name: string, folderID?: string | null;}>();
  if (!body.name) return c.json({ error: "name is required" }, 400);
 
  const { data, error } = await c.get("supabase")
    .from("categories")
    .update({ name: body.name, folder_id: body.folderID })
    .eq("id", body.categoryID)
    .select()
    .single()
    .overrideTypes<Category>();

  if (error) return c.json({ error: "Failed to create category" }, 500);
  return c.json(data, 200);
});

// DELETE /api/categories 
// delete a category & associated category target
app.delete("/api/categories/:id", async (c) => {
  const id = c.req.param('id');
  if (!id) return c.json({ error: "Bad Request: Unable to delete category" }, 400);


  const { data: updatedTransactions, error : transactionError } = await c.get("supabase")
    .from("transactions")
    .update({ category_id: null  })
    .eq("category_id", id)
    .select();
  if (transactionError) return c.json({ error: "Failed to update related transactions" }, 500);
  

  const { error: targetError } = await c.get("supabase")
    .from("category-targets")
    .delete()
    .eq('category_id', id);
  if (targetError) return c.json({ error: "Failed to delete category target" }, 500);

  const { error : categoryError } = await c.get("supabase")
    .from("categories")
    .delete()
    .eq('id', id);
  if (categoryError) return c.json({ error: "Failed to delete category" }, 500);
  
  return c.json({ transactions: updatedTransactions }, 200);
});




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

  if (!Array.isArray(body.removeIDs) || !Array.isArray(body.rows) || body.rows.length === 0) {
    return c.json({ error: "removeIDs and rows are required" }, 400);
  }
  const dbRows = body.rows.map(fromTransaction)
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

app.post("/api/accounts/:id/reconcile", async (c) => {
  const { data, error } = await c.get("supabase")
    .from("transactions")
    .update({ is_locked: true })
    .eq("account_id", c.req.param("id"))
    .eq("user_id", c.get("user").id)
    .select("id");

  if (error) {
    console.error("Reconcile failed:", error.message);
    return c.json({ error: "Failed to reconcile account" }, 500);
  }
  return c.json({ ids: data.map((transaction) => transaction.id) });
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
// DELETE /api/transactions/:id
app.delete("/api/transactions/:id", async (c) => {
  const id = c.req.param("id");
  const userId = c.get("user").id;

  const { data, error } = await c.get("supabase")
    .from("transactions")
    .delete()
    .eq("id", id)
    .eq("user_id", userId)
    .select("id");

  if (error) {
    console.error("Delete transaction failed:", error.message);
    return c.json({ error: "Failed to delete transaction" }, 500);
  }
  if (!data || data.length === 0) return c.json({ error: "Transaction not found" }, 404);

  return c.body(null, 204);
});

app.post("/api/transactions/delete", async (c) => {
  const { ids } = await c.req.json<{ ids: string[] }>();
  if (!Array.isArray(ids) || ids.length === 0) return c.json({ error: "ids are required" }, 400);

  const { error } = await c.get("supabase")
    .from("transactions")
    .delete()
    .in("id", ids)
    .eq("user_id", c.get("user").id);

  if (error) return c.json({ error: "Failed to delete transactions" }, 500);
  return c.body(null, 204);
});

// ------ PROFILE API REQUESTS --------

// GET /api/profile
app.get("/api/profile", async (c) => {
  const user = c.get("user");
  const { data: profile, error } = await c.get("supabase")
    .from("profiles")
    .select("name")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    console.error("Failed to load profile:", error.message);
    return c.json({ error: "Failed to load profile" }, 500);
  }

  return c.json({
    name: profile?.name ?? null,
    email: user.email ?? null,
    profileError: profile ? null : "Profile not found.",
  });
});

// POST /api/profile
app.post("/api/profile", async (c) => {
  const body = await c.req.json<{ name: string }>();
  if (!body.name?.trim()) return c.json({ error: "name is required" }, 400);

  const { data, error } = await c.get("supabase")
    .from("profiles")
    .insert({ user_id: c.get("user").id, name: body.name.trim() })
    .select()
    .single();

  if (error) {
    console.error("Create profile failed:", error.message);
    // 23505 = unique violation: this user already has a profile
    if (error.code === "23505") return c.json({ error: "Profile already exists" }, 409);
    return c.json({ error: "Failed to create profile" }, 500);
  }
  return c.json(data, 201);
});

// PATCH /api/profile
app.patch("/api/profile", async (c) => {
  const body = await c.req.json<{ name: string }>();
  if (!body.name?.trim()) return c.json({ error: "name is required" }, 400);

  const { data, error } = await c.get("supabase")
    .from("profiles")
    .update({ name: body.name.trim() })
    .eq("user_id", c.get("user").id)
    .select()
    .maybeSingle();

  if (error) {
    console.error("Update profile failed:", error.message);
    return c.json({ error: "Failed to update profile" }, 500);
  }
  if (!data) return c.json({ error: "Profile not found" }, 404);
  return c.json(data, 200);
});

// DELETE /api/account
app.delete("/api/account", async (c) => {
  if (!c.env.SUPABASE_SECRET_KEY) {
    console.error("Account deletion is not configured: missing SUPABASE_SECRET_KEY");
    return c.json({ error: "Account deletion is not configured." }, 500);
  }
  const admin = createClient(c.env.SUPABASE_URL, c.env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error } = await admin.auth.admin.deleteUser(c.get("user").id);
  if (error) {
    console.error("Account deletion failed:", error.message);
    return c.json({ error: "Unable to delete account. Please try again." }, 500);
  }
  return c.body(null, 204);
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
  return c.json(data);
});

// POST /api/category-targets
app.post("/api/category-targets", async (c) => {
  const body = await c.req.json<{ categoryID: string, amount: number }>();
  if (typeof body.amount !== "number" || !Number.isFinite(body.amount) || body.amount < 0) {
    return c.json({ error: "A non-negative target is required" }, 400);
  }
  if (!body.categoryID) return c.json({ error: "categoryID is required" }, 400);
  const userId = c.get("user").id;

  const { data, error } = await c.get("supabase")
    .from("category-targets")
    .insert({ category_id: body.categoryID, allocated_amount: body.amount, user_id: userId })
    .select()
    .single()
    .overrideTypes<CategoryTarget>();

  if (error) return c.json({ error: "Failed to create category targets" }, 500);
  return c.json(data, 201);
});

// PATCH /api/category-targets
app.patch("/api/category-targets", async (c) => {
  const body = await c.req.json<{ categoryID: string, amount: number }>();
  if (typeof body.amount !== "number" || !Number.isFinite(body.amount) || body.amount < 0) {
    return c.json({ error: "A non-negative target is required" }, 400);
  }
  if (!body.categoryID) return c.json({ error: "categoryID is required" }, 400);
  

  const { data, error } = await c.get("supabase")
    .from("category-targets")
    .update({ allocated_amount: body.amount })
    .eq("category_id", body.categoryID)
    .select()
    .single()
    .overrideTypes<CategoryTarget>();

  if (error) return c.json({ error: "Failed to create category targets" }, 500);
  return c.json(data, 200);
});

// DELETE /api/category-targets
app.delete("/api/category-targets", async (c) => {
  const body = await c.req.json<{ categoryID: string }>();
  if (!body.categoryID) return c.json({ error: "Bad Request: Unable to delete category target" }, 400);

  const { error } = await c.get("supabase")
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
  const userId = c.get("user").id;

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
  const body = await c.req.json<{ name: string, folderID: string }>();
  const budgetID = c.req.param('budgetID');
  if (!body.name) return c.json({ error: "name is required" }, 400);
  if (!body.folderID) return c.json({ error: "id is required" }, 400);

  const { data, error } = await c.get("supabase")
    .from("folders")
    .update({ name: body.name })
    .eq("id", body.folderID)
    .select()
    .single()
    .overrideTypes<Folder>();

  if (error) return c.json({ error: "Failed to create folder" }, 500);
  return c.json(data, 201);
});

// DELETE /api/folders/:id
app.delete("/api/folders/:id", async (c) => {
  const folderID = c.req.param("id");

  const { error: categoryError } = await c.get("supabase")
    .from("categories")
    .update({ folder_id: null })
    .eq('folder_id', folderID)

  const { error: folderError } = await c.get("supabase")
    .from("folders")
    .delete()
    .eq('id', folderID)

  if (categoryError) return c.json({ error: "Failed to remove folder_id from associated categories" }, 500);
  if (folderError) return c.json({ error: "Failed to delete folder" }, 500);
  return c.json(204);
});

// ------ ACCOUNT API REQUESTS --------

// POST /api/:budgetID/accounts
app.post("/api/:budgetID/accounts", async (c) => {
  const body = await c.req.json<{ name: string; type: string; balance?: number }>();
  const budgetID = c.req.param("budgetID");
  const userId = c.get("user").id;
  const supabase = c.get("supabase");

  if (!body.name) return c.json({ error: "name is required" }, 400);

  // make sure the budget in the URL belongs to the signed-in user
  const { data: budget } = await supabase
    .from("budgets")
    .select("id")
    .eq("id", budgetID)
    .eq("owner_id", userId)
    .maybeSingle();
  if (!budget) return c.json({ error: "Budget not found" }, 404);

  const { data, error } = await supabase
    .from("accounts")
    .insert({
      budget_id: budgetID,
      name: body.name,
      type: body.type,
      starting_balance: body.balance ?? 0,
      user_id: userId,
    })
    .select()
    .single();

  if (error) {
    console.error("Insert account failed:", error.message);
    return c.json({ error: "Failed to create account" }, 500);
  }
  return c.json(data, 201);
});

// PATCH /api/accounts/:id
app.patch("/api/accounts/:id", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json<{ name: string }>();
  const name = body.name?.trim();
  if (!name) return c.json({ error: "name is required" }, 400);

  const { data, error } = await c.get("supabase")
    .from("accounts")
    .update({ name })
    .eq("id", id)
    .eq("user_id", c.get("user").id)
    .select()
    .maybeSingle();

  if (error) {
    console.error("Rename account failed:", error.message);
    return c.json({ error: "Failed to rename account" }, 500);
  }
  if (!data) return c.json({ error: "Account not found" }, 404);
  return c.json(data, 200);
});

// DELETE /api/accounts/:id
app.delete("/api/accounts/:id", async (c) => {
  const id = c.req.param("id");
  const userId = c.get("user").id;
  const supabase = c.get("supabase");

  const { data, error } = await supabase
    .from("accounts")
    .delete()
    .eq("id", id)
    .eq("user_id", userId)
    .select("id");

  if (error) {
    console.error("Delete account failed:", error.message);
    return c.json({ error: "Failed to delete account" }, 500);
  }
  if (!data || data.length === 0) return c.json({ error: "Account not found" }, 404);

  return c.body(null, 204);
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
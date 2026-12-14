import { create } from "zustand";
import { apiFetch, supabase } from "../lib/supabaseClient";
import type { Transaction, Account, Category, CategorySpending, CategoryTarget, Folder } from "./interfaces";
import { toAccount, toCategory, toCategoryTarget, toCategorySpending, toFolder, toTransaction } from "./mappers";

type BudgetState = {
  userId: string | null;
  loadStatus: "idle" | "loading" | "ready" | "error";
  budgetID: string;
  accounts: Account[];
  transactions: Transaction[];
  categories: Category[];
  categorySpending: CategorySpending[];
  categoryTargets: CategoryTarget[];
  folders: Folder[];

  setUser: (userId: string | null) => void;
  loadUserData: () => Promise<void>;

  addAccount: (input: Omit<Account, "accountID" | "budgetID">) => Promise<Account>;
  removeAccount: (id: Account["accountID"]) => Promise<void>;
  renameAccount: (id: Account["accountID"], name: string) => Promise<void>;
  
  addTransaction: (tx: Transaction) => Promise<void>;
  updateTransaction: (id: Transaction["transactionID"], changes: Partial<Transaction>) => void;
  removeTransaction: (id: Transaction["transactionID"]) => Promise<void>;
  removeTransactions: (ids: Transaction["transactionID"][]) => Promise<void>;
  replaceTransactions: (removeIDs: Transaction["transactionID"][], add: Transaction[]) => Promise<void>;
  reconcileAccount: (id: Account["accountID"]) => Promise<void>;

  addCategory: (cat: Omit<Category, "categoryID" | "budgetID">) => Promise<Category>;
  updateCategory: (cat: Omit<Category, "budgetID">) => Promise<Category>;
  deleteCategory: (id: string) => Promise<void>;

  addCategoryTarget: (target: CategoryTarget) => Promise<CategoryTarget>;
  updateCategoryTarget: (target: CategoryTarget) => Promise<CategoryTarget>;
  deleteCategoryTarget: (id: string) => void;
  transferAllocation: (fromID: string, toID: string, amount: number) => Promise<void>

  addFolder: (name: string) => Promise<Folder>;
  updateFolder: (name: Omit<Folder, "budgetID">) => Promise<void>;
  deleteFolder: (id: string) => Promise<void>;

};

let userGeneration = 0;

function currentScope() {
  const { userId } = useBudgetStore.getState();
  if (!userId) throw new Error("Not authenticated");
  return { userId, generation: userGeneration };
}

function isCurrentScope(scope: ReturnType<typeof currentScope>) {
  return scope.generation === userGeneration && scope.userId === useBudgetStore.getState().userId;
}

function requireCurrentScope(scope: ReturnType<typeof currentScope>) {
  if (!isCurrentScope(scope)) throw new Error("The authenticated user changed");
}

function updateTransactions(state: BudgetState, transactions: Transaction[]) {
  const changes = new Map<string, number>();
  for (const transaction of state.transactions) {
    changes.set(transaction.accountID, (changes.get(transaction.accountID) ?? 0) - Math.round(transaction.amount * 100));
  }
  for (const transaction of transactions) {
    changes.set(transaction.accountID, (changes.get(transaction.accountID) ?? 0) + Math.round(transaction.amount * 100));
  }
  return {
    transactions,
    accounts: state.accounts.map((account) => ({
      ...account,
      balance: (Math.round(account.balance * 100) + (changes.get(account.accountID) ?? 0)) / 100,
    })),
  };
}

export function subscribeToBudgetSession() {
  let active = true;
  const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
    const userId = session?.user.id ?? null;
    useBudgetStore.getState().setUser(userId);
    if (userId) {
      // Supabase auth calls must run outside the auth state change callback.
      setTimeout(() => {
        const state = useBudgetStore.getState();
        if (active && state.userId === userId && state.loadStatus === "idle") {
          void state.loadUserData();
        }
      }, 0);
    }
  });

  return () => {
    active = false;
    subscription.unsubscribe();
  };
}

export const useBudgetStore = create<BudgetState>((set, get) => ({
  userId: null,
  loadStatus: "idle",
  budgetID: "",
  accounts: [],
  transactions: [],
  categories: [],
  categorySpending: [],
  categoryTargets: [],
  folders: [],

  setUser: (userId) => {
    if (get().userId === userId) return;
    userGeneration++;
    set({
      userId,
      loadStatus: "idle",
      budgetID: "",
      accounts: [],
      transactions: [],
      categories: [],
      categorySpending: [],
      categoryTargets: [],
      folders: [],
    });
  },

  loadUserData: async () => {
  const scope = currentScope();
  if (get().loadStatus === "loading") return;
  set({ loadStatus: "loading" });
  try {
    const res = await apiFetch("/api/load-user", {}, scope.userId);

    if (!res.ok) throw new Error(await res.text());

    const data = await res.json();
    const balances = new Map<string, number>(
  (data.balances ?? []).map((b: any) => [b.account_id, Number(b.balance)])
  );


    requireCurrentScope(scope);
    set({
      loadStatus: "ready",
      budgetID: data.budgetID,
      accounts: data.accounts.map((r: any) => toAccount(r, balances.get(r.id))),
      categories: data.categories.map(toCategory),
      folders: data.folders.map(toFolder),
      categoryTargets: data.categoryTargets.map(toCategoryTarget),
      categorySpending: data.categorySpending.map(toCategorySpending),
      transactions: data.transactions.map(toTransaction),
    });

  } catch (error) {
    if (isCurrentScope(scope)) {
      console.error("Failed to load user data:", error);
      set({ loadStatus: "error" });
    }
  }
},

  addAccount: async (input) => {
    const scope = currentScope();
    const budgetID = get().budgetID;
    const res = await apiFetch(`/api/${budgetID}/accounts`, {
      method: "POST",
      body: JSON.stringify(input),
    }, scope.userId);
    if (!res.ok) throw new Error(await res.text());

    const created = toAccount(await res.json());
    requireCurrentScope(scope);
    set((s) => ({ accounts: [...s.accounts, created] }));
    return created;
  },

  removeAccount: async (id) => {
    const scope = currentScope();
    const res = await apiFetch(`/api/accounts/${id}`, { method: "DELETE" }, scope.userId);
    if (!res.ok) throw new Error(await res.text());

    // a 204 has no body, so don't call res.json() here
    requireCurrentScope(scope);
    set((s) => ({
      accounts: s.accounts.filter((a) => a.accountID !== id),
      transactions: s.transactions.filter((t) => t.accountID !== id), // only if you cascade
    }));

  },

  renameAccount: async (id, name) => {
  const scope = currentScope();
  const res = await apiFetch(`/api/accounts/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ name }),
  }, scope.userId);
  if (!res.ok) throw new Error(await res.text());

  const updated = await res.json();
  requireCurrentScope(scope);

  // only take the name from the response: the row has no computed balance
  set((s) => ({
    accounts: s.accounts.map((a) =>
      a.accountID === id ? { ...a, name: updated.name } : a
    ),
  }));
},
  addTransaction: async (t: Transaction) => {
  const scope = currentScope();
  const { transactionID, ...payload } = t;

  const res = await apiFetch("/api/transactions", {
    method: "POST",
    body: JSON.stringify(payload),
  }, scope.userId);
  if (!res.ok) throw new Error(await res.text());

  const saved = toTransaction(await res.json());
  requireCurrentScope(scope);
  set((s) => updateTransactions(s, [...s.transactions, saved]));
},

replaceTransactions: async (removeIDs: Transaction["transactionID"][], add: Transaction[]) => {
  const scope = currentScope();
  const removeSet = new Set(removeIDs);
  const res = await apiFetch("/api/transactions/replace", {
    method: "POST",
    body: JSON.stringify({ removeIDs, rows: add }),
  }, scope.userId);
  if (!res.ok) throw new Error(await res.text());
  requireCurrentScope(scope);
  set((s) => updateTransactions(s, [
    ...s.transactions.filter((t) => !removeSet.has(t.transactionID)),
    ...add,
  ].sort((a, b) => b.date.getTime() - a.date.getTime())));
},

reconcileAccount: async (id) => {
  const scope = currentScope();
  const res = await apiFetch(`/api/accounts/${encodeURIComponent(id)}/reconcile`, {
    method: "POST",
  }, scope.userId);
  if (!res.ok) throw new Error(await res.text());
  const result: { ids: string[] } = await res.json();
  requireCurrentScope(scope);
  const ids = new Set(result.ids);
  set((s) => ({
    transactions: s.transactions.map((transaction) =>
      ids.has(transaction.transactionID) ? { ...transaction, locked: true } : transaction),
  }));
},

  addCategory: async (input: Omit<Category, "categoryID" | "budgetID">) => {
    const scope = currentScope();
    const budgetID = get().budgetID
    
    const res = await apiFetch(`/api/${budgetID}/categories`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }, scope.userId);
    if (!res.ok) throw new Error(await res.text());

    const created: Category = toCategory(await res.json());
    requireCurrentScope(scope);
    set((s) => ({ categories: [...s.categories, created] }));
    return created;
  },

  addCategoryTarget: async (categoryTarget: CategoryTarget) => {
    const scope = currentScope();
    const res = await apiFetch("/api/category-targets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(categoryTarget),
    }, scope.userId);
    if (!res.ok) throw new Error(await res.text());

    const created: CategoryTarget = toCategoryTarget(await res.json());
    requireCurrentScope(scope);
    set((s) => ({ categoryTargets: [...s.categoryTargets, created] }));
    return created;
  },
  transferAllocation: async (fromID, toID, amount) => {
    const { categoryTargets, updateCategoryTarget, addCategoryTarget } = get();
    const from = categoryTargets.find((t) => t.categoryID === fromID);
    const to = categoryTargets.find((t) => t.categoryID === toID);

    const cents = Math.round(amount * 100);
    if (!from) throw new Error("The source category has nothing assigned");
    if (cents <= 0) throw new Error("Amount must be positive");
    if (cents > Math.round(from.amount * 100)) throw new Error("Not enough assigned to the source category");

    const newFrom = (Math.round(from.amount * 100) - cents) / 100;
    const newTo = ((to ? Math.round(to.amount * 100) : 0) + cents) / 100;

    await updateCategoryTarget({ ...from, amount: newFrom });

    try {
      if (to) await updateCategoryTarget({ ...to, amount: newTo });
      else await addCategoryTarget({ categoryID: toID, amount: newTo } as CategoryTarget);
    } catch (err) {
      // the destination failed, so put the source back
      try {
        await updateCategoryTarget(from);
      } catch {
        await get().loadUserData(); // last resort: resync with the database
      }
      throw err;
    }
  },
  removeTransaction: async (id) => {
  const scope = currentScope();
  try {
    const res = await apiFetch(`/api/transactions/${id}`, { method: "DELETE" }, scope.userId);
    if (!res.ok) throw new Error(await res.text());
    requireCurrentScope(scope);
    set((s) => updateTransactions(s, s.transactions.filter((t) => t.transactionID !== id)));
  } catch (err) {
    console.error(err);
    if (isCurrentScope(scope)) alert("Couldn't delete the transaction.");
  }
},

removeTransactions: async (ids) => {
  const scope = currentScope();
  const idSet = new Set(ids);
  try {
    const res = await apiFetch("/api/transactions/delete", {
      method: "POST",
      body: JSON.stringify({ ids }),
    }, scope.userId);
    if (!res.ok) throw new Error(await res.text());
    requireCurrentScope(scope);
    set((s) => updateTransactions(s, s.transactions.filter((t) => !idSet.has(t.transactionID))));
  } catch (err) {
    console.error(err);
    if (isCurrentScope(scope)) alert("Couldn't delete the transactions.");
  }
},

    updateTransaction: (id, changes) =>
  set((s) => ({
    transactions: s.transactions.map((t) =>
      t.transactionID === id ? { ...t, ...changes } : t
    ),
  })),

  addFolder: async (name: string) => {
    const scope = currentScope();
    const budgetID = get().budgetID
    const res = await apiFetch(`/api/${budgetID}/folders`, {
      method: "POST", 
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({ name })}, scope.userId);
    if(!res.ok) throw new Error(await res.text());

    const created: Folder = toFolder(await res.json());

    requireCurrentScope(scope);
    set((s) => ({ folders: [...s.folders, created] }));
    return created
  },
    

  deleteCategory: async (id: string) => {
    const scope = currentScope();
    const res = await apiFetch(`/api/categories/${id}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
    }, scope.userId);
    if (!res.ok) throw new Error(await res.text());

    requireCurrentScope(scope);
    set((s) => ({
      categories: s.categories.filter((c) => c.categoryID !== id),
      categoryTargets: s.categoryTargets.filter((t) => t.categoryID !== id),
      transactions: s.transactions.map((t) =>
        t.categoryID === id ? { ...t, categoryID: null } : t,
      ),
    }));
  },

  deleteCategoryTarget: (id: string) =>
    set((s) => ({ categoryTargets: s.categoryTargets.filter((target) => target.categoryID !== id) })),

  deleteFolder: async (id: string) => {
    const scope = currentScope();
    const res = await apiFetch(`/api/folders/${id}`, {
      method: "DELETE",
    }, scope.userId);

    if (!res.ok) throw new Error(await res.text());

    requireCurrentScope(scope);
    set((s) => ({
      folders: s.folders.filter((f) => f.folderID !== id),
      categories: s.categories.map((category) =>
        category.folderID === id ? { ...category, folderID: null } : category),
    }))
  },

  updateFolder: async (folder: Omit<Folder, "budgetID">) => {
    const scope = currentScope();
    const res = await apiFetch(`/api/folders`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json"},
      body: JSON.stringify(folder),
    }, scope.userId);
    if (!res.ok) throw new Error(await res.text());

    const updated: Folder = toFolder(await res.json());

    requireCurrentScope(scope);
    set((s) => ({
      folders: s.folders.map((f) =>
      f.folderID === updated.folderID ? { ...f, ...updated } : f
    )}));
  },

  updateCategory: async (input: Omit<Category, "budgetID">) => {
    const scope = currentScope();
    const budgetID = get().budgetID
    const res = await apiFetch(`/api/${budgetID}/categories`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }, scope.userId);
    if (!res.ok) throw new Error(await res.text());

    const updated: Category = toCategory(await res.json());
    
    requireCurrentScope(scope);
    set((s) => ({
    categories: s.categories.map((c) =>
      c.categoryID === updated.categoryID ? { ...c, ...updated } : c
    )}));

    return updated;
  },

  updateCategoryTarget: async (input: CategoryTarget) => {
    const scope = currentScope();
    const res = await apiFetch(`/api/category-targets`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }, scope.userId);
    if (!res.ok) throw new Error(await res.text());

    const updated: CategoryTarget = toCategoryTarget(await res.json());
    
    requireCurrentScope(scope);
    set((s) => ({
    categoryTargets: s.categoryTargets.map((t) =>
      t.categoryID === updated.categoryID ? { ...t, ...updated } : t
    )}));

    return updated;
  },

}));
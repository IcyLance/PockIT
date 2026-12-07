import { create } from "zustand";
import { supabase, loginTestUser, apiFetch } from "../lib/supabaseClient";
import type { Transaction, Account, Category, CategoryTarget, Folder } from "./interfaces";
import { fromTransaction, toAccount, toCategory, toCategoryTarget, toFolder, toTransaction } from "./mappers";

type BudgetState = {
  budgetID: string;
  accounts: Account[];
  transactions: Transaction[];
  categories: Category[];
  categoryTargets: CategoryTarget[];
  folders: Folder[];

  loadUserData: () => Promise<void>;

  addAccount: (a: Account) => void;
  removeAccount: (id: Account["accountID"]) => void;

  addTransaction: (tx: Transaction) => void;
  updateTransaction: (id: Transaction["transactionID"], changes: Partial<Transaction>) => void;
  removeTransaction: (id: Transaction["transactionID"]) => void;
  removeTransactions: (ids: Transaction["transactionID"][]) => void;
  replaceTransactions: (removeIDs: Transaction["transactionID"][], add: Transaction[]) => Promise<void>;

  addCategory: (cat: Omit<Category, "categoryID" | "budgetID">) => Promise<Category>;
  updateCategory: (cat: Category) => void;
  deleteCategory: (id: string) => void;

  addCategoryTarget: (target: CategoryTarget) => Promise<CategoryTarget>;
  updateCategoryTarget: (target: CategoryTarget) => void;
  deleteCategoryTarget: (id: string) => void;

  addFolder: (folder: Folder) => void;
  updateFolder: (folder: Folder) => void;
  deleteFolder: (id: string) => void;
};



export const useBudgetStore = create<BudgetState>((set, get) => ({
  budgetID: "",
  accounts: [],
  transactions: [],
  categories: [],
  categoryTargets: [],
  folders: [],

  // initial load when user logs in
  loadUserData: async () => {
  try {
    // // Login with test account - will need to change eventually
    // await loginTestUser();

    // Get authenticated user
    const { data: { user }, error: authError } =
      await supabase.auth.getUser();

    if (authError) throw authError;
    if (!user) throw new Error("No authenticated user");

    const res = await apiFetch("/api/load-user");

    if (!res.ok) throw new Error(await res.text());

    const data = await res.json();

    set({
      budgetID: data.budgetID,
      accounts: data.accounts.map(toAccount),
      categories: data.categories.map(toCategory),
      folders: data.folders.map(toFolder),
      categoryTargets: data.categoryTargets.map(toCategoryTarget),
      transactions: data.transactions.map(toTransaction),
    });

  } catch (error) {
    console.error("Failed to load user data:", error);
  }
},

  addAccount: (a) =>
    set((s) => ({ accounts: [...s.accounts, a] })),

  removeAccount: (id) =>
    set((s) => ({ accounts: s.accounts.filter((a) => a.accountID !== id) })),

  addTransaction: async (t: Transaction) => {
  // drop the fake Math.random() id; the database generates the real one
  const { transactionID, ...payload } = t;

  const res = await apiFetch("/api/transactions", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await res.text());

  const saved = toTransaction(await res.json());
  set((s) => ({ transactions: [...s.transactions, saved] }));
},

replaceTransactions: async (removeIDs: Transaction["transactionID"][], add: Transaction[]) => {
  const prev = get().transactions;
  const removeSet = new Set(removeIDs);

  // optimistic update, kept in date order (newest first) like the initial load
  set((s) => ({
    transactions: [
      ...s.transactions.filter((t) => !removeSet.has(t.transactionID)),
      ...add,
    ].sort((a, b) => b.date.getTime() - a.date.getTime()),
  }));

  try {
    const res = await apiFetch("/api/transactions/replace", {
      method: "POST",
      body: JSON.stringify({ removeIDs, rows: add }),
    });
    if (!res.ok) throw new Error(await res.text());
  } catch (err) {
    console.error(err);
    set({ transactions: prev }); // roll back
    alert("Couldn't save your changes. They've been reverted.");
  }
},

  addCategory: async (input: Omit<Category, "categoryID" | "budgetID">) => {
    const budgetID = get().budgetID
    
    const res = await fetch(`/api/${budgetID}/categories`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!res.ok) throw new Error(await res.text());

    const created: Category = await res.json();
    set((s) => ({ categories: [...s.categories, created] }));
    return created;
  },

  addCategoryTarget: async (input: CategoryTarget) => {
    const res = await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!res.ok) throw new Error(await res.text());

    const created: CategoryTarget = await res.json();
    set((s) => ({ categoryTargets: [...s.categoryTargets, created] }));
    return created;
  },
  removeTransaction: (id) =>
    set((s) => ({
      transactions: s.transactions.filter((t) => t.transactionID !== id),
    })),

  // for the popup: delete everything selected in one update
  removeTransactions: (ids) =>
    set((s) => {
      const idSet = new Set(ids);
      return {
        transactions: s.transactions.filter((t) => !idSet.has(t.transactionID)),
      };
    }),

    updateTransaction: (id, changes) =>
  set((s) => ({
    transactions: s.transactions.map((t) =>
      t.transactionID === id ? { ...t, ...changes } : t
    ),
  })),


  addFolder: (folder: Folder) =>
    set((s) => ({ folders: [...s.folders, folder] })),

  deleteCategory: (id: string) =>
    set((s) => ({ categories: s.categories.filter((cat) => cat.categoryID !== id) })),

  deleteCategoryTarget: (id: string) =>
    set((s) => ({ categoryTargets: s.categoryTargets.filter((target) => target.categoryID !== id) })),

  deleteFolder: (id: string) =>
    set((s) => ({ folders: s.folders.filter((f) => f.folderID !== id) })),

  updateFolder: (newFolder: Folder) =>
  set((s) => ({
    folders: s.folders.map((f) => (f.folderID === newFolder.folderID ? newFolder : f)),
  })),

  updateCategory: (newCat: Category) =>
  set((s) => ({
    categories: s.categories.map((c) => (c.categoryID === newCat.categoryID ? newCat : c)),
  })),

  updateCategoryTarget: (newTarget: CategoryTarget) =>
  set((s) => ({
    categoryTargets: s.categoryTargets.map((t) => (t.categoryID === newTarget.categoryID ? newTarget : t)),
  })),
}));
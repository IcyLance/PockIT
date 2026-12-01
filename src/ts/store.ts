import { create } from "zustand";
import type { Transaction, Account, Category, CategoryTarget, Folder } from "./interfaces";


type BudgetState = {
  accounts: Account[];
  transactions: Transaction[];
  categories: Category[];
  categoryTargets: CategoryTarget[];
  folders: Folder[];

  addAccount: (a: Account) => void;
  addTransaction: (tx: Transaction) => void;
  addCategory: (cat: Omit<Category, "categoryID" | "budgetID">) => Promise<Category>;
  addCategoryTarget: (target: CategoryTarget) => void;
  addFolder: (folder: Folder) => void;
  deleteCategory: (id: string) => void;
  deleteCategoryTarget: (id: string) => void;
  deleteFolder: (id: string) => void;
  updateCategory: (cat: Category) => void;
  updateCategoryTarget: (target: CategoryTarget) => void;
  updateFolder: (folder: Folder) => void;
}
const testCategories: Category[] = [
    {
      categoryID: "1",
      budgetID: "budget-1",
      folderID: "1",
      name: "Groceries",
      color: "#4CAF50",
    },
    // No target for this one, to test the empty state
    {
      categoryID: "7",
      budgetID: "budget-1",
      folderID: "2",
      name: "Hobbies",
      color: "#795548",
    },
  ];

  const testCategoryTargets: CategoryTarget[] = [
    {
      categoryID: "1",
      amount: 500,
      period: new Date("2026-11-01"),
      repeat: true,
    },
  ];

  const testFolders: Folder[] = [
    {
      folderID: "1",
      budgetID: "budget-1",
      name: "Needs"
    },
    {
      folderID: "2",
      budgetID: "budget-1",
      name: "Wants"
    },
  ];

  // USED FOR TESTING. need to replace with way to get user's ID
  const budgetID: string = "budget-1"

export const useBudgetStore = create<BudgetState>((set) => ({
  accounts: [],
  transactions: [],
  categories: testCategories,
  categoryTargets: testCategoryTargets,
  folders: testFolders,

  addAccount: (a: Account) =>
    set((s) => ({ accounts: [...s.accounts, a] })),

  addTransaction: (tx: Transaction) =>
    set((s) => ({ transactions: [...s.transactions, tx] })),

  addCategory: async (input: Omit<Category, "categoryID" | "budgetID">) => {
    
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
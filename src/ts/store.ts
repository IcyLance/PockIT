import { create } from "zustand";
import type { Transaction, Account, Category, CategoryTarget, Folder } from "./interfaces";

const testCategories: Category[] = [
    {
      categoryID: "c6404f4f-f2bf-4552-a726-1c4d00fd7d9f",
      budgetID: "budget-1",
      folderID: "c5435f4f-f2bf-4552-a726-1c4d00fd7d9f",
      name: "Groceries",
      color: "#4CAF50",
    },
    // No target for this one, to test the empty state
    {
      categoryID: "c6504f4f-f2bf-4552-a726-1c4d00fd7d9f",
      budgetID: "budget-1",
      folderID: "c5405a4f-f2bf-4552-a726-1c4d00fd7d9f",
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

  type BudgetState = {
  accounts: Account[];
  transactions: Transaction[];
  categories: Category[];
  categoryTarget: CategoryTarget[];
  folders: Folder[];

  addAccount: (a: Account) => void;
  removeAccount: (id: Account["accountID"]) => void;

  addTransaction: (tx: Transaction) => void;
  removeTransaction: (id: Transaction["transactionID"]) => void;
  removeTransactions: (ids: Transaction["transactionID"][]) => void;
  updateTransaction: (id: Transaction["transactionID"], changes: Partial<Transaction>) => void;


  addCategory: (cat: Category) => void;
  removeCategory: (id: Category["categoryID"]) => void;

  addCategoryTarget: (target: CategoryTarget) => void;
  removeCategoryTarget: (categoryID: CategoryTarget["categoryID"]) => void;

  addFolder: (folder: Folder) => void;
};


export const useBudgetStore = create<BudgetState>((set) => ({
  accounts: [],
  transactions: [],
  categories: testCategories,
  categoryTarget: testCategoryTargets,
  folders: testFolders,

  addAccount: (a) =>
    set((s) => ({ accounts: [...s.accounts, a] })),

  removeAccount: (id) =>
    set((s) => ({ accounts: s.accounts.filter((a) => a.accountID !== id) })),

  addTransaction: (tx) =>
    set((s) => ({ transactions: [...s.transactions, tx] })),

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

  addCategory: (cat) =>
    set((s) => ({ categories: [...s.categories, cat] })),

  // also removes the category's targets so none are left orphaned
  removeCategory: (id) =>
    set((s) => ({
      categories: s.categories.filter((c) => c.categoryID !== id),
      categoryTarget: s.categoryTarget.filter((t) => t.categoryID !== id),
    })),

  addCategoryTarget: (target) =>
    set((s) => ({ categoryTarget: [...s.categoryTarget, target] })),

  removeCategoryTarget: (categoryID) =>
    set((s) => ({
      categoryTarget: s.categoryTarget.filter((t) => t.categoryID !== categoryID),
    })),

  addFolder: (folder: Folder) =>
    set((s) => ({ folders: [...s.folders, folder] })),
}));
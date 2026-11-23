import { create } from "zustand";
import type { Transaction, Account, Category, CategoryTarget, Folder } from "./interfaces";


type BudgetState = {
  accounts: Account[];
  transactions: Transaction[];
  categories: Category[];
  categoryTarget: CategoryTarget[];
  folders: Folder[];

  addAccount: (a: Account) => void;
  addTransaction: (tx: Transaction) => void;
  addCategory: (cat: Category) => void;
  addCategoryTarget: (target: CategoryTarget) => void;
  addFolder: (folder: Folder) => void;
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

export const useBudgetStore = create<BudgetState>((set) => ({
  accounts: [],
  transactions: [],
  categories: testCategories,
  categoryTarget: testCategoryTargets,
  folders: testFolders,

  addAccount: (a: Account) =>
    set((s) => ({ accounts: [...s.accounts, a] })),

  addTransaction: (tx: Transaction) =>
    set((s) => ({ transactions: [...s.transactions, tx] })),

  addCategory: (cat: Category) =>
    set((s) => ({ categories: [...s.categories, cat] })),

  addCategoryTarget: (target: CategoryTarget) =>
    set((s) => ({ categoryTarget: [...s.categoryTarget, target] })),

  addFolder: (folder: Folder) =>
    set((s) => ({ folders: [...s.folders, folder] })),
}));
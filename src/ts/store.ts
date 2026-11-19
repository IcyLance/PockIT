import { create } from "zustand";
import type { Transaction, Account, Category, CategoryTarget } from "./interfaces";


type BudgetState = {
  accounts: Account[];
  transactions: Transaction[];
  categories: Category[];
  categoryTarget: CategoryTarget[];

  addAccount: (a: Account) => void;
  addTransaction: (tx: Transaction) => void;
  addCategory: (cat: Category) => void;
  addCategoryTarget: (target: CategoryTarget) => void;
}
const testCategories: Category[] = [
    {
      categoryID: "1",
      budgetID: "budget-1",
      folderID: "folder-essentials",
      name: "Groceries",
      color: "#4CAF50",
    },
    // No target for this one, to test the empty state
    {
      categoryID: "7",
      budgetID: "budget-1",
      folderID: "folder-lifestyle",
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

export const useBudgetStore = create<BudgetState>((set) => ({
  accounts: [],
  transactions: [],
  categories: testCategories,
  categoryTarget: testCategoryTargets,

  addAccount: (a: Account) =>
    set((s) => ({ accounts: [...s.accounts, a] })),

  addTransaction: (tx: Transaction) =>
    set((s) => ({ transactions: [...s.transactions, tx] })),

  addCategory: (cat: Category) =>
    set((s) => ({ categories: [...s.categories, cat] })),

  addCategoryTarget: (target: CategoryTarget) =>
    set((s) => ({ categoryTarget: [...s.categoryTarget, target] })),
}));
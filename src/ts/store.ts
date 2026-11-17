import { create } from "zustand";
import type { Transaction, Account } from "./interfaces";


type BudgetState = {
  accounts: Account[];
  categories: string[];
  transactions: Transaction[];

  addAccount: (a: Account) => void;
  addTransaction: (tx: Transaction) => void;
}

export const useBudgetStore = create<BudgetState>((set) => ({
  accounts: [],
  categories: ["Groceries", "Rent", "Dining Out"],
  transactions: [],

  addAccount: (a: Account) =>
    set((s) => ({ accounts: [...s.accounts, a] })),

  addTransaction: (tx: Transaction) =>
    set((s) => ({ transactions: [...s.transactions, tx] })),
}));
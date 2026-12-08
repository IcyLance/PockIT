import type { Account, Category, CategorySpending, CategoryTarget, Folder, Transaction } from "./interfaces";

export const toTransaction = (r: any): Transaction => ({
  transactionID: r.id,
  accountID: r.account_id,
  payee: r.payee,
  amount: r.amount,
  transactionType: r.transaction_type,
  date: new Date(r.date),          // JSON has no Date type
  locked: r.is_locked,
  splitID: r.split_id,
  categoryID: r.category_id,
  memo: r.memo,
});

export const toAccount = (r: any): Account => ({
  accountID: r.id,
  budgetID: r.budget_id,
  name: r.name,
  type: r.type,
  balance: r.balance,
});

export const toCategory = (r: any): Category => ({
  categoryID: r.id,
  name: r.name,
  budgetID: r.budget_id,
  folderID: r.folder_id,
});

export const toFolder = (r: any): Folder => ({
  folderID: r.id,
  name: r.name,
  budgetID: r.budget_id
});

export const toCategoryTarget = (r: any): CategoryTarget => ({
  categoryID: r.category_id,       // your table may actually use "categoryID"
  amount: r.allocated_amount,
});

export const toCategorySpending = (r: any): CategorySpending => ({
  categoryID: r.category_id,
  amount: r.spent
});
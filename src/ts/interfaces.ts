export interface Transaction {
    transactionID: string,
    accountID: string,
    categoryID: string | null,
    payee: string,
    memo: string | undefined,
    amount: number,
    transactionType: string,
    date: Date,
    locked: boolean,
    splitID: string | null
}

export interface Category {
    categoryID: string,
    budgetID: string,
    folderID?: string | null,
    name: string,
    color?: string,
}

export interface CategorySpending {
  categoryID: string;
  amount: number;
}

export interface CategoryTarget {
    categoryID: string,
    amount: number,
    period?: Date,
    repeat?: boolean
}

export interface Account {
    accountID: string,
    budgetID: string,
    name: string
    type: string,
    balance: number
}

export interface Folder {
    folderID: string,
    budgetID: string,
    name: string
}

// interface Alert {
//     alertID: string,
//     categoryID: string,
//     thresholdPercent: number
// }
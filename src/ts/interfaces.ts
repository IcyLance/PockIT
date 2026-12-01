export interface Transaction {
    transactionID: string,
    accountID: string,
    categoryID: string | undefined,
    payee: string,
    memo: string | undefined,
    amount: number,
    transactionType: string,
    date: Date,
    locked: boolean,
    duplicate: boolean
}

export interface Category {
    categoryID: string,
    budgetID: string,
    folderID?: string,
    name: string,
    color?: string,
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

interface Alert {
    alertID: string,
    categoryID: string,
    thresholdPercent: number
}
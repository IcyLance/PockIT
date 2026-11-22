import { useBudgetStore } from "../ts/store";
import TransactionRow from "../components/TransactionRow";
import AddTransacrionBtn from "../components/AddTransactionBtn";
import { useParams } from "react-router";
import type { Transaction } from "../ts/interfaces";
import { useState } from "react";
import TransactionTable from "../components/TransactionTable";




const TransactionPage = () => {
    const transactions = useBudgetStore((s) => s.transactions)
    const {id} = useParams()
    const accountTransactions: Transaction[] = transactions.filter(t => t.accountID === id)
    console.log(id, transactions.map(t => t.accountID), accountTransactions)
    return(
        <>
        
        <TransactionTable key={id} transactions={accountTransactions}/>
        
        </>
    )
    
}

export default TransactionPage
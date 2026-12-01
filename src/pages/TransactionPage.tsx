import { useBudgetStore } from "../ts/store";
import { useParams } from "react-router";
import type { Transaction } from "../ts/interfaces";
import TransactionTable from "../components/TransactionTable";




const TransactionPage = () => {
    const transactions = useBudgetStore((s) => s.transactions)
    const {id} = useParams()
    const accountTransactions: Transaction[] = transactions.filter(t => t.accountID === id)
    console.log(id, transactions.map(t => t.accountID), accountTransactions)

    const load = async () => {
        try {
            const res = await fetch("/api/transactions")
            if (!res.ok) throw new Error(`Request failed: ${res.status}`)
            const data = await res.json()
            // console.log(data)
            // console.log("Jello Guys")

            // JSON has no Date type, so dates arrive as strings
            const transactions: Transaction[] = data.map((t: any) => ({
                ...t,
                date: new Date(t.date),
            }))
            
        } catch (err) {
            console.error(err)
        }
    }
    load()
    return(
        <>
        
        <TransactionTable key={id} transactions={accountTransactions}/>
        
        </>
    )
    
}

export default TransactionPage
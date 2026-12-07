import { useState } from "react"
import type { Transaction } from "../ts/interfaces"
import TransactionRow from "./TransactionRow"
import SelectionPopup from "./SelectionPopup"
import AddTransacrionBtn from "./AddTransactionBtn"
import { useBudgetStore } from "../ts/store"

interface TransactionTableProps {
    transactions: Transaction[]
}

const TransactionTable = ({ transactions }: TransactionTableProps) => {
    const [selectedIds, setSelectedIds] = useState<Set<Transaction["transactionID"]>>(new Set())
    const removeTransactions = useBudgetStore((s) => s.removeTransactions)

    const toggle = (id: Transaction["transactionID"]) => {
        setSelectedIds(prev => {
            const next = new Set(prev)
            if (next.has(id)) next.delete(id)
            else next.add(id)
            return next
        })
    }
    
    const deleteSelectedTransactions = () => {
        removeTransactions(Array.from(selectedIds))
        clearSelection() // otherwise the popup stays up with a stale count
    }

    const clearSelection = () => setSelectedIds(new Set())

    return (
        <>
            <div className="transactions-table-container">
                <table className="transactions-table">
                    <thead>
                        <tr>
                            <th></th>
                            <th>Date</th>
                            <th>Payee</th>
                            <th>Category</th>
                            <th>Memo</th>
                            <th>Inflow</th>
                            <th>Outflow</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        <AddTransacrionBtn/>
                        {transactions.map(t => (
                            <TransactionRow
                                key={t.transactionID}
                                transaction={t}
                                selected={selectedIds.has(t.transactionID)}
                                onToggle={toggle}
                            />
                        ))}
                    </tbody>
                </table>
            </div>

            <SelectionPopup count={selectedIds.size} onClose={clearSelection} onDelete={deleteSelectedTransactions}/>
        </>
    )
}

export default TransactionTable
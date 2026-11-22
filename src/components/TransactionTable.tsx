import { useState } from "react"
import type { Transaction } from "../ts/interfaces"
import TransactionRow from "./TransactionRow"
import SelectionPopup from "./SelectionPopup"
import AddTransacrionBtn from "./AddTransactionBtn"

interface TransactionTableProps {
    transactions: Transaction[]
}

const TransactionTable = ({ transactions }: TransactionTableProps) => {
    const [selectedIds, setSelectedIds] = useState<Set<Transaction["transactionID"]>>(new Set())

    const toggle = (id: Transaction["transactionID"]) => {
        setSelectedIds(prev => {
            const next = new Set(prev)
            if (next.has(id)) next.delete(id)
            else next.add(id)
            return next
        })
    }

    const clearSelection = () => setSelectedIds(new Set())

    return (
        <>
            <table>
                <thead>
                    <tr>
                        <th></th>
                        <th>Date</th>
                        <th>Payee</th>
                        <th>Category</th>
                        <th>Memo</th>
                        <th>Inflow</th>
                        <th>Outflow</th>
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

            <SelectionPopup count={selectedIds.size} onClose={clearSelection} />
        </>
    )
}

export default TransactionTable
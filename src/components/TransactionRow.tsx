import { useState } from "react"
import { Icon, Lock, SquarePen } from "lucide-react"
import { format } from "date-fns"
import currency from "currency.js"
import type { Transaction } from "../ts/interfaces"
import AddTransacrionBtn from "./AddTransactionBtn"
import SplitEditor from "./SplitEditor"

interface TransactionProps {
    transaction: Transaction
    categoryName: string
    selected: boolean
    onToggle: (id: Transaction["transactionID"]) => void
}

const TransactionRow = ({ transaction, categoryName, selected, onToggle }: TransactionProps) => {
    const [editable, setEditable] = useState(false)
    const [splitting, setSplitting] = useState(false)

    const transactionAmount = currency(transaction.amount).format()

    if (splitting) {
        return (
            <SplitEditor
                lines={[transaction]}
                onDone={() => {
                    setSplitting(false)
                    setEditable(false)
                    if (selected) onToggle(transaction.transactionID)
                }}
            />
        )
    }
    if(transaction.locked){
        onToggle = () => {}
    }
    return (
        editable ? <AddTransacrionBtn t={transaction} selected={selected}
        onToggle={() => onToggle(transaction.transactionID)} onSplit={() => setSplitting(true)} onDone={() => {
            setEditable(false)
            if (selected) onToggle(transaction.transactionID)
        }}/> :
        <tr onClick={() => onToggle(transaction.transactionID)}>
            <td onClick={(e) => e.stopPropagation()}>
                {transaction.locked ? <Lock size={20}/> : <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => onToggle(transaction.transactionID)}
                />}
            </td>
            <td>{format(transaction.date, "MM/dd/yyyy")}</td>
            <td>{transaction.payee}</td>
            <td>{categoryName}</td>
            <td>{transaction.memo}</td>
            {transaction.transactionType === "+" ? <td>{transactionAmount}</td> : <td></td>}
            {transaction.transactionType === "-" ? <td>{transactionAmount}</td> : <td></td>}
            <td>
                {!transaction.locked && <button type="button" className="transaction-edit-button"
                    aria-label={`Edit transaction for ${transaction.payee}`}
                    onClick={(event) => {
                        event.stopPropagation()
                        setEditable(true)
                    }}>
                    <SquarePen size={16} aria-hidden="true" /> Edit
                </button>}
            </td>
        </tr>
    )
}

export default TransactionRow
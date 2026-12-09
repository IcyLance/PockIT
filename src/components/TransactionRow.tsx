import { useState } from "react"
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

    if (splitting) {
        return (
            <SplitEditor
                lines={[transaction]}
                onDone={() => {
                    setSplitting(false)
                    setEditable(false)
                    onToggle(transaction.transactionID)
                }}
            />
        )
    }
    return (
        editable ? <AddTransacrionBtn t={transaction} onSplit={() => setSplitting(true)} onDone={() => {
            setEditable(false)
            onToggle(transaction.transactionID)
        }}/> :
        <tr onClick={ () => {
            if(selected)
                setEditable((d) => !d)
            else
                onToggle(transaction.transactionID)
        }}>
            <td onClick={(e) => e.stopPropagation()}>
                <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => onToggle(transaction.transactionID)}
                />
            </td>
            <td>{transaction.date.toLocaleDateString()}</td>
            <td>{transaction.payee}</td>
            <td>{categoryName}</td>
            <td>{transaction.memo}</td>
            {transaction.transactionType === "+" ? <td>{transaction.amount}</td> : <td></td>}
            {transaction.transactionType === "-" ? <td>{transaction.amount}</td> : <td></td>}
            <td></td>
        </tr>
    )
}

export default TransactionRow
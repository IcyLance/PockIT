import { useState } from "react"
import type { Transaction } from "../ts/interfaces"
import AddTransacrionBtn from "./AddTransactionBtn"

interface TransactionProps {
    transaction: Transaction
    selected: boolean
    onToggle: (id: Transaction["transactionID"]) => void
}

const TransactionRow = ({ transaction, selected, onToggle }: TransactionProps) => {
    const [editable, setEditable] = useState(false)
    return (
        editable ? <AddTransacrionBtn t={transaction} onDone={() => {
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
            <td>{transaction.categoryID}</td>
            <td>{transaction.memo}</td>
            {transaction.transactionType === "+" ? <td>{transaction.amount}</td> : <td></td>}
            {transaction.transactionType === "-" ? <td>{transaction.amount}</td> : <td></td>}
            <td></td>
        </tr>
    )
}

export default TransactionRow
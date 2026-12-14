import { useState } from "react"
import { Lock } from "lucide-react"
import { format } from "date-fns"
import currency from "currency.js"
import type { Transaction } from "../ts/interfaces"
import AddTransactionBtn from "./AddTransactionBtn"
import EditButton from "./EditButton"
import SplitEditor from "./SplitEditor"
import Modal from "./Modal"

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

    if(transaction.locked){
        onToggle = () => {}
    }
    const closeEditor = () => {
        setSplitting(false)
        setEditable(false)
        if (selected) onToggle(transaction.transactionID)
    }

    return (
        <>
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
                {!transaction.locked && <EditButton
                    label={`Edit transaction for ${transaction.payee}`}
                    onEdit={(event) => {
                        event.stopPropagation()
                        setEditable(true)
                    }}
                />}
            </td>
        </tr>
        {editable && !splitting && (
            <AddTransactionBtn t={transaction} onSplit={() => setSplitting(true)} onDone={closeEditor} />
        )}
        {splitting && (
            <Modal isOpen onClose={closeEditor}>
                <SplitEditor lines={[transaction]} onDone={closeEditor} />
            </Modal>
        )}
        </>
    )
}

export default TransactionRow
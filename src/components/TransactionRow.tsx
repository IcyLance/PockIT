import type { Transaction } from "../ts/interfaces"

interface TransactionProps {
    transaction: Transaction
    selected: boolean
    onToggle: (id: Transaction["transactionID"]) => void
}

const TransactionRow = ({ transaction, selected, onToggle }: TransactionProps) => {
    return (
        <tr>
            <td>
                <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => onToggle(transaction.transactionID)}
                />
            </td>
            <td>{transaction.date.toDateString()}</td>
            <td>{transaction.payee}</td>
            <td>{transaction.categoryID}</td>
            <td>{transaction.memo}</td>
            {transaction.transactionType === "+" ? <td>{transaction.amount}</td> : <td></td>}
            {transaction.transactionType === "-" ? <td>{transaction.amount}</td> : <td></td>}
        </tr>
    )
}

export default TransactionRow
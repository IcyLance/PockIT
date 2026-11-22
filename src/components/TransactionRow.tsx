import type { Transaction } from "../ts/interfaces"

interface TransactionProps {
    transaction: Transaction
}


const TransactionRow = ({transaction}: TransactionProps) => {
    return(
        <tr key={transaction.transactionID}>
            <td><input type="checkbox"/></td>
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
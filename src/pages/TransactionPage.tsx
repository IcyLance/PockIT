import { useBudgetStore } from "../ts/store";
import TransactionRow from "../components/TransactionRow";
import AddTransacrionBtn from "../components/AddTransactionBtn";
import { useParams } from "react-router";
import type { Transaction } from "../ts/interfaces";




const TransactionPage = () => {
    const transactions = useBudgetStore((s) => s.transactions);
    const {id} = useParams()
    const accountTransactions: Transaction[] = transactions.filter(t => t.accountID === id)
    console.log(accountTransactions)
    return(
        <>
        

        <table>
            <thead>
                <tr>
                    <th style={{backgroundColor: "rgb(191, 181, 175)"}}>select</th>
                    <th style={{backgroundColor: "rgb(191, 181, 175)"}}>date</th>
                    <th style={{backgroundColor: "rgb(191, 181, 175)"}}>payee</th>
                    <th style={{backgroundColor: "rgb(191, 181, 175)"}}>category</th>
                    <th style={{backgroundColor: "rgb(191, 181, 175)"}}>memo</th>
                    <th style={{backgroundColor: "rgb(191, 181, 175)"}}>inflow</th>
                    <th style={{backgroundColor: "rgb(191, 181, 175)"}}>outflow</th>
                </tr>
            </thead>
            <tbody>
                <AddTransacrionBtn/>
                {accountTransactions.toReversed().map((t) => (
                    <TransactionRow transaction={t}/>
                ))}
            </tbody>

            
        </table>
        </>
    )
    
}

export default TransactionPage
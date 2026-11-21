import { useBudgetStore } from "../ts/store";
import TransactionRow from "../components/TransactionRow";
import AddTransacrionBtn from "../components/AddTransactionBtn";




const TransactionPage = () => {
    const transactions = useBudgetStore((s) => s.transactions);

    
    return(
        <>
        

        <table>
            <tr>
                <th style={{backgroundColor: "rgb(191, 181, 175)"}}>date</th>
                <th style={{backgroundColor: "rgb(191, 181, 175)"}}>payee</th>
                <th style={{backgroundColor: "rgb(191, 181, 175)"}}>category</th>
                <th style={{backgroundColor: "rgb(191, 181, 175)"}}>memo</th>
                <th style={{backgroundColor: "rgb(191, 181, 175)"}}>inflow</th>
                <th style={{backgroundColor: "rgb(191, 181, 175)"}}>outflow</th>
            </tr>
            <AddTransacrionBtn/>
            {transactions.toReversed().map((t) => (
                <TransactionRow transaction={t}/>
            ))}

            
        </table>
        </>
    )
    
}

export default TransactionPage
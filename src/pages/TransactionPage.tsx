import { useRef, useState, type ReactNode } from "react";
import type {Transaction} from "../ts/interfaces"
import { useBudgetStore } from "../ts/store";
import Select from "react-select";


function successSubmit( t: Transaction, addTransaction: { (tx: Transaction): void; (arg0: Transaction): void; } ) {  // submit to database / add transaction to page

    alert(`${t.transactionType}${Math.abs(t.amount)} from ${t.payee} on ${t.date.toDateString()}`)
    addTransaction(t);
}

const TransactionPage = () => {

    const payeeInput = useRef<HTMLInputElement>(null)
    const amountInput = useRef<HTMLInputElement>(null)
    const typeInput = useRef("+")
    const dateInput = useRef<HTMLInputElement>(null)
    const memoInput = useRef<HTMLInputElement>(null)
    const accInput = useRef<string>("")

    const transactions = useBudgetStore((s) => s.transactions);
    const addTransaction = useBudgetStore((s) => s.addTransaction);
    const accounts = useBudgetStore((s) => s.accounts);

    const accountOptions = accounts.map((a) => {
        return {value: a.accountID, label: a.name}
    })

    return(
        <>
        <input type="text" ref={payeeInput} placeholder="payee"></input>
        <input type="number" ref={amountInput} placeholder="amount"></input>
        {/* <input type="text" ref={typeInput} placeholder="+/-"></input> */}
        <input type="date" ref={dateInput} ></input>
        <Select options={accountOptions} onChange={(s) => { s ? accInput.current = s.value : accInput.current = ""}}></Select>
        <input type="text" ref={memoInput} placeholder="memo"></input>

        <button onClick={() => {
            // validation
            if(!payeeInput.current || payeeInput.current.value == ""){
                alert("please add a payee" )
                return
            }
            if(!amountInput.current || amountInput.current.value == "0"){
                alert("please add a value != 0" )
                return
            }
            if(!dateInput.current || dateInput.current.value == ""){
                alert("please add a date to the transaction")
                return
            }
            if(!accInput.current || accInput.current == ""){
                alert("please select an account")
                return
            }
            if(Number(amountInput.current.value) < 0){
                typeInput.current = "-"
            }
            successSubmit({
        transactionID: Math.random().toString(),
        accountID: "1",
        payee: payeeInput.current.value,
        amount: Number(amountInput.current.value),
        transactionType: typeInput.current,
        date: new Date(dateInput.current.value),
        locked: false,
        duplicate: false,
        categoryID: "",
        memo: ""}, addTransaction)

        }}>Submit</button>

        <div>
            <h2>Transactions:</h2>
            {transactions.map((t) => (
            <p key={t.transactionID}>
                {t.payee}: {t.transactionType}{Math.abs(t.amount)}
            </p>
            ))}
            
        </div>
        </>
    )
    
}

export default TransactionPage
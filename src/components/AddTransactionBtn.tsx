import { useRef, type RefObject } from "react"
import Select from "react-select"
import { useBudgetStore } from "../ts/store"
import type { Transaction } from "../ts/interfaces"


function submit(payeeInput: RefObject<HTMLInputElement | null>, amountInput: RefObject<HTMLInputElement | null>, typeInput: RefObject<string>, dateInput: RefObject<HTMLInputElement | null>, memoInput: RefObject<HTMLInputElement | null>, accInput: RefObject<string>, categoryInput: RefObject<string>, addTransaction: (tx: Transaction) => void): void {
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
    }if(!categoryInput.current || categoryInput.current == ""){
        alert("please select a category")
        return
    }
    if(!memoInput.current){
        return;
    }

    if(Number(amountInput.current.value) < 0){
        typeInput.current = "-"
    }
    successSubmit({
        transactionID: Math.random().toString(),
        accountID: accInput.current,
        payee: payeeInput.current.value,
        amount: Number(amountInput.current.value),
        transactionType: typeInput.current,
        date: new Date(dateInput.current.value),
        locked: false,
        duplicate: false,
        categoryID: categoryInput.current,
        memo: memoInput.current.value}, addTransaction)

}
function successSubmit( t: Transaction, addTransaction: { (tx: Transaction): void; (arg0: Transaction): void; } ) {  // submit to database / add transaction to page
    alert(`${t.transactionType}${Math.abs(t.amount)} from ${t.payee} on ${t.date.toDateString()}`)
    addTransaction(t);
}

const AddTransacrionBtn = () => {
    const payeeInput = useRef<HTMLInputElement>(null)
    const amountInput = useRef<HTMLInputElement>(null)
    const typeInput = useRef("+")
    const dateInput = useRef<HTMLInputElement>(null)
    const memoInput = useRef<HTMLInputElement>(null)
    const accInput = useRef<string>("")
    const categoryInput = useRef<string>("")

    const addTransaction = useBudgetStore((s) => s.addTransaction);
    const accounts = useBudgetStore((s) => s.accounts);
    const categories = useBudgetStore((s) => s.categories);

    const accountOptions = accounts.map((a) => {
        return {value: a.accountID, label: a.name}
    })
    const categoryOptions = categories.map((c) => {
        return {value: c.categoryID, label: c.name}
    })

    return(
        <>
        <tr>
            <td>
                <input type="checkbox" defaultChecked></input>
            </td>
            <td>
                <input type="date" ref={dateInput} ></input>
            </td>
            <td>
                <input type="text" ref={payeeInput} placeholder="payee"></input>
            </td>
            <td>
                <Select options={categoryOptions} placeholder={"Select category..."} onChange={(s) => { s ? categoryInput.current = s.value : categoryInput.current = ""}}></Select>
            </td>
            <td>
                <input type="text" ref={memoInput} placeholder="memo"></input>
            </td>
            <td>
                <input type="number" ref={amountInput} placeholder="amount"></input>
            </td>
            
            <td>
                <Select options={accountOptions} placeholder={"Select account..."} onChange={(s) => { s ? accInput.current = s.value : accInput.current = ""}}></Select>
            </td>
            
            <td>
                <button onClick={() => {submit(payeeInput, amountInput, typeInput, dateInput, memoInput, accInput, categoryInput, addTransaction)}}>Submit</button>
            </td>
        </tr>

        </>
    )
}

export default AddTransacrionBtn
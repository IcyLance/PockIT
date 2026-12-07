import { useRef, type RefObject } from "react"
import Select from "react-select"
import type { StylesConfig } from "react-select"
import { useBudgetStore } from "../ts/store"
import type { Transaction } from "../ts/interfaces"

interface AddTransacrionBtnProps {
    t?: Transaction
    onDone?: () => void
}

type SelectOption = { value: string; label: string }

const selectStyles: StylesConfig<SelectOption, false> = {
    menuPortal: (base) => ({ ...base, zIndex: 1100 }),
}

function submit(payeeInput: RefObject<HTMLInputElement | null>, amountInput: RefObject<HTMLInputElement | null>, typeInput: RefObject<string>, dateInput: RefObject<HTMLInputElement | null>, memoInput: RefObject<HTMLInputElement | null>, accInput: RefObject<string>, categoryInput: RefObject<string>, handleSave: (tx: Transaction) => void): void {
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
        memo: memoInput.current.value}, handleSave)

}
function successSubmit( t: Transaction, handleSave: { (tx: Transaction): void; (arg0: Transaction): void; } ) {  // submit to database / add transaction to page
    alert(`${t.transactionType}${Math.abs(t.amount)} from ${t.payee} on ${t.date.toDateString()}`)
    handleSave(t);
}

const AddTransacrionBtn = ({t, onDone}: AddTransacrionBtnProps) => {
    const payeeInput = useRef<HTMLInputElement>(null)
    const amountInput = useRef<HTMLInputElement>(null)
    const typeInput = useRef("+")
    const dateInput = useRef<HTMLInputElement>(null)
    const memoInput = useRef<HTMLInputElement>(null)
    const accInput = useRef<string>("")
    const categoryInput = useRef<string>("")
    const menuPortalTarget = typeof document === "undefined" ? undefined : document.body

    const addTransaction = useBudgetStore((s) => s.addTransaction);
    const updateTransaction = useBudgetStore((s) => s.updateTransaction);
    const accounts = useBudgetStore((s) => s.accounts);
    const categories = useBudgetStore((s) => s.categories);

    const accountOptions = accounts.map((a) => {
        return {value: a.accountID, label: a.name}
    })
    const categoryOptions = categories.map((c) => {
        return {value: c.categoryID, label: c.name}
    })


    const handleSave = (tx: Transaction) => {
        if (t) {
            // keep the original ID so we update the row instead of duplicating it
            updateTransaction(t.transactionID, { ...tx, transactionID: t.transactionID })
            onDone?.()
        } else {
            addTransaction(tx)
            
        }
    }

    if(t){
        accInput.current = t.accountID
        categoryInput.current = t.categoryID
        return(
            <>
            <tr>
                <td>
                    <input type="checkbox" defaultChecked></input>
                </td>
                <td>
                    <input type="date" ref={dateInput} defaultValue={t.date.toISOString().split('T')[0]} ></input>
                </td>
                <td>
                    <input type="text" ref={payeeInput} placeholder="payee" defaultValue={t.payee}></input>
                </td>
                <td>
                    <Select classNamePrefix="workspace-select" styles={selectStyles} menuPortalTarget={menuPortalTarget} menuPosition="fixed" defaultValue={categoryOptions.find((o) => o.value === t.categoryID) ?? null} options={categoryOptions} placeholder={"Select category..."} onChange={(s) => { categoryInput.current = s?.value ?? "" }}></Select>
                </td>
                <td>
                    <input type="text" ref={memoInput} defaultValue={t.memo} placeholder="memo"></input>
                </td>
                <td>
                    <input type="number" ref={amountInput} defaultValue={t.amount} placeholder="amount"></input>
                </td>
                
                <td>
                    <Select classNamePrefix="workspace-select" styles={selectStyles} menuPortalTarget={menuPortalTarget} menuPosition="fixed" defaultValue={accountOptions.find((o) => o.value === t.accountID) ?? null} options={accountOptions}  placeholder={"Select account..."} onChange={(s) => { accInput.current = s?.value ?? "" }}></Select>
                </td>
                
                <td>
                    <button onClick={() => {submit(payeeInput, amountInput, typeInput, dateInput, memoInput, accInput, categoryInput, handleSave)}}>Submit</button>
                    <button onClick={() => onDone?.()}>Cancel</button>
                </td>
            </tr>
            </>
        )
    }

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
                <Select classNamePrefix="workspace-select" styles={selectStyles} menuPortalTarget={menuPortalTarget} menuPosition="fixed" options={categoryOptions} placeholder={"Select category..."} onChange={(s) => { categoryInput.current = s?.value ?? "" }}></Select>
            </td>
            <td>
                <input type="text" ref={memoInput} placeholder="memo"></input>
            </td>
            <td>
                <input type="number" ref={amountInput} placeholder="amount"></input>
            </td>
            
            <td>
                <Select classNamePrefix="workspace-select" styles={selectStyles} menuPortalTarget={menuPortalTarget} menuPosition="fixed" options={accountOptions} placeholder={"Select account..."} onChange={(s) => { accInput.current = s?.value ?? "" }}></Select>
            </td>
            
            <td>
                <button onClick={() => {submit(payeeInput, amountInput, typeInput, dateInput, memoInput, accInput, categoryInput, handleSave)}}>Submit</button>
            </td>
        </tr>

        </>
    )
}

export default AddTransacrionBtn
import { useRef, useState, type RefObject } from "react"
import Select from "react-select"
import type { SelectInstance, StylesConfig } from "react-select"
import { useParams } from "react-router"
import { useBudgetStore } from "../ts/store"
import type { Transaction } from "../ts/interfaces"
import SplitEditor from "./SplitEditor"
import ConfirmationDialog from "./ConfirmationDialog"


interface AddTransactionBtnProps {
    t?: Transaction
    selected?: boolean
    onToggle?: () => void
    onDone?: () => void
    onSplit?: () => void
}

type SelectOption = { value: string; label: string }

const selectStyles: StylesConfig<SelectOption, false> = {
    container: (base) => ({
        ...base,
        width: "50%",
        minWidth: 0,
    }),
    control: (base) => ({
        ...base,
        width: "50%",
        minWidth: 0,
    }),
    valueContainer: (base) => ({
        ...base,
        overflow: "hidden",
    }),
    singleValue: (base) => ({
        ...base,
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap",
    }),
    menuPortal: (base) => ({
        ...base,
        zIndex: 1100,
    }),
}

function submit(payeeInput: RefObject<HTMLInputElement | null>, amountInput: RefObject<HTMLInputElement | null>, typeInput: RefObject<string>, dateInput: RefObject<HTMLInputElement | null>, memoInput: RefObject<HTMLInputElement | null>, accInput: RefObject<string>, categoryInput: RefObject<string>, handleSave: (tx: Transaction) => void): void {
    // validation
    if(!payeeInput.current || payeeInput.current.value == ""){
        alert("please add a payee" )
        return
    }
    if(!amountInput.current || Number(amountInput.current.value) === 0){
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
    if(!categoryInput.current || categoryInput.current == ""){
        alert("please select a category")
        return
    }
    if(!memoInput.current){
        return;
    }

    // set it both ways so editing -5 to 5 doesn't leave a stale "-"
    typeInput.current = Number(amountInput.current.value) < 0 ? "-" : "+"

    successSubmit({
        transactionID: crypto.randomUUID(),
        accountID: accInput.current,
        payee: payeeInput.current.value,
        amount: Number(amountInput.current.value),
        transactionType: typeInput.current,
        date: new Date(dateInput.current.value),
        locked: false,
        splitID: null,
        categoryID: categoryInput.current,
        memo: memoInput.current.value}, handleSave)
}

function successSubmit(t: Transaction, handleSave: (tx: Transaction) => void) {
    handleSave(t)
}

const AddTransactionBtn = ({t, selected = false, onToggle, onDone, onSplit}: AddTransactionBtnProps) => {
    const { id } = useParams();
    
    const payeeInput = useRef<HTMLInputElement>(null)
    const amountInput = useRef<HTMLInputElement>(null)
    const typeInput = useRef("+")
    const dateInput = useRef<HTMLInputElement>(null)
    const memoInput = useRef<HTMLInputElement>(null)
    const accInput = useRef<string>(id ? id : (t?.accountID ?? ""))
    const categoryInput = useRef<string>(t?.categoryID ?? "")
    const categorySelect = useRef<SelectInstance<SelectOption, false>>(null)
    const accountSelect = useRef<SelectInstance<SelectOption, false>>(null)
    const [saving, setSaving] = useState(false)
    const menuPortalTarget = typeof document === "undefined" ? undefined : document.body

    const [pendingTransaction, setPendingTransaction] = useState<Transaction | null>(null)

    // only used in "add" mode: swaps the add row for a blank split editor
    const [splitting, setSplitting] = useState(false)

    const addTransaction = useBudgetStore((s) => s.addTransaction);
    const replaceTransactions = useBudgetStore((s) => s.replaceTransactions);
    const accounts = useBudgetStore((s) => s.accounts);
    const categories = useBudgetStore((s) => s.categories);

    const accountOptions = accounts.map((a) => ({ value: a.accountID, label: a.name }))
    const categoryOptions = categories.map((c) => ({ value: c.categoryID, label: c.name }))

    const handleSave = (tx: Transaction) => {
        if (t) {
            // keep the original ID, split link and lock state so we update the row, not replace its identity
            replaceTransactions([t.transactionID], [{
                ...tx,
                transactionID: t.transactionID,
                splitID: t.splitID,
                locked: t.locked,
            }])
            onDone?.()
        } else {
            addTransaction(tx)
        }
    }

    const confirmation = pendingTransaction && (
        <ConfirmationDialog
            title="Confirm transaction?"
            description={`${pendingTransaction.transactionType}${Math.abs(pendingTransaction.amount)} from ${pendingTransaction.payee} on ${pendingTransaction.date.toDateString()}`}
            confirmLabel="Save"
            onCancel={() => setPendingTransaction(null)}
            busy={saving}
            onConfirm={async () => {
                if (t) {
                    setPendingTransaction(null)
                    handleSave(pendingTransaction)
                    return
                }

                setSaving(true)
                try {
                    await addTransaction(pendingTransaction)

                    if (dateInput.current) dateInput.current.value = ""
                    if (payeeInput.current) payeeInput.current.value = ""
                    if (memoInput.current) memoInput.current.value = ""
                    if (amountInput.current) amountInput.current.value = ""

                    categorySelect.current?.clearValue()
                    accountSelect.current?.clearValue()
                    categoryInput.current = ""
                    if (!id) accInput.current = ""

                    setPendingTransaction(null)
                } catch (error) {
                    alert(error instanceof Error ? error.message : "Unable to save transaction.")
                } finally {
                    setSaving(false)
                }
            }}
        />
    )

    if (splitting && !t) {
        return <SplitEditor lines={[]} onDone={() => setSplitting(false)} />
    }

    if(t){
        return(
            <>
            {confirmation}
            <tr>
                <td>
                    <input type="checkbox" checked={selected} onChange={onToggle} aria-label="Select transaction"></input>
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
                    {!id && <Select classNamePrefix="workspace-select" styles={selectStyles} menuPortalTarget={menuPortalTarget} menuPosition="fixed" defaultValue={accountOptions.find((o) => o.value === t.accountID) ?? null} options={accountOptions}  placeholder={"Select account..."} onChange={(s) => { accInput.current = s?.value ?? "" }}></Select>}
                </td>

                <td>
                    <button onClick={() => {submit(payeeInput, amountInput, typeInput, dateInput, memoInput, accInput, categoryInput, setPendingTransaction)}}>Submit</button>
                    {onSplit && <button onClick={onSplit}>Split</button>}
                    <button onClick={() => onDone?.()}>Cancel</button>
                </td>
            </tr>
            </>
        )
    }

    return(
        <>
        {confirmation}
        <tr>
            <td>
                <input type="date" ref={dateInput} ></input>
            </td>
            <td>
                <input type="text" ref={payeeInput} placeholder="payee"></input>
            </td>
            <td>
                <Select classNamePrefix="workspace-select" styles={selectStyles} menuPortalTarget={menuPortalTarget} menuPosition="fixed" options={categoryOptions} ref={categorySelect} placeholder={"Select category..."} onChange={(s) => { categoryInput.current = s?.value ?? "" }}></Select>
            </td>
            <td>
                <input type="text" ref={memoInput} placeholder="memo"></input>
            </td>
            <td>
                <input type="number" ref={amountInput} placeholder="amount"></input>
            </td>

            <td>
                {!id && <Select classNamePrefix="workspace-select" styles={selectStyles} menuPortalTarget={menuPortalTarget} menuPosition="fixed" options={accountOptions} ref={accountSelect} placeholder={"Select account..."} onChange={(s) => { accInput.current = s?.value ?? "" }}></Select>}
            </td>

            <td>
                <button onClick={() => {submit(payeeInput, amountInput, typeInput, dateInput, memoInput, accInput, categoryInput, setPendingTransaction)}}>Submit</button>
                <button onClick={() => setSplitting(true)}>Split</button>
            </td>
        </tr>
        </>
    )
}

export default AddTransactionBtn
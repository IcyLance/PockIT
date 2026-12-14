import { useRef, useState, type RefObject } from "react"
import Select from "react-select"
import type { SelectInstance } from "react-select"
import { useParams } from "react-router"
import { useBudgetStore } from "../ts/store"
import type { Transaction } from "../ts/interfaces"
import SplitEditor from "./SplitEditor"
import ConfirmationDialog from "./ConfirmationDialog"
import Modal from "./Modal"


interface AddTransactionBtnProps {
    t?: Transaction
    onDone?: () => void
    onSplit?: () => void
}

type SelectOption = { value: string; label: string }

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

const AddTransactionBtn = ({t, onDone, onSplit}: AddTransactionBtnProps) => {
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
    return (
        <Modal isOpen onClose={() => setSplitting(false)}>
            <SplitEditor
                lines={[]}
                onDone={() => setSplitting(false)}
                onSubmitted={() => onDone?.()}
            />
        </Modal>
    )
}

    return (
        <>
            {confirmation}

            <Modal isOpen={!pendingTransaction} onClose={() => onDone?.()}>
                <form
                    className="workspace-form"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="add-transaction-title"
                    onSubmit={(event) => {
                        event.preventDefault()
                        submit(
                            payeeInput, amountInput, typeInput, dateInput,
                            memoInput, accInput, categoryInput, setPendingTransaction
                        )
                    }}
                >
                    <h2 id="add-transaction-title">{t ? "Edit transaction" : "Add transaction"}</h2>

                    <label htmlFor="transaction-date">Date</label>
                    <input id="transaction-date" type="date" ref={dateInput} defaultValue={t?.date.toISOString().split("T")[0]} />

                    <label htmlFor="transaction-payee">Payee</label>
                    <input id="transaction-payee" type="text" ref={payeeInput} defaultValue={t?.payee} />

                    <label htmlFor="transaction-category">Category</label>
                    <Select
                        inputId="transaction-category"
                        classNamePrefix="workspace-select"
                        ref={categorySelect}
                        defaultValue={categoryOptions.find((o) => o.value === t?.categoryID) ?? null}
                        options={categoryOptions}
                        placeholder="Select category..."
                        onChange={(s) => { categoryInput.current = s?.value ?? "" }}
                    />

                    <label htmlFor="transaction-memo">Memo</label>
                    <input id="transaction-memo" type="text" ref={memoInput} defaultValue={t?.memo} />

                    <label htmlFor="transaction-amount">Amount</label>
                    <input id="transaction-amount" type="number" step="any" ref={amountInput} defaultValue={t?.amount} />

                    {!id && (
                        <>
                            <label htmlFor="transaction-account">Account</label>
                            <Select
                                inputId="transaction-account"
                                classNamePrefix="workspace-select"
                                ref={accountSelect}
                                defaultValue={accountOptions.find((o) => o.value === t?.accountID) ?? null}
                                options={accountOptions}
                                placeholder="Select account..."
                                onChange={(s) => { accInput.current = s?.value ?? "" }}
                            />
                        </>
                    )}

                    <div className="workspace-form-actions">
                        <button type="button" className="workspace-button" onClick={() => onDone?.()}>
                            Cancel
                        </button>
                        <button type="button" className="workspace-button" onClick={() => t ? onSplit?.() : setSplitting(true)}>
                            Split
                        </button>
                        <button type="submit" className="workspace-button workspace-button-primary">
                            Submit
                        </button>
                    </div>
                </form>
            </Modal>
        </>
    )
}

export default AddTransactionBtn
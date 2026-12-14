import { useId, useState } from "react"
import Select from "react-select"
import { useBudgetStore } from "../ts/store"
import type { Transaction } from "../ts/interfaces"
import Modal from "./Modal"

interface SplitEditorProps {
    lines: Transaction[]          // existing split lines, [singleTransaction] to start a split, or [] to create a new one
    onDone: () => void
    onSubmitted?: () => void
}

interface LineDraft {
    key: string                   // becomes the transactionID
    categoryID: string
    memo: string
    amount: string                // string so typing "-" or "1." works
}

const cents = (n: number) => Math.round(n * 100)

const blankLine = (): LineDraft => ({ key: crypto.randomUUID(), categoryID: "", memo: "", amount: "" })

const SplitEditor = ({ lines, onDone, onSubmitted }: SplitEditorProps) => {
    const formId = useId()
    const first: Transaction | undefined = lines[0]   // undefined when creating a new split
    const accounts = useBudgetStore((s) => s.accounts)
    const categories = useBudgetStore((s) => s.categories)
    const replaceTransactions = useBudgetStore((s) => s.replaceTransactions)

    const accountOptions = accounts.map((a) => ({ value: a.accountID, label: a.name }))
    const categoryOptions = categories.map((c) => ({ value: c.categoryID, label: c.name }))

    const [date, setDate] = useState((first?.date ?? new Date()).toISOString().split("T")[0])
    const [payee, setPayee] = useState(first?.payee ?? "")
    const [accountID, setAccountID] = useState(first?.accountID ?? "")
    const [total, setTotal] = useState(
        lines.length ? String(lines.reduce((s, l) => s + l.amount, 0)) : ""
    )
    const [drafts, setDrafts] = useState<LineDraft[]>(
        lines.length
            ? lines.map((l) => ({
                  key: l.transactionID,
                  categoryID: l.categoryID ?? "",
                  memo: l.memo ?? "",
                  amount: String(l.amount),
              }))
            : [blankLine(), blankLine()]
    )
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState("")

    const updateDraft = (key: string, patch: Partial<LineDraft>) =>
        setDrafts((ds) => ds.map((d) => (d.key === key ? { ...d, ...patch } : d)))

    const addLine = () => setDrafts((ds) => [...ds, blankLine()])

    const removeLine = (key: string) =>
        setDrafts((ds) => ds.filter((d) => d.key !== key))

    const allocated = drafts.reduce((s, d) => s + (Number(d.amount) || 0), 0)
    const remaining = cents(Number(total) || 0) - cents(allocated)

    const save = async () => {
        if (saving) return
        if (!payee) return alert("please add a payee")
        if (!date) return alert("please add a date")
        if (!accountID) return alert("please select an account")
        if (drafts.some((d) => !d.categoryID)) return alert("every line needs a category")
        if (drafts.some((d) => !Number(d.amount))) return alert("every line needs an amount != 0")
        if (remaining !== 0) return alert("the lines must add up to the total")

        // one line left = no longer a split
        const splitID = drafts.length > 1 ? (first?.splitID ?? crypto.randomUUID()) : null

        const newLines: Transaction[] = drafts.map((d) => {
            const amount = Number(d.amount)
            return {
                transactionID: d.key,
                accountID,
                payee,
                amount,
                transactionType: amount < 0 ? "-" : "+",
                date: new Date(date),
                locked: first?.locked ?? false,
                splitID,
                categoryID: d.categoryID,
                memo: d.memo,
            }
        })

        setSaving(true)
        setError("")
        try {
            await replaceTransactions(lines.map((l) => l.transactionID), newLines)
            if (onSubmitted) onSubmitted()
            else onDone()
        } catch (err) {
            console.error("Failed to save split transaction:", err)
            setError("Unable to save the split transaction. Please try again.")
        } finally {
            setSaving(false)
        }
    }

    return (
        <Modal isOpen onClose={() => { if (!saving) onDone() }}>
            <form
                className="workspace-form split-transaction-form"
                role="dialog"
                aria-modal="true"
                aria-busy={saving}
                aria-labelledby={`${formId}-title`}
                onSubmit={(event) => {
                    event.preventDefault()
                    void save()
                }}
            >
                <h2 id={`${formId}-title`}>Split transaction</h2>
                <div className="split-transaction-details">
                    <div className="split-transaction-field">
                        <label htmlFor={`${formId}-date`}>Date</label>
                        <input id={`${formId}-date`} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                    </div>
                    <div className="split-transaction-field">
                        <label htmlFor={`${formId}-payee`}>Payee</label>
                        <input id={`${formId}-payee`} type="text" value={payee} onChange={(e) => setPayee(e.target.value)} />
                    </div>
                    <div className="split-transaction-field">
                        <label htmlFor={`${formId}-account`}>Account</label>
                        <Select
                            inputId={`${formId}-account`}
                            classNamePrefix="workspace-select"
                            menuPortalTarget={typeof document === "undefined" ? undefined : document.body}
                            menuPosition="fixed"
                            styles={{ menuPortal: (base) => ({ ...base, zIndex: 1100 }) }}
                            value={accountOptions.find((o) => o.value === accountID) ?? null}
                            options={accountOptions}
                            placeholder="Select account..."
                            onChange={(s) => setAccountID(s ? s.value : "")}
                        />
                    </div>
                    <div className="split-transaction-field">
                        <label htmlFor={`${formId}-total`}>Total amount</label>
                        <input id={`${formId}-total`} type="number" step="any" value={total} onChange={(e) => setTotal(e.target.value)} />
                    </div>
                </div>

                {drafts.map((d, index) => (
                    <fieldset className="split-transaction-line" key={d.key}>
                        <legend>Split {index + 1}</legend>
                        <div className="split-transaction-field">
                            <label htmlFor={`${formId}-${d.key}-category`}>Category</label>
                            <Select
                                inputId={`${formId}-${d.key}-category`}
                                classNamePrefix="workspace-select"
                                menuPortalTarget={typeof document === "undefined" ? undefined : document.body}
                                menuPosition="fixed"
                                styles={{ menuPortal: (base) => ({ ...base, zIndex: 1100 }) }}
                                value={categoryOptions.find((o) => o.value === d.categoryID) ?? null}
                                options={categoryOptions}
                                placeholder="Select category..."
                                onChange={(s) => updateDraft(d.key, { categoryID: s ? s.value : "" })}
                            />
                        </div>
                        <div className="split-transaction-field">
                            <label htmlFor={`${formId}-${d.key}-memo`}>Memo</label>
                            <input id={`${formId}-${d.key}-memo`} type="text" value={d.memo}
                                onChange={(e) => updateDraft(d.key, { memo: e.target.value })} />
                        </div>
                        <div className="split-transaction-field">
                            <label htmlFor={`${formId}-${d.key}-amount`}>Amount</label>
                            <input id={`${formId}-${d.key}-amount`} type="number" step="any" value={d.amount}
                                onChange={(e) => updateDraft(d.key, { amount: e.target.value })} />
                        </div>
                        <button type="button" className="workspace-button" onClick={() => removeLine(d.key)} disabled={saving || drafts.length === 1}>
                            Remove split
                        </button>
                    </fieldset>
                ))}

                <div className="split-transaction-footer">
                    <button type="button" className="workspace-button" onClick={addLine} disabled={saving}>+ Add line</button>
                    <p>Remaining: {(remaining / 100).toFixed(2)}</p>
                    <div className="workspace-form-actions">
                        <button type="button" className="workspace-button" onClick={onDone} disabled={saving}>Cancel</button>
                        <button type="submit" className="workspace-button workspace-button-primary" disabled={saving}>
                            {saving ? "Saving..." : "Submit"}
                        </button>
                    </div>
                </div>
                {error && <p role="alert">{error}</p>}
            </form>
        </Modal>
    )
}

export default SplitEditor
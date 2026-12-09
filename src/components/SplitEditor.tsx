import { useState } from "react"
import Select from "react-select"
import { useBudgetStore } from "../ts/store"
import type { Transaction } from "../ts/interfaces"

interface SplitEditorProps {
    lines: Transaction[]          // existing split lines, [singleTransaction] to start a split, or [] to create a new one
    onDone: () => void
}

interface LineDraft {
    key: string                   // becomes the transactionID
    categoryID: string
    memo: string
    amount: string                // string so typing "-" or "1." works
}

const cents = (n: number) => Math.round(n * 100)

const blankLine = (): LineDraft => ({ key: crypto.randomUUID(), categoryID: "", memo: "", amount: "" })

const SplitEditor = ({ lines, onDone }: SplitEditorProps) => {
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
                  categoryID: l.categoryID,
                  memo: l.memo ?? "",
                  amount: String(l.amount),
              }))
            : [blankLine(), blankLine()]
    )

    const updateDraft = (key: string, patch: Partial<LineDraft>) =>
        setDrafts((ds) => ds.map((d) => (d.key === key ? { ...d, ...patch } : d)))

    const addLine = () => setDrafts((ds) => [...ds, blankLine()])

    const removeLine = (key: string) =>
        setDrafts((ds) => ds.filter((d) => d.key !== key))

    const allocated = drafts.reduce((s, d) => s + (Number(d.amount) || 0), 0)
    const remaining = cents(Number(total) || 0) - cents(allocated)

    const save = () => {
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

        // for a brand new split `lines` is empty, so nothing is removed
        replaceTransactions(lines.map((l) => l.transactionID), newLines)
        onDone()
    }

    return (
        <>
            <tr>
                <td></td>
                <td><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></td>
                <td><input type="text" value={payee} placeholder="payee" onChange={(e) => setPayee(e.target.value)} /></td>
                <td>
                    <Select
                        classNamePrefix="workspace-select"
                        value={accountOptions.find((o) => o.value === accountID) ?? null}
                        options={accountOptions}
                        placeholder="Select account..."
                        onChange={(s) => setAccountID(s ? s.value : "")}
                    />
                </td>
                <td>Total</td>
                <td colSpan={2}>
                    <input type="number" value={total} onChange={(e) => setTotal(e.target.value)} />
                </td>
            </tr>

            {drafts.map((d) => (
                <tr key={d.key}>
                    <td></td><td></td><td></td>
                    <td>
                        <Select
                            classNamePrefix="workspace-select"
                            value={categoryOptions.find((o) => o.value === d.categoryID) ?? null}
                            options={categoryOptions}
                            placeholder="Select category..."
                            onChange={(s) => updateDraft(d.key, { categoryID: s ? s.value : "" })}
                        />
                    </td>
                    <td>
                        <input type="text" value={d.memo} placeholder="memo"
                            onChange={(e) => updateDraft(d.key, { memo: e.target.value })} />
                    </td>
                    <td>
                        <input type="number" value={d.amount} placeholder="amount"
                            onChange={(e) => updateDraft(d.key, { amount: e.target.value })} />
                    </td>
                    <td>
                        <button onClick={() => removeLine(d.key)} disabled={drafts.length === 1}>✕</button>
                    </td>
                </tr>
            ))}

            <tr>
                <td></td><td></td><td></td>
                <td><button onClick={addLine}>+ Add line</button></td>
                <td>Remaining: {(remaining / 100).toFixed(2)}</td>
                <td colSpan={2}>
                    <button onClick={save}>Submit</button>
                    <button onClick={onDone}>Cancel</button>
                </td>
            </tr>
        </>
    )
}

export default SplitEditor
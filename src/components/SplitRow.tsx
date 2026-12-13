import { useState } from "react"
import { SquarePen } from "lucide-react"
import type { Transaction } from "../ts/interfaces"
import SplitEditor from "./SplitEditor"
import currency from "currency.js"

interface SplitRowProps {
    lines: Transaction[],
    getCategoryName: (id: string) => string,
    selected: boolean,
    onToggle: () => void
}

const SplitRow = ({ lines, getCategoryName, selected, onToggle }: SplitRowProps) => {
  const [open, setOpen] = useState(false)
  const first = lines[0]
  const net = lines.reduce((s, l) => s + l.amount, 0)
  const netFormat = currency(net).format()

  const [editing, setEditing] = useState(false)

  if (editing) {
    return <SplitEditor lines={lines} onDone={() => { setEditing(false); if (selected) onToggle() }} />
  }

  return (
    <>
      <tr onClick={onToggle}>
        <td onClick={e => e.stopPropagation()}>
          <input type="checkbox" checked={selected} onChange={onToggle} />
        </td>
        <td>{first.date.toLocaleDateString()}</td>
        <td>{first.payee}</td>
        <td onClick={(e) => {
            e.stopPropagation()
            setOpen(o => !o)

        }}>Split ({lines.length})</td>
        <td></td>
        <td>{net > 0 ? netFormat : ""}</td>
        <td>{net < 0 ? netFormat : ""}</td>
        <td>
          <button type="button" className="transaction-edit-button"
            aria-label={`Edit split transaction for ${first.payee}`}
            onClick={(event) => {
              event.stopPropagation()
              setEditing(true)
            }}>
            <SquarePen size={16} aria-hidden="true" /> Edit
          </button>
        </td>
      </tr>
      {open && lines.map(l => (
        <tr key={l.transactionID} onClick={onToggle}>
          <td></td><td></td><td></td>
          <td>{getCategoryName(l.categoryID)}</td>
          <td>{l.memo}</td>
          <td>{l.transactionType === "+" ? currency(l.amount).format() : ""}</td>
          <td>{l.transactionType === "-" ? currency(l.amount).format() : ""}</td>
          <td></td>
        </tr>
      ))}
    </>
  )
}

export default SplitRow
import { useState } from "react"
import { Lock } from "lucide-react"
import type { Transaction } from "../ts/interfaces"
import EditButton from "./EditButton"
import SplitEditor from "./SplitEditor"
import currency from "currency.js"

interface SplitRowProps {
    lines: Transaction[],
    getCategoryName: (id: string | null) => string;
    selected: boolean,
    onToggle: () => void
}

const SplitRow = ({ lines, getCategoryName, selected, onToggle }: SplitRowProps) => {
  const [open, setOpen] = useState(false)
  const first = lines[0]
  const net = lines.reduce((s, l) => s + l.amount, 0)
  const netFormat = currency(net).format()
  const locked = lines.some((line) => line.locked)

  const [editing, setEditing] = useState(false)

  const closeEditor = () => {
    setEditing(false)
    if (selected) onToggle()
  }

  return (
    <>
      <tr onClick={() => { if (!locked) onToggle() }}>
        <td onClick={e => e.stopPropagation()}>
          {locked ? <Lock size={20} /> : <input type="checkbox" checked={selected} onChange={onToggle} />}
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
          {!locked && <EditButton
            label={`Edit split transaction for ${first.payee}`}
            onEdit={(event) => {
              event.stopPropagation()
              setEditing(true)
            }}
          />}
        </td>
      </tr>
      {open && lines.map(l => (
        <tr key={l.transactionID} onClick={() => { if (!locked) onToggle() }}>
          <td></td><td></td><td></td>
          <td>{getCategoryName(l.categoryID)}</td>
          <td>{l.memo}</td>
          <td>{l.transactionType === "+" ? currency(l.amount).format() : ""}</td>
          <td>{l.transactionType === "-" ? currency(l.amount).format() : ""}</td>
          <td></td>
        </tr>
      ))}
      {editing && (
        <SplitEditor lines={lines} onDone={closeEditor} />
      )}
    </>
  )
}

export default SplitRow
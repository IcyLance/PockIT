import { useState } from "react"
import type { Transaction } from "../ts/interfaces"
import EditButton from "./EditButton"
import SplitEditor from "./SplitEditor"
import Modal from "./Modal"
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

  const closeEditor = () => {
    setEditing(false)
    if (selected) onToggle()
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
          <EditButton
            label={`Edit split transaction for ${first.payee}`}
            onEdit={(event) => {
              event.stopPropagation()
              setEditing(true)
            }}
          />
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
      {editing && (
        <Modal isOpen onClose={closeEditor}>
          <SplitEditor lines={lines} onDone={closeEditor} />
        </Modal>
      )}
    </>
  )
}

export default SplitRow
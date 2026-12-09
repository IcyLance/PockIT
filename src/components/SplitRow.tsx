import { useState } from "react"
import type { Transaction } from "../ts/interfaces"
import SplitEditor from "./SplitEditor"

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

  const [editing, setEditing] = useState(false)

  if (editing) {
    return <SplitEditor lines={lines} onDone={() => { setEditing(false); onToggle()}} />
  }

  return (
    <>
      <tr onClick={() => {        
        if(selected)
            setEditing((d) => !d)
        else
            onToggle()
        
      }}>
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
        <td>{net > 0 ? net : ""}</td>
        <td>{net < 0 ? net : ""}</td>
      </tr>
      {open && lines.map(l => (
        <tr key={l.transactionID} onClick={() => {        
        if(selected)
            setEditing((d) => !d)
        else
            onToggle()
        
      }}>
          <td></td><td></td><td></td>
          <td>{getCategoryName(l.categoryID)}</td>
          <td>{l.memo}</td>
          <td>{l.transactionType === "+" ? l.amount : ""}</td>
          <td>{l.transactionType === "-" ? l.amount : ""}</td>
        </tr>
      ))}
    </>
  )
}

export default SplitRow
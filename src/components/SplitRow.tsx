import { useState } from "react"
import type { Transaction } from "../ts/interfaces"

interface SplitRowProps {
    lines: Transaction[],
    selected: boolean,
    onToggle: () => void
}

const SplitRow = ({ lines, selected, onToggle }: SplitRowProps) => {
  const [open, setOpen] = useState(false)
  const first = lines[0]
  const net = lines.reduce((s, l) => s + l.amount, 0)
  return (
    <>
      <tr onClick={() => setOpen(o => !o)}>
        <td onClick={e => e.stopPropagation()}>
          <input type="checkbox" checked={selected} onChange={onToggle} />
        </td>
        <td>{first.date.toLocaleDateString()}</td>
        <td>{first.payee}</td>
        <td>Split ({lines.length})</td>
        <td></td>
        <td>{net > 0 ? net : ""}</td>
        <td>{net < 0 ? net : ""}</td>
      </tr>
      {open && lines.map(l => (
        <tr key={l.transactionID}>
          <td></td><td></td><td></td>
          <td>{l.categoryID}</td>
          <td>{l.memo}</td>
          <td>{l.transactionType === "+" ? l.amount : ""}</td>
          <td>{l.transactionType === "-" ? l.amount : ""}</td>
        </tr>
      ))}
    </>
  )
}

export default SplitRow
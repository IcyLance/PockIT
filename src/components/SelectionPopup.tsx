import { useRef, useState } from "react"
import ConfirmationDialog from "./ConfirmationDialog"

interface SelectionPopupProps {
    count: number
    onClose: () => void
    onDelete:() => void
}

const SelectionPopup = ({ count, onClose, onDelete }: SelectionPopupProps) => {
    const [confirmOpen, setConfirmOpen] = useState(false)
    const deleteButtonRef = useRef<HTMLButtonElement>(null)

    if (count === 0) return null

    return (
        <div role="status" className="selection-popup">
            <button
                type="button"
                className="selection-popup-close"
                onClick={onClose}
                aria-label="Clear selection"
            >
                x
            </button>
            <span>{count} selected</span>
            <button
                ref={deleteButtonRef}
                type="button"
                className="selection-popup-delete"
                aria-label={`Delete selected ${count === 1 ? "transaction" : "transactions"}`}
                onClick={() => setConfirmOpen(true)}
            >
                Delete
            </button>
            {confirmOpen && (
                <ConfirmationDialog
                    title="Delete transactions?"
                    description={`Remove ${count} selected ${count === 1 ? "transaction" : "transactions"} from this account?`}
                    confirmLabel="Delete"
                    onCancel={() => {
                        setConfirmOpen(false)
                        deleteButtonRef.current?.focus()
                    }}
                    onConfirm={() => {
                        setConfirmOpen(false)
                        onDelete()
                    }}
                />
            )}
        </div>
    )
}

export default SelectionPopup

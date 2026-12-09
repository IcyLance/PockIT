interface SelectionPopupProps {
    count: number
    onClose: () => void
    onDelete:() => void
}

const SelectionPopup = ({ count, onClose, onDelete }: SelectionPopupProps) => {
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
            <button type="button" className="selection-popup-delete" onClick={onDelete}>
                Delete 
            </button>
        </div>
    )
}

export default SelectionPopup
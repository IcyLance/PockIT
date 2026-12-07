interface SelectionPopupProps {
    count: number
    onClose: () => void
    onDelete:() => void
}

const SelectionPopup = ({ count, onClose, onDelete }: SelectionPopupProps) => {
    if (count === 0) return null

    return (
        <div
            role="status"
            style={{
                position: "fixed",
                bottom: 16,
                left: "50%",
                transform: "translateX(-50%)",
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "10px 16px",
                background: "var(--header-background)",
                color: "var(--header-text)",
                borderRadius: 8,
                boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
                zIndex: 1000,
            }}
        >
            <button
                onClick={onClose}
                aria-label="Clear selection"
                style={{ background: "none", border: "none", color: "inherit", cursor: "pointer", fontSize: 18 }}
            >
                x
            </button>
            <span>{count} selected</span>
            <button onClick={onDelete}>Delete {count} transactions</button>
        </div>
    )
}

export default SelectionPopup
import { useId } from "react";
import Modal from "./Modal";
import "@styles/ConfirmationDialog.css";

type ConfirmationDialogProps = {
  title: string;
  description: string;
  onCancel: () => void;
  onConfirm: () => void;
  confirmLabel?: string;
  showCancel?: boolean;
};

function ConfirmationDialog({
  title,
  description,
  onCancel,
  onConfirm,
  confirmLabel = "Confirm",
  showCancel = true,
}: ConfirmationDialogProps) {
  const titleId = useId();
  const descriptionId = useId();

  return (
    <Modal isOpen onClose={onCancel}>
      <div
        className="confirmation-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onKeyDown={(event) => {
          if (event.key !== "Tab") return;
          const buttons = event.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)");
          const first = buttons[0];
          const last = buttons[buttons.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last?.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first?.focus();
          }
        }}
      >
        <h2 id={titleId}>{title}</h2>
        <p id={descriptionId}>{description}</p>
        <div className="confirmation-actions">
          {showCancel && <button type="button" onClick={onCancel} autoFocus>Cancel</button>}
          <button type="button" className="confirmation-primary" onClick={onConfirm} autoFocus={!showCancel}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export default ConfirmationDialog;

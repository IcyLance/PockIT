import { Trash2 } from "lucide-react";

interface DeleteButtonProps {
  onDelete: () => void;
  label?: string;
  size?: number;
  disabled?: boolean;
}

export default function DeleteButton({
  onDelete,
  label = "Delete",
  size = 18,
  disabled = false,
}: DeleteButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onDelete}
      aria-label={label}
      title={label}
      className="budget-icon-button budget-icon-button-delete"
    >
      <Trash2 size={size} aria-hidden="true" />
    </button>
  );
}

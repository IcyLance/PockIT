import { Trash2 } from "lucide-react";

interface DeleteButtonProps {
  onDelete: () => void;
  label?: string;
  size?: number;
}

export default function DeleteButton({
  onDelete,
  label = "Delete",
  size = 18,
}: DeleteButtonProps) {
  return (
    <button
      type="button"
      onClick={onDelete}
      aria-label={label}
      title={label}
      className="budget-icon-button budget-icon-button-delete"
    >
      <Trash2 size={size} aria-hidden="true" />
    </button>
  );
}

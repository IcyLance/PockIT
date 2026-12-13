import { SquarePen } from "lucide-react";
import type { MouseEventHandler } from "react";

interface EditButtonProps {
  onEdit: MouseEventHandler<HTMLButtonElement>;
  label?: string;
  size?: number;
}

export default function EditButton({
  onEdit,
  label = "Edit",
  size = 18,
}: EditButtonProps) {
  return (
    <button
      type="button"
      onClick={onEdit}
      aria-label={label}
      title={label}
      className="budget-icon-button"
    >
      <SquarePen size={size} aria-hidden="true" />
    </button>
  );
}

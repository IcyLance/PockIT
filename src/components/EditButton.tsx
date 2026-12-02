import editIcon from "../assets/edit-button.png";

interface EditButtonProps {
  onEdit: () => void;
  label?: string;
  size?: number;
}

export default function EditButton({
  onEdit,
  label = "Edit",
  size = 24,
}: EditButtonProps) {
  return (
    <button
      type="button"
      onClick={onEdit}
      aria-label={label}
      title={label}
      style={{
        background: "none",
        border: "none",
        padding: 4,
        cursor: "pointer",
      }}
    >
      <img src={editIcon} alt="" width={size} height={size} />
    </button>
  );
}

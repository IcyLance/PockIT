import deleteIcon from "../assets/delete-button.png";

interface DeleteButtonProps {
  onDelete: () => void;
  label?: string;
  size?: number;
}

export default function DeleteButton({
  onDelete,
  label = "Delete",
  size = 24,
}: DeleteButtonProps) {
  return (
    <button
      type="button"
      onClick={onDelete}
      aria-label={label}
      title={label}
      style={{
        background: "none",
        border: "none",
        padding: 4,
        cursor: "pointer",
      }}
    >
      <img src={deleteIcon} alt="" width={size} height={size} />
    </button>
  );
}

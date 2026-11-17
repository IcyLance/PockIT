import type { CSSProperties, MouseEventHandler } from "react";

const buttonStyle: CSSProperties = {
  backgroundColor: "#000000",
  color: "#ffffff",
  border: "none",
  borderRadius: "8px",
  padding: "10px 16px",
  fontSize: "16px",
  cursor: "pointer",
};

type CreateButtonProps = {
  text: string;
  onClick: MouseEventHandler<HTMLButtonElement>;
};

function CreateButton({ text, onClick }: CreateButtonProps) {
  return (
    <button onClick={onClick} style={buttonStyle}>
      + {text}
    </button>
  );
}

export default CreateButton;

import type { MouseEventHandler } from "react";

type CreateButtonProps = {
  text: string;
  onClick: MouseEventHandler<HTMLButtonElement>;
};

function CreateButton({ text, onClick }: CreateButtonProps) {
  return (
    <button type="button" className="workspace-button workspace-button-primary" onClick={onClick}>
      + {text}
    </button>
  );
}

export default CreateButton;

import { createPortal } from "react-dom";
import type { CSSProperties } from "react";
import type { SubmitEvent } from "react";

const overlayStyle: CSSProperties = {
  position: "fixed",
  inset: 0,
  backgroundColor: "rgba(0, 0, 0, 0.5)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 1000,
};

const modalStyle: CSSProperties = {
  backgroundColor: "#ffffff",
  color: "#000000",
  padding: "24px",
  borderRadius: "8px",
  minWidth: "320px",
  maxWidth: "90%",
  display: "flex",
  flexDirection: "column",
  gap: "12px",
};

type CategoryFormProps = {
  onClose: () => void;
};

function CategoryForm({ onClose }: CategoryFormProps) {
  //TODO - add input validation
  function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.target);
    const catName = formData.get("categoryName");
    const catTarget = formData.get("categoryTarget");
    //fetch(url/api/createCategory) --TODO Backend

    console.log(catName, catTarget);
    onClose();
    return;
  }
  return createPortal(
    <div style={overlayStyle}>
      <form style={modalStyle} onSubmit={handleSubmit}>
        <h2>Create Category</h2>
        <input name="categoryName" placeholder="Category name" autoFocus />
        <input
          name="categoryTarget"
          type="number"
          placeholder="Target Amount"
          autoFocus
        />
        <div
          style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}
        >
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit">Create</button>
        </div>
      </form>
    </div>,
    document.body,
  );
}

export default CategoryForm;

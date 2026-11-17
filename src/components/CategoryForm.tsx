type CategoryFormProps = {
  onClose: () => void;
};

function CategoryForm({ onClose }: CategoryFormProps) {
  function handleSubmit() {
    //response fetch(/api/createCategory)
    return;
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <form
        className="modal"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <h2>Create Category</h2>
        <input placeholder="Category name" autoFocus />
        <div
          style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}
        >
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit">Create</button>
        </div>
      </form>
    </div>
  );
}

export default CategoryForm;

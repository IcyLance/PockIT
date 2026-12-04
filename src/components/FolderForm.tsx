import type { Folder } from "../ts/interfaces";
import Modal from "./Modal";

type FolderFormProps = {
  isOpen: boolean;
  onSubmit: (values: Folder) => void;
  onCancel: () => void;
  folder?: Folder; // Pass an existing folder to edit it; omit to create.
};

function FolderForm({ isOpen, onSubmit, onCancel, folder }: FolderFormProps) {
  <Modal isOpen={isOpen} onClose={() => (isOpen = false)}>
    <form onSubmit={onSubmit}>
      <h2>Create Folder</h2>
      <br />
      <input
        name="folderName"
        placeholder="Folder name"
        onChange={(e) => setNewFolderName(e.target.value)}
        autoFocus
      />
      <br />
      <div
        style={{
          display: "flex",
          gap: "8px",
          justifyContent: "space-between",
        }}
      >
        <button
          type="button"
          onClick={() => {
            setNewFolderName("");
            setIsFolderFormOpen(false);
          }}
        >
          Cancel
        </button>
        <button type="submit">Create</button>
      </div>
    </form>
  </Modal>;
}

export default FolderForm;

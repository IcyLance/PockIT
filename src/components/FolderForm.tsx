import type { Folder } from "../ts/interfaces";
import Modal from "./Modal";
import { useState } from "react";
import { useBudgetStore } from "../ts/store";

type FolderFormProps = {
  isOpen: boolean;
  onCancel: () => void;
  folder?: Folder; // Pass an existing folder to edit it; omit to create.
};

function FolderForm({ isOpen, onCancel, folder }: FolderFormProps) {
  const [newFolderName, setNewFolderName] = useState(folder ? folder.name : "");
  const updateFolder = useBudgetStore((s) => s.updateFolder);
  const addFolder = useBudgetStore((s) => s.addFolder);

  const handleSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();

    const folderNameRegex = /^[A-Za-z ]+$/;
    if (!folderNameRegex.test(newFolderName)) {
      alert("folder name can not have special characters");
      return;
    }

    if (folder) {
      updateFolder({
        name: newFolderName,
        folderID: folder.folderID,
      });
    } else {
      addFolder(newFolderName);
    }

    onCancel();
    return;
  };

  return (
    <Modal isOpen={isOpen} onClose={onCancel}>
      <form className="workspace-form" onSubmit={handleSubmit}>
        <h2>{folder ? "Edit Folder" : "Create Folder"}</h2>
        <input
          name="folderName"
          placeholder="Folder name"
          value={newFolderName}
          onChange={(e) => setNewFolderName(e.target.value)}
          autoFocus
        />
        <div className="workspace-form-actions">
          <button type="button" className="workspace-button" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className="workspace-button workspace-button-primary">Create</button>
        </div>
      </form>
    </Modal>
  );
}

export default FolderForm;

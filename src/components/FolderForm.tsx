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
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const updateFolder = useBudgetStore((s) => s.updateFolder);
  const addFolder = useBudgetStore((s) => s.addFolder);

  const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;

    const folderNameRegex = /^[A-Za-z ]+$/;
    if (!folderNameRegex.test(newFolderName)) {
      alert("folder name can not have special characters");
      return;
    }

    setBusy(true);
    setError("");
    try {
      if (folder) {
        await updateFolder({
          name: newFolderName,
          folderID: folder.folderID,
        });
      } else {
        await addFolder(newFolderName);
        setNewFolderName("");
      }
      onCancel();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save folder.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={() => { if (!busy) onCancel(); }}>
      <form className="workspace-form" onSubmit={handleSubmit}>
        <h2>{folder ? "Edit Folder" : "Create Folder"}</h2>
        <input
          name="folderName"
          placeholder="Folder name"
          value={newFolderName}
          onChange={(e) => setNewFolderName(e.target.value)}
          autoFocus
        />
        {error && <p role="alert">{error}</p>}
        <div className="workspace-form-actions">
          <button type="button" className="workspace-button" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="workspace-button workspace-button-primary" disabled={busy}>
            {busy ? "Saving..." : folder ? "Save" : "Create"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default FolderForm;

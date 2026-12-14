import { useMemo, useState } from "react";
import type { Category } from "../ts/interfaces";
import Select from "react-select";
import { useBudgetStore } from "../ts/store";

export type CategoryFormValues = {
  name: string;
  target?: number;
  folder: string | null;
};

type CategoryFormProps = {
  onSubmit: (values: CategoryFormValues) => Promise<void>;
  onCancel: () => void;
  /** Pass an existing category to edit it; omit to create. */
  category?: Category & { target?: number };
};

type FolderOption = { folderID: string; label: string };

function CategoryForm({ onSubmit, onCancel, category }: CategoryFormProps) {
  const isEditing = category !== undefined;

  const folders = useBudgetStore((s) => s.folders);
  const folderOptions = useMemo<FolderOption[]>(
    () => folders.map((f) => ({ folderID: f.folderID, label: f.name })),
    [folders],
  );

  const [name, setName] = useState(category?.name ?? "");
  const [target, setTarget] = useState(category?.target?.toString() ?? "");
  const [folder, setFolder] = useState<FolderOption | null>(
    folderOptions.find((o) => o.folderID === category?.folderID) ?? null,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;

    if (target !== "" && (!Number.isFinite(Number(target)) || Number(target) < 0)) {
      alert("Category Target must be positive");
      return;
    }

    if (!name.trim()) {
      alert("Please enter a category name.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      await onSubmit({
        name: name.trim(),
        target: target === "" ? undefined : Number(target),
        folder: folder?.folderID ?? null,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save category.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="workspace-form" onSubmit={handleSubmit}>
      <h2>{isEditing ? "Edit Category" : "Create Category"}</h2>
      <input
        name="categoryName"
        placeholder="Category name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
        autoFocus
      />
      <input
        name="categoryTarget"
        type="number"
        min="0"
        step="0.01"
        placeholder="Target Amount"
        value={target}
        onChange={(e) => setTarget(e.target.value)}
      />
      <Select<FolderOption>
        classNamePrefix="workspace-select"
        options={folderOptions}
        getOptionValue={(option) => option.folderID}
        value={folder}
        onChange={(option) => setFolder(option)}
        placeholder="Select a folder"
        isClearable
      />
      {error && <p role="alert">{error}</p>}
      <div className="workspace-form-actions">
        <button type="button" className="workspace-button" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        <button type="submit" className="workspace-button workspace-button-primary" disabled={busy}>
          {busy ? "Saving..." : isEditing ? "Save" : "Create"}
        </button>
      </div>
    </form>
  );
}

export default CategoryForm;

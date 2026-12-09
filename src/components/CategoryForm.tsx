import { useMemo, useState } from "react";
import type { Category } from "../ts/interfaces";
import Select from "react-select";
import { useBudgetStore } from "../ts/store";

export type CategoryFormValues = {
  name: string;
  target?: number;
  folder?: string; // folder id
};

type CategoryFormProps = {
  onSubmit: (values: CategoryFormValues) => void;
  onCancel: () => void;
  /** Pass an existing category to edit it; omit to create. */
  category?: Category & { target?: number; folder?: string };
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
    folderOptions.find((o) => o.folderID === category?.folder) ?? null,
  );

  const handleSubmit = (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();

    // Regex Checks
    if (Number(category?.target) < 0) {
      alert("Category Target must be positive");
      return;
    }

    const categoryNameRegex = /^[A-Za-z ]+$/;
    if (category?.name && !categoryNameRegex.test(category?.name)) {
      alert("Category name can not have special characters");
      return;
    }

    onSubmit({
      name: name.trim(),
      target: target === "" ? undefined : Number(target),
      folder: folder?.folderID,
    });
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
        value={folder}
        onChange={(option) => setFolder(option)}
        placeholder="Select a folder"
        isClearable
      />
      <div className="workspace-form-actions">
        <button type="button" className="workspace-button" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="workspace-button workspace-button-primary">{isEditing ? "Save" : "Create"}</button>
      </div>
    </form>
  );
}

export default CategoryForm;

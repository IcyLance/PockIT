import { useState } from "react";
import CreateButton from "../components/CreateButton";
import BudgetSummary from "../components/BudgetSummary";
import BudgetTable from "../components/BudgetTable";
import Modal from "../components/Modal";
import CategoryForm from "../components/CategoryForm";
import type { CategoryFormValues } from "../components/CategoryForm";
import type { Category, CategoryTarget, Folder } from "../ts/interfaces";
import { useBudgetStore } from "../ts/store";
import "../Dashboard.css";
import "../Workspace.css";

// TODO get accound summary data from backend, get unique categoryID for new Categories, save category in backend
function Dashboard() {
  const [isCategoryFormOpen, setIsCategoryFormOpen] = useState(false);
  const [newCategoryTarget, setNewCategoryTarget] = useState("");
  const [newFolderName, setNewFolderName] = useState("");
  const [isFolderFormOpen, setIsFolderFormOpen] = useState(false);
  const categories = useBudgetStore((s) => s.categories);
  const categoryTargets = useBudgetStore((s) => s.categoryTargets);
  const folders = useBudgetStore((s) => s.folders);
  const storeCategory = useBudgetStore((s) => s.addCategory);
  const storeCategoryTarget = useBudgetStore((s) => s.addCategoryTarget);
  const storeFolder = useBudgetStore((s) => s.addFolder);

  // Saves category in store.ts and in backend/DB - Test function
  const onCreateNewCategory = async (values: CategoryFormValues) => {
    if (categories.find((t) => t.name === values.name)) {
      alert("A category with that name already exists");
      return;
    }
    const props: Omit<Category, "categoryID" | "budgetID"> = {
      name: values.name,
      folderID: values.folder,
    };
    const createdCategory: Category = await storeCategory(props);

    console.log(Number(newCategoryTarget));
    if (Number(newCategoryTarget)) {
      const createdCategoryTarget: CategoryTarget = {
        amount: Number(values.target),
        categoryID: createdCategory.categoryID,
      };
      storeCategoryTarget(createdCategoryTarget);
    }
    setIsCategoryFormOpen(false);
  };

  // Saves new Folder in budget store and in DB (backend API call)
  async function onCreateNewFolder(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();

    const folderNameRegex = /^[A-Za-z ]+$/;
    if (!folderNameRegex.test(newFolderName)) {
      alert("folder name can not have special characters");
      return;
    }

    if (categories.find((t) => t.name === newFolderName)) {
      alert("A folder with that name already exists");
      return;
    }

    // POST backend request to write new folder to DB
    const res = await fetch("/api/folders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newFolderName }),
    });

    if (!res.ok) throw new Error("Failed to create folder");

    const createdFolder: Folder = await res.json();
    storeFolder(createdFolder);

    setNewFolderName("");
    setIsFolderFormOpen(false);
    return;
  }

  return (
    <section className="workspace-page dashboard">
      <h1 className="workspace-title">Budget Overview</h1>
      <p className="workspace-description">
        Keep track of your monthly spending.
      </p>
      <div className="dashboard-actions">
        <CreateButton
          text="Category"
          onClick={() => {
            setIsCategoryFormOpen(true);
          }}
        />
        <CreateButton
          text="Folder"
          onClick={() => {
            setIsFolderFormOpen(true);
          }}
        />
      </div>
      <div>
        <Modal
          isOpen={isFolderFormOpen}
          onClose={() => setIsFolderFormOpen(false)}
        >
          <form className="workspace-form" onSubmit={onCreateNewFolder}>
            <h2>Create Folder</h2>
            <input
              name="folderName"
              placeholder="Folder name"
              onChange={(e) => setNewFolderName(e.target.value)}
              autoFocus
            />
            <div className="workspace-form-actions">
              <button
                type="button"
                className="workspace-button"
                onClick={() => {
                  setNewFolderName("");
                  setIsFolderFormOpen(false);
                }}
              >
                Cancel
              </button>
              <button type="submit" className="workspace-button workspace-button-primary">Create</button>
            </div>
          </form>
        </Modal>
        <Modal
          isOpen={isCategoryFormOpen}
          onClose={() => {
            setIsCategoryFormOpen(false);
          }}
        >
          <CategoryForm
            onSubmit={onCreateNewCategory}
            onCancel={() => setIsCategoryFormOpen(false)}
          />
        </Modal>
        <BudgetSummary assigned={100} spent={50} />
        <BudgetTable
          categories={categories}
          targets={categoryTargets}
          folders={folders}
        />
      </div>
    </section>
  );
}

export default Dashboard;

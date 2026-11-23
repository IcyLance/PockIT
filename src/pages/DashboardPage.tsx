import { useState } from "react";
import CreateButton from "../components/CreateButton";
import BudgetSummary from "../components/BudgetSummary";
import BudgetTable from "../components/BudgetTable";
import Modal from "../components/Modal";
import type { Category, CategoryTarget, Folder } from "../ts/interfaces";
import { useBudgetStore } from "../ts/store";
import "../Dashboard.css";

// TODO get accound summary data from backend, get unique categoryID for new Categories, save category in backend
function Dashboard() {
  const [isCategoryFormOpen, setIsCategoryFormOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryTarget, setNewCategoryTarget] = useState("");
  const [newFolderName, setNewFolderName] = useState("");
  const [isFolderFormOpen, setIsFolderFormOpen] = useState(false);
  const categories = useBudgetStore((s) => s.categories);
  const categoryTargets = useBudgetStore((s) => s.categoryTargets);
  const folders = useBudgetStore((s) => s.folders);
  const storeCategory = useBudgetStore((s) => s.addCategory);
  const storeCategoryTarget = useBudgetStore((s) => s.addCategoryTarget);
  const storeFolder = useBudgetStore((s) => s.addFolder);

  // Saves category in store.ts and in backend/DB
  async function onCreateNewCategory(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();

    // Checks
    if (Number(newCategoryTarget) < 0) {
      alert("Category Target must be positive");
      return;
    }

    const categoryNameRegex = /^[A-Za-z ]+$/;
    if (!categoryNameRegex.test(newCategoryName)) {
      alert("Category name can not have special characters");
      return;
    }

    if (categories.find((t) => t.name === newCategoryName)) {
      alert("A category with that name already exists");
      return;
    }

    // POST backend request to write new category to DB
    const res = await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newCategoryName }),
    });

    if (!res.ok) throw new Error("Failed to create category");

    const createdCategory: Category = await res.json();
    storeCategory(createdCategory);

    if (Number(newCategoryTarget)) {
      // POST API call to write category target to DB
      const res = await fetch("/api/category-targets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryID: createdCategory.categoryID,
          target: Number(setNewCategoryTarget),
        }),
      });
      if (!res.ok) throw new Error("Failed to create category");

      const target: CategoryTarget = await res.json();
      storeCategoryTarget(target);
    }

    setNewCategoryName("");
    setNewCategoryTarget("");
    setIsCategoryFormOpen(false);
  }
  // todo: make func to create new folder
  async function onCreateNewFolder(e: React.SyntheticEvent<HTMLFormElement>) {
    setNewFolderName("");
    setIsFolderFormOpen(false);
    return;
  }

  return (
    <section className="dashboard">
      <h2>Budget Overview</h2>
      <p className="dashboard-description">
        Keep track of your monthly spending.
      </p>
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
      <main>
        <Modal
          isOpen={isFolderFormOpen}
          onClose={() => setIsFolderFormOpen(false)}
        >
          <form
            onSubmit={() => {
              onCreateNewFolder;
            }}
          >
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
        </Modal>
        <Modal
          isOpen={isCategoryFormOpen}
          onClose={() => {
            setIsCategoryFormOpen(false);
          }}
        >
          <form onSubmit={onCreateNewCategory}>
            <h2>Create Category</h2>
            <br />
            <input
              name="categoryName"
              placeholder="Category name"
              onChange={(e) => setNewCategoryName(e.target.value)}
              autoFocus
            />
            <br />
            <input
              name="categoryTarget"
              type="number"
              placeholder="Target Amount"
              onChange={(e) => setNewCategoryTarget(e.target.value)}
            />
            <br />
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
                  setNewCategoryName("");
                  setIsCategoryFormOpen(false);
                }}
              >
                Cancel
              </button>
              <button type="submit">Create</button>
            </div>
          </form>
        </Modal>
        <BudgetSummary assigned={100} spent={50} />
        <BudgetTable
          categories={categories}
          targets={categoryTargets}
          folders={folders}
        />
      </main>
    </section>
  );
}

export default Dashboard;

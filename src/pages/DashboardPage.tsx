import { useState } from "react";
import CreateButton from "../components/CreateButton";
import BudgetSummary from "../components/BudgetSummary";
import BudgetTable from "../components/BudgetTable";
import Modal from "../components/Modal";
import type { Category, CategoryTarget } from "../ts/interfaces";
import { useBudgetStore } from "../ts/store";
import "../Dashboard.css";

// TODO get accound summary data from backend, get unique categoryID for new Categories, save category in backend
function Dashboard() {
  const [isCategoryFormOpen, setIsCategoryFormOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryTarget, setNewCategoryTarget] = useState("");
  const categories = useBudgetStore((s) => s.categories);
  const categoryTargets = useBudgetStore((s) => s.categoryTarget);
  const storeCategory = useBudgetStore((s) => s.addCategory);
  const storeCategoryTarget = useBudgetStore((s) => s.addCategoryTarget);

  const [newCategoryID, setNewCategoryID] = useState("3"); // TODO find way to get unique categoryID. This works for now

  // Saves category in store.ts and in backend/DB
  function onCreateNewCategory(e: React.SyntheticEvent<HTMLFormElement>) {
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

    // Create category and store
    const category: Category = {
      categoryID: newCategoryID,
      budgetID: "budget-1",
      folderID: "0",
      name: newCategoryName,
      color: "green",
    };
    storeCategory(category);
    // TODO Save stuff in backend

    if (Number(newCategoryTarget)) {
      const target: CategoryTarget = {
        categoryID: newCategoryID, // links it to the category
        amount: Number(newCategoryTarget),
        period: new Date(),
        repeat: true,
      };
      storeCategoryTarget(target);
    }

    setNewCategoryName("");
    setNewCategoryTarget("");
    setNewCategoryID((Number(newCategoryID) + 1).toString());
    setIsCategoryFormOpen(false);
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
      <main>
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
        <BudgetTable categories={categories} targets={categoryTargets} />
      </main>
    </section>
  );
}

export default Dashboard;

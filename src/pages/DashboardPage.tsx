import { useState } from "react";
import CreateButton from "../components/CreateButton";
import BudgetSummary from "../components/BudgetSummary";
import BudgetTable from "../components/BudgetTable";
import CategoryDialog from "../components/CategoryDialog";
import { useBudgetStore } from "../ts/store";
import "../Dashboard.css";
import FolderForm from "../components/FolderForm";

// TODO get accound summary data from backend
function Dashboard() {
  const [isCategoryFormOpen, setIsCategoryFormOpen] = useState(false);
  const [isFolderFormOpen, setIsFolderFormOpen] = useState(false);
  const categories = useBudgetStore((s) => s.categories);
  const categorySpending = useBudgetStore((s) => s.categorySpending);
  const categoryTargets = useBudgetStore((s) => s.categoryTargets);
  const folders = useBudgetStore((s) => s.folders);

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
        <FolderForm
          isOpen={isFolderFormOpen}
          onCancel={() => setIsFolderFormOpen(false)}
        />
        <CategoryDialog
          isOpen={isCategoryFormOpen}
          onClose={() => setIsCategoryFormOpen(false)}
        />
        <BudgetSummary assigned={100} spent={50} />
        <BudgetTable
          categories={categories}
          spending={categorySpending}
          targets={categoryTargets}
          folders={folders}
        />
      </main>
    </section>
  );
}

export default Dashboard;

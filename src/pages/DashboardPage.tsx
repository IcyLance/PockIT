import { useState, useMemo } from "react";
import CreateButton from "../components/CreateButton";
import BudgetSummary from "../components/BudgetSummary";
import BudgetTable from "../components/BudgetTable";
import CategoryDialog from "../components/CategoryDialog";
import { useBudgetStore } from "../ts/store";
import "@styles/Dashboard.css";
import "@styles/Workspace.css";
import FolderForm from "../components/FolderForm";
import TransferDialog from "../components/TransferDialog";

// TODO get accound summary data from backend
function Dashboard() {
  const [isCategoryFormOpen, setIsCategoryFormOpen] = useState(false);
  const [isFolderFormOpen, setIsFolderFormOpen] = useState(false);
  const [isTransferOpen, setIsTransferOpen] = useState(false);

  const categories = useBudgetStore((s) => s.categories);
  const categorySpending = useBudgetStore((s) => s.categorySpending);
  const categoryTargets = useBudgetStore((s) => s.categoryTargets);
  const folders = useBudgetStore((s) => s.folders);
  const transactions = useBudgetStore((s) => s.transactions);

  const totalSpent = useMemo(
  () =>
    transactions.reduce(
      (sum, t) => (t.categoryID ? sum + Number(t.amount) : sum),
      0,
    ),
  [transactions],
);

  const totalAllocated = useMemo(
    () => categoryTargets.reduce((sum, t) => sum + t.amount, 0),
    [categoryTargets],
  );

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
        <CreateButton 
        text="Transfer" 
        onClick={() => {
          setIsTransferOpen(true)
          }} 
        />
      </div>
      <div>
        <FolderForm
          isOpen={isFolderFormOpen}
          onCancel={() => setIsFolderFormOpen(false)}
        />
        <CategoryDialog
          isOpen={isCategoryFormOpen}
          onClose={() => setIsCategoryFormOpen(false)}
        />
        <TransferDialog 
          isOpen={isTransferOpen} 
          onClose={() => setIsTransferOpen(false)} 
        />
        <BudgetSummary assigned={totalAllocated} spent={totalSpent * -1} />
        <BudgetTable
          categories={categories}
          spending={transactions}
          targets={categoryTargets}
          folders={folders}
        />
      </div>
    </section>
  );
}

export default Dashboard;

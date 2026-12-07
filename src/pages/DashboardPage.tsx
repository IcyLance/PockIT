import { useState } from "react";
import CreateButton from "../components/CreateButton";
import BudgetSummary from "../components/BudgetSummary";
import BudgetTable from "../components/BudgetTable";
import CategoryDialog from "../components/CategoryDialog";
import { useBudgetStore } from "../ts/store";
import "../Dashboard.css";
import "../Workspace.css";
import FolderForm from "../components/FolderForm";

// TODO get accound summary data from backend
function Dashboard() {
  const [isCategoryFormOpen, setIsCategoryFormOpen] = useState(false);
  const [isFolderFormOpen, setIsFolderFormOpen] = useState(false);
  const categories = useBudgetStore((s) => s.categories);
  const categoryTargets = useBudgetStore((s) => s.categoryTargets);
  const folders = useBudgetStore((s) => s.folders);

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
          targets={categoryTargets}
          folders={folders}
        />
      </div>
    </section>
  );
}

export default Dashboard;

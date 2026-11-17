import Sidebar from "../Sidebar";
import CreateButton from "../components/CreateButton";
import CategoryCard from "../components/CategoryCard";
import CategoryForm from "../components/CategoryForm";
import { useState } from "react";

function Dashboard() {
  const [isCategoryFormOpen, setIsCategoryFormOpen] = useState(false);
  const [activePage, setActivePage] = useState("Dashboard");

  function onCreateCategoryClick() {
    setIsCategoryFormOpen(true);
  }

  return (
    <div
      style={{
        display: "flex",
      }}
    >
      <Sidebar activePage={activePage} onNavigate={setActivePage} />
      <main>
        <div
          className="Header"
          style={{ display: "flex", justifyContent: "space-between" }}
        >
          <h1>Dashboard</h1>
          <CreateButton text="Category" onClick={onCreateCategoryClick} />
        </div>
        {isCategoryFormOpen && (
          <CategoryForm onClose={() => setIsCategoryFormOpen(false)} />
        )}
        <CategoryCard category={{ name: "Groceries", target: 500 }} />
      </main>
    </div>
  );
}

export default Dashboard;

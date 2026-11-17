import { useState } from "react";
import "./App.css";
import Sidebar from "./Sidebar";
import CategoryCard from "./components/CategoryCard";
import CreateButton from "./components/CreateButton";

function App() {
  const [activePage, setActivePage] = useState("Dashboard");

  return (
    <>
      <div
        style={{
          display: "flex",
          width: "1000px",
        }}
      >
        <Sidebar activePage={activePage} onNavigate={setActivePage} />
        <main>
          <div
            className="Header"
            style={{ display: "flex", justifyContent: "space-between" }}
          >
            <h1>{activePage}</h1>
            <CreateButton
              text="Category"
              onClick={() => console.log("clicked")}
            />
          </div>

          <CategoryCard category={{ name: "Groceries", target: 500 }} />
        </main>
      </div>
    </>
  );
}

export default App;

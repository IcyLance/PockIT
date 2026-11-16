import { useState } from "react";
import "./App.css";
import Sidebar from "./Sidebar";
import CategoryCard from "./components/CategoryCard";

function App() {
  const [activePage, setActivePage] = useState("Dashboard");

  return (
    <>
      <div style={{ display: "flex" }}>
        <Sidebar activePage={activePage} onNavigate={setActivePage} />
        <main>
          <h1>{activePage}</h1>
          <CategoryCard category={{ name: "Groceries", target: 500 }} />
        </main>
      </div>
    </>
  );
}

export default App;

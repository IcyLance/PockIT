import { useState } from "react";
import "./App.css";
import Sidebar from "./Sidebar";
import Dashboard from "./Dashboard";

function App() {
  const [activePage, setActivePage] = useState("Dashboard");

  return (
    <div style={{ display: "flex" }}>
      <Sidebar activePage={activePage} onNavigate={setActivePage} />

      <main>
        <h1>{activePage}</h1>

        {activePage === "Dashboard" && <Dashboard />}
      </main>
    </div>
  );
}

export default App;
import { useState } from "react";
import "./App.css";
import Sidebar from "./Sidebar";
import Dashboard from "./pages/Dashboard";

function App() {
  const [activePage, setActivePage] = useState("Dashboard");

  return (
    <>
      <div
        style={{
          display: "flex",
        }}
      >
        <main>
          <Dashboard />
        </main>
      </div>
    </>
  );
}

export default App;

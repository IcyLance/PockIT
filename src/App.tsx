import { useState } from "react";
import "./App.css";
import Sidebar from "./Sidebar";
import Dashboard from "./Dashboard";
import AccountsPage from "./components/AccountsPage";
import TransactionPage from "./components/TransactionPage";

export default function App() {
  const [activePage, setActivePage] = useState("Dashboard");

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <Sidebar activePage={activePage} onNavigate={setActivePage} />

      <main style={{ flex: 1, minWidth: 0 }}>
        {activePage === "Dashboard" && <Dashboard />}
        {activePage === "Accounts" && <AccountsPage />}
        {activePage === "Transactions" && <TransactionPage />}

        {(activePage === "Settings" || activePage === "Help") && (
          <section style={{ padding: "24px" }}>
            <h1>{activePage}</h1>
            <p>This page is coming soon.</p>
          </section>
        )}
      </main>
    </div>
  );
}
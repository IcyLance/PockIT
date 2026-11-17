import { useState } from "react";
import "./App.css";
import Sidebar from "./Sidebar";
import TransactionPage from "./components/TransactionPage";
import AccountsPage from "./components/AccountsPage";

function App() {
  const [activePage, setActivePage] = useState("Dashboard");

  return (
    <>
      <div style={{ display: "flex" }}>
        <Sidebar activePage={activePage} onNavigate={setActivePage} />

        <main>
          <h1>{activePage}</h1>
          <AccountsPage/>
          <TransactionPage/>
        </main>
      </div>
    </>
  );
}

export default App;

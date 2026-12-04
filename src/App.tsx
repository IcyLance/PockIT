import "./App.css";
import Layout from "./Layout";
import TransactionPage from "./pages/TransactionPage";
import AccountsPage from "./pages/AccountsPage";
import { Routes, Route } from "react-router";
import DashboardPage from "./pages/DashboardPage";
import { useEffect } from "react";
import { useBudgetStore } from "./ts/store";
import DatabaseTester from "./pages/DatabaseTester";

function NotFound() {
  return <h1>Page Not Found</h1>;
}

function App() {
  const loadUserData = useBudgetStore((state) => state.loadUserData);

  useEffect(() => {
    loadUserData();
  }, [loadUserData]);

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/transactions" element={<TransactionPage />} />
        <Route path="/transactions/:id" element={<TransactionPage />} />
        <Route path="/accounts" element={<AccountsPage />} />
        {/* {import.meta.env.DEV && ( */}
          <Route path="/database-test" element={<DatabaseTester />} />
        {/* )} */}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

export default App;

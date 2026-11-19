import "./App.css";
import Layout from "./Layout";
import TransactionPage from "./pages/TransactionPage";
import AccountsPage from "./pages/AccountsPage";
import { Routes, Route } from "react-router";
import DashboardPage from "./pages/DashboardPage";

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/transactions" element={<TransactionPage />} />
        <Route path="/accounts" element={<AccountsPage />} />
      </Route>
    </Routes>
  );
}

export default App;

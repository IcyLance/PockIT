import "./App.css";
import Layout from "./Layout";
import { Routes, Route } from "react-router";
import TransactionPage from "./pages/TransactionPage";
import AccountsPage from "./pages/AccountsPage";
import DashboardPage from "./pages/DashboardPage";
import { useEffect } from "react";
import { useBudgetStore } from "./ts/store";
import ProfilePage from "./pages/ProfilePage";
import ChangePasswordPage from "./pages/ChangePasswordPage";
import HelpPage from "./pages/HelpPage";
import SettingsPage from "./pages/SettingsPage";
import DatabaseTester from "./pages/DatabaseTester";
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";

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
      <Route path="/" element={<LandingPage />} />
      <Route element={<Layout />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/transactions" element={<TransactionPage />} />
        <Route path="/transactions/:id" element={<TransactionPage />} />
        <Route path="/accounts" element={<AccountsPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/profile/change-password" element={<ChangePasswordPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/help" element={<HelpPage />} />
        <Route path="/login" element={<LoginPage />} />
        {/* {import.meta.env.DEV && ( */}
          <Route path="/database-test" element={<DatabaseTester />} />
        {/* )} */}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

export default App;

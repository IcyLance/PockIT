import { Navigate, Outlet } from "react-router";
import Sidebar from "./Sidebar";
import SiteHeader from "./components/SiteHeader";
import { useSession } from "./hooks/useSession";
import "@styles/Layout.css";

function Layout() {
  const { session, loading, signedOut } = useSession();

  if (loading) return null;
  if (!session) return <Navigate to={signedOut ? "/" : "/login"} replace />;

  return (
    <div className="app-layout">
      <SiteHeader />
      <div className="app-layout-body">
        <Sidebar />
        <main>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default Layout;

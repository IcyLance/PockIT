import { Navigate, Outlet } from "react-router";
import Sidebar from "./Sidebar";
import SiteHeader from "./components/SiteHeader";
import { useSession } from "./hooks/useSession";
import { useBudgetStore } from "./ts/store";
import "@styles/Layout.css";

function Layout() {
  const { session, loading, signedOut } = useSession();
  const userId = useBudgetStore((state) => state.userId);
  const loadStatus = useBudgetStore((state) => state.loadStatus);
  const loadUserData = useBudgetStore((state) => state.loadUserData);

  if (loading) return null;
  if (!session) return <Navigate to={signedOut ? "/" : "/login"} replace />;

  return (
    <div className="app-layout">
      <SiteHeader />
      <div className="app-layout-body">
        {userId !== session.user.id || loadStatus === "idle" || loadStatus === "loading" ? (
          <main className="workspace-page"><p role="status">Loading your budget...</p></main>
        ) : (
          <>
            <Sidebar />
            <main>
              {loadStatus === "error" && (
                <div className="workspace-page">
                  <p role="alert">Could not load your budget. Please try again.</p>
                  <button type="button" className="workspace-button" onClick={() => void loadUserData()}>Try again</button>
                </div>
              )}
              <Outlet key={userId} />
            </main>
          </>
        )}
      </div>
    </div>
  );
}

export default Layout;

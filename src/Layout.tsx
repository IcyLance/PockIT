import { Outlet } from "react-router";
import Sidebar from "./Sidebar";
import SiteHeader from "./components/SiteHeader";
import "./Layout.css";

function Layout() {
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

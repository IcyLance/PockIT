import "@styles/Sidebar.css";
import { NavLink } from "react-router";
import {
  LayoutDashboard,
  Wallet,
  ArrowLeftRight,
  HelpCircle,
} from "lucide-react";
import { useBudgetStore } from "./ts/store";

const navItems = [
  { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { name: "Accounts", path: "/accounts", icon: Wallet },
  { name: "All Transactions", path: "/transactions", icon: ArrowLeftRight },
];

const Sidebar = () => {
    const accounts = useBudgetStore((s) => s.accounts);

  return (
    <aside className="sidebar">
      <nav className="sidebar-nav">
        <p className="nav-label">MENU</p>

        {navItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.name}
              to={item.path}
              end={item.path === "/transactions"}
              className="nav-item"
            >
              <Icon size={20} />
              <span>{item.name}</span>
            </NavLink>
          );
        })}

        {accounts.map( (a) => {
          return(
              <NavLink
              key={a.name}
              to={`/transactions/${a.accountID}`}
              className="nav-item"
            >
              {/* <Icon size={20} /> */}
              <span>{a.name}</span>
            </NavLink>
          )
        })}

      </nav>

      <div className="sidebar-bottom">
        <NavLink to="/help" className="nav-item">
          <HelpCircle size={20} />
          <span>Help</span>
        </NavLink>
      </div>
    </aside>
  );
};

export default Sidebar;

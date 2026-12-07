import "./Sidebar.css";
import { Link, NavLink } from "react-router";
import {
  LayoutDashboard,
  Wallet,
  ArrowLeftRight,
  UserRound,
  Settings,
  HelpCircle,
} from "lucide-react";
import { useBudgetStore } from "./ts/store";

const navItems = [
  { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { name: "Accounts", path: "/accounts", icon: Wallet },
  { name: "Transactions", path: "/transactions", icon: ArrowLeftRight },
];

const bottomItems = [
  { name: "Profile", path: "/profile", icon: UserRound },
  { name: "Settings", path: "/settings", icon: Settings },
  { name: "Help", path: "/help", icon: HelpCircle },
];

const Sidebar = () => {
    const accounts = useBudgetStore((s) => s.accounts);

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <h2><Link to="/" className="pockit-logo">PockIt</Link></h2>
      </div>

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
        {bottomItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink key={item.name} to={item.path} className="nav-item">
              <Icon size={20} />
              <span>{item.name}</span>
            </NavLink>
          );
        })}
      </div>
    </aside>
  );
};

export default Sidebar;

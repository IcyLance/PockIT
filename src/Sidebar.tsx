import "./Sidebar.css"
import {
  LayoutDashboard,
  Wallet,
  ArrowLeftRight,
  Settings,
  HelpCircle,
} from "lucide-react";

interface SidebarProps {
  activePage: string;
  onNavigate: (page: string) => void;
}

const Sidebar = ({ activePage, onNavigate }: SidebarProps) => {
  const navItems = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Accounts", icon: Wallet },
    { name: "Transactions", icon: ArrowLeftRight },
  ];

  const bottomItems = [
    { name: "Settings", icon: Settings },
    { name: "Help", icon: HelpCircle },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <h2>Pockit</h2>
      </div>

      <nav className="sidebar-nav">
        <p className="nav-label">MENU</p>

        {navItems.map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.name}
              className={`nav-item ${
                activePage === item.name ? "active" : ""
              }`}
              onClick={() => onNavigate(item.name)}
            >
              <Icon size={20} />
              <span>{item.name}</span>
            </button>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        {bottomItems.map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.name}
              className={`nav-item ${
                activePage === item.name ? "active" : ""
              }`}
              onClick={() => {onNavigate(item.name); console.log(item)}}
            >
              <Icon size={20} />
              <span>{item.name}</span>
            </button>
          );
        })}
      </div>
    </aside>
  );
};

export default Sidebar;

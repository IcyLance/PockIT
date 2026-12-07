import { useEffect, useRef, useState } from "react";
import { LogOut, Menu, Settings, UserRound } from "lucide-react";
import { Link, useNavigate } from "react-router";
import { supabase } from "../lib/supabaseClient";
import { useSession } from "../hooks/useSession";
import "./SiteHeader.css";

function SiteHeader({ showDashboardLink = false }: { showDashboardLink?: boolean }) {
  const navigate = useNavigate();
  const { session, loading } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;

    const handleClick = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [menuOpen]);

  async function handleLogout() {
    if (!window.confirm("Are you sure you want to logout?")) return;

    setSigningOut(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        alert(error.message);
        return;
      }
      setMenuOpen(false);
      navigate("/");
    } catch (error) {
      alert(error instanceof Error ? error.message : "Unable to log out.");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <header className="site-header">
      <Link to="/" className="pockit-logo">PockIt</Link>
      <div className="site-header-actions">
        {showDashboardLink && <Link to="/dashboard" className="site-dashboard-link">Dashboard</Link>}
        {session ? (
          <div className="site-nav" ref={menuRef}>
            <button
              ref={menuButtonRef}
              type="button"
              className="site-menu-button"
              aria-label="Account navigation"
              aria-expanded={menuOpen}
              aria-controls="site-account-menu"
              onClick={() => setMenuOpen((open) => !open)}
            >
              <Menu size={24} aria-hidden="true" />
            </button>
            {menuOpen && (
              <nav id="site-account-menu" className="site-menu" aria-label="Account navigation">
                <Link to="/profile" className="site-menu-item" onClick={() => setMenuOpen(false)}>
                  <UserRound size={18} aria-hidden="true" /> Profile
                </Link>
                <Link to="/settings" className="site-menu-item" onClick={() => setMenuOpen(false)}>
                  <Settings size={18} aria-hidden="true" /> Settings
                </Link>
                <button type="button" className="site-menu-item" onClick={handleLogout} disabled={signingOut}>
                  <LogOut size={18} aria-hidden="true" /> {signingOut ? "Logging out..." : "Logout"}
                </button>
              </nav>
            )}
          </div>
        ) : !loading ? (
          <button type="button" className="site-login" onClick={() => navigate("/login")}>
            Login
          </button>
        ) : null}
      </div>
    </header>
  );
}

export default SiteHeader;

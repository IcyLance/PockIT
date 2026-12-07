import { useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { LayoutDashboard, LogOut, Menu, UserRound } from "lucide-react";
import { Link, useNavigate } from "react-router";
import { supabase } from "../lib/supabaseClient";
import "./SiteHeader.css";

function SiteHeader() {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const fetchUser = async () => {
      const { data } = await supabase.auth.getUser();
      setUser(data.user);
    };
    fetchUser();
  }, []);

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
      setUser(null);
      setMenuOpen(false);
    } catch (error) {
      alert(error instanceof Error ? error.message : "Unable to log out.");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <header className="site-header">
      <Link to="/" className="pockit-logo">PockIt</Link>
      {user ? (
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
              <Link to="/dashboard" className="site-menu-item">
                <LayoutDashboard size={18} aria-hidden="true" /> Dashboard
              </Link>
              <Link to="/profile" className="site-menu-item">
                <UserRound size={18} aria-hidden="true" /> Profile
              </Link>
              <button type="button" className="site-menu-item" onClick={handleLogout} disabled={signingOut}>
                <LogOut size={18} aria-hidden="true" /> {signingOut ? "Logging out..." : "Logout"}
              </button>
            </nav>
          )}
        </div>
      ) : (
        <button type="button" className="site-login" onClick={() => navigate("/login")}>
          Login
        </button>
      )}
    </header>
  );
}

export default SiteHeader;

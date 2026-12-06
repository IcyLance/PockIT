import { useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "../lib/supabaseClient";
import { LayoutDashboard, LogOut, Menu, UserRound } from "lucide-react";

import { Link, useNavigate } from "react-router";
import "./LandingPage.css";

function LandingPage() {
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
    <main className="landing-page">
      <header className="landing-header">
        <Link to="/" className="landing-brand">PockIT</Link>
          {user ? (
            <div className="landing-nav" ref={menuRef}>
              <button
                ref={menuButtonRef}
                type="button"
                className="landing-menu-button"
                aria-label="Account navigation"
                aria-expanded={menuOpen}
                aria-controls="landing-account-menu"
                onClick={() => setMenuOpen((open) => !open)}
              >
                <Menu size={24} aria-hidden="true" />
              </button>
              {menuOpen && (
                <nav id="landing-account-menu" className="landing-menu" aria-label="Account navigation">
                  <Link to="/dashboard" className="landing-menu-item">
                    <LayoutDashboard size={18} aria-hidden="true" /> Dashboard
                  </Link>
                  <Link to="/profile" className="landing-menu-item">
                    <UserRound size={18} aria-hidden="true" /> Profile
                  </Link>
                  <button type="button" className="landing-menu-item" onClick={handleLogout} disabled={signingOut}>
                    <LogOut size={18} aria-hidden="true" /> {signingOut ? "Logging out..." : "Logout"}
                  </button>
                </nav>
              )}
            </div>
          ) : (
        <button type="button" className="landing-login" onClick={() => navigate("/login")}>
          Login
        </button>
          )}
        
      </header>
      <section className="landing-content">
        <h1>Welcome to PockIT</h1>
        <p>Keep track of your budget, accounts, and transactions in one place.</p>
        <Link to="/dashboard" className="landing-link">Go to dashboard</Link>
      </section>
    </main>
  );
}

export default LandingPage;

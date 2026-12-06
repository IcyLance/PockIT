// import { useEffect, useState } from "react";
// import type { User } from "@supabase/supabase-js";
// import { supabase } from "../lib/supabaseClient";

import { Link } from "react-router";
import "./LandingPage.css";

function LandingPage() {
  return (
    <main className="landing-page">
      <header className="landing-header">
        <Link to="/" className="landing-brand">PockIT</Link>
        {/* {user ? (
          <Link to="/profile">Profile</Link>
        ) : ( */}
        <button type="button" className="landing-login" onClick={() => alert("Login is not available yet.")}>
          Login
        </button>
        {/* )} */}
        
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

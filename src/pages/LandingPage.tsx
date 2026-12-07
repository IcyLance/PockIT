import { ArrowLeftRight, ChartPie, Wallet } from "lucide-react";
import { Link } from "react-router";
import SiteHeader from "../components/SiteHeader";
import { useSession } from "../hooks/useSession";
import "./LandingPage.css";

function LandingPage() {
  const { session, loading } = useSession();

  return (
    <main className="landing-page">
      <SiteHeader showDashboardLink />
      <section className="landing-hero">
        <div className="landing-intro">
          <p className="landing-eyebrow">A little more clarity for your money</p>
          <h1>Give every dollar a purpose.</h1>
          <p>
            Keep your budget, accounts, and transactions together so you can
            see where your money is going.
          </p>
          {loading ? (
            <button type="button" className="landing-cta" disabled>Get started</button>
          ) : (
            <Link to={session ? "/dashboard" : "/login"} className="landing-cta">Get started</Link>
          )}
        </div>

        <div className="landing-preview" aria-label="Example budget dashboard">
          <div className="landing-preview-heading">
            <div>
              <p className="landing-preview-label">A look inside PockIt</p>
              <h2>Budget Overview</h2>
            </div>
            <span className="landing-preview-badge">Example data</span>
          </div>
          <p className="landing-preview-description">Keep track of your monthly spending.</p>
          <div className="landing-preview-summary">
            <div><span>Assigned</span><strong>$600.00</strong></div>
            <div><span>Spent</span><strong>$225.00</strong></div>
            <div><span>Remaining</span><strong>$375.00</strong></div>
          </div>
          <div className="landing-preview-categories">
            <h3>Monthly budget by category</h3>
            <div className="landing-preview-row">
              <span>Groceries</span><span>$250.00 remaining</span>
            </div>
            <div className="landing-preview-row">
              <span>Dining out</span><span>$125.00 remaining</span>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-features" aria-labelledby="landing-features-title">
        <div className="landing-features-heading">
          <p className="landing-eyebrow">Your money, all in one place</p>
          <h2 id="landing-features-title">A clearer picture of your finances</h2>
        </div>
        <div className="landing-feature-grid">
          <article className="landing-feature">
            <ChartPie size={24} aria-hidden="true" />
            <h3>Build your budget</h3>
            <p>Organize your spending into categories and see what remains.</p>
          </article>
          <article className="landing-feature">
            <Wallet size={24} aria-hidden="true" />
            <h3>See your accounts</h3>
            <p>Keep your accounts together in one place.</p>
          </article>
          <article className="landing-feature">
            <ArrowLeftRight size={24} aria-hidden="true" />
            <h3>Track transactions</h3>
            <p>Keep an eye on the money coming in and going out.</p>
          </article>
        </div>
      </section>
    </main>
  );
}

export default LandingPage;

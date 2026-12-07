import SiteHeader from "../components/SiteHeader";
import "./LandingPage.css";

function LandingPage() {
  return (
    <main className="landing-page">
      <SiteHeader showDashboardLink />
      <section className="landing-content">
        <h1>Welcome to PockIt</h1>
        <p>Keep track of your budget, accounts, and transactions in one place.</p>
      </section>
    </main>
  );
}

export default LandingPage;

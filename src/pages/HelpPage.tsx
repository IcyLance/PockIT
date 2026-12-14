import "@styles/Workspace.css";
import { Bug, Lightbulb, ExternalLink } from "lucide-react";

function HelpPage() {
  return (
    <section className="workspace-page">
      <h1 className="workspace-title">Help & Support</h1>

      <p>
        Need help with Pockit? Report an issue or suggest
        a new feature through our GitHub page.
      </p>

      <div>
        <h2><Bug size={20} /> Report a Bug</h2>
        <p>
          Having trouble with Pockit? Let us know so we
          can work on fixing it.
        </p>

        <a
          href="https://github.com/IcyLance/Budget-app/issues/new"
          target="_blank"
          rel="noopener noreferrer"
        >
          Report an Issue <ExternalLink size={16} />
        </a>
      </div>

      <div>
        <h2><Lightbulb size={20} /> Request a Feature</h2>
        <p>
          Have an idea for improving Pockit? We would
          love to hear your suggestions.
        </p>

        <a
          href="https://github.com/IcyLance/Budget-app/issues/new"
          target="_blank"
          rel="noopener noreferrer"
        >
          Submit a Suggestion <ExternalLink size={16} />
        </a>
      </div>

      <div>
        <h2>Existing Issues</h2>
        <p>View previously reported bugs and suggestions.</p>

        <a
          href="https://github.com/IcyLance/Budget-app/issues"
          target="_blank"
          rel="noopener noreferrer"
        >
          View GitHub Issues <ExternalLink size={16} />
        </a>
      </div>
    </section>
  );
}

export default HelpPage;
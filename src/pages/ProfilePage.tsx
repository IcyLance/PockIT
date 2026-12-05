import { ExternalLink, SquarePen } from "lucide-react";
import { Link } from "react-router";
import "./ProfilePage.css";

function ProfilePage() {
  return (
    <section className="profile-header">
      <header>
        <h1>Profile</h1>
      </header>

      <dl className="profile-details">
        <div className="profile-detail">
          <dt>Name</dt>
          <dd>placeholder</dd>
        </div>
        <div className="profile-detail">
          <dt>Username</dt>
          <dd>placeholder</dd>
        </div>
        <div className="profile-detail">
          <dt>Email</dt>
          <dd>placeholder</dd>
          <button type="button" className="profile-icon-action" aria-label="Change email">
            <SquarePen size={16} />
          </button>
        </div>
        <div className="profile-detail">
          <dt>Change Password</dt>
          <Link to="/profile/change-password" className="profile-icon-action" aria-label="Change Password">
            <ExternalLink size={16} />
          </Link>
        </div>
      </dl>
      <dl className="profile-actions">
        <div className="profile-action">
          <button type="button">Logout</button>
        </div>
        <div className="profile-action">
          <button type="button">Delete Account</button>
        </div>
      </dl>
    </section>
  );
}

export default ProfilePage;
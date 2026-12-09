import { useState } from "react";
import { useNavigate } from "react-router";
import ConfirmationDialog from "../components/ConfirmationDialog";
import "@styles/ChangePasswordPage.css";

function ChangePasswordPage() {
  const navigate = useNavigate();
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <section className="change-password-page">
      <h1>Change Password</h1>
      <form>
        <div>
          <label htmlFor="current-password">Current Password</label>
          <input type="password" id="current-password" name="current-password" />
        </div>
        <div>
          <label htmlFor="new-password">New Password</label>
          <input type="password" id="new-password" name="new-password" />
        </div>
        <div>
          <label htmlFor="confirm-password">Confirm New Password</label>
          <input type="password" id="confirm-password" name="confirm-password" />
        </div>
        <button type="button"
          onClick={() => setConfirmOpen(true)}
        >
          Change Password
        </button>
      </form>
      {confirmOpen && (
        <ConfirmationDialog
          title="Change password?"
          description="Password changes are not available yet. Confirming will not change your password."
          onCancel={() => navigate("/profile")}
          onConfirm={() => navigate("/profile")}
        />
      )}
    </section>
  );
}

export default ChangePasswordPage;
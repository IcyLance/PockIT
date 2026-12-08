import { useNavigate } from "react-router";
import "@styles/ChangePasswordPage.css";

function ChangePasswordPage() {
  const navigate = useNavigate();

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
          onClick={() => {
            const confirmed = window.confirm("Are you sure you want to change your password?");

            if (confirmed) {
              alert("Password has been updated. You will be redirected...");
              navigate("/profile");
            } else {
              alert("Canceled. You will be redirected...");
              navigate("/profile");
            }
          }}
        >
          Change Password
        </button>
      </form>
    </section>
  );
}

export default ChangePasswordPage;
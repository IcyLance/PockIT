import { useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import ConfirmationDialog from "../components/ConfirmationDialog";
import { useSession } from "../hooks/useSession";
import { updatePassword, validatePasswordChange } from "../hooks/passwordChange";
import "@styles/ChangePasswordPage.css";

function ChangePasswordPage() {
  const navigate = useNavigate();
  const { session, loading } = useSession();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationError = validatePasswordChange(currentPassword, newPassword, confirmation);
    setError(validationError);
    if (!validationError) setConfirmOpen(true);
  }

  async function handleConfirm() {
    if (savingRef.current) return;
    if (!session?.user.id) {
      setConfirmOpen(false);
      setError("Please sign in to change your password.");
      return;
    }

    savingRef.current = true;
    setSaving(true);
    setError("");
    try {
      await updatePassword(session.user.id, currentPassword, newPassword);
      navigate("/profile");
    } catch (error) {
      setConfirmOpen(false);
      setError(error instanceof Error ? error.message : "Unable to update password.");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <section className="change-password-page">
      <h1>Change Password</h1>
      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="current-password">Current Password</label>
          <input type="password" id="current-password" name="current-password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} />
        </div>
        <div>
          <label htmlFor="new-password">New Password</label>
          <input type="password" id="new-password" name="new-password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} />
        </div>
        <div>
          <label htmlFor="confirm-password">Confirm New Password</label>
          <input type="password" id="confirm-password" name="confirm-password" autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
        </div>
        {error && <p role="alert">{error}</p>}
        <button type="submit" disabled={loading || saving}>
          Change Password
        </button>
      </form>
      {confirmOpen && (
        <ConfirmationDialog
          title="Change password?"
          description="Are you sure you want to change your password?"
          onCancel={() => setConfirmOpen(false)}
          onConfirm={handleConfirm}
          busy={saving}
        />
      )}
    </section>
  );
}

export default ChangePasswordPage;
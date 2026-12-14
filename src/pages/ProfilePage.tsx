import { useRef, useState } from "react";
import { Camera, Check, Lock, SquarePen, User, X } from "lucide-react";
import { Link, useNavigate } from "react-router";
import { deleteAccount, updateProfileEmail, updateProfileName, useProfile } from "../hooks/useProfile";
import { supabase } from "../lib/supabaseClient";
import ConfirmationDialog from "../components/ConfirmationDialog";
import "@styles/Workspace.css";
import "@styles/ProfilePage.css";

function ProfilePage() {
  const navigate = useNavigate();
  const { userId, fullName, setFullName, savedFullName, setSavedFullName, email, setEmail, loading, error, authError } = useProfile();
  const [photo, setPhoto] = useState("");
  const [budgetAlerts, setBudgetAlerts] = useState(false);
  const [weeklySummary, setWeeklySummary] = useState(false);
  const [savedProfile, setSavedProfile] = useState({
    photo: "",
    budgetAlerts: false,
    weeklySummary: false,
  });
  const [message, setMessage] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [newName, setNewName] = useState("");
  const [nameError, setNameError] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [editingEmail, setEditingEmail] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [savingEmail, setSavingEmail] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteConfirmed, setDeleteConfirmed] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [nameDialogOpen, setNameDialogOpen] = useState(false);
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);
  const deleteButtonRef = useRef<HTMLButtonElement>(null);
  const nameConfirmRef = useRef<HTMLButtonElement>(null);
  const emailConfirmRef = useRef<HTMLButtonElement>(null);
  const savingNameRef = useRef(false);
  const savingEmailRef = useRef(false);
  const deletingAccountRef = useRef(false);

  function closeDeleteDialog() {
    setDeleteDialogOpen(false);
    setDeleteConfirmed(false);
    deleteButtonRef.current?.focus();
  }

  async function handleDeleteAccount() {
    if (deletingAccountRef.current) return;
    if (!userId) {
      setDeleteError("Please sign in to delete your account.");
      closeDeleteDialog();
      return;
    }

    deletingAccountRef.current = true;
    setDeletingAccount(true);
    setDeleteError("");
    try {
      await deleteAccount(userId);
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "Unable to delete account.");
      closeDeleteDialog();
      deletingAccountRef.current = false;
      setDeletingAccount(false);
      return;
    }

    try {
      const { data: { session }, error } = await supabase.auth.getSession();
      if (error) throw error;
      if (session && session.user.id !== userId) return;
      if (session) {
        const { error: signOutError } = await supabase.auth.signOut({ scope: "local" });
        if (signOutError) throw signOutError;
      }
      navigate("/", { replace: true });
    } catch {
      alert("Your account was deleted, but clearing your local session failed. Please sign out.");
      navigate("/", { replace: true });
    } finally {
      deletingAccountRef.current = false;
      setDeletingAccount(false);
    }
  }

  function handleSave() {
    if (!fullName.trim()) {
      setMessage("Please enter your username.");
      return;
    }
    setSavedFullName(fullName);
    setSavedProfile({ photo, budgetAlerts, weeklySummary });
    setMessage("Changes are kept only while this page is open. Notifications are not active yet.");
  }

  function handleCancel() {
    setFullName(savedFullName);
    setEditingName(false);
    setNameError("");
    setPhoto(savedProfile.photo);
    setBudgetAlerts(savedProfile.budgetAlerts);
    setWeeklySummary(savedProfile.weeklySummary);
    setMessage("");
  }

  async function handleNameConfirm() {
    if (savingNameRef.current) return;
    if (!userId) {
      setNameError("Please sign in to change your username.");
      setNameDialogOpen(false);
      return;
    }

    savingNameRef.current = true;
    setSavingName(true);
    setNameError("");
    try {
      const savedName = await updateProfileName(userId, newName);
      setFullName(savedName);
      setSavedFullName(savedName);
      setEditingName(false);
      setNameDialogOpen(false);
      setMessage("Username updated.");
    } catch (error) {
      setNameError(error instanceof Error ? error.message : "Unable to update username.");
      setNameDialogOpen(false);
    } finally {
      savingNameRef.current = false;
      setSavingName(false);
    }
  }

  async function handleEmailConfirm() {
    if (savingEmailRef.current) return;
    if (!userId) {
      setEmailError("Please sign in to change your email.");
      setEmailDialogOpen(false);
      return;
    }

    savingEmailRef.current = true;
    setSavingEmail(true);
    setEmailError("");
    try {
      const savedEmail = await updateProfileEmail(userId, newEmail);
      setEmail(userId, savedEmail);
      setEditingEmail(false);
      setEmailDialogOpen(false);
      setMessage("Email updated.");
    } catch (error) {
      setEmailError(error instanceof Error ? error.message : "Unable to update email.");
      setEmailDialogOpen(false);
    } finally {
      savingEmailRef.current = false;
      setSavingEmail(false);
    }
  }

  if (loading) {
    return (
      <div className="budget-loading profile-loading">
        <div className="budget-loading-card" role="status">
          <span className="budget-loading-spinner" aria-hidden="true" />
          <h1>Loading your profile...</h1>
          <p>Getting your account details ready.</p>
        </div>
      </div>
    );
  }

  return (
    <section className="workspace-page profile-page">
      <header className="profile-header">
        <h1 className="workspace-title">Profile</h1>
        <p className="workspace-description">Manage your personal information and preferences.</p>
      </header>

      <div className="profile-card">
        <div className="profile-section-title">Account Details</div>
        <div className="profile-section">
          <div className="profile-photo-row">
            <div className="profile-avatar">
              {photo ? <img src={photo} alt="Profile" /> : <User size={42} aria-hidden="true" />}
            </div>
            <input
              type="file"
              accept="image/*"
              ref={photoInput}
              hidden
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => setPhoto(typeof reader.result === "string" ? reader.result : "");
                reader.onerror = () => setMessage("Unable to read the selected photo.");
                reader.readAsDataURL(file);
                event.target.value = "";
              }}
            />
            <button type="button" className="profile-secondary-btn" onClick={() => photoInput.current?.click()}>
              <Camera size={16} aria-hidden="true" /> Change Photo
            </button>
          </div>

          <div className="profile-form-group">
            <label htmlFor="profile-name">Username</label>
            {error && <p role="alert">{error}</p>}
            {nameError && <p role="alert">{nameError}</p>}
            {editingName ? (
              <form className="profile-edit-row" onSubmit={(event) => {
                event.preventDefault();
                if (!newName.trim()) {
                  setMessage("Please enter your username.");
                  return;
                }
                setMessage("");
                setNameError("");
                setNameDialogOpen(true);
              }}>
                <input
                  id="profile-name"
                  type="text"
                  autoFocus
                  value={newName}
                  onChange={(event) => setNewName(event.target.value)}
                  required
                />
                <button ref={nameConfirmRef} type="submit" className="profile-icon-action" aria-label="Confirm username change" title="Confirm">
                  <Check size={16} aria-hidden="true" />
                </button>
                <button type="button" className="profile-icon-action" aria-label="Cancel username change" title="Cancel" onClick={() => {
                  setEditingName(false);
                  setNameError("");
                }}>
                  <X size={16} aria-hidden="true" />
                </button>
              </form>
            ) : (
              <div className="profile-edit-row">
                <input
                  id="profile-name"
                  type="text"
                  placeholder="Enter your username"
                  value={fullName}
                  disabled
                />
                <button
                  type="button"
                  className="profile-icon-action"
                  aria-label="Change username"
                  disabled={!!authError}
                  onClick={() => {
                    setNewName(fullName);
                    setNameError("");
                    setEditingName(true);
                  }}
                >
                  <SquarePen size={16} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          <div className="profile-form-group">
            <label htmlFor="profile-email">Email</label>
            {emailError && <p role="alert">{emailError}</p>}
            {editingEmail ? (
              <form className="profile-edit-row" onSubmit={(event) => {
                event.preventDefault();
                setMessage("");
                setEmailError("");
                setEmailDialogOpen(true);
              }}>
                <input
                  id="profile-email"
                  type="email"
                  autoFocus
                  value={newEmail}
                  onChange={(event) => setNewEmail(event.target.value)}
                  required
                />
                <button ref={emailConfirmRef} type="submit" className="profile-icon-action" aria-label="Confirm email change" title="Confirm">
                  <Check size={16} aria-hidden="true" />
                </button>
                <button type="button" className="profile-icon-action" aria-label="Cancel email change" title="Cancel" onClick={() => {
                  setEditingEmail(false);
                  setEmailError("");
                }}>
                  <X size={16} aria-hidden="true" />
                </button>
              </form>
            ) : (
              <div className="profile-edit-row">
                <input
                  id="profile-email"
                  type="text"
                  value={authError ? authError : email ?? "No email set"}
                  disabled
                />
                <button
                  type="button"
                  className="profile-icon-action"
                  aria-label="Change email"
                  disabled={!!authError}
                  onClick={() => {
                    setNewEmail(email ?? "");
                    setEmailError("");
                    setEditingEmail(true);
                  }}
                >
                  <SquarePen size={16} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          <div className="profile-form-group">
            <span className="profile-label">Password</span>
            <Link to="/profile/change-password" className="profile-secondary-btn">
              <Lock size={16} aria-hidden="true" /> Change Password
            </Link>
          </div>
        </div>

        <div className="profile-section-title">Notifications</div>
        <div className="profile-section">
          <p className="profile-notice">These preferences are only a preview; notifications are not active yet.</p>
          <label className="profile-notification">
            <input type="checkbox" checked={budgetAlerts} onChange={(event) => setBudgetAlerts(event.target.checked)} />
            <span>
              <strong>Budget limit alerts</strong>
              <span>Receive alerts when approaching your budget limits.</span>
            </span>
          </label>
          <label className="profile-notification">
            <input type="checkbox" checked={weeklySummary} onChange={(event) => setWeeklySummary(event.target.checked)} />
            <span>
              <strong>Weekly spending summary</strong>
              <span>Receive a weekly overview of your spending.</span>
            </span>
          </label>
          <div className="profile-actions">
            <button type="button" className="profile-save-btn" disabled={!!authError || editingName} onClick={handleSave}>Save Changes</button>
            <button type="button" className="profile-secondary-btn" onClick={handleCancel}>Cancel</button>
          </div>
          {message && <p className="profile-message" role="status">{message}</p>}
        </div>

        <div className="profile-section profile-delete">
          {deleteError && <p role="alert">{deleteError}</p>}
          <button ref={deleteButtonRef} type="button" disabled={!userId} onClick={() => {
            setDeleteError("");
            setDeleteDialogOpen(true);
          }}>
            Delete Account
          </button>
        </div>
      </div>

      {deleteDialogOpen && (
        <ConfirmationDialog
          title="Delete account?"
          description={deleteConfirmed
            ? "This permanently deletes your account and its data. This cannot be undone."
            : "Are you sure you want to delete your account and its data?"}
          onCancel={closeDeleteDialog}
          onConfirm={deleteConfirmed ? () => void handleDeleteAccount() : () => setDeleteConfirmed(true)}
          busy={deletingAccount}
          confirmLabel={deletingAccount ? "Deleting..." : deleteConfirmed ? "Delete account" : "Continue"}
        />
      )}
      {nameDialogOpen && (
        <ConfirmationDialog
          title="Change username?"
          description="Your new username will be saved to your profile."
          busy={savingName}
          confirmLabel={savingName ? "Saving..." : "Confirm"}
          onCancel={() => {
            setNameDialogOpen(false);
            nameConfirmRef.current?.focus();
          }}
          onConfirm={() => void handleNameConfirm()}
        />
      )}
      {emailDialogOpen && (
        <ConfirmationDialog
          title="Change email?"
          description="Your new email will be saved to your account."
          busy={savingEmail}
          confirmLabel={savingEmail ? "Saving..." : "Confirm"}
          onCancel={() => {
            setEmailDialogOpen(false);
            emailConfirmRef.current?.focus();
          }}
          onConfirm={() => void handleEmailConfirm()}
        />
      )}
    </section>
  );
}

export default ProfilePage;

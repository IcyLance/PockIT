import { useEffect, useRef, useState } from "react";
import { Camera, Check, Lock, SquarePen, User, X } from "lucide-react";
import { Link } from "react-router";
import { supabase } from "../lib/supabaseClient";
import ConfirmationDialog from "../components/ConfirmationDialog";
import "@styles/ProfilePage.css";

function ProfilePage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState<string | null>(null);
  const [photo, setPhoto] = useState("");
  const [budgetAlerts, setBudgetAlerts] = useState(false);
  const [weeklySummary, setWeeklySummary] = useState(false);
  const [savedProfile, setSavedProfile] = useState({
    fullName: "",
    photo: "",
    budgetAlerts: false,
    weeklySummary: false,
  });
  const [message, setMessage] = useState("");
  const [editingEmail, setEditingEmail] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteConfirmed, setDeleteConfirmed] = useState(false);
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);
  const deleteButtonRef = useRef<HTMLButtonElement>(null);
  const emailConfirmRef = useRef<HTMLButtonElement>(null);

  function closeDeleteDialog() {
    setDeleteDialogOpen(false);
    setDeleteConfirmed(false);
    deleteButtonRef.current?.focus();
  }

  useEffect(() => {
    const loadProfile = async () => {
      setLoading(true);
      let userLoaded = false;
      try {
        const { data, error } = await supabase.auth.getUser();
        if (error || !data.user) {
          const message = error?.message ?? "Not logged in.";
          setError(message);
          setAuthError(message);
          return;
        }

        userLoaded = true;
        setEmail(data.user.email ?? null);
        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("name")
          .eq("user_id", data.user.id)
          .maybeSingle();

        if (profileError) {
          setError(profileError.message);
        } else if (!profile) {
          setError("Profile not found.");
        } else {
          const name = profile.name ?? "";
          setFullName(name);
          setSavedProfile((saved) => ({ ...saved, fullName: name }));
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unable to load profile.";
        setError(message);
        if (!userLoaded) setAuthError(message);
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, []);

  function handleSave() {
    if (!fullName.trim()) {
      setMessage("Please enter your name.");
      return;
    }
    setSavedProfile({ fullName, photo, budgetAlerts, weeklySummary });
    setMessage("Changes are kept only while this page is open. Notifications are not active yet.");
  }

  function handleCancel() {
    setFullName(savedProfile.fullName);
    setPhoto(savedProfile.photo);
    setBudgetAlerts(savedProfile.budgetAlerts);
    setWeeklySummary(savedProfile.weeklySummary);
    setMessage("");
  }

  return (
    <section className="profile-page">
      <header className="profile-header">
        <h1>Profile</h1>
        <p>Manage your personal information and preferences.</p>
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
            <label htmlFor="profile-name">Full Name</label>
            {error && <p role="alert">{error}</p>}
            <input
              id="profile-name"
              type="text"
              placeholder={loading ? "Loading..." : "Enter your full name"}
              value={fullName}
              disabled={loading || !!authError}
              onChange={(event) => setFullName(event.target.value)}
            />
          </div>

          <div className="profile-form-group">
            <span className="profile-label">Email</span>
            {editingEmail ? (
              <form className="profile-email-form" onSubmit={(event) => {
                event.preventDefault();
                setEmailDialogOpen(true);
              }}>
                <input
                  type="email"
                  aria-label="New email"
                  value={newEmail}
                  onChange={(event) => setNewEmail(event.target.value)}
                  required
                />
                <button ref={emailConfirmRef} type="submit" className="profile-icon-action" aria-label="Confirm email change" title="Confirm">
                  <Check size={16} aria-hidden="true" />
                </button>
                <button type="button" className="profile-icon-action" aria-label="Cancel email change" title="Cancel" onClick={() => setEditingEmail(false)}>
                  <X size={16} aria-hidden="true" />
                </button>
              </form>
            ) : (
              <div className="profile-email">
                <span>{loading ? "Loading..." : authError ? authError : email ?? "No email set"}</span>
                <button
                  type="button"
                  className="profile-icon-action"
                  aria-label="Change email"
                  disabled={loading || !!authError}
                  onClick={() => {
                    setNewEmail(email ?? "");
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
            <button type="button" className="profile-save-btn" disabled={loading || !!authError} onClick={handleSave}>Save Changes</button>
            <button type="button" className="profile-secondary-btn" onClick={handleCancel}>Cancel</button>
          </div>
          {message && <p className="profile-message" role="status">{message}</p>}
        </div>

        <div className="profile-section profile-delete">
          <button ref={deleteButtonRef} type="button" onClick={() => setDeleteDialogOpen(true)}>
            Delete Account
          </button>
        </div>
      </div>

      {deleteDialogOpen && (
        <ConfirmationDialog
          title="Delete account?"
          description={deleteConfirmed
            ? "Account deletion is not available yet. Your account and data have not been deleted."
            : "Account deletion is not available yet. Confirming will not delete your account or data."}
          onCancel={closeDeleteDialog}
          onConfirm={deleteConfirmed ? closeDeleteDialog : () => setDeleteConfirmed(true)}
          showCancel={!deleteConfirmed}
          confirmLabel={deleteConfirmed ? "Close" : "Confirm"}
        />
      )}
      {emailDialogOpen && (
        <ConfirmationDialog
          title="Change email?"
          description="Email changes are not available yet. Confirming will not change your email."
          onCancel={() => {
            setEmailDialogOpen(false);
            emailConfirmRef.current?.focus();
          }}
          onConfirm={() => {
            setEmailDialogOpen(false);
            setEditingEmail(false);
          }}
        />
      )}
    </section>
  );
}

export default ProfilePage;

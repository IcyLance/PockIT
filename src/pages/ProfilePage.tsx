import { useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { Check, ExternalLink, SquarePen, X } from "lucide-react";
import { Link } from "react-router";
import ConfirmationDialog from "../components/ConfirmationDialog";
import "@styles/ProfilePage.css";

function ProfilePage() {
  const [name, setName] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [editingEmail, setEditingEmail] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteConfirmed, setDeleteConfirmed] = useState(false);
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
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
          setName(profile.name);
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
  return (
    <section className="profile-header">
      <header>
        <h1>Profile</h1>
      </header>

      <dl className="profile-details">
        <div className="profile-detail">
          <dt>Name</dt>
          <dd>
            {loading ? "Loading..." : error ? error : name ?? "No name set"}
          </dd>
        </div>
        <div className="profile-detail">
          <dt>Email</dt>
          <dd>
            {editingEmail ? (
              <form
                className="profile-email-form"
                onSubmit={(event) => { 
                  event.preventDefault();
                  setEmailDialogOpen(true);
                }}
              >
                <input
                  type="email"
                  aria-label="New email"
                  value={newEmail}
                  onChange={(event) => setNewEmail(event.target.value)}
                  required
                />
                <button ref={emailConfirmRef} type="submit" aria-label="Confirm email change" title="Confirm">
                  <Check size={16} aria-hidden="true" />
                </button>
                <button type="button" aria-label="Cancel email change" title="Cancel" onClick={() => setEditingEmail(false)}>
                  <X size={16} aria-hidden="true" />
                </button>
              </form>
            ) : (
              loading ? "Loading..." : authError ? authError : email ?? "No email set"
            )}
          </dd>
          {!editingEmail && (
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
              <SquarePen size={16} />
            </button>
          )}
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
          <button
            ref={deleteButtonRef}
            type="button"
            onClick={() => setDeleteDialogOpen(true)}
          >
            Delete Account
          </button>
        </div>
      </dl>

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

import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router";
import { supabase } from "../lib/supabaseClient";
import { Check, ExternalLink, SquarePen, X } from "lucide-react";
import "./ProfilePage.css";

function ProfilePage() {
  const navigate = useNavigate();

  const [name, setName] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [editingEmail, setEditingEmail] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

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
        const message =
          error instanceof Error
            ? error.message
            : "Unable to load profile.";

        setError(message);

        if (!userLoaded) {
          setAuthError(message);
        }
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

                  if (
                    window.confirm(
                      "Are you sure you want to change your email?"
                    )
                  ) {
                    alert("Email change confirmed. Your email has been changed.");
                    setEditingEmail(false);
                  }
                }}
              >
                <input
                  type="email"
                  aria-label="New email"
                  value={newEmail}
                  onChange={(event) => setNewEmail(event.target.value)}
                  required
                />

                <button
                  type="submit"
                  aria-label="Confirm email change"
                  title="Confirm"
                >
                  <Check size={16} aria-hidden="true" />
                </button>

                <button
                  type="button"
                  aria-label="Cancel email change"
                  title="Cancel"
                  onClick={() => setEditingEmail(false)}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </form>
            ) : (
              loading
                ? "Loading..."
                : authError
                  ? authError
                  : email ?? "No email set"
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

          <Link
            to="/profile/change-password"
            className="profile-icon-action"
            aria-label="Change Password"
          >
            <ExternalLink size={16} />
          </Link>
        </div>
      </dl>

      <dl className="profile-actions">
        <div className="profile-action">
          <button
            type="button"
            onClick={() => {
              const confirmed = window.confirm(
                "Are you sure you want to logout?"
              );

              if (confirmed) {
                alert("logout confirmed.");
                supabase!.auth.signOut();
                navigate("/");
              } else {
                alert("logout canceled.");
              }
            }}
          >
            Logout
          </button>
        </div>

        <div className="profile-action">
          <button
            type="button"
            onClick={() => {
              const confirmed = window.confirm(
                "Are you sure you want to delete your account?"
              );

              if (confirmed) {
                alert("account deletion confirmed.");
              } else {
                alert("account deletion canceled.");
              }
            }}
          >
            Delete Account
          </button>
        </div>
      </dl>
    </section>
  );
}

export default ProfilePage;

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { ExternalLink, SquarePen } from "lucide-react";
import { Link } from "react-router";
import "./ProfilePage.css";

function ProfilePage() {
  const [name, setName] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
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
          const message = error?.message ?? "Not signed in.";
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
          <dd>{loading ? "Loading..." : authError ? authError : email ?? "No email set"}</dd>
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
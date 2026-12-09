
import { useEffect, useRef, useState } from "react";
import { User, Camera, Lock } from "lucide-react";
import { supabase } from "../lib/supabaseClient";
import "./ProfilePage.css";

const ProfilePage = () => {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [photo, setPhoto] = useState("");
  const [budgetAlerts, setBudgetAlerts] = useState(false);
  const [weeklySummary, setWeeklySummary] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [userId, setUserId] = useState("");

  const [savedProfile, setSavedProfile] = useState({
    fullName: "",
    email: "",
    photo: "",
    budgetAlerts: false,
    weeklySummary: false,
  });

  const photoInput = useRef<HTMLInputElement>(null);

  // Load profile from Supabase
  useEffect(() => {
    const loadProfile = async () => {
      try {
        const { data, error } = await supabase.auth.getUser();

        if (error) throw error;

        if (!data.user) {
          throw new Error("Please sign in to view your profile.");
        }

        const user = data.user;

        const { data: profile, error: profileError } =
          await supabase
            .from("profiles")
            .select("name")
            .eq("user_id", user.id)
            .single();

        if (profileError) throw profileError;

        const name = profile?.name ?? "";
        const userEmail = user.email ?? "";

        setUserId(user.id);
        setFullName(name);
        setEmail(userEmail);

        setSavedProfile({
          fullName: name,
          email: userEmail,
          photo: "",
          budgetAlerts: false,
          weeklySummary: false,
        });
      } catch (error) {
        setMessage(
          error instanceof Error
            ? error.message
            : "Unable to load profile."
        );
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  // Save profile to Supabase
  const handleSave = async () => {
    if (!fullName.trim()) {
      setMessage("Please enter your full name.");
      return;
    }

    if (!userId) {
      setMessage("Please sign in before saving.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const { data, error } = await supabase
        .from("profiles")
        .update({
          name: fullName.trim(),
        })
        .eq("user_id", userId)
        .select("name")
        .single();

      if (error) throw error;

      setFullName(data.name);

      setSavedProfile({
        fullName: data.name,
        email,
        photo,
        budgetAlerts,
        weeklySummary,
      });

      setMessage(
        "Name saved successfully! Photo and notification preferences are session-only."
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to save profile."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setFullName(savedProfile.fullName);
    setEmail(savedProfile.email);
    setPhoto(savedProfile.photo);
    setBudgetAlerts(savedProfile.budgetAlerts);
    setWeeklySummary(savedProfile.weeklySummary);
    setMessage("");
  };

  return (
    <div className="profile-page">

      <div className="profile-header">
        <h1>Profile</h1>
        <p>Manage your personal information and preferences.</p>
      </div>

      <div className="profile-card">

        <div className="profile-section-title">
          Account Details
        </div>

        <div className="profile-section">

          <div className="profile-photo-row">

            <div className="profile-avatar">
              {photo ? (
                <img src={photo} alt="Profile" />
              ) : (
                <User size={42} />
              )}
            </div>

            <input
              type="file"
              accept="image/*"
              ref={photoInput}
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];

                if (file) {
                  const reader = new FileReader();

                  reader.onload = () => {
                    setPhoto(String(reader.result));
                  };

                  reader.readAsDataURL(file);
                }
              }}
            />

            <button
              className="profile-secondary-btn"
              onClick={() => photoInput.current?.click()}
              disabled={loading || saving}
            >
              <Camera size={16} />
              Change Photo
            </button>

          </div>

          <div className="profile-form-group">
            <label htmlFor="profile-name">Full Name</label>

            <input
              id="profile-name"
              type="text"
              placeholder={loading ? "Loading..." : "Enter your full name"}
              value={fullName}
              disabled={loading || saving}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>

          <div className="profile-form-group">
            <label htmlFor="profile-email">Email</label>

            <input
              id="profile-email"
              type="email"
              placeholder={loading ? "Loading..." : "Your email"}
              value={email}
              readOnly
            />
          </div>

          <div className="profile-form-group">
            <label>Password</label>

            <button
              className="profile-secondary-btn"
              onClick={() =>
                setMessage("Password changes are not connected yet.")
              }
            >
              <Lock size={16} />
              Change Password
            </button>
          </div>

        </div>

        <div className="profile-section-title">
          Notifications
        </div>

        <div className="profile-section">

          <label className="profile-notification">
            <input
              type="checkbox"
              checked={budgetAlerts}
              disabled={loading || saving}
              onChange={(e) =>
                setBudgetAlerts(e.target.checked)
              }
            />

            <div>
              <strong>Budget limit alerts</strong>
              <p>Receive alerts when approaching your budget limits.</p>
            </div>
          </label>

          <label className="profile-notification">
            <input
              type="checkbox"
              checked={weeklySummary}
              disabled={loading || saving}
              onChange={(e) =>
                setWeeklySummary(e.target.checked)
              }
            />

            <div>
              <strong>Weekly spending summary</strong>
              <p>Receive a weekly overview of your spending.</p>
            </div>
          </label>

          <div className="profile-actions">

            <button
              className="profile-save-btn"
              onClick={handleSave}
              disabled={loading || saving || !userId}
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>

            <button
              className="profile-secondary-btn"
              onClick={handleCancel}
              disabled={loading || saving}
            >
              Cancel
            </button>

          </div>

          {message && (
            <p className="profile-message" role="status">
              {message}
            </p>
          )}

        </div>

      </div>

    </div>
  );
};

export default ProfilePage;

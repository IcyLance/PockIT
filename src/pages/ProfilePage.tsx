
import { useRef, useState } from "react";
import { User, Camera, Lock } from "lucide-react";
import "./ProfilePage.css";

const ProfilePage = () => {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [photo, setPhoto] = useState("");
  const [budgetAlerts, setBudgetAlerts] = useState(false);
  const [weeklySummary, setWeeklySummary] = useState(false);
  const [message, setMessage] = useState("");

  const [savedProfile, setSavedProfile] = useState({
    fullName: "",
    email: "",
    photo: "",
    budgetAlerts: false,
    weeklySummary: false,
  });

  const photoInput = useRef<HTMLInputElement>(null);

  const handleSave = () => {
    if (!fullName.trim() || !email.trim()) {
      setMessage("Please enter your name and email.");
      return;
    }

    setSavedProfile({
      fullName,
      email,
      photo,
      budgetAlerts,
      weeklySummary,
    });

    setMessage("Changes saved for this session.");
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
              placeholder="Enter your full name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>

          <div className="profile-form-group">
            <label htmlFor="profile-email">Email</label>

            <input
              id="profile-email"
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="profile-form-group">
            <label>Password</label>

            <button
              className="profile-secondary-btn"
              onClick={() =>
                setMessage(
                  "Password changes require Supabase authentication."
                )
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
            >
              Save Changes
            </button>

            <button
              className="profile-secondary-btn"
              onClick={handleCancel}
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
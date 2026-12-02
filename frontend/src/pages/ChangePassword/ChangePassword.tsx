import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../services/api";
import { useAuth } from "../../context/AuthContext";

export default function ChangePassword() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }
    try {
      await api.post("/auth/change-password", { currentPassword, newPassword });
      setSuccess(true);
      const saved = localStorage.getItem("atlas_user");
      if (saved) {
        const updated = { ...JSON.parse(saved), forcePasswordChange: false };
        localStorage.setItem("atlas_user", JSON.stringify(updated));
      }
      setTimeout(() => {
        window.location.assign("/dashboard");
      }, 700);
    } catch (error: any) {
      setError(error?.response?.data?.error || "Could not change password.");
    }
  };

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={submit}>
        <h1>Set your permanent password</h1>
        <p className="muted">{user?.fullName}, replace the temporary password before continuing.</p>
        {error && <div className="alert error">{error}</div>}
        {success && <div className="alert success">Password updated successfully.</div>}
        <label>Temporary password
          <input type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required />
        </label>
        <label>New password
          <input type="password" minLength={8} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required />
        </label>
        <label>Confirm new password
          <input type="password" minLength={8} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required />
        </label>
        <button className="primary-button login-button">Change password</button>
        <button type="button" className="google-placeholder" onClick={() => { logout(); navigate("/login"); }}>Cancel and log out</button>
      </form>
    </div>
  );
}

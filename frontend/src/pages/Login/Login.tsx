import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Clock3, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../services/api";

export default function Login() {
  const { login, googleLogin } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const googleButton = useRef<HTMLDivElement>(null);
  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotResult, setForgotResult] = useState("");

  useEffect(() => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (!clientId || !googleButton.current) return;
    const google = (window as unknown as { google?: any }).google;
    if (!google?.accounts?.id) return;
    google.accounts.id.initialize({
      client_id: clientId,
      callback: async (response: { credential: string }) => {
        setLoading(true);
        setError("");
        try {
          await googleLogin(response.credential);
          navigate("/dashboard");
        } catch (error: any) {
          setError(error?.response?.data?.error || "Google sign-in failed.");
        } finally {
          setLoading(false);
        }
      },
    });
    google.accounts.id.renderButton(googleButton.current, {
      theme: "outline",
      size: "large",
      width: 350,
      text: "continue_with",
    });
  }, [googleLogin, navigate]);

  return (
    <div className="login-page">
      <div className="login-card">
      <form onSubmit={async (event) => {
        event.preventDefault();
        setLoading(true);
        setError("");
        try {
          await login(email, password);
          navigate("/dashboard");
        } catch {
          setError("Invalid email or password.");
        } finally {
          setLoading(false);
        }
      }}>
        <div className="login-brand"><div className="brand-mark"><Clock3 size={24} /></div><div><strong>ATLAS</strong><span>Conversational Timesheet Management</span></div></div>
        <h1>Welcome back</h1>
        <p className="muted">Sign in to manage your workday.</p>
        {error && <div className="alert error">{error}</div>}
        <label>Email address<div className="input-with-icon"><Mail size={17} /><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></div></label>
        <label>Password<div className="input-with-icon"><LockKeyhole size={17} /><input type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} required /><button type="button" onClick={() => setShowPassword((value) => !value)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
        <div className="login-options"><label><input type="checkbox" /> Remember me</label><button type="button" onClick={() => { setForgotEmail(email); setShowForgot(true); }}>Forgot password?</button></div>
        <button className="primary-button login-button" disabled={loading}>{loading ? "Signing in…" : "Sign in"}</button>
        <div className="login-divider"><span>or</span></div>
        {import.meta.env.VITE_GOOGLE_CLIENT_ID
          ? <div className="google-button" ref={googleButton} />
          : <button type="button" className="google-placeholder" onClick={() => setError("Google authentication is not configured. Set VITE_GOOGLE_CLIENT_ID and GOOGLE_CLIENT_ID.")}>Continue with Google</button>}
      </form>
        {showForgot && (
          <div className="modal-backdrop" onMouseDown={() => setShowForgot(false)}>
            <div className="modal small-modal" onMouseDown={(event) => event.stopPropagation()}>
              <div className="modal-heading"><h2>Reset password</h2><button type="button" onClick={() => setShowForgot(false)}>×</button></div>
              {forgotResult ? <div className="alert success">{forgotResult}</div> : (
                <form onSubmit={async (event) => {
                  event.preventDefault();
                  try {
                    const response = await api.post("/auth/forgot-password", { email: forgotEmail });
                    const data = response.data.data;
                    setForgotResult(data.message);
                  } catch {
                    setForgotResult("Unable to process the reset request.");
                  }
                }}>
                  <label>Email address<input type="email" required value={forgotEmail} onChange={(event) => setForgotEmail(event.target.value)} /></label>
                  <div className="form-actions"><button type="button" className="secondary-button" onClick={() => setShowForgot(false)}>Cancel</button><button className="primary-button">Generate temporary password</button></div>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, User, Eye, EyeOff, AlertCircle, ArrowLeft } from "lucide-react";

interface AdminLoginProps {
  isConfigured: boolean;
}

export default function AdminLogin({ isConfigured }: AdminLoginProps) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!username.trim() || !password) {
      setError("Please enter both Admin ID and Password.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Invalid credentials. Please try again.");
        return;
      }

      router.refresh();
      window.location.reload();
    } catch {
      setError("Unable to reach server. Please check your connection.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="sks-login-page">
      <style>{`
        .sks-login-page {
          min-height: 100vh;
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 24px 16px;
          background:
            radial-gradient(circle at 18% 20%, rgba(182, 148, 85, 0.22) 0%, transparent 42%),
            radial-gradient(circle at 85% 80%, rgba(18, 133, 153, 0.28) 0%, transparent 45%),
            linear-gradient(135deg, #04252b 0%, #094b57 52%, #0d6272 100%);
          font-family: 'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        }
        .sks-login-card {
          width: 100%;
          max-width: 430px;
          background: #ffffff;
          border-radius: 22px;
          overflow: hidden;
          box-shadow: 0 28px 65px rgba(2, 22, 27, 0.55), 0 0 0 1px rgba(255, 255, 255, 0.14);
        }
        .sks-login-header {
          background: linear-gradient(135deg, #06353e 0%, #094b57 60%, #0b5c6b 100%);
          padding: 28px 28px 24px;
          text-align: center;
          border-bottom: 3px solid #b69455;
        }
        .sks-login-logo-box {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          background: #ffffff;
          padding: 8px 16px;
          border-radius: 14px;
          border: 2px solid #e9c787;
          margin: 0 auto 14px;
          box-shadow: 0 8px 20px rgba(0, 0, 0, 0.24);
        }
        .sks-login-logo-img {
          height: 46px;
          width: auto;
          max-width: 180px;
          object-fit: contain;
          display: block;
        }
        .sks-login-title {
          margin: 0 !important;
          font-size: 21px !important;
          font-weight: 700 !important;
          letter-spacing: 0.06em !important;
          color: #ffffff !important;
          line-height: 1.25 !important;
        }
        .sks-login-subtitle {
          margin: 6px 0 0 !important;
          font-size: 12.5px !important;
          font-weight: 500 !important;
          color: #f3dfb8 !important;
          line-height: 1.4 !important;
        }
        .sks-login-body {
          padding: 28px 28px 24px;
          background: #ffffff;
        }
        .sks-login-label {
          display: block;
          font-size: 11.5px;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: #094b57;
          margin-bottom: 7px;
        }
        .sks-field-box {
          display: flex;
          align-items: stretch;
          width: 100%;
          height: 48px;
          background-color: #f8fafc;
          border: 1.5px solid #cbd5e1;
          border-radius: 12px;
          overflow: hidden;
          transition: border-color 0.2s ease, box-shadow 0.2s ease, background-color 0.2s ease;
        }
        .sks-field-box:focus-within {
          background-color: #ffffff;
          border-color: #094b57;
          box-shadow: 0 0 0 4px rgba(9, 75, 87, 0.14);
        }
        .sks-field-icon {
          width: 44px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          background-color: #f1f5f9;
          border-right: 1px solid #e2e8f0;
          color: #094b57;
        }
        form .sks-field-box input.sks-field-input[type="text"],
        form .sks-field-box input.sks-field-input[type="password"] {
          flex: 1 1 auto !important;
          width: 100% !important;
          min-width: 0 !important;
          height: 100% !important;
          min-height: 0 !important;
          margin: 0 !important;
          padding: 0 14px !important;
          border: none !important;
          border-radius: 0 !important;
          background: transparent !important;
          box-shadow: none !important;
          outline: none !important;
          font-size: 14px !important;
          font-weight: 500 !important;
          color: #0f172a !important;
          line-height: 1.4 !important;
        }
        form .sks-field-box input.sks-field-input::placeholder {
          color: #94a3b8 !important;
          font-weight: 400 !important;
          opacity: 1 !important;
        }
        .sks-eye-btn {
          width: 42px;
          flex-shrink: 0;
          background: transparent;
          border: none;
          color: #64748b;
          cursor: pointer;
          padding: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: color 0.15s ease, background 0.15s ease;
        }
        .sks-eye-btn:hover {
          color: #094b57;
          background: #f1f5f9;
        }
        .sks-submit-btn {
          width: 100%;
          height: 48px;
          margin-top: 6px;
          border: none;
          border-radius: 12px;
          background: linear-gradient(135deg, #094b57 0%, #0d6878 100%);
          color: #ffffff;
          font-size: 14.5px;
          font-weight: 700;
          letter-spacing: 0.03em;
          cursor: pointer;
          box-shadow: 0 10px 22px rgba(9, 75, 87, 0.28);
          transition: transform 0.15s ease, box-shadow 0.2s ease, filter 0.2s ease;
        }
        .sks-submit-btn:hover:not(:disabled) {
          filter: brightness(1.06);
          box-shadow: 0 12px 26px rgba(9, 75, 87, 0.36);
          transform: translateY(-1px);
        }
        .sks-submit-btn:active:not(:disabled) {
          transform: translateY(0);
        }
        .sks-submit-btn:disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }
        .sks-login-footer {
          padding: 15px 28px;
          background: #f8fafc;
          border-top: 1px solid #e2e8f0;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          font-size: 12px;
        }
        .sks-back-link {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          color: #094b57 !important;
          font-weight: 600 !important;
          text-decoration: none !important;
        }
        .sks-back-link:hover {
          color: #b69455 !important;
        }
        .sks-security-pill {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 4px 10px;
          border-radius: 999px;
          background: rgba(182, 148, 85, 0.14);
          color: #85662c;
          font-weight: 600;
          font-size: 11px;
        }
      `}</style>

      <div className="sks-login-card">
        <div className="sks-login-header">
          <div className="sks-login-logo-box">
            <img
              src="/img/sksl.jpg"
              alt="SKS INFI Logo"
              className="sks-login-logo-img"
            />
          </div>
          <h1 className="sks-login-title">SKS INFI ADMIN</h1>
          <p className="sks-login-subtitle">
            Authorized Personnel Only • Secure Backend Access
          </p>
        </div>

        <div className="sks-login-body">
          {!isConfigured && (
            <div
              style={{
                marginBottom: 18,
                padding: "12px 14px",
                borderRadius: 12,
                background: "#fffbeb",
                border: "1px solid #fcd34d",
                color: "#78350f",
                fontSize: 12,
                lineHeight: 1.5,
              }}
            >
              <div style={{ fontWeight: 700, display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                <AlertCircle style={{ width: 16, height: 16, color: "#d97706", flexShrink: 0 }} />
                <span>Admin Credentials Not Configured</span>
              </div>
              Set <code>ADMIN_USERNAME</code> and <code>ADMIN_PASSWORD</code> in your{" "}
              <code>.env.local</code> or Vercel Environment Variables.
            </div>
          )}

          {error && (
            <div
              style={{
                marginBottom: 18,
                padding: "12px 14px",
                borderRadius: 12,
                background: "#fef2f2",
                border: "1px solid #fecaca",
                color: "#b91c1c",
                fontSize: 12.5,
                fontWeight: 600,
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <AlertCircle style={{ width: 16, height: 16, color: "#dc2626", flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div>
              <label htmlFor="admin-username" className="sks-login-label">
                Admin ID
              </label>
              <div className="sks-field-box">
                <span className="sks-field-icon">
                  <User style={{ width: 17, height: 17 }} />
                </span>
                <input
                  id="admin-username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter Admin ID"
                  className="sks-field-input"
                />
              </div>
            </div>

            <div>
              <label htmlFor="admin-password" className="sks-login-label">
                Password
              </label>
              <div className="sks-field-box">
                <span className="sks-field-icon">
                  <Lock style={{ width: 17, height: 17 }} />
                </span>
                <input
                  id="admin-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter Password"
                  className="sks-field-input"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="sks-eye-btn"
                >
                  {showPassword ? (
                    <EyeOff style={{ width: 17, height: 17 }} />
                  ) : (
                    <Eye style={{ width: 17, height: 17 }} />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !isConfigured}
              className="sks-submit-btn"
            >
              {loading ? "Verifying..." : "Sign In to Admin Panel"}
            </button>
          </form>
        </div>

        <div className="sks-login-footer">
          <Link href="/" className="sks-back-link">
            <ArrowLeft style={{ width: 14, height: 14 }} />
            <span>Back to Website</span>
          </Link>
          <span className="sks-security-pill">
            <Lock style={{ width: 11, height: 11 }} />
            <span>Protected Session</span>
          </span>
        </div>
      </div>
    </div>
  );
}

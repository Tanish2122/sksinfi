"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, User, Eye, EyeOff, ShieldCheck, AlertCircle, ArrowLeft } from "lucide-react";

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
    <div
      className="min-h-screen flex flex-col items-center justify-center p-4"
      style={{
        background: "linear-gradient(135deg, #073842 0%, #094b57 50%, #0b5a69 100%)",
      }}
    >
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden border border-white/10">
        {/* Top Header */}
        <div
          className="px-8 py-7 text-center text-white"
          style={{
            background: "linear-gradient(135deg, #094b57 0%, #0d6170 100%)",
            borderBottom: "3px solid #b69455",
          }}
        >
          <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-white/10 border border-[#b69455]/60 flex items-center justify-center">
            <ShieldCheck className="w-7 h-7 text-[#b69455]" />
          </div>
          <h1 className="text-xl font-bold tracking-wide m-0">SKS INFI ADMIN</h1>
          <p className="text-xs text-slate-200 mt-1 mb-0">
            Authorized Personnel Only — Secure Backend Access
          </p>
        </div>

        {/* Form Body */}
        <div className="p-8">
          {!isConfigured && (
            <div className="mb-5 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs leading-relaxed">
              <div className="font-bold flex items-center gap-1.5 mb-1">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Admin Credentials Not Configured</span>
              </div>
              Set <code>ADMIN_USERNAME</code> and <code>ADMIN_PASSWORD</code> in your{" "}
              <code>.env.local</code> (local) or Vercel Project Environment Variables to enable
              login.
            </div>
          )}

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="admin-username"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
              >
                Admin ID
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="admin-username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter Admin ID"
                  className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-[#094b57] focus:ring-2 focus:ring-[#094b57]/15 text-slate-800"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="admin-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter Password"
                  className="w-full pl-10 pr-11 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-[#094b57] focus:ring-2 focus:ring-[#094b57]/15 text-slate-800"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 bg-transparent border-none cursor-pointer p-1"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !isConfigured}
              className="w-full py-3 rounded-xl text-white font-bold text-sm tracking-wide transition border-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
              style={{ backgroundColor: "#094b57" }}
            >
              {loading ? "Verifying..." : "Sign In to Admin Panel"}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-[#094b57] hover:underline font-medium no-underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Website
            </Link>
            <span>Protected by HMAC Session</span>
          </div>
        </div>
      </div>
    </div>
  );
}

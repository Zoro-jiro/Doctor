import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Stethoscope, LockKeyhole } from "lucide-react";
import { useDoctorAuth } from "../../context/DoctorAuthContext.jsx";

const DoctorLogin = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useDoctorAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await login(email.trim(), password);
    setLoading(false);

    if (!res.success) {
      setError(res.message || "Unable to login");
      return;
    }

    const redirectTo =
      typeof location.state?.from === "string" && location.state.from.startsWith("/doctor")
        ? location.state.from
        : "/doctor";
    navigate(redirectTo, { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center px-4">
      <div className="w-full max-w-md space-y-6">
        <div className="flex items-center gap-3 justify-center">
          <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-emerald-400 to-sky-500 flex items-center justify-center text-slate-950">
            <Stethoscope className="w-6 h-6" />
          </div>
          <div>
            <div className="text-sm font-semibold tracking-wide">MedFlow Doctor</div>
            <div className="text-[11px] text-slate-400 uppercase tracking-[0.18em]">
              SECURE ACCESS
            </div>
          </div>
        </div>

        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl px-6 py-6 shadow-xl shadow-slate-950/40">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-lg font-semibold">Doctor sign in</h1>
              <p className="text-xs text-slate-400">
                Use your doctor email and password to continue.
              </p>
            </div>
            <LockKeyhole className="w-5 h-5 text-slate-500" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-900/60 px-3 py-2 text-sm outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400"
                placeholder="doctor@hospital.com"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-900/60 px-3 py-2 text-sm outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400"
                placeholder="••••••••"
              />
            </div>

            {error && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-xs text-rose-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-2 inline-flex w-full items-center justify-center rounded-lg bg-gradient-to-r from-emerald-400 to-sky-500 px-3 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/30 hover:from-emerald-300 hover:to-sky-400 disabled:cursor-not-allowed disabled:opacity-70 transition-colors"
            >
              {loading ? "Signing in..." : "Sign in to Doctor Panel"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default DoctorLogin;


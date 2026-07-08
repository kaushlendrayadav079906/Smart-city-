import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { apiService } from "../services/api";
import { Shield, Mail, Lock, User, AlertCircle, Loader2 } from "lucide-react";

export default function Login() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState("citizen");
  
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password || (isSignUp && !fullName)) {
      setError("Please fill in all required fields.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      if (isSignUp) {
        // Register flow
        await axios.post("http://localhost:8000/api/auth/register", {
          email,
          password,
          full_name: fullName,
          role
        });
        setSuccess("Registration successful! You can now log in.");
        setIsSignUp(false);
        setPassword("");
      } else {
        // Login flow
        const data = await apiService.auth.login(email, password);
        if (data.role === "admin" || data.role === "analyst") {
          navigate("/admin");
        } else {
          navigate("/citizen");
        }
      }
    } catch (err) {
      setError(
        err.response?.data?.detail || "An error occurred. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const prefillCredentials = (role) => {
    setIsSignUp(false);
    if (role === "admin") {
      setEmail("admin@smartcity.gov");
      setPassword("admin123");
    } else if (role === "analyst") {
      setEmail("analyst@smartcity.gov");
      setPassword("analyst123");
    } else if (role === "citizen") {
      setEmail("citizen@smartcity.gov");
      setPassword("citizen123");
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 overflow-hidden font-sans">
      {/* Background Elements */}
      <div className="absolute inset-0 opacity-10 bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:40px_40px]"></div>
      
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-blue-500 rounded-full blur-[128px] opacity-20"></div>
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-indigo-500 rounded-full blur-[128px] opacity-20"></div>

      <div className="relative z-10 w-full max-w-md p-8 mx-4 bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl">
        
        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex p-3 bg-blue-600/20 border border-blue-500/30 rounded-xl text-blue-400 mb-3">
            <Shield size={32} />
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            SmartCity Portal
          </h1>
          <p className="text-slate-400 mt-2 text-sm">
            {isSignUp ? "Create your new account" : "Secure login for smart services"}
          </p>
        </div>

        {/* Success Alert */}
        {success && (
          <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 p-3 rounded-lg text-sm mb-5">
            {success}
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-lg text-sm mb-5">
            <AlertCircle size={18} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          
          {isSignUp && (
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block">
                Full Name
              </label>
              <div className="relative">
                <User size={18} className="absolute left-3 top-3.5 text-slate-400" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. John Doe"
                  className="w-full bg-slate-800/50 border border-slate-700/60 rounded-xl pl-10 pr-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
                />
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block">
              Email Address
            </label>
            <div className="relative">
              <Mail size={18} className="absolute left-3 top-3.5 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full bg-slate-800/50 border border-slate-700/60 rounded-xl pl-10 pr-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block">
              Password
            </label>
            <div className="relative">
              <Lock size={18} className="absolute left-3 top-3.5 text-slate-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-slate-800/50 border border-slate-700/60 rounded-xl pl-10 pr-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
              />
            </div>
          </div>

          {isSignUp && (
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block">
                Account Role
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full bg-slate-800/70 border border-slate-700/60 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition cursor-pointer"
              >
                <option value="citizen" className="bg-slate-900 text-white">Citizen</option>
                <option value="analyst" className="bg-slate-900 text-white">Analyst</option>
                <option value="admin" className="bg-slate-900 text-white">Admin</option>
              </select>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 active:scale-[0.98] text-white font-semibold rounded-xl shadow-lg transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="animate-spin" size={18} />
            ) : isSignUp ? (
              "Create Account"
            ) : (
              "Access Dashboard"
            )}
          </button>
        </form>

        {/* Toggle between login / register */}
        <div className="mt-4 text-center">
          <button
            onClick={() => {
              setIsSignUp(!isSignUp);
              setError("");
              setSuccess("");
            }}
            className="text-sm text-blue-400 hover:text-blue-300 transition cursor-pointer underline"
          >
            {isSignUp ? "Already have an account? Sign In" : "Don't have an account? Sign Up"}
          </button>
        </div>

        {/* Quick Testing Options */}
        {!isSignUp && (
          <div className="mt-6 border-t border-white/10 pt-5">
            <p className="text-center text-xs text-slate-400 font-semibold mb-3">
              QUICK LOGIN DEMO CREDENTIALS
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => prefillCredentials("admin")}
                className="py-2 px-1 text-xs border border-white/10 rounded-lg text-slate-300 bg-white/5 hover:bg-white/10 hover:text-white transition cursor-pointer"
              >
                Admin
              </button>
              <button
                onClick={() => prefillCredentials("analyst")}
                className="py-2 px-1 text-xs border border-white/10 rounded-lg text-slate-300 bg-white/5 hover:bg-white/10 hover:text-white transition cursor-pointer"
              >
                Analyst
              </button>
              <button
                onClick={() => prefillCredentials("citizen")}
                className="py-2 px-1 text-xs border border-white/10 rounded-lg text-slate-300 bg-white/5 hover:bg-white/10 hover:text-white transition cursor-pointer"
              >
                Citizen
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
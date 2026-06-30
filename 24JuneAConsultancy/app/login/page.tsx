"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";

export default function LoginPage() {
  const router = useRouter();
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [error, setError]       = useState("");
  const [success, setSuccess]   = useState("");
  const [loading, setLoading]   = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    if (isSignUp) {
      try {
        const res = await fetch("/api/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();

        if (!res.ok) {
          setError(data.error || "Something went wrong.");
        } else {
          setSuccess("Account created successfully! Credentials registered.");
          await signIn("credentials", { email, password, callbackUrl: "/" });
        }
      } catch (err) {
        setError("Failed to register account.");
      } finally {
        setLoading(false);
      }
    } else {
      try {
        const res = await signIn("credentials", {
          email,
          password,
          redirect: false,
        });

        if (res?.error) {
          setError("Invalid corporate credentials.");
          setLoading(false);
        } else {
          router.push("/");
          router.refresh();
        }
      } catch (err) {
        setError("An unexpected authentication error occurred.");
        setLoading(false);
      }
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#f6f3ee] font-sans antialiased">
      <div className="w-full max-w-[440px] px-4">
        {/* Main Card Container */}
        <div className="bg-white rounded-[28px] border border-black/5 shadow-[0_24px_64px_rgba(0,0,0,0.06)] p-8 md:p-10 transition-all duration-300">
          
          {/* Logo Integration */}
          <div className="flex justify-center mb-8">
            <img
              src="/wilofinal.png" 
              alt="Wilo Corporate Logo"
              className="h-12 w-auto object-contain"
              onError={(e) => {
                // Fallback message if path alias map breaks
                console.error("Logo failed to load from /wilofinal.png");
              }}
            />
          </div>

          {/* Dynamic Sub-header Subtext */}
          <div className="text-center mb-8">
            <p className="text-sm font-medium text-[#6d665f]">
              {isSignUp 
                ? "Register internal profile access to the dashboard" 
                : "TenderData Extraction Portal"}
            </p>
          </div>

          {/* Authorization Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#6d665f] mb-2">
                Email
              </label>
              <input
                type="email"
                required
                placeholder="username@wilo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-[#f7f4ef] text-[#1f1b17] text-sm rounded-2xl border border-black/10 px-4 py-3.5 outline-none transition duration-200 placeholder-[#9c948a] focus:border-[#008771] focus:bg-white focus:ring-4 focus:ring-[#008771]/10"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#6d665f] mb-2">
                Password
              </label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#f7f4ef] text-[#1f1b17] text-sm rounded-2xl border border-black/10 px-4 py-3.5 outline-none transition duration-200 placeholder-[#9c948a] focus:border-[#008771] focus:bg-white focus:ring-4 focus:ring-[#008771]/10"
              />
            </div>

            {/* Status Feedback Modules */}
            {error && (
              <div className="p-3 bg-red-500/5 border border-red-500/10 rounded-xl">
                <p className="text-xs text-red-600 font-medium">{error}</p>
              </div>
            )}

            {success && (
              <div className="p-3 bg-emerald-500/5 border border-emerald-500/10 rounded-xl">
                <p className="text-xs text-emerald-600 font-medium">{success}</p>
              </div>
            )}

            {/* Execution Controls */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#008771] hover:bg-[#007360] active:scale-[0.99] text-white rounded-2xl py-3.5 text-sm font-semibold tracking-wide shadow-md shadow-[#008771]/10 transition-all duration-200 disabled:opacity-40 disabled:pointer-events-none"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Processing...
                </span>
              ) : isSignUp ? (
                "Create Profile"
              ) : (
                "Sign In"
              )}
            </button>
          </form>

          {/* View Toggle Controller */}
          <div className="mt-8 pt-6 border-t border-black/5 text-center">
            <button
              onClick={() => {
                setIsSignUp(!isSignUp);
                setError("");
                setSuccess("");
              }}
              className="text-sm font-medium text-[#008771] hover:text-[#007360] transition-colors duration-200 bg-transparent border-none outline-none cursor-pointer"
            >
              {isSignUp ? "Return to Corporate Sign In" : "Request access credentials / Sign Up"}
            </button>
          </div>

        </div>

        {/* Global Structural Copyright Footer */}
        <p className="mt-6 text-center text-xs text-[#9c948a] tracking-wide">
          © {new Date().getFullYear()} WILO SE. All rights reserved.
        </p>
      </div>
    </main>
  );
}
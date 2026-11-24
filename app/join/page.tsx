"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { LogIn, ArrowLeft, ArrowRight, ShieldAlert } from "lucide-react";
import { Header } from "@/components/shared/Header";

export default function JoinTeamPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!code.trim()) {
      setError("Please enter your team code.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/team/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim().toUpperCase() }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to join team");
      }

      if (data.sessionToken && typeof window !== "undefined") {
        localStorage.setItem("cc_team_token", data.sessionToken);
      }

      router.push("/lobby");
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0F17]">
      <Header />

      <main className="flex-1 flex justify-center items-center px-4 py-8 max-w-md mx-auto w-full">
        <div className="w-full bg-[#0F141D] border border-gray-800 rounded-xl p-6 sm:p-8 shadow-xl">
          <Link
            href="/"
            className="inline-flex items-center text-xs font-mono text-gray-400 hover:text-gray-200 mb-6 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back to start
          </Link>

          <div className="flex items-center space-x-3 mb-6">
            <div className="w-10 h-10 rounded bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <LogIn className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Join Team</h1>
              <p className="text-xs text-gray-400">Connect to an existing team with your code.</p>
            </div>
          </div>

          {error && (
            <div className="p-3 mb-6 rounded bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center space-x-2">
              <ShieldAlert className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1">
                Unique Team Code
              </label>
              <input
                type="text"
                required
                autoFocus
                placeholder="e.g. CRISIS-482"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className="w-full px-3 py-2.5 bg-gray-900 border border-gray-700 rounded-md font-mono text-center tracking-widest text-lg font-bold text-emerald-400 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition"
              />
              <span className="text-[11px] text-gray-500 mt-1 block text-center">
                Check with your team members or registration screen for the code.
              </span>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-md bg-cyan-500 hover:bg-cyan-400 text-black font-semibold text-sm flex items-center justify-center space-x-2 transition disabled:opacity-50"
              >
                <span>{loading ? "Connecting..." : "Join Team Session"}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}

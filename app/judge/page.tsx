"use client";

import React, { useState, useEffect } from "react";
import { Header } from "@/components/shared/Header";
import { authFetch, saveAdminToken } from "@/lib/client/api";
import { Trophy, Award, Lock, CheckCircle2, ShieldAlert, Sparkles, FileText } from "lucide-react";

export default function JudgePage() {
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  const [finalists, setFinalists] = useState<any[]>([]);
  const [selectedFinalist, setSelectedFinalist] = useState<any | null>(null);
  const [bonus, setBonus] = useState(3);
  const [clarity, setClarity] = useState(1);
  const [causality, setCausality] = useState(1);
  const [defense, setDefense] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const fetchFinalists = async () => {
    try {
      const res = await authFetch("/api/judge/bonus");
      if (res.ok) {
        const data = await res.json();
        setFinalists(data.finalists || []);
        setAuthenticated(true);
      } else {
        setAuthenticated(false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchFinalists();
    const interval = setInterval(fetchFinalists, 4000);
    return () => clearInterval(interval);
  }, [authenticated]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const res = await authFetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (res.ok && (data.role === "judge" || data.role === "admin")) {
        if (data.token) saveAdminToken(data.token);
        setAuthenticated(true);
        fetchFinalists();
      } else {
        setAuthError(data.error || "Invalid judge password");
      }
    } catch (err: any) {
      setAuthError(err.message);
    }
  };

  const handleAwardBonus = async () => {
    if (!selectedFinalist) return;
    const computedBonus = Math.min(5, clarity + causality + defense);
    setSubmitting(true);
    setMessage(null);
    try {
      const res = await authFetch("/api/judge/bonus", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          teamId: selectedFinalist.id,
          bonus: computedBonus,
          rubric: { clarity, causality, defense },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setMessage(`Awarded +${computedBonus} bonus points to ${selectedFinalist.name}!`);
      setSelectedFinalist(null);
      fetchFinalists();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!authenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0B0F17] px-4">
        <div className="bg-[#0F141D] border border-gray-800 rounded-xl p-8 max-w-sm w-full space-y-4">
          <div className="w-12 h-12 rounded-lg bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400 mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div className="text-center">
            <h1 className="text-xl font-bold text-white">Judge Portal</h1>
            <p className="text-xs text-gray-400 mt-1">Authorized scorekeeper access only</p>
          </div>

          {authError && (
            <div className="p-2.5 rounded bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
              {authError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="password"
              placeholder="Judge Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded text-sm text-white focus:outline-none focus:border-purple-500"
            />
            <button
              type="submit"
              className="w-full py-2.5 bg-purple-500 hover:bg-purple-400 text-black font-bold text-xs uppercase tracking-wider rounded transition"
            >
              Sign In as Judge
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0F17]">
      <Header currentState="JUDGE PORTAL" />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8 space-y-6">
        <div>
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-xs font-mono font-bold">
            <Award className="w-3.5 h-3.5" />
            <span>FINALIST PACKET REVIEW (0-5 BONUS)</span>
          </div>
          <h1 className="text-2xl font-black text-white mt-1">Top Finalist Queue</h1>
          <p className="text-xs text-gray-400">
            Inspect architecture snapshots, incident responses, and reasoning to award 0-5 bonus points.
          </p>
        </div>

        {message && (
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg text-emerald-400 text-xs flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{message}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {finalists.map((team) => (
            <div
              key={team.id}
              className="p-5 rounded-xl bg-[#0F141D] border border-gray-800 space-y-4 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between pb-2 border-b border-gray-800">
                  <span className="font-mono font-bold text-amber-400 text-xs">
                    FINALIST #{team.rank}
                  </span>
                  <span className="text-[10px] font-mono text-gray-400">{team.code}</span>
                </div>
                <h2 className="text-lg font-bold text-white mt-2">{team.name}</h2>
                <div className="text-xs font-mono text-emerald-400 font-bold mt-1">
                  Auto Score: {team.totalScore} pts
                </div>
                {team.currentBonus > 0 && (
                  <div className="text-[11px] font-mono text-purple-400 font-bold mt-0.5">
                    Current Bonus: +{team.currentBonus} pts
                  </div>
                )}
              </div>

              <button
                onClick={() => setSelectedFinalist(team)}
                className="w-full py-2 bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border border-purple-500/40 rounded text-xs font-bold transition"
              >
                Inspect Packet & Score Bonus
              </button>
            </div>
          ))}
        </div>

        {/* Finalist Packet Review Modal */}
        {selectedFinalist && (
          <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm overflow-y-auto">
            <div className="bg-[#0F141D] border border-gray-800 rounded-xl max-w-2xl w-full p-6 space-y-5 shadow-2xl my-8">
              <div className="flex items-center justify-between pb-3 border-b border-gray-800">
                <div>
                  <span className="text-[10px] font-mono uppercase text-purple-400 font-bold">
                    FINALIST #{selectedFinalist.rank} PACKET
                  </span>
                  <h3 className="text-xl font-bold text-white">{selectedFinalist.name}</h3>
                </div>
                <div className="text-right font-mono">
                  <span className="text-xs text-gray-400 block">Baseline Score</span>
                  <span className="text-lg font-bold text-emerald-400">
                    {selectedFinalist.totalScore} pts
                  </span>
                </div>
              </div>

              {/* Submitted Reasoning */}
              <div className="space-y-1.5 text-xs">
                <span className="font-bold text-gray-300 uppercase tracking-wider block">
                  Team&apos;s Incident Reasoning Defense
                </span>
                <div className="p-3 bg-gray-900 rounded-lg text-gray-200 border border-gray-800 leading-relaxed italic">
                  &ldquo;{selectedFinalist.m2Submission?.reasoning || "No reasoning submitted"}&rdquo;
                </div>
              </div>

              {/* Rubric Bonus Form */}
              <div className="p-4 bg-purple-950/20 border border-purple-800/40 rounded-xl space-y-3 text-xs">
                <span className="font-bold text-purple-300 uppercase tracking-wider block">
                  Finalist Bonus Rubric (Max +5 Points)
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-gray-400 mb-1">Clarity & Presentation (0-2)</label>
                    <select
                      value={clarity}
                      onChange={(e) => setClarity(Number(e.target.value))}
                      className="w-full px-2 py-1.5 bg-gray-900 border border-gray-700 rounded text-white font-mono"
                    >
                      <option value={0}>0 - Unclear</option>
                      <option value={1}>1 - Adequate</option>
                      <option value={2}>2 - Excellent</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-gray-400 mb-1">Causal Reasoning (0-2)</label>
                    <select
                      value={causality}
                      onChange={(e) => setCausality(Number(e.target.value))}
                      className="w-full px-2 py-1.5 bg-gray-900 border border-gray-700 rounded text-white font-mono"
                    >
                      <option value={0}>0 - Weak</option>
                      <option value={1}>1 - Sound</option>
                      <option value={2}>2 - Rigorous</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-gray-400 mb-1">Concise Defense (0-1)</label>
                    <select
                      value={defense}
                      onChange={(e) => setDefense(Number(e.target.value))}
                      className="w-full px-2 py-1.5 bg-gray-900 border border-gray-700 rounded text-white font-mono"
                    >
                      <option value={0}>0 - Incomplete</option>
                      <option value={1}>1 - Strong</option>
                    </select>
                  </div>
                </div>

                <div className="text-right text-xs font-mono text-purple-300 font-bold pt-1">
                  Total Awarded Bonus: +{Math.min(5, clarity + causality + defense)} pts
                </div>
              </div>

              <div className="flex items-center space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedFinalist(null)}
                  className="w-1/2 py-2.5 rounded bg-gray-800 text-gray-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleAwardBonus}
                  disabled={submitting}
                  className="w-1/2 py-2.5 rounded bg-purple-500 hover:bg-purple-400 text-black text-xs font-bold disabled:opacity-50"
                >
                  {submitting ? "Awarding..." : "Confirm & Award Bonus"}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

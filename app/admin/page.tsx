"use client";

import React, { useState, useEffect } from "react";
import { authFetch, saveAdminToken, clearAdminToken } from "@/lib/client/api";
import {
  ShieldCheck,
  Play,
  Pause,
  Clock,
  RotateCcw,
  Users,
  Download,
  Activity,
  AlertTriangle,
  Award,
  Search,
  CheckCircle2,
  Lock,
  LogOut,
  RefreshCw,
  Upload,
  UserPlus,
} from "lucide-react";
import { Header } from "@/components/shared/Header";
import { BulkRegistrationModal } from "@/components/admin/BulkRegistrationModal";

export default function AdminPage() {
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  const [event, setEvent] = useState<any>(null);
  const [teams, setTeams] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  // Score override state
  const [selectedTeamForOverride, setSelectedTeamForOverride] = useState<any | null>(null);
  const [overrideDelta, setOverrideDelta] = useState(0);
  const [overrideReason, setOverrideReason] = useState("");

  // Bulk registration state
  const [showBulkModal, setShowBulkModal] = useState(false);

  // Quick timer adjustment state
  const [customMinutes, setCustomMinutes] = useState("");

  const fetchAdminData = async () => {
    try {
      const stateRes = await authFetch("/api/admin/state");
      if (stateRes.ok) {
        const stateData = await stateRes.json();
        setEvent(stateData.event);
        setAuthenticated(true);

        const teamsRes = await authFetch("/api/admin/teams");
        if (teamsRes.ok) {
          const teamsData = await teamsRes.json();
          setTeams(teamsData.teams || []);
        }
      } else {
        setAuthenticated(false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchAdminData();
    const interval = setInterval(fetchAdminData, 3000);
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
      if (res.ok && data.role === "admin") {
        if (data.token) saveAdminToken(data.token);
        setAuthenticated(true);
        fetchAdminData();
      } else {
        setAuthError(data.error || "Invalid admin password");
      }
    } catch (err: any) {
      setAuthError(err.message);
    }
  };

  const handleStateAction = async (action: string, payload: any = {}) => {
    setLoading(true);
    setActionMessage(null);
    try {
      const res = await authFetch("/api/admin/state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...payload }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setActionMessage(`State action '${action}' completed successfully.`);
      fetchAdminData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDisqualify = async (team: any) => {
    const reason = window.prompt(`Reason for disqualifying "${team.name}":`);
    if (!reason || !reason.trim()) return;
    try {
      const res = await authFetch("/api/admin/teams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "disqualify", teamId: team.id, reason: reason.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setActionMessage(`Team "${team.name}" disqualified.`);
        fetchAdminData();
      } else {
        alert(data.error || "Disqualify failed");
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleRestore = async (team: any) => {
    const reason = window.prompt(`Reason for restoring "${team.name}":`);
    if (!reason || !reason.trim()) return;
    try {
      const res = await authFetch("/api/admin/teams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "restore", teamId: team.id, reason: reason.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setActionMessage(`Team "${team.name}" restored to active.`);
        fetchAdminData();
      } else {
        alert(data.error || "Restore failed");
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleScoreOverride = async () => {
    if (!selectedTeamForOverride || !overrideReason.trim()) {
      alert("A reason is mandatory for score override audit");
      return;
    }

    try {
      const res = await authFetch("/api/admin/teams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "override_score",
          teamId: selectedTeamForOverride.id,
          delta: Number(overrideDelta),
          reason: overrideReason.trim(),
        }),
      });
      if (res.ok) {
        setActionMessage(`Score override applied to ${selectedTeamForOverride.name}`);
        setSelectedTeamForOverride(null);
        setOverrideDelta(0);
        setOverrideReason("");
        fetchAdminData();
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  const runSimulation = async () => {
    if (!confirm("Generate 100 synthetic teams and run full M1/M2 flow?")) return;
    setLoading(true);
    try {
      const res = await authFetch("/api/admin/simulation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ count: 100 }),
      });
      const data = await res.json();
      alert(data.message || "Simulation generated!");
      fetchAdminData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetEvent = async () => {
    const clearTeams = confirm("Do you also want to DELETE all registered teams and scores?\n\n- Click OK to delete all teams and start 100% fresh.\n- Click Cancel to reset event state to REGISTRATION while keeping team rosters.");
    setLoading(true);
    try {
      const res = await authFetch("/api/admin/state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset", clearTeams }),
      });
      const data = await res.json();
      if (res.ok) {
        setActionMessage(data.message || "Event reset successfully.");
        fetchAdminData();
      } else {
        alert(data.error || "Reset failed");
      }
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await authFetch("/api/admin/auth", { method: "DELETE" });
    } catch (err) {
      console.error(err);
    }
    clearAdminToken();
    setAuthenticated(false);
  };

  const handleRestoreBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!confirm("Are you sure you want to restore state from this backup file? Current state will be replaced.")) {
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const json = JSON.parse(evt.target?.result as string);
        const res = await authFetch("/api/admin/backup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(json),
        });
        const data = await res.json();
        if (res.ok) {
          setActionMessage("Backup restored successfully!");
          fetchAdminData();
        } else {
          alert(data.error || "Failed to restore backup");
        }
      } catch (err: any) {
        alert("Invalid JSON backup file: " + err.message);
      } finally {
        e.target.value = "";
      }
    };
    reader.readAsText(file);
  };

  if (!authenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0B0F17] px-4">
        <div className="bg-[#0F141D] border border-gray-800 rounded-xl p-8 max-w-sm w-full space-y-4">
          <div className="w-12 h-12 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div className="text-center">
            <h1 className="text-xl font-bold text-white">Admin Console</h1>
            <p className="text-xs text-gray-400 mt-1">Super Admin credentials required</p>
          </div>

          {authError && (
            <div className="p-2.5 rounded bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
              {authError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="password"
              placeholder="Admin Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded text-sm text-white focus:outline-none focus:border-amber-500"
            />
            <button
              type="submit"
              className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs uppercase tracking-wider rounded transition"
            >
              Sign In to Admin
            </button>
          </form>
        </div>
      </div>
    );
  }

  const filteredTeams = teams.filter(
    (t) =>
      t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0F17]">
      <Header currentState="ADMIN" />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8 space-y-6">
        {/* Title & Quick Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-white flex items-center space-x-2">
              <ShieldCheck className="w-6 h-6 text-amber-400" />
              <span>Event Operations Control</span>
            </h1>
            <p className="text-xs text-gray-400">Authoritative state machine, team roster inspector & scoring</p>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={() => setShowBulkModal(true)}
              className="px-3.5 py-1.5 rounded bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-xs font-mono flex items-center space-x-1.5 shadow-lg shadow-emerald-500/20 transition"
              title="Bulk register teams from spreadsheet or auto-generate"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Bulk Register Teams</span>
            </button>
            <button
              onClick={runSimulation}
              disabled={loading}
              className="px-3 py-1.5 rounded bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/40 text-xs font-mono transition"
            >
              + 100-Team Simulation
            </button>
            <a
              href="/api/admin/export"
              download
              className="px-3 py-1.5 rounded bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-mono flex items-center space-x-1.5 transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </a>
            <a
              href="/api/admin/backup"
              download
              className="px-3 py-1.5 rounded bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 border border-blue-500/40 text-xs font-mono flex items-center space-x-1.5 transition"
              title="Download full JSON state backup"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Backup</span>
            </a>
            <label
              className="px-3 py-1.5 rounded bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border border-purple-500/40 text-xs font-mono flex items-center space-x-1.5 transition cursor-pointer"
              title="Restore state from backup JSON"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Restore</span>
              <input type="file" accept=".json" onChange={handleRestoreBackup} className="hidden" />
            </label>
            <button
              onClick={handleResetEvent}
              disabled={loading}
              className="px-3 py-1.5 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-mono flex items-center space-x-1.5 transition"
              title="Reset competition state"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reset Event</span>
            </button>
            <button
              onClick={handleLogout}
              className="px-3 py-1.5 rounded bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 text-xs font-mono flex items-center space-x-1.5 transition"
              title="Sign out of admin"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>

        {actionMessage && (
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg text-emerald-400 text-xs flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{actionMessage}</span>
          </div>
        )}

        {/* State Machine Control Panel */}
        <div className="bg-[#0F141D] border border-gray-800 rounded-xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-800">
            <div>
              <span className="text-[10px] font-mono text-gray-400 uppercase tracking-wider block">CURRENT EVENT PHASE</span>
              <span className="text-2xl font-black text-emerald-400 font-mono">
                {event?.state} {event?.isPaused && <span className="text-amber-400">(PAUSED)</span>}
              </span>
            </div>

            {/* Quick Timer Controls */}
            <div className="flex flex-wrap items-center gap-1.5">
              {event?.state === "PAUSED" ? (
                <button
                  onClick={() => handleStateAction("resume")}
                  className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold rounded flex items-center space-x-1"
                >
                  <Play className="w-3.5 h-3.5" /> <span>Resume</span>
                </button>
              ) : (
                <button
                  onClick={() => handleStateAction("pause")}
                  className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold rounded flex items-center space-x-1"
                >
                  <Pause className="w-3.5 h-3.5" /> <span>Pause</span>
                </button>
              )}

              {/* Decrease Buttons */}
              <button
                onClick={() => handleStateAction("adjust_timer", { deltaMinutes: -5 })}
                title="Decrease time by 5 minutes"
                className="px-2.5 py-1.5 bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800/60 text-rose-300 text-xs font-mono rounded"
              >
                -5m
              </button>
              <button
                onClick={() => handleStateAction("adjust_timer", { deltaMinutes: -2 })}
                title="Decrease time by 2 minutes"
                className="px-2.5 py-1.5 bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800/60 text-rose-300 text-xs font-mono rounded"
              >
                -2m
              </button>
              <button
                onClick={() => handleStateAction("adjust_timer", { deltaMinutes: -1 })}
                title="Decrease time by 1 minute"
                className="px-2.5 py-1.5 bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800/60 text-rose-300 text-xs font-mono rounded"
              >
                -1m
              </button>

              {/* Increase Buttons */}
              <button
                onClick={() => handleStateAction("adjust_timer", { deltaMinutes: 1 })}
                title="Increase time by 1 minute"
                className="px-2.5 py-1.5 bg-emerald-950/40 hover:bg-emerald-900/60 border border-emerald-800/60 text-emerald-300 text-xs font-mono rounded"
              >
                +1m
              </button>
              <button
                onClick={() => handleStateAction("adjust_timer", { deltaMinutes: 2 })}
                title="Increase time by 2 minutes"
                className="px-2.5 py-1.5 bg-emerald-950/40 hover:bg-emerald-900/60 border border-emerald-800/60 text-emerald-300 text-xs font-mono rounded"
              >
                +2m
              </button>
              <button
                onClick={() => handleStateAction("adjust_timer", { deltaMinutes: 5 })}
                title="Increase time by 5 minutes"
                className="px-2.5 py-1.5 bg-emerald-950/40 hover:bg-emerald-900/60 border border-emerald-800/60 text-emerald-300 text-xs font-mono rounded"
              >
                +5m
              </button>

              {/* Set Remaining Time */}
              <div className="flex items-center space-x-1 border border-gray-800 bg-gray-900/90 rounded px-1.5 py-1">
                <input
                  type="number"
                  min="0.5"
                  max="60"
                  step="0.5"
                  placeholder="mins"
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(e.target.value)}
                  className="w-14 bg-gray-950 border border-gray-700 rounded px-1.5 py-0.5 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                />
                <button
                  onClick={() => {
                    const val = parseFloat(customMinutes);
                    if (val > 0) {
                      handleStateAction("set_timer", { minutes: val });
                      setCustomMinutes("");
                    }
                  }}
                  disabled={!customMinutes || parseFloat(customMinutes) <= 0}
                  className="px-2 py-0.5 bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white text-[11px] font-mono rounded"
                >
                  Set
                </button>
              </div>
            </div>
          </div>

          {/* Phase Transition Pipeline */}
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
              Advance Phase
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-2">
              {[
                { state: "REGISTRATION", label: "Registration" },
                { state: "LOBBY", label: "Lobby" },
                { state: "MISSION_1", label: "M1: BUILD" },
                { state: "M1_LOCKED", label: "M1: Deploy" },
                { state: "INCIDENT", label: "Incident" },
                { state: "MISSION_2", label: "M2: BREAK" },
                { state: "M2_LOCKED", label: "M2: Scoring" },
                { state: "RESULTS", label: "Results" },
              ].map((step) => {
                const isCurrent = event?.state === step.state;
                return (
                  <button
                    key={step.state}
                    onClick={() => handleStateAction("transition", { nextState: step.state })}
                    disabled={isCurrent}
                    className={`p-2.5 rounded-lg border text-xs font-mono transition text-center ${
                      isCurrent
                        ? "bg-emerald-500/20 border-emerald-500 text-emerald-400 font-bold"
                        : "bg-gray-900 border-gray-800 text-gray-400 hover:text-white hover:border-gray-700"
                    }`}
                  >
                    {step.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Mission Monitor */}
        {(() => {
          const totalTeams = teams.length;
          const m1Submitted = teams.filter((t) => t.hasSubmittedM1 || (t.m1Score != null && t.m1Score > 0)).length;
          const m2Submitted = teams.filter((t) => t.hasSubmittedM2 || (t.m2Score != null && t.m2Score > 0)).length;
          const totalHints = teams.reduce(
            (acc: number, t: any) =>
              acc +
              (Array.isArray(t.m1Hints) ? t.m1Hints.length : 0) +
              (Array.isArray(t.m2Hints) ? t.m2Hints.length : 0) +
              (t.hintCount || t.hintsUsed || 0),
            0
          );
          const disqualified = teams.filter((t) => t.status === "disqualified").length;
          const stats = [
            { label: "Teams Registered", value: totalTeams, color: "text-emerald-400" },
            { label: "Submitted M1", value: m1Submitted, color: "text-sky-400" },
            { label: "Submitted M2", value: m2Submitted, color: "text-violet-400" },
            { label: "Total Hints Used", value: totalHints, color: "text-amber-400" },
            { label: "Disqualified", value: disqualified, color: "text-rose-400" },
          ];
          return (
            <div className="bg-[#0F141D] border border-gray-800 rounded-xl p-6">
              <div className="flex items-center space-x-2 mb-4">
                <Activity className="w-5 h-5 text-sky-400" />
                <h2 className="text-base font-bold text-white">Mission Monitor</h2>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                {stats.map((s) => (
                  <div key={s.label} className="bg-gray-900/60 rounded-lg p-4 text-center">
                    <div className={`text-3xl font-black font-mono ${s.color}`}>{s.value}</div>
                    <div className="text-[10px] text-gray-400 mt-1 uppercase tracking-wider">{s.label}</div>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

        {/* Teams Table */}
        <div className="bg-[#0F141D] border border-gray-800 rounded-xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center space-x-2">
              <Users className="w-5 h-5 text-emerald-400" />
              <h2 className="text-base font-bold text-white">Registered Teams ({teams.length})</h2>
            </div>

            <div className="relative max-w-xs w-full">
              <Search className="w-4 h-4 text-gray-500 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search team or code..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-gray-900 border border-gray-700 rounded text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-900/80 text-gray-400 uppercase font-mono border-b border-gray-800">
                <tr>
                  <th className="py-2.5 px-3">Rank</th>
                  <th className="py-2.5 px-3">Team</th>
                  <th className="py-2.5 px-3">Code</th>
                  <th className="py-2.5 px-3">Contact</th>
                  <th className="py-2.5 px-3">Members</th>
                  <th className="py-2.5 px-3">M1</th>
                  <th className="py-2.5 px-3">M2</th>
                  <th className="py-2.5 px-3">Submitted / Speed</th>
                  <th className="py-2.5 px-3">Bonus</th>
                  <th className="py-2.5 px-3">Total</th>
                  <th className="py-2.5 px-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/60 font-mono">
                {filteredTeams.map((team) => (
                  <tr key={team.id} className="hover:bg-gray-900/40">
                    <td className="py-2.5 px-3 font-bold text-gray-400">#{team.rank}</td>
                    <td className="py-2.5 px-3 font-sans font-bold text-white">{team.name}</td>
                    <td className="py-2.5 px-3 text-emerald-400 font-bold">{team.code}</td>
                    <td className="py-2.5 px-3 text-gray-400">{team.contactPhone}</td>
                    <td className="py-2.5 px-3 text-gray-300 font-sans">
                      {team.participants?.map((p: any) => p.name).join(", ")}
                    </td>
                    <td className="py-2.5 px-3 text-emerald-400">{team.m1Score}</td>
                    <td className="py-2.5 px-3 text-rose-400">{team.m2Score}</td>
                    <td className="py-2.5 px-3">
                      <div className="flex flex-col space-y-0.5">
                        {team.m2SubmittedAt ? (
                          <span className="text-violet-400 text-[11px]">
                            M2: {new Date(team.m2SubmittedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                          </span>
                        ) : team.m1SubmittedAt ? (
                          <span className="text-sky-400 text-[11px]">
                            M1: {new Date(team.m1SubmittedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                          </span>
                        ) : (
                          <span className="text-gray-600 text-[11px]">-</span>
                        )}
                        {team.isTieBreakerWinner && (
                          <span className="inline-block px-1.5 py-0.2 text-[9px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded w-fit">
                            ⚡ Won Tie-break (Earlier)
                          </span>
                        )}
                        {team.isTiedScore && !team.isTieBreakerWinner && (
                          <span className="inline-block text-[9px] text-gray-500">
                            Tied (Submitted later)
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-amber-400">+{team.judgeBonus}</td>
                    <td className="py-2.5 px-3 font-bold text-white">{team.totalScore}</td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center space-x-1.5">
                        <button
                          onClick={() => setSelectedTeamForOverride(team)}
                          className="text-[10px] px-2 py-0.5 rounded bg-gray-800 hover:bg-gray-700 text-amber-400"
                        >
                          Override
                        </button>
                        {team.status !== "disqualified" ? (
                          <button
                            onClick={() => handleDisqualify(team)}
                            className="text-[10px] px-2 py-0.5 rounded bg-rose-500/20 hover:bg-rose-500/30 text-rose-400 border border-rose-500/40 transition"
                          >
                            Disqualify
                          </button>
                        ) : (
                          <button
                            onClick={() => handleRestore(team)}
                            className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/40 transition"
                          >
                            Restore
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Score Override Modal */}
        {selectedTeamForOverride && (
          <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-[#0F141D] border border-gray-800 rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl">
              <h3 className="text-base font-bold text-white">
                Override Score: {selectedTeamForOverride.name}
              </h3>
              <p className="text-xs text-gray-400">
                Audited action. Delta can be positive or negative. Mandatory reason required.
              </p>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-gray-300 mb-1">Point Delta (+ or -)</label>
                  <input
                    type="number"
                    value={overrideDelta}
                    onChange={(e) => setOverrideDelta(Number(e.target.value))}
                    className="w-full px-3 py-1.5 bg-gray-900 border border-gray-700 rounded text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-gray-300 mb-1">Mandatory Audit Reason *</label>
                  <textarea
                    rows={2}
                    required
                    placeholder="e.g. Venue power flicker disconnected team laptop during submission window"
                    value={overrideReason}
                    onChange={(e) => setOverrideReason(e.target.value)}
                    className="w-full px-3 py-1.5 bg-gray-900 border border-gray-700 rounded text-white"
                  />
                </div>
              </div>

              <div className="flex items-center space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedTeamForOverride(null)}
                  className="w-1/2 py-2 rounded bg-gray-800 text-gray-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleScoreOverride}
                  className="w-1/2 py-2 rounded bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold"
                >
                  Save Override
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Bulk Team Registration Modal */}
        <BulkRegistrationModal
          isOpen={showBulkModal}
          onClose={() => setShowBulkModal(false)}
          onSuccess={fetchAdminData}
          authFetch={authFetch}
          setActionMessage={setActionMessage}
        />
      </main>
    </div>
  );
}

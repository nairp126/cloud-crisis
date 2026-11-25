"use client";

export const dynamic = "force-dynamic";

import React, { useEffect, useState, useMemo } from "react";
import {
  Trophy,
  Activity,
  AlertOctagon,
  Users,
  Clock,
  Sparkles,
  Award,
  TrendingUp,
  CheckCircle2,
  PauseCircle,
  ShieldCheck,
  Flame,
  Check,
  Timer,
} from "lucide-react";

interface TeamSummary {
  id: string;
  name: string;
  code: string;
  status: string;
  hasSubmittedM1: boolean;
  hasSubmittedM2: boolean;
  totalScore: number;
  rank: number;
}

interface DisplaySnapshot {
  event: {
    name: string;
    state: string;
    isPaused: boolean;
    stateStartedAt: string | null;
    stateEndsAt: string | null;
    remainingSeconds: number;
    totalDurationSeconds: number;
    connectedTeamCount: number;
    m1SubmittedCount: number;
    m2SubmittedCount: number;
  };
  teams: TeamSummary[];
  topTeams: Array<{
    rank: number;
    id: string;
    name: string;
    code: string;
    totalScore: number;
    m1Score: number;
    m2Score: number;
    judgeBonus: number;
    isTieBreakerWinner?: boolean;
    isTiedScore?: boolean;
  }>;
  finalists: Array<{
    rank: number;
    name: string;
    code: string;
    totalScore: number;
    m1Score: number;
    m2Score: number;
    judgeBonus: number;
  }>;
}

const STAGES = [
  { key: "REGISTRATION", label: "1. Lobby", activeStates: ["REGISTRATION", "LOBBY"] },
  { key: "MISSION_1", label: "2. Mission 1 (Build)", activeStates: ["MISSION_1"] },
  { key: "M1_LOCKED", label: "3. M1 Lock", activeStates: ["M1_LOCKED"] },
  { key: "INCIDENT", label: "4. Incident Alert", activeStates: ["INCIDENT"] },
  { key: "MISSION_2", label: "5. Mission 2 (Mitigate)", activeStates: ["MISSION_2"] },
  { key: "FINALS", label: "6. Finals / Judging", activeStates: ["M2_LOCKED", "FINALS"] },
  { key: "RESULTS", label: "7. Podium & Winners", activeStates: ["RESULTS"] },
];

export default function DisplayPage() {
  const [data, setData] = useState<DisplaySnapshot | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    const fetchSnapshot = async () => {
      try {
        const res = await fetch("/api/display");
        if (res.ok) {
          const snapshot = await res.json();
          setData(snapshot);
          setSecondsLeft(snapshot.event.remainingSeconds || 0);
        }
      } catch (err) {
        console.error("Display poll error:", err);
      }
    };

    fetchSnapshot();
    const interval = setInterval(fetchSnapshot, 2000);
    return () => clearInterval(interval);
  }, []);

  // Timer countdown
  useEffect(() => {
    if (secondsLeft <= 0) return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [secondsLeft]);

  const formatTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const state = data?.event?.state || "REGISTRATION";
  const isPaused = data?.event?.isPaused || state === "PAUSED";
  const connectedCount = data?.event?.connectedTeamCount || 0;
  const m1Submitted = data?.event?.m1SubmittedCount || 0;
  const m2Submitted = data?.event?.m2SubmittedCount || 0;
  const teams = data?.teams || [];

  // Active Stage Index
  const currentStageIndex = useMemo(() => {
    return STAGES.findIndex((s) => s.activeStates.includes(state));
  }, [state]);

  // Submission Progress Percentages
  const m1Percent = connectedCount > 0 ? Math.round((m1Submitted / connectedCount) * 100) : 0;
  const m2Percent = connectedCount > 0 ? Math.round((m2Submitted / connectedCount) * 100) : 0;

  // Time remaining bar percentage
  const totalDuration = data?.event?.totalDurationSeconds || 0;
  const timeProgressPercent =
    totalDuration > 0
      ? Math.min(100, Math.max(0, Math.round((secondsLeft / totalDuration) * 100)))
      : 100;

  return (
    <div className="h-screen w-screen bg-[#070A0F] text-white flex flex-col justify-between p-6 sm:p-10 overflow-hidden select-none relative font-sans">
      {/* Paused Banner Overlay */}
      {isPaused && (
        <div className="absolute inset-x-0 top-0 z-50 bg-amber-500/90 text-black py-2.5 px-6 font-mono font-black text-center text-sm uppercase tracking-widest flex items-center justify-center space-x-2 shadow-2xl backdrop-blur">
          <PauseCircle className="w-5 h-5 animate-spin" />
          <span>EVENT TEMPORARILY PAUSED BY HOST • CLOCK FROZEN</span>
        </div>
      )}

      {/* Top Header */}
      <header className="space-y-4 border-b border-gray-800/80 pb-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-emerald-500 via-teal-500 to-cyan-500 flex items-center justify-center font-black text-black text-xl shadow-lg shadow-emerald-500/20">
              CC
            </div>
            <div>
              <div className="text-xs font-mono text-emerald-400 font-extrabold uppercase tracking-widest">
                AWS STUDENT BUILDER GROUP
              </div>
              <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-wider text-white">
                Cloud Crisis Platform
              </h1>
            </div>
          </div>

          {/* Right Header Status Badges */}
          <div className="flex items-center space-x-4 sm:space-x-6">
            <div className="flex items-center space-x-2.5 text-sm font-mono text-gray-300 bg-gray-900/90 px-4 py-2 rounded-xl border border-gray-800">
              <Users className="w-4 h-4 text-emerald-400" />
              <span>
                <strong className="text-white text-base font-bold">{connectedCount}</strong> {connectedCount === 1 ? "Team" : "Teams"} Connected
              </span>
            </div>

            {secondsLeft > 0 && (
              <div
                className={`flex items-center space-x-3 px-5 py-2 rounded-xl border font-mono ${
                  state === "INCIDENT" || state === "MISSION_2"
                    ? "bg-rose-950/40 border-rose-500/50 text-rose-400"
                    : "bg-emerald-950/40 border-emerald-500/50 text-emerald-400"
                }`}
              >
                <Clock className="w-5 h-5 animate-pulse" />
                <span className="text-2xl sm:text-3xl font-black tracking-widest">
                  {formatTime(secondsLeft)}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Global Event Timeline / Stepper Progress Bar */}
        <div className="grid grid-cols-7 gap-2 pt-2">
          {STAGES.map((s, idx) => {
            const isCompleted = currentStageIndex > idx;
            const isCurrent = currentStageIndex === idx;

            return (
              <div
                key={s.key}
                className={`flex items-center space-x-2 px-3 py-2 rounded-lg border text-xs font-mono transition-all duration-300 ${
                  isCurrent
                    ? "bg-emerald-500/20 border-emerald-400 text-emerald-300 shadow-md shadow-emerald-500/10 font-bold scale-[1.02]"
                    : isCompleted
                    ? "bg-gray-900/60 border-emerald-800/40 text-emerald-500/80"
                    : "bg-gray-950/40 border-gray-900 text-gray-600"
                }`}
              >
                {isCompleted ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                ) : isCurrent ? (
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
                ) : (
                  <span className="w-2 h-2 rounded-full bg-gray-700 shrink-0" />
                )}
                <span className="truncate">{s.label}</span>
              </div>
            );
          })}
        </div>
      </header>

      {/* Main Center Area By State */}
      <main className="flex-1 flex flex-col items-center justify-center my-4 overflow-y-auto">
        {/* ========================================================================= */}
        {/* State: LOBBY or REGISTRATION */}
        {/* ========================================================================= */}
        {(state === "REGISTRATION" || state === "LOBBY") && (
          <div className="w-full max-w-5xl space-y-8 text-center">
            <div className="space-y-4">
              <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono text-xs sm:text-sm font-bold">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
                <span>EVENT LOBBY OPEN • CONNECT LAPTOPS</span>
              </div>
              <h2 className="text-4xl sm:text-6xl font-black uppercase tracking-tight text-white">
                Get Ready to Build
              </h2>
              <p className="text-gray-400 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
                Design a high-availability campus cloud architecture on your team laptop.
                Mission 1 will begin simultaneously when the event host initiates the challenge.
              </p>
            </div>

            {/* Live Connected Teams Progress Grid */}
            <div className="bg-gray-900/60 border border-gray-800 rounded-2xl p-6 text-left space-y-4">
              <div className="flex items-center justify-between border-b border-gray-800 pb-3">
                <div className="flex items-center space-x-2 font-mono text-sm font-bold text-gray-300">
                  <Users className="w-4 h-4 text-emerald-400" />
                  <span>REGISTERED TEAMS IN LOBBY ({connectedCount})</span>
                </div>
                <span className="text-xs font-mono text-emerald-400 animate-pulse">
                  ● Realtime Roster Sync
                </span>
              </div>

              {teams.length === 0 ? (
                <div className="text-center py-8 text-gray-500 font-mono text-sm">
                  Waiting for teams to join with team code or create a team on their laptops...
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-56 overflow-y-auto pr-1">
                  {teams.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between p-3 rounded-xl bg-gray-950/80 border border-gray-800/80 hover:border-emerald-500/40 transition"
                    >
                      <div className="truncate mr-2">
                        <span className="font-bold text-sm text-white block truncate">{t.name}</span>
                        <span className="text-[11px] font-mono text-gray-500">{t.code}</span>
                      </div>
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                        READY
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* State: MISSION 1 (Active Design Phase) */}
        {/* ========================================================================= */}
        {state === "MISSION_1" && (
          <div className="w-full max-w-5xl space-y-6">
            <div className="text-center space-y-4">
              <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 font-mono text-xs sm:text-sm font-bold">
                <Activity className="w-4 h-4 animate-spin" />
                <span>MISSION 1 IN PROGRESS • ARCHITECTURE DESIGN</span>
              </div>

              {/* Giant Digital Timer with Countdown */}
              <div className="text-6xl sm:text-8xl font-black font-mono tracking-widest text-emerald-400 drop-shadow-[0_0_25px_rgba(16,185,129,0.3)]">
                {formatTime(secondsLeft)}
              </div>

              {/* Timer Progress Bar */}
              {totalDuration > 0 && (
                <div className="w-full max-w-md mx-auto bg-gray-900 h-2 rounded-full overflow-hidden border border-gray-800">
                  <div
                    className="bg-gradient-to-r from-emerald-500 to-cyan-400 h-full transition-all duration-1000 ease-linear"
                    style={{ width: `${timeProgressPercent}%` }}
                  />
                </div>
              )}
            </div>

            {/* Live Submissions Progress Card */}
            <div className="bg-gray-900/70 border border-gray-800 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-mono text-gray-400 uppercase tracking-wider">
                    MISSION 1 SUBMISSIONS PROGRESS
                  </div>
                  <div className="text-2xl font-black font-mono text-white mt-0.5">
                    {m1Submitted} of {connectedCount} Teams Submitted
                  </div>
                </div>
                <div className="text-3xl font-black font-mono text-emerald-400">
                  {m1Percent}%
                </div>
              </div>

              {/* Animated Progress Bar */}
              <div className="w-full bg-gray-950 h-3.5 rounded-full overflow-hidden border border-gray-800 p-0.5">
                <div
                  className="bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400 h-full rounded-full transition-all duration-700 ease-out shadow-lg shadow-emerald-500/20"
                  style={{ width: `${m1Percent}%` }}
                />
              </div>

              {/* Real-time Team Submission Badges Grid */}
              <div className="pt-2">
                <div className="text-xs font-mono text-gray-400 mb-2 uppercase">Live Team Activity:</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 max-h-48 overflow-y-auto pr-1">
                  {teams.map((t) => (
                    <div
                      key={t.id}
                      className={`flex items-center justify-between p-2.5 rounded-xl border text-xs font-mono transition-all duration-300 ${
                        t.hasSubmittedM1
                          ? "bg-emerald-950/30 border-emerald-500/50 text-white shadow-sm shadow-emerald-500/10"
                          : "bg-gray-950/60 border-gray-800 text-gray-400"
                      }`}
                    >
                      <span className="font-bold truncate mr-1.5">{t.name}</span>
                      {t.hasSubmittedM1 ? (
                        <span className="inline-flex items-center text-[10px] text-emerald-400 font-bold shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                          SUBMITTED
                        </span>
                      ) : (
                        <span className="inline-flex items-center text-[10px] text-amber-400/80 font-semibold shrink-0">
                          <Activity className="w-3 h-3 mr-1 animate-pulse" />
                          BUILDING
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* State: M1_LOCKED (Between M1 and Incident) */}
        {/* ========================================================================= */}
        {state === "M1_LOCKED" && (
          <div className="w-full max-w-4xl text-center space-y-6">
            <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-400 font-mono text-sm font-bold">
              <ShieldCheck className="w-4 h-4" />
              <span>MISSION 1 LOCKED • ARCHITECTURES CAPTURED</span>
            </div>
            <h2 className="text-5xl sm:text-6xl font-black uppercase text-white tracking-tight">
              Submissions Sealed
            </h2>
            <div className="bg-gray-900/80 border border-gray-800 rounded-2xl p-6 max-w-lg mx-auto font-mono">
              <div className="text-gray-400 text-sm">TOTAL DESIGNS SUBMITTED</div>
              <div className="text-5xl font-black text-emerald-400 my-2">
                {m1Submitted} / {connectedCount}
              </div>
              <div className="text-xs text-gray-500 mt-2">
                System telemetry preparing. Incident injection sequence starting shortly.
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* State: INCIDENT (Traffic Explosion Stinger) */}
        {/* ========================================================================= */}
        {state === "INCIDENT" && (
          <div className="w-full max-w-4xl text-center space-y-6 animate-pulse">
            <div className="inline-flex items-center space-x-2 px-5 py-2 rounded-full bg-rose-500/20 border border-rose-500/50 text-rose-400 font-mono text-sm sm:text-base font-black shadow-lg shadow-rose-500/20">
              <AlertOctagon className="w-5 h-5 animate-bounce" />
              <span>CRITICAL ALERT • VIRAL TRAFFIC INCIDENT</span>
            </div>
            <h2 className="text-5xl sm:text-7xl font-black uppercase tracking-tight text-white">
              Systems Overloaded
            </h2>
            <div className="p-8 rounded-2xl bg-rose-950/40 border-2 border-rose-600/70 max-w-2xl mx-auto flex items-center justify-between shadow-2xl shadow-rose-600/20">
              <div className="flex items-center space-x-4 text-left">
                <Flame className="w-12 h-12 text-rose-400 animate-pulse" />
                <div>
                  <span className="text-xs font-mono text-rose-300 font-bold block uppercase tracking-widest">
                    CAMPUS TRAFFIC SURGE
                  </span>
                  <span className="text-3xl sm:text-4xl font-mono font-black text-white">
                    500 &rarr; 50,000 req/min
                  </span>
                </div>
              </div>
              <span className="text-rose-400 font-mono font-black text-xl px-3 py-1 rounded-lg bg-rose-500/20 border border-rose-500/40">
                100X
              </span>
            </div>
            <p className="text-gray-400 text-base max-w-xl mx-auto">
              Campus event portal under extreme unexpected load. Latency spiking, database connection pools exhausted, 504 errors surging.
            </p>
          </div>
        )}

        {/* ========================================================================= */}
        {/* State: MISSION 2 (Incident Mitigation) */}
        {/* ========================================================================= */}
        {state === "MISSION_2" && (
          <div className="w-full max-w-5xl space-y-6">
            <div className="text-center space-y-4">
              <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-400 font-mono text-xs sm:text-sm font-bold">
                <AlertOctagon className="w-4 h-4 animate-bounce" />
                <span>MISSION 2 IN PROGRESS • INCIDENT RECOVERY</span>
              </div>

              {/* Giant Digital Timer with Countdown */}
              <div className="text-6xl sm:text-8xl font-black font-mono tracking-widest text-rose-400 drop-shadow-[0_0_25px_rgba(244,63,94,0.3)]">
                {formatTime(secondsLeft)}
              </div>

              {/* Timer Progress Bar */}
              {totalDuration > 0 && (
                <div className="w-full max-w-md mx-auto bg-gray-900 h-2 rounded-full overflow-hidden border border-gray-800">
                  <div
                    className="bg-gradient-to-r from-rose-500 to-amber-400 h-full transition-all duration-1000 ease-linear"
                    style={{ width: `${timeProgressPercent}%` }}
                  />
                </div>
              )}
            </div>

            {/* Live Submissions Progress Card */}
            <div className="bg-gray-900/70 border border-gray-800 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-mono text-gray-400 uppercase tracking-wider">
                    MISSION 2 MITIGATION PROGRESS
                  </div>
                  <div className="text-2xl font-black font-mono text-white mt-0.5">
                    {m2Submitted} of {connectedCount} Mitigations Deployed
                  </div>
                </div>
                <div className="text-3xl font-black font-mono text-rose-400">
                  {m2Percent}%
                </div>
              </div>

              {/* Animated Progress Bar */}
              <div className="w-full bg-gray-950 h-3.5 rounded-full overflow-hidden border border-gray-800 p-0.5">
                <div
                  className="bg-gradient-to-r from-rose-500 via-pink-500 to-amber-400 h-full rounded-full transition-all duration-700 ease-out shadow-lg shadow-rose-500/20"
                  style={{ width: `${m2Percent}%` }}
                />
              </div>

              {/* Real-time Team Submission Badges Grid */}
              <div className="pt-2">
                <div className="text-xs font-mono text-gray-400 mb-2 uppercase">Live Mitigation Status:</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 max-h-48 overflow-y-auto pr-1">
                  {teams.map((t) => (
                    <div
                      key={t.id}
                      className={`flex items-center justify-between p-2.5 rounded-xl border text-xs font-mono transition-all duration-300 ${
                        t.hasSubmittedM2
                          ? "bg-rose-950/30 border-rose-500/50 text-white shadow-sm shadow-rose-500/10"
                          : "bg-gray-950/60 border-gray-800 text-gray-400"
                      }`}
                    >
                      <span className="font-bold truncate mr-1.5">{t.name}</span>
                      {t.hasSubmittedM2 ? (
                        <span className="inline-flex items-center text-[10px] text-rose-400 font-bold shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                          MITIGATED
                        </span>
                      ) : (
                        <span className="inline-flex items-center text-[10px] text-amber-400/80 font-semibold shrink-0">
                          <Activity className="w-3 h-3 mr-1 animate-pulse" />
                          DIAGNOSING
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* State: FINALS or RESULTS or M2_LOCKED (Podium & Leaderboard) */}
        {/* ========================================================================= */}
        {(state === "FINALS" || state === "RESULTS" || state === "M2_LOCKED") && (
          <div className="w-full max-w-5xl space-y-6">
            <div className="text-center space-y-2">
              <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-mono font-bold">
                <Trophy className="w-4 h-4" />
                <span>
                  {state === "RESULTS" ? "FINAL CHAMPIONSHIP PODIUM" : "OFFICIAL EVENT LEADERBOARD"}
                </span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-black uppercase text-white tracking-tight">
                {state === "RESULTS" ? "Cloud Crisis Champions" : "Top Contenders"}
              </h2>
            </div>

            {/* Leaderboard Cards */}
            <div className="grid grid-cols-1 gap-3 max-h-[50vh] overflow-y-auto pr-1">
              {data?.topTeams?.map((t) => (
                <div
                  key={t.id}
                  className={`flex items-center justify-between p-4 rounded-xl border text-sm transition ${
                    t.rank === 1
                      ? "bg-gradient-to-r from-amber-950/50 via-yellow-950/30 to-gray-900 border-amber-500/70 shadow-lg shadow-amber-500/15"
                      : t.rank === 2
                      ? "bg-gray-900/80 border-slate-500"
                      : t.rank === 3
                      ? "bg-gray-900/80 border-amber-800/50"
                      : "bg-gray-900/40 border-gray-800"
                  }`}
                >
                  <div className="flex items-center space-x-4">
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center font-black font-mono text-lg shadow ${
                        t.rank === 1
                          ? "bg-amber-400 text-black shadow-amber-400/30"
                          : t.rank === 2
                          ? "bg-slate-300 text-black shadow-slate-300/30"
                          : t.rank === 3
                          ? "bg-amber-700 text-white shadow-amber-700/30"
                          : "bg-gray-800 text-gray-400"
                      }`}
                    >
                      {t.rank}
                    </span>
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="text-lg font-extrabold text-white">{t.name}</span>
                        <span className="text-xs font-mono text-gray-400 font-semibold">({t.code})</span>
                        {t.isTieBreakerWinner && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-mono border border-amber-500/30">
                            ⚡ Earlier Submission
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-6 font-mono">
                    <div className="text-right">
                      <span className="text-[10px] text-gray-400 block uppercase">M1 / M2</span>
                      <span className="text-xs text-gray-300 font-semibold">{t.m1Score} + {t.m2Score}</span>
                    </div>
                    {t.judgeBonus > 0 && (
                      <div className="text-right">
                        <span className="text-[10px] text-amber-400 block uppercase">BONUS</span>
                        <span className="text-xs text-amber-300 font-bold">+{t.judgeBonus}</span>
                      </div>
                    )}
                    <div className="text-right">
                      <span className="text-[10px] text-emerald-400 block uppercase">TOTAL</span>
                      <span className="text-2xl font-black text-emerald-400">{t.totalScore} pts</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-800/80 pt-3 flex items-center justify-between text-xs font-mono text-gray-500">
        <div className="flex items-center space-x-3">
          <span>CLOUD CRISIS • EVENT DISPLAY MODE</span>
          <span>•</span>
          <span className="text-emerald-500/80">AUTHORITATIVE REALTIME SYNC</span>
        </div>
        <div>NO PARTICIPANT PII EXPOSED • PROJECTOR SAFE</div>
      </footer>
    </div>
  );
}

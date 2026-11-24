"use client";

import React, { useEffect, useState } from "react";
import {
  Trophy,
  Activity,
  AlertOctagon,
  Users,
  Clock,
  Sparkles,
  Award,
  TrendingUp,
} from "lucide-react";

export default function DisplayPage() {
  const [data, setData] = useState<any>(null);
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

  const state = data?.event?.state || "LOBBY";

  return (
    <div className="h-screen w-screen bg-[#070A0F] text-white flex flex-col justify-between p-8 sm:p-12 overflow-hidden select-none">
      {/* Top Bar */}
      <header className="flex items-center justify-between border-b border-gray-800/80 pb-6">
        <div className="flex items-center space-x-4">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-tr from-emerald-500 to-cyan-500 flex items-center justify-center font-black text-black text-lg">
            CC
          </div>
          <div>
            <div className="text-xs font-mono text-emerald-400 font-bold uppercase tracking-widest">
              AWS STUDENT BUILDER GROUP
            </div>
            <h1 className="text-2xl font-black uppercase tracking-wider text-white">
              Cloud Crisis Platform
            </h1>
          </div>
        </div>

        {/* Live Status + Timer */}
        <div className="flex items-center space-x-6">
          <div className="flex items-center space-x-2 text-sm font-mono text-gray-400 bg-gray-900/80 px-4 py-2 rounded-lg border border-gray-800">
            <Users className="w-4 h-4 text-emerald-400" />
            <span>
              <strong className="text-white text-base">{data?.event?.connectedTeamCount ?? 0}</strong> Teams Connected
            </span>
          </div>

          {secondsLeft > 0 && (
            <div className="flex items-center space-x-3 bg-emerald-950/40 border border-emerald-500/40 px-5 py-2 rounded-lg">
              <Clock className="w-5 h-5 text-emerald-400 animate-pulse" />
              <span className="font-mono text-3xl font-black tracking-widest text-emerald-400">
                {formatTime(secondsLeft)}
              </span>
            </div>
          )}
        </div>
      </header>

      {/* Main Center Area By State */}
      <main className="flex-1 flex flex-col items-center justify-center my-6">
        {/* State: LOBBY or REGISTRATION */}
        {(state === "REGISTRATION" || state === "LOBBY") && (
          <div className="text-center space-y-6 max-w-3xl">
            <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono text-sm font-bold">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
              <span>EVENT LOBBY OPEN • CONNECT LAPTOPS</span>
            </div>
            <h2 className="text-5xl sm:text-6xl font-black uppercase tracking-tight">
              Get Ready to Build
            </h2>
            <p className="text-gray-400 text-lg max-w-xl mx-auto leading-relaxed">
              Design a campus cloud architecture on your team laptop.
              Mission 1 will begin simultaneously when the host initiates the challenge.
            </p>
          </div>
        )}

        {/* State: MISSION 1 */}
        {state === "MISSION_1" && (
          <div className="text-center space-y-8 max-w-4xl">
            <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 font-mono text-sm font-bold">
              <Activity className="w-4 h-4 animate-spin" />
              <span>MISSION 1 IN PROGRESS • ARCHITECTURE DESIGN</span>
            </div>
            <div className="text-7xl sm:text-9xl font-black font-mono tracking-widest text-emerald-400">
              {formatTime(secondsLeft)}
            </div>
            <p className="text-gray-400 text-base max-w-lg mx-auto">
              Connect core AWS services (Compute, Storage, Database, Observability, Delivery) to satisfy campus requirements before deadline.
            </p>
          </div>
        )}

        {/* State: INCIDENT */}
        {state === "INCIDENT" && (
          <div className="text-center space-y-6 max-w-4xl animate-pulse">
            <div className="inline-flex items-center space-x-2 px-4 py-2 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-400 font-mono text-sm font-black">
              <AlertOctagon className="w-5 h-5" />
              <span>CRITICAL ALERT • VIRAL TRAFFIC INCIDENT</span>
            </div>
            <h2 className="text-6xl font-black uppercase tracking-tight text-white">
              Systems Overloaded
            </h2>
            <div className="p-6 rounded-2xl bg-rose-950/40 border border-rose-800/60 max-w-xl mx-auto flex items-center justify-between">
              <div className="flex items-center space-x-3 text-left">
                <TrendingUp className="w-8 h-8 text-rose-400" />
                <div>
                  <span className="text-xs font-mono text-gray-400 block uppercase">TRAFFIC EXPLOSION</span>
                  <span className="text-3xl font-mono font-black text-rose-300">500 &rarr; 50,000 req/min</span>
                </div>
              </div>
              <span className="text-rose-400 font-mono font-bold text-sm">100X SURGE</span>
            </div>
          </div>
        )}

        {/* State: MISSION 2 */}
        {state === "MISSION_2" && (
          <div className="text-center space-y-8 max-w-4xl">
            <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-400 font-mono text-sm font-bold">
              <AlertOctagon className="w-4 h-4 animate-bounce" />
              <span>MISSION 2 IN PROGRESS • INCIDENT RECOVERY</span>
            </div>
            <div className="text-7xl sm:text-9xl font-black font-mono tracking-widest text-rose-400">
              {formatTime(secondsLeft)}
            </div>
            <p className="text-gray-400 text-base max-w-lg mx-auto">
              Inspect your team&apos;s telemetry, spend 10 Cloud Tokens on high-impact mitigations, and submit your architectural defense.
            </p>
          </div>
        )}

        {/* State: FINALS or RESULTS (Leaderboard) */}
        {(state === "FINALS" || state === "RESULTS" || state === "M2_LOCKED") && (
          <div className="w-full max-w-5xl space-y-6">
            <div className="text-center space-y-1">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-mono">
                <Trophy className="w-4 h-4" />
                <span>OFFICIAL EVENT LEADERBOARD</span>
              </div>
              <h2 className="text-3xl font-black uppercase text-white tracking-tight">
                Top Contenders
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {data?.topTeams?.map((t: any) => (
                <div
                  key={t.id}
                  className={`flex items-center justify-between p-4 rounded-xl border text-sm transition ${
                    t.rank === 1
                      ? "bg-gradient-to-r from-amber-950/40 via-yellow-950/20 to-gray-900 border-amber-500/60 shadow-lg shadow-amber-500/10"
                      : t.rank === 2
                      ? "bg-gray-900/80 border-slate-600"
                      : t.rank === 3
                      ? "bg-gray-900/80 border-amber-800/40"
                      : "bg-gray-900/40 border-gray-800"
                  }`}
                >
                  <div className="flex items-center space-x-4">
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center font-black font-mono text-base ${
                        t.rank === 1
                          ? "bg-amber-400 text-black"
                          : t.rank === 2
                          ? "bg-slate-300 text-black"
                          : t.rank === 3
                          ? "bg-amber-700 text-white"
                          : "bg-gray-800 text-gray-400"
                      }`}
                    >
                      {t.rank}
                    </span>
                    <div>
                      <span className="text-lg font-extrabold text-white">{t.name}</span>
                      <span className="text-xs font-mono text-gray-500 ml-2 font-semibold">({t.code})</span>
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
      <footer className="border-t border-gray-800/80 pt-4 flex items-center justify-between text-xs font-mono text-gray-500">
        <div>CLOUD CRISIS • EVENT DISPLAY MODE</div>
        <div>NO PARTICIPANT PII EXPOSED • SERVER AUTHORITATIVE</div>
      </footer>
    </div>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/components/shared/Header";
import { authFetch } from "@/lib/client/api";
import { Trophy, Award, CheckCircle2, ArrowRight, Sparkles, ExternalLink } from "lucide-react";

export default function ResultsPage() {
  const router = useRouter();
  const [team, setTeam] = useState<any>(null);
  const [event, setEvent] = useState<any>(null);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);

  useEffect(() => {
    const fetchResults = async () => {
      try {
        const res = await authFetch("/api/team/state");
        if (res.ok) {
          const data = await res.json();
          setTeam(data.team);
          setEvent(data.event);
        }

        const dispRes = await fetch("/api/display");
        if (dispRes.ok) {
          const dispData = await dispRes.json();
          setLeaderboard(dispData.topTeams || []);
        }
      } catch (err) {
        console.error(err);
      }
    };

    fetchResults();
  }, []);

  const m1Score = team?.m1Submission?.finalScore ?? 0;
  const m2Score = team?.m2Submission?.finalScore ?? 0;
  const total = m1Score + m2Score;

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0F17]">
      <Header
        teamName={team?.name}
        teamCode={team?.code}
        currentState="RESULTS"
      />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 space-y-6">
        {/* Results Banner */}
        <div className="bg-[#0F141D] border border-gray-800 rounded-xl p-6 sm:p-8 shadow-2xl text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-emerald-500 to-cyan-500 flex items-center justify-center text-black font-black text-2xl mx-auto shadow-lg shadow-emerald-500/20">
            <Trophy className="w-8 h-8" />
          </div>

          <div>
            <div className="text-xs font-mono uppercase tracking-widest text-emerald-400 font-bold">
              EVENT COMPLETED • FINAL RESULTS
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-white uppercase tracking-tight mt-1">
              {team?.name}
            </h1>
            <span className="text-xs font-mono text-gray-500">Team Code: {team?.code}</span>
          </div>

          {/* Score Summary Box */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-xl mx-auto pt-2">
            <div className="p-3 bg-gray-900 border border-gray-800 rounded-lg">
              <span className="text-[10px] font-mono text-gray-400 uppercase tracking-wider block">MISSION 1: BUILD</span>
              <span className="text-2xl font-bold font-mono text-emerald-400">{m1Score} <span className="text-xs text-gray-500">/ 50</span></span>
            </div>
            <div className="p-3 bg-gray-900 border border-gray-800 rounded-lg">
              <span className="text-[10px] font-mono text-gray-400 uppercase tracking-wider block">MISSION 2: BREAK</span>
              <span className="text-2xl font-bold font-mono text-rose-400">{m2Score} <span className="text-xs text-gray-500">/ 50</span></span>
            </div>
            <div className="p-3 bg-gradient-to-b from-gray-900 to-emerald-950/40 border border-emerald-500/30 rounded-lg">
              <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-wider block">TOTAL SCORE</span>
              <span className="text-2xl font-black font-mono text-white">{total} <span className="text-xs text-gray-500">/ 100+</span></span>
            </div>
          </div>
        </div>

        {/* Top Teams Spotlight */}
        {leaderboard.length > 0 && (
          <div className="bg-[#0F141D] border border-gray-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-gray-300">
              <Award className="w-4 h-4 text-amber-400" />
              <span>Event Leaderboard Snapshot</span>
            </div>

            <div className="space-y-2">
              {leaderboard.map((item, idx) => (
                <div
                  key={item.id}
                  className={`flex items-center justify-between p-3 rounded-lg border text-xs ${
                    item.code === team?.code
                      ? "bg-emerald-950/30 border-emerald-500/50"
                      : "bg-gray-900/50 border-gray-800"
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <span className="w-6 font-mono font-bold text-gray-500 text-sm">#{item.rank}</span>
                    <div>
                      <span className="font-bold text-gray-100">{item.name}</span>
                      <span className="text-[10px] font-mono text-gray-500 ml-2">({item.code})</span>
                    </div>
                  </div>
                  <div className="font-mono font-bold text-emerald-400 text-sm">
                    {item.totalScore} pts
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Cloud Cup Next Step CTA */}
        <div className="bg-gradient-to-r from-purple-950/30 via-indigo-950/30 to-blue-950/30 border border-purple-500/30 rounded-xl p-6 text-center space-y-3">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-300 text-xs font-mono">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AWS STUDENT BUILDER GROUP</span>
          </div>
          <h2 className="text-xl font-bold text-white">Next Up: Cloud Cup Season</h2>
          <p className="text-xs text-gray-300 max-w-lg mx-auto leading-relaxed">
            Your team&apos;s Launch Day performance points have been logged for upcoming seasonal challenges, hackathons, and campus architectural workshops.
          </p>
        </div>
      </main>

      {event?.state === "PAUSED" && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm">
          <div className="text-center space-y-4">
            <div className="text-6xl">⏸️</div>
            <h2 className="text-3xl font-bold text-amber-400">Event Paused</h2>
            <p className="text-gray-300 text-lg">The organizer has paused the event.</p>
            <p className="text-gray-400 text-sm">Please stand by — the timer will resume shortly.</p>
          </div>
        </div>
      )}
    </div>
  );
}

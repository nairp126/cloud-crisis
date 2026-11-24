"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/components/shared/Header";
import { authFetch, getGameRouteForState } from "@/lib/client/api";
import { Trophy, Clock, ShieldCheck, ArrowRight, Sparkles } from "lucide-react";

export default function FinalsPage() {
  const router = useRouter();
  const [team, setTeam] = useState<any>(null);
  const [event, setEvent] = useState<any>(null);
  const [isFinalist, setIsFinalist] = useState(false);

  useEffect(() => {
    const fetchState = async () => {
      try {
        const res = await authFetch("/api/team/state");
        if (!res.ok) {
          if (res.status === 401) {
            router.push("/reconnect");
          }
          return;
        }
        const data = await res.json();
        setTeam(data.team);
        setEvent(data.event);

        if (data.event.state !== "FINALS" && data.event.state !== "M2_LOCKED" && data.event.state !== "PAUSED") {
          const target = getGameRouteForState(
            data.event.state,
            data.team?.hasSubmittedM1,
            data.team?.hasSubmittedM2
          );
          if (target !== "/game/finals") {
            router.push(target);
            return;
          }
        }

        // Check display snapshot for finalist standing
        const dispRes = await fetch("/api/display");
        if (dispRes.ok) {
          const dispData = await dispRes.json();
          const inFinals = dispData.finalists?.some((f: any) => f.code === data.team.code);
          setIsFinalist(inFinals);
        }
      } catch (err) {
        console.error("Sync error:", err);
      }
    };

    fetchState();
    const interval = setInterval(fetchState, 3000);
    return () => clearInterval(interval);
  }, [router]);

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0F17]">
      <Header
        teamName={team?.name}
        teamCode={team?.code}
        currentState={event?.state || "FINALS"}
      />

      <main className="flex-1 flex flex-col items-center justify-center px-4 py-8 max-w-2xl mx-auto w-full text-center">
        <div className="w-full bg-[#0F141D] border border-gray-800 rounded-xl p-8 shadow-2xl space-y-6">
          {isFinalist ? (
            <>
              <div className="w-16 h-16 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 mx-auto animate-bounce">
                <Trophy className="w-8 h-8" />
              </div>

              <div className="space-y-2">
                <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-mono font-bold">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>TOP 3 FINALIST QUALIFIED</span>
                </div>
                <h1 className="text-3xl font-extrabold text-white">
                  Prepare Your Defense!
                </h1>
                <p className="text-xs text-gray-300 max-w-md mx-auto leading-relaxed">
                  Your team has ranked among the top finalists! The judges may call on you for a quick <strong>30-second explanation</strong> of your architecture choices and incident recovery strategy. Up to +5 bonus points may be awarded.
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mx-auto">
                <ShieldCheck className="w-8 h-8" />
              </div>

              <div className="space-y-2">
                <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-mono">
                  <Clock className="w-3.5 h-3.5 animate-spin" />
                  <span>ALL MISSIONS SUBMITTED • SCORING IN PROGRESS</span>
                </div>
                <h1 className="text-2xl font-bold text-white">
                  Missions Complete
                </h1>
                <p className="text-xs text-gray-400 max-w-md mx-auto leading-relaxed">
                  Both Mission 1 (BUILD) and Mission 2 (BREAK) have been recorded. The judges and scoring engine are finalizing the live event leaderboard.
                </p>
              </div>
            </>
          )}

          <div className="p-4 bg-gray-900/60 rounded-lg border border-gray-800 text-left space-y-2 text-xs font-mono">
            <div className="flex justify-between">
              <span className="text-gray-400">Team Status:</span>
              <span className="text-emerald-400 font-bold">Submissions Verified</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Cloud Tokens Spent:</span>
              <span className="text-white font-bold">{team?.m2Submission?.tokenSpend ?? 0} / 10</span>
            </div>
          </div>

          <p className="text-[11px] text-gray-500">
            Please watch the main venue screen for the live finalist presentations and winner announcements.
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

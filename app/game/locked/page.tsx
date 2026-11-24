"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/components/shared/Header";
import { authFetch, getGameRouteForState } from "@/lib/client/api";
import { ShieldCheck, Clock, Server, ArrowRight } from "lucide-react";

export default function LockedPage() {
  const router = useRouter();
  const [team, setTeam] = useState<any>(null);
  const [event, setEvent] = useState<any>(null);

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

        if (data.event.state !== "M1_LOCKED" && data.event.state !== "PAUSED") {
          const target = getGameRouteForState(
            data.event.state,
            data.team?.hasSubmittedM1,
            data.team?.hasSubmittedM2
          );
          if (target !== "/game/locked") {
            router.push(target);
          }
        }
      } catch (err) {
        console.error("Sync error:", err);
      }
    };

    fetchState();
    const interval = setInterval(fetchState, 2000);
    return () => clearInterval(interval);
  }, [router]);

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0F17]">
      <Header
        teamName={team?.name}
        teamCode={team?.code}
        currentState={event?.state || "M1_LOCKED"}
      />

      <main className="flex-1 flex flex-col items-center justify-center px-4 py-8 max-w-2xl mx-auto w-full text-center">
        <div className="w-full bg-[#0F141D] border border-gray-800 rounded-xl p-8 shadow-2xl space-y-6">
          <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mx-auto">
            <ShieldCheck className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-mono">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
              <span>MISSION 1 LOCKED • SUBMISSION ACCEPTED</span>
            </div>
            <h1 className="text-2xl font-bold text-white">
              Campus Platform Deployed
            </h1>
            <p className="text-xs text-gray-400 max-w-md mx-auto leading-relaxed">
              Your architecture has been verified and registered. All systems are currently operating under simulated baseline traffic.
            </p>
          </div>

          <div className="p-4 bg-gray-900/60 rounded-lg border border-gray-800 text-left space-y-3">
            <div className="text-xs font-semibold text-gray-300 uppercase tracking-wider flex items-center space-x-2">
              <Server className="w-4 h-4 text-emerald-400" />
              <span>Telemetry Snapshot</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs font-mono">
              <div className="p-2 bg-gray-950/60 rounded border border-gray-800">
                <span className="text-gray-500 block text-[10px]">CURRENT TRAFFIC</span>
                <span className="text-emerald-400 font-bold">500 req/min</span>
              </div>
              <div className="p-2 bg-gray-950/60 rounded border border-gray-800">
                <span className="text-gray-500 block text-[10px]">SYSTEM STATUS</span>
                <span className="text-emerald-400 font-bold">HEALTHY (100%)</span>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-amber-500/5 border border-amber-500/20 text-xs text-amber-300 text-left flex items-start space-x-3">
            <Clock className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="font-semibold block">Awaiting Event Host</span>
              <p className="text-[11px] text-gray-400">
                Stand by on this screen. When the host triggers the incident, this page will immediately transition to your emergency incident briefing.
              </p>
            </div>
          </div>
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

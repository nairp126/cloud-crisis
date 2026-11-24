"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/components/shared/Header";
import { authFetch, getGameRouteForState } from "@/lib/client/api";
import { Copy, Check, Users, Clock, Wifi, ShieldCheck, ArrowRight } from "lucide-react";

export default function LobbyPage() {
  const router = useRouter();
  const [team, setTeam] = useState<any>(null);
  const [event, setEvent] = useState<any>(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let interval: NodeJS.Timeout;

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
        setLoading(false);

        // Auto transition if game has progressed
        const targetRoute = getGameRouteForState(
          data.event.state,
          data.team?.hasSubmittedM1,
          data.team?.hasSubmittedM2
        );
        if (targetRoute !== "/lobby") {
          router.push(targetRoute);
        }
      } catch (err) {
        console.error("State polling error:", err);
      }
    };

    fetchState();
    interval = setInterval(fetchState, 2000);
    return () => clearInterval(interval);
  }, [router]);

  const copyCode = () => {
    if (!team?.code) return;
    navigator.clipboard.writeText(team.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0B0F17] text-gray-400 font-mono text-sm">
        Connecting to mission control...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0F17]">
      <Header
        teamName={team?.name}
        teamCode={team?.code}
        currentState={event?.state || "LOBBY"}
      />

      <main className="flex-1 flex flex-col items-center justify-center px-4 py-8 max-w-4xl mx-auto w-full">
        {/* Team Identity Card */}
        <div className="w-full bg-[#0F141D] border border-gray-800 rounded-xl p-6 sm:p-8 shadow-xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-gray-800">
            <div>
              <span className="text-xs font-mono text-emerald-400 uppercase tracking-widest">
                Team Session Active
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
                {team?.name}
              </h1>
            </div>

            {/* Prominent Team Code */}
            <div className="bg-gray-900/90 border border-gray-700/80 px-4 py-2.5 rounded-lg flex items-center space-x-3">
              <div>
                <span className="text-[10px] text-gray-400 uppercase tracking-wider block">Team Code</span>
                <span className="font-mono text-xl font-black text-emerald-400 tracking-wider">
                  {team?.code}
                </span>
              </div>
              <button
                onClick={copyCode}
                className="p-1.5 rounded hover:bg-gray-800 text-gray-400 hover:text-white transition"
                title="Copy code"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Roster & Waiting Status */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Roster summary */}
            <div className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400 flex items-center space-x-2">
                <Users className="w-4 h-4 text-emerald-400" />
                <span>Confirmed Roster ({team?.participants?.length} members)</span>
              </h2>

              <div className="space-y-2">
                {team?.participants?.map((member: any, i: number) => (
                  <div
                    key={i}
                    className="flex items-center justify-between p-2.5 bg-gray-900/50 border border-gray-800/80 rounded-md text-xs"
                  >
                    <div>
                      <span className="text-gray-200 font-medium">{member.name}</span>
                      <span className="text-[10px] text-gray-500 font-mono ml-2">({member.sapId})</span>
                    </div>
                    <span className="text-[11px] font-mono text-gray-400">
                      Yr {member.year} • Sec {member.batch}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Waiting for Host Status */}
            <div className="flex flex-col justify-between p-4 bg-gray-900/40 border border-gray-800/80 rounded-lg">
              <div className="space-y-3">
                <div className="inline-flex items-center space-x-2 px-2.5 py-1 rounded bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs">
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
                  <span>WAITING FOR HOST TO START</span>
                </div>
                <p className="text-xs text-gray-300 leading-relaxed">
                  The host will trigger <span className="text-emerald-400 font-semibold">Mission 1 (BUILD)</span> simultaneously for all teams. Once started, this screen will automatically open your architecture canvas.
                </p>
              </div>

              {/* Checklist */}
              <div className="pt-4 border-t border-gray-800 space-y-1.5 text-[11px] text-gray-400 font-mono">
                <div className="flex items-center space-x-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>One authoritative laptop per team active</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Real-time telemetry link operational</span>
                </div>
              </div>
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

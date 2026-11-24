"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/components/shared/Header";
import { authFetch, getGameRouteForState } from "@/lib/client/api";
import { AlertOctagon, TrendingUp, AlertTriangle, ArrowRight, ShieldAlert } from "lucide-react";

export default function IncidentPage() {
  const router = useRouter();
  const [team, setTeam] = useState<any>(null);
  const [event, setEvent] = useState<any>(null);
  const [incident, setIncident] = useState<any>(null);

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

        if (data.event.state !== "INCIDENT" && data.event.state !== "PAUSED") {
          const target = getGameRouteForState(
            data.event.state,
            data.team?.hasSubmittedM1,
            data.team?.hasSubmittedM2
          );
          if (target !== "/game/incident") {
            router.push(target);
            return;
          }
        }

        const incRes = await authFetch("/api/mission/incident");
        if (incRes.ok) {
          const incData = await incRes.json();
          setIncident(incData.payload);
        }
      } catch (err) {
        console.error("Incident sync error:", err);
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
        currentState="INCIDENT"
      />

      <main className="flex-1 flex flex-col items-center justify-center px-4 py-8 max-w-3xl mx-auto w-full">
        <div className="w-full bg-[#0F141D] border border-rose-500/30 rounded-xl p-6 sm:p-8 shadow-2xl shadow-rose-950/20 space-y-6">
          {/* Incident Banner */}
          <div className="flex items-center space-x-3 pb-4 border-b border-gray-800">
            <div className="w-12 h-12 rounded-lg bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400 animate-pulse">
              <AlertOctagon className="w-7 h-7" />
            </div>
            <div>
              <div className="text-xs font-mono uppercase tracking-widest text-rose-400 font-semibold flex items-center space-x-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>
                <span>SEVERITY 1 • PLATFORM INCIDENT DETECTED</span>
              </div>
              <h1 className="text-2xl font-black text-white uppercase tracking-tight mt-0.5">
                Viral Traffic Explosion
              </h1>
            </div>
          </div>

          {/* Traffic Growth Banner */}
          <div className="p-4 rounded-lg bg-rose-950/30 border border-rose-800/40 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center space-x-3">
              <TrendingUp className="w-6 h-6 text-rose-400" />
              <div>
                <span className="text-[10px] font-mono text-gray-400 uppercase tracking-wider block">TRAFFIC SURGE</span>
                <span className="text-lg font-black font-mono text-rose-300">500 &rarr; 50,000 req/min</span>
              </div>
            </div>
            <div className="text-xs font-mono text-right text-gray-400">
              User Concurrency: <span className="text-white font-bold">100x Nominal</span>
            </div>
          </div>

          {/* Observed Telemetry */}
          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-gray-300 flex items-center space-x-2">
              <ShieldAlert className="w-4 h-4 text-amber-400" />
              <span>Real-Time Incident Telemetry (Observed Weaknesses)</span>
            </h2>

            <div className="space-y-2.5">
              {incident?.evidence?.map((item: any, idx: number) => {
                const isCrit = item.severity === "critical";
                const isWarn = item.severity === "warning";
                return (
                  <div
                    key={idx}
                    className={`p-3 rounded-lg border text-xs ${
                      isCrit
                        ? "bg-rose-950/20 border-rose-800/40"
                        : isWarn
                        ? "bg-amber-950/20 border-amber-800/40"
                        : "bg-gray-900/40 border-gray-800"
                    }`}
                  >
                    <div className="flex items-center justify-between pb-1">
                      <span className="font-bold text-gray-200 uppercase font-mono tracking-tight">
                        {item.symptom}
                      </span>
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded uppercase font-semibold ${
                          isCrit
                            ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                            : isWarn
                            ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                            : "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                        }`}
                      >
                        {item.metric}
                      </span>
                    </div>
                    <p className="text-gray-400 text-[11px] leading-relaxed pt-1">{item.detail}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Stand by notice */}
          <div className="p-3 bg-gray-900 rounded-lg text-xs font-mono text-center text-gray-400">
            BREAK mission starts when host activates timer. 10 Cloud Tokens will be allocated.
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

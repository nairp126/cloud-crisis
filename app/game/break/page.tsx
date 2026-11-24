"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/components/shared/Header";
import { EMERGENCY_ACTIONS } from "@/lib/scoring/m2-scorer";
import { authFetch, getGameRouteForState } from "@/lib/client/api";
import {
  Coins,
  Send,
  AlertOctagon,
  ShieldAlert,
  Check,
  HelpCircle,
  FileText,
  Activity,
  Layers,
  Database,
  Cloud,
  Shield,
  Server,
} from "lucide-react";

export default function BreakPage() {
  const router = useRouter();
  const [team, setTeam] = useState<any>(null);
  const [event, setEvent] = useState<any>(null);
  const [incident, setIncident] = useState<any>(null);
  const [selectedActions, setSelectedActions] = useState<string[]>([]);
  const [reasoning, setReasoning] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Hints
  const [hintsUsed, setHintsUsed] = useState<string[]>([]);
  const [unlockedHints, setUnlockedHints] = useState<any[]>([]);

  // Fetch state and incident payload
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

        if (data.team.hasSubmittedM2 || (data.event.state !== "MISSION_2" && data.event.state !== "PAUSED")) {
          const target = getGameRouteForState(
            data.event.state,
            data.team?.hasSubmittedM1,
            data.team?.hasSubmittedM2
          );
          if (target !== "/game/break") {
            router.push(target);
            return;
          }
        }

        const incRes = await authFetch("/api/mission/incident");
        if (incRes.ok) {
          const incData = await incRes.json();
          setIncident(incData.payload);
        }

        if (data.team.m2Hints) {
          setHintsUsed(data.team.m2Hints.map((h: any) => h.key));
        }
      } catch (err) {
        console.error("Sync error:", err);
      }
    };

    fetchState();
    const interval = setInterval(fetchState, 3000);
    return () => clearInterval(interval);
  }, [router]);

  // Compute tokens spent
  const tokensSpent = useMemo(() => {
    return selectedActions.reduce((sum, actId) => {
      const act = EMERGENCY_ACTIONS.find((a) => a.id === actId);
      return sum + (act ? act.cost : 0);
    }, 0);
  }, [selectedActions]);

  const remainingTokens = 10 - tokensSpent;

  const toggleAction = (actionId: string, cost: number) => {
    if (selectedActions.includes(actionId)) {
      setSelectedActions((prev) => prev.filter((id) => id !== actionId));
    } else {
      if (tokensSpent + cost > 10) {
        setError(`Cannot select action. Exceeds 10 Cloud Token budget by ${tokensSpent + cost - 10} token(s). Deselect another action first.`);
        return;
      }
      setError(null);
      setSelectedActions((prev) => [...prev, actionId]);
    }
  };

  const requestHint = async (hintKey: string) => {
    if (hintsUsed.includes(hintKey)) return;
    try {
      const res = await authFetch("/api/mission/hint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hintKey }),
      });
      const data = await res.json();
      if (res.ok) {
        setHintsUsed((prev) => [...prev, hintKey]);
        setUnlockedHints((prev) => [...prev, data.hint]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmit = async () => {
    if (selectedActions.length === 0) {
      setError("Please select at least one response action or choose to Hold Tokens.");
      return;
    }

    if (!reasoning.trim() || reasoning.trim().length < 15) {
      setError("Please provide a reasoning explanation (at least 15 characters) defending your mitigation strategy.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await authFetch("/api/mission/m2/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          actions: selectedActions,
          reasoning: reasoning.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Submission failed");
      }

      router.push("/game/finals");
    } catch (err: any) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0F17]">
      <Header
        teamName={team?.name}
        teamCode={team?.code}
        currentState="MISSION_2"
        remainingSeconds={event?.remainingSeconds || 0}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Adaptive Telemetry + Hints (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Incident Telemetry Card */}
          <div className="bg-[#0F141D] border border-gray-800 rounded-xl p-4 sm:p-5 shadow-lg space-y-4">
            <div className="flex items-center space-x-2 text-rose-400 font-mono text-xs font-bold uppercase">
              <AlertOctagon className="w-4 h-4" />
              <span>Observed System Telemetry</span>
            </div>

            <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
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
                    <div className="flex items-center justify-between font-mono pb-1">
                      <span className="font-bold text-gray-200">{item.symptom}</span>
                      <span className="text-[10px] text-gray-400 font-semibold">{item.metric}</span>
                    </div>
                    <p className="text-[11px] text-gray-400 leading-relaxed">{item.detail}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Mission 2 Hints */}
          <div className="bg-[#0F141D] border border-gray-800 rounded-xl p-4 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-gray-300 flex items-center justify-between">
              <span>Mission 2 Hints</span>
              <span className="text-[10px] text-rose-400 font-mono">Deducted from M2 score</span>
            </div>

            <div className="space-y-2">
              {[
                { key: "m2-hint-1", penalty: 2, label: "Diagnostic Hint (-2 pts)" },
                { key: "m2-hint-2", penalty: 3, label: "Trade-off Hint (-3 pts)" },
                { key: "m2-hint-3", penalty: 4, label: "Action Hint (-4 pts)" },
              ].map((hint) => {
                const used = hintsUsed.includes(hint.key);
                const unlockedData = unlockedHints.find((h) => h.key === hint.key);
                return (
                  <div key={hint.key} className="p-2.5 bg-gray-900 border border-gray-800 rounded text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-300 font-medium">{hint.label}</span>
                      {!used ? (
                        <button
                          onClick={() => requestHint(hint.key)}
                          className="text-[10px] font-mono px-2 py-0.5 rounded bg-gray-800 hover:bg-gray-700 text-amber-400 transition"
                        >
                          Unlock
                        </button>
                      ) : (
                        <span className="text-[10px] font-mono text-emerald-400">Unlocked</span>
                      )}
                    </div>
                    {unlockedData && (
                      <p className="text-[11px] text-amber-300/90 mt-1.5 italic leading-tight">
                        &ldquo;{unlockedData.text}&rdquo;
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Cloud Tokens + Action Cards + Reasoning (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Cloud Token Budget Bar */}
          <div className="bg-[#0F141D] border border-gray-800 rounded-xl p-4 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                <Coins className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-mono text-gray-400 uppercase tracking-wider block">EMERGENCY BUDGET</span>
                <span className="text-xl font-black font-mono text-amber-400">
                  {tokensSpent} / 10 <span className="text-xs text-gray-400 font-normal">Tokens Spent</span>
                </span>
              </div>
            </div>

            <div className="text-right">
              <span className="text-[10px] font-mono text-gray-400 uppercase tracking-wider block">REMAINING</span>
              <span className={`text-xl font-black font-mono ${remainingTokens < 0 ? "text-rose-400" : "text-emerald-400"}`}>
                {remainingTokens} Tokens
              </span>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
              {error}
            </div>
          )}

          {/* Action Cards Grid */}
          <div className="space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400">
              Select Response Actions
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {EMERGENCY_ACTIONS.map((action) => {
                const isSelected = selectedActions.includes(action.id);
                return (
                  <button
                    key={action.id}
                    onClick={() => toggleAction(action.id, action.cost)}
                    className={`text-left p-3 rounded-lg border transition duration-150 flex flex-col justify-between ${
                      isSelected
                        ? "bg-emerald-950/30 border-emerald-500 shadow-md shadow-emerald-500/10"
                        : "bg-gray-900/60 border-gray-800 hover:border-gray-700"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between pb-1">
                        <span className="text-xs font-bold text-gray-100">{action.name}</span>
                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
                            isSelected
                              ? "bg-emerald-500 text-black"
                              : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                          }`}
                        >
                          {action.cost} {action.cost === 1 ? "Token" : "Tokens"}
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-400 leading-snug">{action.description}</p>
                    </div>

                    <div className="mt-2 text-right">
                      {isSelected ? (
                        <span className="text-[10px] font-mono text-emerald-400 inline-flex items-center space-x-1">
                          <Check className="w-3 h-3" /> <span>Selected</span>
                        </span>
                      ) : (
                        <span className="text-[10px] font-mono text-gray-500 hover:text-gray-300">
                          + Select
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Reasoning Text Field */}
          <div className="bg-[#0F141D] border border-gray-800 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-gray-300 flex items-center space-x-1.5">
                <FileText className="w-3.5 h-3.5 text-emerald-400" />
                <span>Mitigation Defense & Reasoning (Rubric: 7 pts)</span>
              </label>
              <span className="text-[10px] font-mono text-gray-500">
                {reasoning.length} characters
              </span>
            </div>

            <p className="text-[11px] text-gray-400">
              Briefly describe: <strong>What component was bottlenecked?</strong> <strong>What action did you take?</strong> and <strong>Why will it resolve the issue?</strong>
            </p>

            <textarea
              rows={3}
              required
              placeholder="e.g. Traffic surge overwhelmed compute instances and flooded origin with static requests; enabled Auto Scaling, ALB, and CloudFront CDN to absorb queries and cache media at the edge."
              value={reasoning}
              onChange={(e) => setReasoning(e.target.value)}
              className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-md text-xs text-white placeholder-gray-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition"
            />
          </div>

          {/* Submit Action */}
          <div className="pt-2">
            <button
              onClick={() => {
                setError(null);
                setShowConfirmModal(true);
              }}
              className="w-full py-3 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-sm uppercase tracking-wider flex items-center justify-center space-x-2 transition shadow-lg shadow-emerald-500/20"
            >
              <Send className="w-4 h-4" />
              <span>Submit Incident Mitigation</span>
            </button>
          </div>
        </div>
      </main>

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-[#0F141D] border border-gray-800 rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-lg font-bold text-white flex items-center space-x-2">
              <Send className="w-5 h-5 text-emerald-400" />
              <span>Lock Mission 2 Submission</span>
            </h3>

            <p className="text-xs text-gray-300 leading-relaxed">
              Are you ready to submit your emergency response? Once locked, your mitigation plan will be evaluated deterministically against the incident evidence.
            </p>

            <div className="p-3 bg-gray-900 rounded-lg text-xs font-mono space-y-1">
              <div className="flex justify-between">
                <span className="text-gray-400">Selected Actions:</span>
                <span className="text-white font-bold">{selectedActions.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Cloud Tokens Spent:</span>
                <span className="text-amber-400 font-bold">{tokensSpent} / 10</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Reasoning Length:</span>
                <span className={`font-bold ${reasoning.trim().length >= 15 ? "text-emerald-400" : "text-rose-400"}`}>
                  {reasoning.trim().length} chars {reasoning.trim().length < 15 && "(min 15 required)"}
                </span>
              </div>
            </div>

            {error && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-lg text-rose-400 text-xs flex items-center space-x-2">
                <ShieldAlert className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {reasoning.trim().length < 15 && !error && (
              <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 rounded-lg text-amber-400 text-xs">
                ⚠️ Please enter at least 15 characters of mitigation reasoning before locking your response.
              </div>
            )}

            <div className="flex items-center space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="w-1/2 py-2 rounded-md bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs font-semibold transition"
              >
                Modify Response
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting}
                className="w-1/2 py-2 rounded-md bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold transition disabled:opacity-50"
              >
                {submitting ? "Submitting..." : "Confirm & Lock"}
              </button>
            </div>
          </div>
        </div>
      )}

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

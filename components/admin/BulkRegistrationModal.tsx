"use client";

import React, { useState } from "react";
import { UserPlus, Sparkles, CheckCircle2, Download, Copy, X } from "lucide-react";

interface BulkRegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  authFetch: (url: string, init?: RequestInit) => Promise<Response>;
  setActionMessage: (msg: string | null) => void;
}

export function BulkRegistrationModal({
  isOpen,
  onClose,
  onSuccess,
  authFetch,
  setActionMessage,
}: BulkRegistrationModalProps) {
  const [bulkMode, setBulkMode] = useState<"paste" | "quick">("paste");
  const [bulkText, setBulkText] = useState("");
  const [quickCount, setQuickCount] = useState(15);
  const [quickPrefix, setQuickPrefix] = useState("Team");
  const [bulkResult, setBulkResult] = useState<any[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  if (!isOpen) return null;

  const parseBulkText = (text: string) => {
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    const parsed = [];
    for (const line of lines) {
      const parts = line.includes("\t") ? line.split("\t") : line.split(",");
      const cleanParts = parts.map((p) => p.trim()).filter(Boolean);
      if (cleanParts.length === 0) continue;

      const teamName = cleanParts[0];
      const phone =
        cleanParts.length > 1 && cleanParts[1].match(/^\+?[0-9\s-]+$/)
          ? cleanParts[1]
          : "+91 0000000000";

      const participants = [];
      const memberStartIndex = phone === cleanParts[1] ? 2 : 1;
      for (let i = memberStartIndex; i < cleanParts.length; i += 2) {
        const name = cleanParts[i];
        const sapId = cleanParts[i + 1] || "TBD";
        if (name) {
          participants.push({
            name,
            sapId,
            year: "3",
            batch: "A",
            isContact: participants.length === 0,
          });
        }
      }

      parsed.push({
        name: teamName,
        contactPhone: phone,
        participants:
          participants.length > 0
            ? participants
            : [{ name: "Team Captain", sapId: "TBD", year: "3", batch: "A", isContact: true }],
      });
    }
    return parsed;
  };

  const handleBulkSubmit = async () => {
    const parsed = parseBulkText(bulkText);
    if (parsed.length === 0) {
      alert("Please paste at least one team name or CSV line.");
      return;
    }

    setLoading(true);
    try {
      const res = await authFetch("/api/admin/teams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "bulk_create", teams: parsed }),
      });
      const data = await res.json();
      if (res.ok) {
        setBulkResult(data.teams);
        setActionMessage(data.message || `Successfully registered ${data.teams?.length} teams.`);
        onSuccess();
      } else {
        alert(data.error || "Bulk registration failed");
      }
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickGenerate = async () => {
    setLoading(true);
    try {
      const res = await authFetch("/api/admin/teams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "quick_generate", count: quickCount, prefix: quickPrefix }),
      });
      const data = await res.json();
      if (res.ok) {
        setBulkResult(data.teams);
        setActionMessage(data.message || `Generated ${data.teams?.length} teams.`);
        onSuccess();
      } else {
        alert(data.error || "Generation failed");
      }
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const downloadCodesCsv = (teamsList: any[]) => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    let csv = "Team Name,Team Code,Contact Phone,Join URL\n";
    for (const t of teamsList) {
      csv += `"${t.name}","${t.code}","${t.contactPhone || ""}","${origin}/join?code=${t.code}"\n`;
    }
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cloud-crisis-team-codes-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyCodesList = (teamsList: any[]) => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const text = teamsList
      .map((t) => `${t.name}: Code [ ${t.code} ] -> ${origin}/join?code=${t.code}`)
      .join("\n");
    navigator.clipboard.writeText(text);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-[#0F141D] border border-gray-800 rounded-2xl max-w-2xl w-full p-6 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-gray-800 pb-3">
          <div className="flex items-center space-x-2">
            <UserPlus className="w-5 h-5 text-emerald-400" />
            <h3 className="text-base font-bold text-white">Bulk Register Teams</h3>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-gray-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!bulkResult ? (
          <>
            <div className="flex border-b border-gray-800">
              <button
                onClick={() => setBulkMode("paste")}
                className={`pb-2.5 px-4 text-xs font-mono font-bold border-b-2 transition ${
                  bulkMode === "paste"
                    ? "border-emerald-400 text-emerald-400"
                    : "border-transparent text-gray-500 hover:text-gray-300"
                }`}
              >
                Paste CSV / Sheet Rows
              </button>
              <button
                onClick={() => setBulkMode("quick")}
                className={`pb-2.5 px-4 text-xs font-mono font-bold border-b-2 transition ${
                  bulkMode === "quick"
                    ? "border-emerald-400 text-emerald-400"
                    : "border-transparent text-gray-500 hover:text-gray-300"
                }`}
              >
                Quick Pre-Generate (N Teams)
              </button>
            </div>

            {bulkMode === "paste" ? (
              <div className="space-y-3">
                <div className="text-xs text-gray-400 leading-relaxed">
                  Copy rows from Google Sheets, Excel, or CSV and paste below.
                  <div className="text-[11px] text-gray-500 mt-1 font-mono bg-gray-950 p-2 rounded border border-gray-800">
                    Format: <strong className="text-gray-300">Team Name, Contact Phone, Member 1, SAP 1, Member 2, SAP 2</strong>
                    <br />
                    Or simply paste <strong className="text-gray-300">one Team Name per line</strong>.
                  </div>
                </div>

                <textarea
                  rows={8}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder={`Cloud Ninjas, +91 9876543210, Alice, SAP501, Bob, SAP502\nDevOps Dynamos, +91 9876543211, Charlie, SAP503, Dana, SAP504\nByte Busters\nServerless Squad`}
                  className="w-full p-3 bg-gray-950 border border-gray-800 rounded-xl text-xs font-mono text-white focus:outline-none focus:border-emerald-500 placeholder-gray-600"
                />

                {bulkText.trim() && (
                  <div className="text-xs font-mono text-emerald-400">
                    Detected ~{parseBulkText(bulkText).length} teams ready to import.
                  </div>
                )}

                <div className="flex justify-end space-x-3 pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleBulkSubmit}
                    disabled={loading || !bulkText.trim()}
                    className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold font-mono transition flex items-center space-x-1.5 shadow-lg shadow-emerald-500/20 disabled:opacity-50"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Register {parseBulkText(bulkText).length || ""} Teams</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-xs text-gray-400">
                  Pre-generate numbered teams before participants arrive. Each table can pick up their pre-assigned Team Code.
                </p>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono text-gray-400 mb-1">
                      Number of Teams to Create
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={quickCount}
                      onChange={(e) => setQuickCount(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-gray-950 border border-gray-800 rounded-xl text-sm font-mono text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-mono text-gray-400 mb-1">
                      Team Name Prefix
                    </label>
                    <input
                      type="text"
                      value={quickPrefix}
                      onChange={(e) => setQuickPrefix(e.target.value)}
                      placeholder="e.g. Team, Table, Pod"
                      className="w-full px-3 py-2 bg-gray-950 border border-gray-800 rounded-xl text-sm font-mono text-white"
                    />
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-500/20 text-xs font-mono text-emerald-400">
                  Will create: {quickPrefix} 01, {quickPrefix} 02 ... up to {quickPrefix}{" "}
                  {quickCount.toString().padStart(2, "0")}
                </div>

                <div className="flex justify-end space-x-3 pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleQuickGenerate}
                    disabled={loading}
                    className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold font-mono transition flex items-center space-x-1.5 shadow-lg shadow-emerald-500/20"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Generate {quickCount} Teams</span>
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 text-xs flex items-center justify-between font-mono">
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                <span className="font-bold">
                  Successfully generated {bulkResult.length} teams with active codes!
                </span>
              </div>
            </div>

            <div className="border border-gray-800 rounded-xl overflow-hidden max-h-60 overflow-y-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-gray-900 text-gray-400 sticky top-0">
                  <tr>
                    <th className="py-2 px-3">Team Name</th>
                    <th className="py-2 px-3">Team Code</th>
                    <th className="py-2 px-3">Join Link</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800/60 bg-gray-950">
                  {bulkResult.map((t) => (
                    <tr key={t.id || t.code}>
                      <td className="py-2 px-3 text-white font-bold">{t.name}</td>
                      <td className="py-2 px-3 text-emerald-400 font-bold">{t.code}</td>
                      <td className="py-2 px-3 text-gray-400 truncate max-w-xs">
                        /join?code={t.code}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between pt-2">
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => downloadCodesCsv(bulkResult)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-mono flex items-center space-x-1.5 transition"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Codes (CSV)</span>
                </button>
                <button
                  onClick={() => copyCodesList(bulkResult)}
                  className="px-3.5 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-700 text-xs font-mono flex items-center space-x-1.5 transition"
                >
                  <Copy className="w-4 h-4" />
                  <span>{copySuccess ? "Copied!" : "Copy Code List"}</span>
                </button>
              </div>

              <button
                onClick={onClose}
                className="px-5 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-white text-xs font-bold"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

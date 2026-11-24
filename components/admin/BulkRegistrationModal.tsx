"use client";

import React, { useState, useRef } from "react";
import {
  UserPlus,
  Sparkles,
  CheckCircle2,
  Download,
  Copy,
  X,
  FileSpreadsheet,
  Upload,
  FileText,
  AlertCircle,
  Users,
} from "lucide-react";

interface Participant {
  name: string;
  sapId: string;
  year: string;
  batch: string;
  isContact?: boolean;
}

interface ParsedTeam {
  name: string;
  contactPhone: string;
  participants: Participant[];
}

interface BulkRegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  authFetch: (url: string, init?: RequestInit) => Promise<Response>;
  setActionMessage: (msg: string | null) => void;
}

const SAMPLE_CSV = `Team Name,Contact Phone,Member 1 Name,Member 1 SAP,Member 1 Year,Member 1 Batch,Member 2 Name,Member 2 SAP,Member 2 Year,Member 2 Batch,Member 3 Name,Member 3 SAP,Member 3 Year,Member 3 Batch,Member 4 Name,Member 4 SAP,Member 4 Year,Member 4 Batch
Cloud Ninjas,+91 9876543210,Aarav Sharma,SAP5001,3,A,Diya Patel,SAP5002,3,A,Rohan Verma,SAP5003,3,B,Sneha Rao,SAP5004,3,B
DevOps Dynamos,+91 9876543211,Ishaan Gupta,SAP5005,2,A,Ananya Singh,SAP5006,2,A,,,,,,,,,,,
Serverless Squad,+91 9876543212,Kabir Mehta,SAP5007,3,C,Pooja Nair,SAP5008,3,C,Vikram Joshi,SAP5009,3,C,,,,,
Byte Bandits,+91 9876543213,Aditya Malhotra,SAP5010,4,A,Neha Kulkarni,SAP5011,4,A,,,,,,,,,,,`;

export function BulkRegistrationModal({
  isOpen,
  onClose,
  onSuccess,
  authFetch,
  setActionMessage,
}: BulkRegistrationModalProps) {
  const [activeTab, setActiveTab] = useState<"file" | "paste" | "quick">("file");
  const [parsedTeams, setParsedTeams] = useState<ParsedTeam[]>([]);
  const [fileName, setFileName] = useState<string | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);

  // Text paste state
  const [pasteText, setPasteText] = useState("");

  // Quick pre-generate state
  const [quickCount, setQuickCount] = useState(15);
  const [quickPrefix, setQuickPrefix] = useState("Team");

  // Results state
  const [bulkResult, setBulkResult] = useState<any[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  // CSV Line Parser supporting quoted fields and tabs
  const parseCsvLine = (line: string): string[] => {
    const result: string[] = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if ((c === "," || c === "\t") && !inQuotes) {
        result.push(cur.trim());
        cur = "";
      } else {
        cur += c;
      }
    }
    result.push(cur.trim());
    return result;
  };

  // Parses raw CSV or spreadsheet text into structured teams
  const parseRawCsv = (text: string): ParsedTeam[] => {
    const rawLines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (rawLines.length === 0) return [];

    const lines = rawLines.map(parseCsvLine);
    if (lines.length === 0) return [];

    let startIndex = 0;
    const firstCol = (lines[0][0] || "").toLowerCase();
    // Check if first line is a header row
    if (firstCol.includes("team") || firstCol.includes("name") || firstCol.includes("roster")) {
      startIndex = 1;
    }

    const teamMap = new Map<string, ParsedTeam>();

    for (let i = startIndex; i < lines.length; i++) {
      const cols = lines[i];
      if (!cols[0]) continue; // Skip empty row

      const firstVal = cols[0].trim();
      const secondCol = (cols[1] || "").trim();
      const isSecondColPhone = secondCol.match(/^[+\d\s-()]+$/) && secondCol.replace(/\D/g, "").length >= 7;
      const teamName = firstVal;
      const contactPhone = isSecondColPhone ? secondCol : "+91 0000000000";

      const participants: Participant[] = [];
      const dataCols = isSecondColPhone ? cols.slice(2) : cols.slice(1);

      // Detect column stride: if stride is 4 (Name, SAP, Year, Batch) vs 2 (Name, SAP) vs 1 (Name)
      // Check if dataCols has multiples of 4
      const has4ColFormat = dataCols.length >= 4 && (dataCols[2]?.length <= 2 || dataCols[3]?.length <= 3);

      if (has4ColFormat) {
        for (let c = 0; c < dataCols.length; c += 4) {
          const name = dataCols[c]?.trim();
          if (!name) continue;
          participants.push({
            name,
            sapId: dataCols[c + 1]?.trim() || "TBD",
            year: dataCols[c + 2]?.trim() || "3",
            batch: dataCols[c + 3]?.trim() || "A",
            isContact: participants.length === 0,
          });
        }
      } else {
        // Assume 2-column format (Name, SAP) or 1-column (Name)
        for (let c = 0; c < dataCols.length; c += 2) {
          const name = dataCols[c]?.trim();
          if (!name) continue;
          participants.push({
            name,
            sapId: dataCols[c + 1]?.trim() || "TBD",
            year: "3",
            batch: "A",
            isContact: participants.length === 0,
          });
        }
      }

      // If no member data was found in dataCols, use the first/second column as the member
      const finalParticipants =
        participants.length > 0
          ? participants
          : [{ name: isSecondColPhone ? teamName : (cols[1]?.trim() || teamName), sapId: "TBD", year: "3", batch: "A", isContact: true }];

      const teamKey = teamName.toLowerCase();
      if (teamMap.has(teamKey)) {
        // Multiple rows with the same team name (e.g. 1 member per row from Google Form)
        const existing = teamMap.get(teamKey)!;
        for (const p of finalParticipants) {
          if (
            existing.participants.length < 4 &&
            !existing.participants.some((ep) => ep.name.toLowerCase() === p.name.toLowerCase())
          ) {
            existing.participants.push({ ...p, isContact: false });
          }
        }
        if (existing.contactPhone === "+91 0000000000" && contactPhone !== "+91 0000000000") {
          existing.contactPhone = contactPhone;
        }
      } else {
        teamMap.set(teamKey, {
          name: teamName,
          contactPhone,
          participants: finalParticipants,
        });
      }
    }

    return Array.from(teamMap.values());
  };

  // Handle file selection
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setParseError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const teams = parseRawCsv(text);
        if (teams.length === 0) {
          setParseError("Could not find any valid team entries in the selected file.");
          setParsedTeams([]);
        } else {
          setParsedTeams(teams);
        }
      } catch (err: any) {
        setParseError("Failed to parse file: " + err.message);
        setParsedTeams([]);
      }
    };
    reader.readAsText(file);
  };

  // Download official CSV template
  const downloadSampleTemplate = () => {
    const blob = new Blob([SAMPLE_CSV], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "cloud_crisis_teams_template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  // Submit parsed teams (from File or Paste)
  const handleRegisterParsedTeams = async (teamsToRegister: ParsedTeam[]) => {
    if (teamsToRegister.length === 0) {
      alert("No valid teams found to register.");
      return;
    }

    setLoading(true);
    try {
      const res = await authFetch("/api/admin/teams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "bulk_create", teams: teamsToRegister }),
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

  // Quick generate handler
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

  // Download export CSV of generated codes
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

  // Copy code list to clipboard
  const copyCodesList = (teamsList: any[]) => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const text = teamsList
      .map((t) => `${t.name}: Code [ ${t.code} ] -> ${origin}/join?code=${t.code}`)
      .join("\n");
    navigator.clipboard.writeText(text);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  const pastedTeamsPreview = activeTab === "paste" ? parseRawCsv(pasteText) : [];

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-[#0F141D] border border-gray-800 rounded-2xl max-w-3xl w-full p-6 space-y-5 shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-gray-800 pb-3">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <UserPlus className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Bulk Team Registration</h3>
              <p className="text-xs text-gray-400">Import CSV file or paste attendee sheet</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white p-1.5 rounded-lg hover:bg-gray-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!bulkResult ? (
          <>
            {/* Tabs */}
            <div className="flex items-center justify-between border-b border-gray-800">
              <div className="flex space-x-1">
                <button
                  onClick={() => setActiveTab("file")}
                  className={`pb-2.5 px-4 text-xs font-mono font-bold border-b-2 flex items-center space-x-1.5 transition ${
                    activeTab === "file"
                      ? "border-emerald-400 text-emerald-400"
                      : "border-transparent text-gray-500 hover:text-gray-300"
                  }`}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Upload Excel / CSV File</span>
                </button>
                <button
                  onClick={() => setActiveTab("paste")}
                  className={`pb-2.5 px-4 text-xs font-mono font-bold border-b-2 flex items-center space-x-1.5 transition ${
                    activeTab === "paste"
                      ? "border-emerald-400 text-emerald-400"
                      : "border-transparent text-gray-500 hover:text-gray-300"
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Paste Sheet Rows</span>
                </button>
                <button
                  onClick={() => setActiveTab("quick")}
                  className={`pb-2.5 px-4 text-xs font-mono font-bold border-b-2 flex items-center space-x-1.5 transition ${
                    activeTab === "quick"
                      ? "border-emerald-400 text-emerald-400"
                      : "border-transparent text-gray-500 hover:text-gray-300"
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Quick Pre-Generate</span>
                </button>
              </div>

              {/* Template Download Button */}
              <button
                type="button"
                onClick={downloadSampleTemplate}
                className="text-[11px] font-mono text-emerald-400 hover:text-emerald-300 flex items-center space-x-1 pb-2 transition"
                title="Download sample CSV format with columns"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Sample CSV Template</span>
              </button>
            </div>

            {/* TAB 1: CSV FILE UPLOAD */}
            {activeTab === "file" && (
              <div className="space-y-4">
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-gray-700 hover:border-emerald-500/60 rounded-2xl p-8 text-center cursor-pointer transition bg-gray-950/60 hover:bg-emerald-950/10 group"
                >
                  <Upload className="w-10 h-10 text-gray-500 group-hover:text-emerald-400 mx-auto mb-3 transition" />
                  <div className="text-sm font-bold text-white">
                    {fileName ? (
                      <span className="text-emerald-400 font-mono">{fileName}</span>
                    ) : (
                      "Click to choose or drag & drop CSV file"
                    )}
                  </div>
                  <p className="text-xs text-gray-400 mt-1">
                    Accepts <code className="text-gray-300">.csv</code> files exported from Excel or Google Sheets
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </div>

                {parseError && (
                  <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-400 text-xs flex items-center space-x-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{parseError}</span>
                  </div>
                )}

                {/* Parsed Teams Preview Table */}
                {parsedTeams.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono text-gray-300">
                      <span className="text-emerald-400 font-bold">
                        ✓ {parsedTeams.length} Teams Ready for Registration
                      </span>
                      <span>
                        {parsedTeams.reduce((sum, t) => sum + t.participants.length, 0)} Total Participants
                      </span>
                    </div>

                    <div className="border border-gray-800 rounded-xl overflow-hidden max-h-56 overflow-y-auto">
                      <table className="w-full text-left text-xs font-mono">
                        <thead className="bg-gray-900 text-gray-400 sticky top-0">
                          <tr>
                            <th className="py-2 px-3">#</th>
                            <th className="py-2 px-3">Team Name</th>
                            <th className="py-2 px-3">Contact Phone</th>
                            <th className="py-2 px-3">Participants</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-800/60 bg-gray-950">
                          {parsedTeams.map((t, idx) => (
                            <tr key={idx} className="hover:bg-gray-900/40">
                              <td className="py-2 px-3 text-gray-500">{idx + 1}</td>
                              <td className="py-2 px-3 text-white font-bold">{t.name}</td>
                              <td className="py-2 px-3 text-gray-400">{t.contactPhone}</td>
                              <td className="py-2 px-3 text-emerald-400/90 font-sans truncate max-w-xs">
                                {t.participants.map((p) => `${p.name} (${p.sapId})`).join(", ")}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Bottom Actions */}
                <div className="flex justify-between items-center pt-2">
                  <div className="text-[11px] text-gray-500 font-mono">
                    Column order: Team Name, Phone, Member 1, SAP, Year, Batch, Member 2...
                  </div>

                  <div className="flex space-x-3">
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-4 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRegisterParsedTeams(parsedTeams)}
                      disabled={loading || parsedTeams.length === 0}
                      className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold font-mono transition flex items-center space-x-1.5 shadow-lg shadow-emerald-500/20 disabled:opacity-50"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>Register {parsedTeams.length} Teams</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: PASTE TEXT */}
            {activeTab === "paste" && (
              <div className="space-y-3">
                <div className="text-xs text-gray-400 leading-relaxed">
                  Copy rows directly from your Google Sheet or Excel and paste below:
                </div>

                <textarea
                  rows={8}
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  placeholder={`Cloud Ninjas, +91 9876543210, Aarav Sharma, SAP5001, 3, A, Diya Patel, SAP5002, 3, A\nDevOps Dynamos, +91 9876543211, Ishaan Gupta, SAP5005, 2, B, Ananya Singh, SAP5006, 2, B\nServerless Squad\nByte Bandits`}
                  className="w-full p-3 bg-gray-950 border border-gray-800 rounded-xl text-xs font-mono text-white focus:outline-none focus:border-emerald-500 placeholder-gray-600"
                />

                {pastedTeamsPreview.length > 0 && (
                  <div className="text-xs font-mono text-emerald-400">
                    Detected {pastedTeamsPreview.length} teams ready to register.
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
                    onClick={() => handleRegisterParsedTeams(pastedTeamsPreview)}
                    disabled={loading || pastedTeamsPreview.length === 0}
                    className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold font-mono transition flex items-center space-x-1.5 shadow-lg shadow-emerald-500/20 disabled:opacity-50"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Register {pastedTeamsPreview.length} Teams</span>
                  </button>
                </div>
              </div>
            )}

            {/* TAB 3: QUICK PRE-GENERATE */}
            {activeTab === "quick" && (
              <div className="space-y-4">
                <p className="text-xs text-gray-400">
                  Quickly provision numbered team accounts before the event starts. Each table gets a pre-assigned Team Code.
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
          /* Success & Export Results View */
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 text-xs flex items-center justify-between font-mono">
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <span className="font-bold">
                  Successfully registered {bulkResult.length} teams with active Team Codes!
                </span>
              </div>
            </div>

            <div className="border border-gray-800 rounded-xl overflow-hidden max-h-60 overflow-y-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-gray-900 text-gray-400 sticky top-0">
                  <tr>
                    <th className="py-2 px-3">Team Name</th>
                    <th className="py-2 px-3">Team Code</th>
                    <th className="py-2 px-3">Direct Join Link</th>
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

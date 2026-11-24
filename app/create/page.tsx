"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Users, Plus, Trash2, ArrowLeft, ArrowRight, ShieldAlert } from "lucide-react";
import { Header } from "@/components/shared/Header";

interface Member {
  name: string;
  sapId: string;
  year: string;
  batch: string;
}

export default function CreateTeamPage() {
  const router = useRouter();
  const [teamName, setTeamName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [members, setMembers] = useState<Member[]>([
    { name: "", sapId: "", year: "3", batch: "A" },
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addMember = () => {
    if (members.length >= 5) return;
    setMembers([...members, { name: "", sapId: "", year: "3", batch: "A" }]);
  };

  const removeMember = (index: number) => {
    if (members.length <= 1) return;
    setMembers(members.filter((_, i) => i !== index));
  };

  const updateMember = (index: number, field: keyof Member, value: string) => {
    const updated = [...members];
    updated[index][field] = value;
    setMembers(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!teamName.trim()) {
      setError("Please enter a team name.");
      return;
    }
    if (!contactPhone.trim() || contactPhone.trim().length < 8) {
      setError("Please enter a valid primary contact phone number.");
      return;
    }

    for (let i = 0; i < members.length; i++) {
      if (!members[i].name.trim() || !members[i].sapId.trim()) {
        setError(`Please fill in Name and SAP ID for Member #${i + 1}`);
        return;
      }
    }

    setLoading(true);
    try {
      const res = await fetch("/api/team/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: teamName,
          contactPhone,
          participants: members.map((m, idx) => ({
            ...m,
            isContact: idx === 0,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to create team");
      }

      if (data.sessionToken && typeof window !== "undefined") {
        localStorage.setItem("cc_team_token", data.sessionToken);
      }

      // Successfully created team, navigate to lobby
      router.push("/lobby");
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0F17]">
      <Header />

      <main className="flex-1 flex justify-center items-center px-4 py-8 max-w-3xl mx-auto w-full">
        <div className="w-full bg-[#0F141D] border border-gray-800 rounded-xl p-6 sm:p-8 shadow-xl">
          <Link
            href="/"
            className="inline-flex items-center text-xs font-mono text-gray-400 hover:text-gray-200 mb-6 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back to start
          </Link>

          <div className="flex items-center space-x-3 mb-6">
            <div className="w-10 h-10 rounded bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Create New Team</h1>
              <p className="text-xs text-gray-400">Register your team (1-5 members) on this laptop.</p>
            </div>
          </div>

          {error && (
            <div className="p-3 mb-6 rounded bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center space-x-2">
              <ShieldAlert className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Team Identity */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">
                  Team Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Lambda Legends"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-md text-sm text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">
                  Primary Contact Phone *
                </label>
                <input
                  type="tel"
                  required
                  placeholder="+91 9876543210"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-md text-sm text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition"
                />
                <span className="text-[10px] text-gray-500">Used only by event organizers if needed.</span>
              </div>
            </div>

            {/* Member List */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Team Roster ({members.length}/5)
                </span>
                {members.length < 5 && (
                  <button
                    type="button"
                    onClick={addMember}
                    className="inline-flex items-center text-xs font-medium text-emerald-400 hover:text-emerald-300 transition"
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" /> Add Member
                  </button>
                )}
              </div>

              {members.map((member, index) => (
                <div
                  key={index}
                  className="p-3 bg-gray-900/60 border border-gray-800 rounded-lg space-y-3 relative"
                >
                  <div className="flex items-center justify-between text-xs text-gray-400 pb-1 border-b border-gray-800">
                    <span className="font-mono">
                      Member #{index + 1} {index === 0 && <span className="text-emerald-400 font-semibold">(Lead)</span>}
                    </span>
                    {members.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeMember(index)}
                        className="text-gray-500 hover:text-rose-400 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <div className="sm:col-span-2">
                      <input
                        type="text"
                        required
                        placeholder="Full Name"
                        value={member.name}
                        onChange={(e) => updateMember(index, "name", e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-gray-900 border border-gray-700 rounded text-xs text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <input
                        type="text"
                        required
                        placeholder="SAP ID"
                        value={member.sapId}
                        onChange={(e) => updateMember(index, "sapId", e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-gray-900 border border-gray-700 rounded text-xs text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div className="flex space-x-1">
                      <input
                        type="text"
                        placeholder="Year"
                        value={member.year}
                        onChange={(e) => updateMember(index, "year", e.target.value)}
                        className="w-1/2 px-2 py-1.5 bg-gray-900 border border-gray-700 rounded text-xs text-white focus:outline-none focus:border-emerald-500"
                      />
                      <input
                        type="text"
                        placeholder="Batch"
                        value={member.batch}
                        onChange={(e) => updateMember(index, "batch", e.target.value)}
                        className="w-1/2 px-2 py-1.5 bg-gray-900 border border-gray-700 rounded text-xs text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-4">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-md bg-emerald-500 hover:bg-emerald-400 text-black font-semibold text-sm flex items-center justify-center space-x-2 transition disabled:opacity-50"
              >
                <span>{loading ? "Creating Team..." : "Confirm & Enter Lobby"}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}

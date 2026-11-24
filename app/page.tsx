import React from "react";
import Link from "next/link";
import { ArrowRight, Users, LogIn, Monitor, ShieldCheck, Activity } from "lucide-react";

export default function LandingPage() {
  return (
    <main className="flex-1 flex flex-col justify-center items-center px-4 py-12 max-w-5xl mx-auto w-full">
      {/* Event Header Badge */}
      <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-mono mb-6">
        <Activity className="w-3.5 h-3.5" />
        <span>AWS STUDENT BUILDER GROUP • LAUNCH DAY</span>
      </div>

      {/* Hero Title */}
      <div className="text-center space-y-4 max-w-3xl">
        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight uppercase">
          Cloud <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400">Crisis</span>
        </h1>
        <p className="text-sm sm:text-lg font-mono text-gray-400 tracking-wider uppercase">
          BUILD. BREAK. RECOVER.
        </p>
        <p className="text-gray-300 text-sm sm:text-base leading-relaxed pt-2 max-w-2xl mx-auto">
          One hour. Two timed missions. Your team designs the cloud architecture for a campus platform,
          then survives a viral traffic surge with adaptive incident response.
        </p>
      </div>

      {/* Main Team CTA Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 w-full max-w-2xl mt-10">
        <Link
          href="/create"
          className="group relative flex flex-col p-6 rounded-xl bg-gradient-to-b from-[#141A24] to-[#0F141D] border border-gray-800 hover:border-emerald-500/50 hover:shadow-lg hover:shadow-emerald-500/10 transition duration-200"
        >
          <div className="w-12 h-12 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-4 group-hover:scale-105 transition">
            <Users className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-white flex items-center justify-between">
            Create Team
            <ArrowRight className="w-5 h-5 text-gray-500 group-hover:text-emerald-400 group-hover:translate-x-1 transition" />
          </h2>
          <p className="text-gray-400 text-xs sm:text-sm mt-2">
            Form a new team (1 to 5 members). Get a unique team code and enter the mission lobby.
          </p>
        </Link>

        <Link
          href="/join"
          className="group relative flex flex-col p-6 rounded-xl bg-gradient-to-b from-[#141A24] to-[#0F141D] border border-gray-800 hover:border-cyan-500/50 hover:shadow-lg hover:shadow-cyan-500/10 transition duration-200"
        >
          <div className="w-12 h-12 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mb-4 group-hover:scale-105 transition">
            <LogIn className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-white flex items-center justify-between">
            Join Team
            <ArrowRight className="w-5 h-5 text-gray-500 group-hover:text-cyan-400 group-hover:translate-x-1 transition" />
          </h2>
          <p className="text-gray-400 text-xs sm:text-sm mt-2">
            Enter your team&apos;s assigned code to connect your laptop to the active team session.
          </p>
        </Link>
      </div>

      {/* Mission Sequence Teaser */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-3xl mt-12">
        <div className="p-4 rounded-lg bg-[#0F141D]/60 border border-gray-800">
          <div className="text-xs font-mono text-emerald-400 font-semibold mb-1">PHASE 1 • 13 MINS</div>
          <h3 className="font-bold text-sm text-gray-100">Mission 1: BUILD</h3>
          <p className="text-xs text-gray-400 mt-1">
            Drag and connect core AWS service cards (Compute, Storage, Database, Networking, Monitoring) to satisfy campus requirements.
          </p>
        </div>

        <div className="p-4 rounded-lg bg-[#0F141D]/60 border border-gray-800">
          <div className="text-xs font-mono text-rose-400 font-semibold mb-1">PHASE 2 • 10 MINS</div>
          <h3 className="font-bold text-sm text-gray-100">Mission 2: BREAK</h3>
          <p className="text-xs text-gray-400 mt-1">
            Viral traffic hits. Receive tailored system telemetry based on your architecture. Spend 10 Cloud Tokens to patch weaknesses.
          </p>
        </div>
      </div>

      {/* Facilitator & Operations Links */}
      <div className="flex flex-wrap items-center justify-center gap-6 mt-16 text-xs text-gray-500">
        <Link href="/display" className="hover:text-gray-300 flex items-center space-x-1.5 transition">
          <Monitor className="w-3.5 h-3.5 text-cyan-400" />
          <span>Projector Display Mode</span>
        </Link>
        <span className="text-gray-700">•</span>
        <Link href="/admin" className="hover:text-gray-300 flex items-center space-x-1.5 transition">
          <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
          <span>Host & Admin Console</span>
        </Link>
        <span className="text-gray-700">•</span>
        <Link href="/judge" className="hover:text-gray-300 flex items-center space-x-1.5 transition">
          <Activity className="w-3.5 h-3.5 text-purple-400" />
          <span>Judge Portal</span>
        </Link>
      </div>

      {/* Disclaimer per PRD Section 1 */}
      <p className="text-[11px] text-gray-600 text-center max-w-xl mt-6">
        Cloud Crisis is an AWS Student Builder Group campus challenge. It is not an official AWS GameDay, Jam, certification, or Well-Architected review.
      </p>
    </main>
  );
}

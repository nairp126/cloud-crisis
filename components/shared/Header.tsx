"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Wifi, Volume2, VolumeX, Shield, Clock } from "lucide-react";

interface HeaderProps {
  teamName?: string;
  teamCode?: string;
  currentState?: string;
  remainingSeconds?: number;
}

export function Header({
  teamName,
  teamCode,
  currentState = "LOBBY",
  remainingSeconds = 0,
}: HeaderProps) {
  const [secondsLeft, setSecondsLeft] = useState(remainingSeconds);
  const [soundMuted, setSoundMuted] = useState(false);

  useEffect(() => {
    setSecondsLeft(remainingSeconds);
  }, [remainingSeconds]);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [secondsLeft]);

  const formatTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const getStateBadge = (state: string) => {
    switch (state) {
      case "MISSION_1":
        return <span className="px-2.5 py-1 text-xs font-semibold rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">M1: BUILD</span>;
      case "M1_LOCKED":
        return <span className="px-2.5 py-1 text-xs font-semibold rounded bg-amber-500/20 text-amber-400 border border-amber-500/30">M1: DEPLOYING</span>;
      case "INCIDENT":
        return <span className="px-2.5 py-1 text-xs font-semibold rounded bg-rose-500/20 text-rose-400 border border-rose-500/30 animate-pulse">INCIDENT ALERT</span>;
      case "MISSION_2":
        return <span className="px-2.5 py-1 text-xs font-semibold rounded bg-rose-500/20 text-rose-400 border border-rose-500/30">M2: BREAK</span>;
      case "M2_LOCKED":
        return <span className="px-2.5 py-1 text-xs font-semibold rounded bg-purple-500/20 text-purple-400 border border-purple-500/30">M2: SCORING</span>;
      case "FINALS":
        return <span className="px-2.5 py-1 text-xs font-semibold rounded bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">FINALS</span>;
      case "RESULTS":
        return <span className="px-2.5 py-1 text-xs font-semibold rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">RESULTS</span>;
      case "PAUSED":
        return <span className="px-2.5 py-1 text-xs font-semibold rounded bg-amber-500/20 text-amber-400 border border-amber-500/30 animate-pulse">PAUSED</span>;
      default:
        return <span className="px-2.5 py-1 text-xs font-semibold rounded bg-gray-800 text-gray-300 border border-gray-700">{state}</span>;
    }
  };

  return (
    <header className="h-14 border-b border-gray-800 bg-[#0B0F17]/90 backdrop-blur sticky top-0 z-50 px-4 sm:px-6 flex items-center justify-between">
      {/* Brand Title */}
      <div className="flex items-center space-x-3">
        <Link href="/" className="flex items-center space-x-2">
          <div className="w-7 h-7 rounded bg-gradient-to-tr from-emerald-500 to-cyan-500 flex items-center justify-center font-black text-black text-xs tracking-tighter">
            CC
          </div>
          <span className="font-bold text-sm tracking-wider text-white uppercase hidden sm:inline">
            Cloud Crisis
          </span>
        </Link>
        <span className="text-gray-600 text-sm hidden sm:inline">/</span>
        {getStateBadge(currentState)}
      </div>

      {/* Synchronized Timer */}
      {secondsLeft > 0 && (
        <div className="flex items-center space-x-2 bg-gray-900/80 px-3 py-1 rounded-md border border-gray-800">
          <Clock className="w-3.5 h-3.5 text-emerald-400" />
          <span className="font-mono text-base font-bold tracking-widest text-emerald-400">
            {formatTime(secondsLeft)}
          </span>
        </div>
      )}

      {/* Right status & team indicators */}
      <div className="flex items-center space-x-4">
        {teamName && (
          <div className="hidden md:flex flex-col text-right">
            <span className="text-xs font-semibold text-gray-200">{teamName}</span>
            <span className="text-[10px] font-mono text-emerald-400">{teamCode}</span>
          </div>
        )}

        <div className="flex items-center space-x-2 border-l border-gray-800 pl-3">
          <button
            onClick={() => setSoundMuted(!soundMuted)}
            className="p-1.5 rounded text-gray-400 hover:text-gray-200 hover:bg-gray-800 transition"
            title={soundMuted ? "Unmute" : "Mute"}
          >
            {soundMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <div className="flex items-center space-x-1.5 px-2 py-1 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <Wifi className="w-3.5 h-3.5" />
            <span className="hidden sm:inline text-[11px] font-mono">LIVE</span>
          </div>
        </div>
      </div>
    </header>
  );
}

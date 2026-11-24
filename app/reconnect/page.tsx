"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authFetch, getGameRouteForState } from "@/lib/client/api";

type PageState =
  | "loading"
  | "reconnecting"
  | "error_no_session"
  | "error_network";

export default function ReconnectPage() {
  const router = useRouter();
  const [pageState, setPageState] = useState<PageState>("loading");

  async function attemptReconnect() {
    setPageState("reconnecting");
    try {
      const res = await authFetch("/api/team/state");

      if (res.ok) {
        const data = await res.json();
        const path = getGameRouteForState(
          data?.event?.state ?? "",
          data?.team?.hasSubmittedM1,
          data?.team?.hasSubmittedM2
        );
        router.replace(path);
        return;
      }

      if (res.status === 401) {
        setPageState("error_no_session");
        return;
      }

      // Any other non-ok status treated as network/server error
      setPageState("error_network");
    } catch {
      setPageState("error_network");
    }
  }

  useEffect(() => {
    attemptReconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main
      className="min-h-screen flex flex-col items-center justify-center gap-6 px-4"
      style={{ backgroundColor: "#0a0f1a" }}
    >
      {/* Loading / Reconnecting */}
      {(pageState === "loading" || pageState === "reconnecting") && (
        <div className="flex flex-col items-center gap-4">
          {/* Spinner */}
          <svg
            className="animate-spin"
            style={{ color: "#00d4a0" }}
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            width={48}
            height={48}
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
            />
          </svg>
          <p className="text-lg font-semibold tracking-wide" style={{ color: "#00d4a0" }}>
            {pageState === "loading" ? "Loading…" : "Reconnecting…"}
          </p>
        </div>
      )}

      {/* Error: session not found */}
      {pageState === "error_no_session" && (
        <div className="flex flex-col items-center gap-4 text-center">
          <p className="text-xl font-bold text-white">Session not found.</p>
          <p className="text-sm text-gray-400">
            Your session could not be verified. Please join again.
          </p>
          <a
            href="/join"
            className="mt-2 px-6 py-2 rounded-lg font-semibold text-sm transition-opacity hover:opacity-80"
            style={{ backgroundColor: "#00d4a0", color: "#0a0f1a" }}
          >
            Go to /join
          </a>
        </div>
      )}

      {/* Error: network */}
      {pageState === "error_network" && (
        <div className="flex flex-col items-center gap-4 text-center">
          <p className="text-xl font-bold text-white">Cannot reach server.</p>
          <p className="text-sm text-gray-400">
            Check your connection and try again.
          </p>
          <button
            onClick={attemptReconnect}
            className="mt-2 px-6 py-2 rounded-lg font-semibold text-sm transition-opacity hover:opacity-80"
            style={{ backgroundColor: "#00d4a0", color: "#0a0f1a" }}
          >
            Retry
          </button>
        </div>
      )}
    </main>
  );
}

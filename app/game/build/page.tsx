"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  ReactFlow,
  Controls,
  Background,
  applyNodeChanges,
  applyEdgeChanges,
  addEdge,
  Connection,
  Edge,
  Node,
  NodeChange,
  EdgeChange,
  ConnectionMode,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import { Header } from "@/components/shared/Header";
import { ServiceNode } from "@/components/canvas/ServiceNode";
import { deriveTraits } from "@/lib/scoring/traits";
import { authFetch, getGameRouteForState } from "@/lib/client/api";
import {
  SERVICES_CATALOG,
  PALETTE_SERVICES_LIST,
  ServiceCatalogItem,
} from "@/lib/constants/services-catalog";
import {
  Server,
  Cloud,
  Database,
  Globe,
  HardDrive,
  Cpu,
  Layers,
  Shield,
  Activity,
  Key,
  Save,
  Send,
  Trash2,
  RotateCcw,
  RotateCw,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Info,
  BookOpen,
  Plus,
  X,
  Zap,
  ShieldAlert,
  ArrowRight,
} from "lucide-react";

export default function BuildPage() {
  const router = useRouter();
  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [team, setTeam] = useState<any>(null);
  const [event, setEvent] = useState<any>(null);
  const [autosaveStatus, setAutosaveStatus] = useState<"saved" | "saving" | "offline">("saved");
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Modals for Service Explanation and Mission Briefing
  const [inspectedServiceId, setInspectedServiceId] = useState<string | null>(null);
  const [showBriefingModal, setShowBriefingModal] = useState(false);

  // Undo/Redo history
  const [history, setHistory] = useState<{ nodes: Node[]; edges: Edge[] }[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const isUndoRedoAction = useRef(false);
  const historyIndexRef = useRef(historyIndex);

  useEffect(() => {
    historyIndexRef.current = historyIndex;
  }, [historyIndex]);

  // Push current state to history after node/edge change (unless undo/redo action)
  useEffect(() => {
    if (isUndoRedoAction.current) {
      isUndoRedoAction.current = false;
      return;
    }

    const currentIdx = historyIndexRef.current;
    setHistory((prev) => {
      const sliced = prev.slice(0, currentIdx + 1);
      return [...sliced, { nodes, edges }];
    });
    setHistoryIndex((prev) => prev + 1);
  }, [nodes, edges]);

  const undo = useCallback(() => {
    if (historyIndex > 0) {
      const targetIndex = historyIndex - 1;
      const target = history[targetIndex];
      if (target) {
        if (target.nodes !== nodes || target.edges !== edges) {
          isUndoRedoAction.current = true;
        }
        setNodes(target.nodes);
        setEdges(target.edges);
        setHistoryIndex(targetIndex);
      }
    }
  }, [history, historyIndex, nodes, edges]);

  const redo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const targetIndex = historyIndex + 1;
      const target = history[targetIndex];
      if (target) {
        if (target.nodes !== nodes || target.edges !== edges) {
          isUndoRedoAction.current = true;
        }
        setNodes(target.nodes);
        setEdges(target.edges);
        setHistoryIndex(targetIndex);
      }
    }
  }, [history, historyIndex, nodes, edges]);

  // Keyboard shortcuts: Ctrl+Z for undo, Ctrl+Y or Ctrl+Shift+Z for redo
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z") {
        e.preventDefault();
        undo();
      } else if (
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "z")
      ) {
        e.preventDefault();
        redo();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [undo, redo]);

  // Hints state
  const [hintsUsed, setHintsUsed] = useState<string[]>([]);
  const [unlockedHints, setUnlockedHints] = useState<any[]>([]);

  const nodeTypes = useMemo(() => ({ serviceNode: ServiceNode }), []);

  // Poll team & event state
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

        // Redirect if submitted or state changed
        if (data.team.hasSubmittedM1 || (data.event.state !== "MISSION_1" && data.event.state !== "PAUSED")) {
          const target = getGameRouteForState(
            data.event.state,
            data.team.hasSubmittedM1,
            data.team.hasSubmittedM2
          );
          if (target !== "/game/build") {
            router.push(target);
            return;
          }
        }

        // Restore saved draft
        if (data.team.m1Draft && nodes.length === 0) {
          if (data.team.m1Draft.nodes?.length > 0) {
            setNodes(data.team.m1Draft.nodes);
            setEdges(data.team.m1Draft.edges || []);
          }
        }

        if (data.team.m1Hints) {
          setHintsUsed(data.team.m1Hints.map((h: any) => h.key));
        }
      } catch (err) {
        console.error("State sync error:", err);
      }
    };

    fetchState();
    const interval = setInterval(fetchState, 3000);
    return () => clearInterval(interval);
  }, [router, nodes.length]);

  // Debounced Autosave
  useEffect(() => {
    if (nodes.length === 0) return;

    setAutosaveStatus("saving");
    const timeout = setTimeout(async () => {
      try {
        await authFetch("/api/mission/m1/draft", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            graph: { nodes, edges },
          }),
        });
        setAutosaveStatus("saved");
      } catch (e) {
        setAutosaveStatus("offline");
      }
    }, 1500);

    return () => clearTimeout(timeout);
  }, [nodes, edges]);

  // React Flow Handlers
  const onNodesChange = useCallback(
    (changes: NodeChange[]) => setNodes((nds) => applyNodeChanges(changes, nds)),
    []
  );

  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) => setEdges((eds) => applyEdgeChanges(changes, eds)),
    []
  );

  const onConnect = useCallback(
    (connection: Connection) => setEdges((eds) => addEdge({ ...connection, animated: true }, eds)),
    []
  );

  // Single Node Deletion Callback (wired to node delete button)
  const deleteNode = useCallback((nodeId: string) => {
    setNodes((nds) => nds.filter((n) => n.id !== nodeId));
    setEdges((eds) => eds.filter((e) => e.source !== nodeId && e.target !== nodeId));
  }, []);

  // Keyboard / Selection Delete Callback
  const onNodesDelete = useCallback((deleted: Node[]) => {
    const deletedIds = new Set(deleted.map((d) => d.id));
    setEdges((eds) => eds.filter((e) => !deletedIds.has(e.source) && !deletedIds.has(e.target)));
  }, []);

  // Pass delete and info handlers down through node data
  const preparedNodes = useMemo(() => {
    return nodes.map((node) => ({
      ...node,
      data: {
        ...node.data,
        onDelete: deleteNode,
        onShowInfo: (sId: string) => setInspectedServiceId(sId),
      },
    }));
  }, [nodes, deleteNode]);

  const addServiceNode = (serviceId: string) => {
    const srv = SERVICES_CATALOG[serviceId];
    if (!srv) return;

    const newNode: Node = {
      id: `${srv.id}-${Date.now()}`,
      type: "serviceNode",
      position: {
        x: 240 + Math.random() * 80,
        y: 130 + Math.random() * 80,
      },
      data: {
        serviceId: srv.id,
        label: srv.shortName,
        category: srv.category,
      },
    };
    setNodes((nds) => [...nds, newNode]);
  };

  const clearCanvas = () => {
    if (window.confirm("Are you sure you want to reset your architecture canvas?")) {
      setNodes([]);
      setEdges([]);
    }
  };

  // Trait analysis for requirement checklist
  const currentTraits = useMemo(() => {
    return deriveTraits({ nodes, edges } as any);
  }, [nodes, edges]);

  // Submit M1
  const handleFinalSubmit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await authFetch("/api/mission/m1/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          graph: { nodes, edges },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Submission failed");
      }

      router.push("/game/locked");
    } catch (err: any) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  // Request Hint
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

  const inspectedService: ServiceCatalogItem | null = inspectedServiceId
    ? SERVICES_CATALOG[inspectedServiceId] || null
    : null;

  return (
    <div className="h-[100dvh] flex flex-col bg-[#0B0F17] overflow-hidden">
      <Header
        teamName={team?.name}
        teamCode={team?.code}
        currentState={event?.state || "MISSION_1"}
        remainingSeconds={event?.remainingSeconds || 0}
      />

      {/* Phones: canvas, palette and goals stack and scroll. md and up: three columns. */}
      <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-y-auto md:overflow-hidden pb-16 md:pb-0">
        {/* Left Service Palette (~22%) */}
        <aside className="order-2 md:order-none w-full md:w-64 h-72 md:h-auto bg-[#0F141D] border-t md:border-t-0 md:border-r border-gray-800 flex flex-col z-10 flex-shrink-0">
          <div className="p-3 border-b border-gray-800 flex items-center justify-between">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-gray-200">
                Service Palette
              </h2>
              <p className="text-[11px] text-gray-500">Click card to add, or ℹ for details</p>
            </div>
            <button
              onClick={() => setShowBriefingModal(true)}
              className="p-1 rounded bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 text-[11px] flex items-center space-x-1 px-2 border border-emerald-500/20 transition"
              title="Open Mission Briefing"
            >
              <BookOpen className="w-3 h-3" />
              <span>Briefing</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
            {PALETTE_SERVICES_LIST.map((srv) => {
              const canvasCount = nodes.filter((n) => n.data?.serviceId === srv.id).length;
              return (
                <div
                  key={srv.id}
                  className="group relative rounded-lg bg-gray-900/80 hover:bg-gray-800/90 border border-gray-800 hover:border-gray-700 transition duration-150 p-2.5"
                >
                  <div className="flex items-start justify-between gap-1">
                    <button
                      onClick={() => addServiceNode(srv.id)}
                      className="flex-1 text-left"
                      title="Click to add service to canvas"
                    >
                      <div className="flex items-center space-x-1.5">
                        <span className="text-xs font-bold text-gray-200 group-hover:text-emerald-400 transition">
                          {srv.shortName}
                        </span>
                        {canvasCount > 0 && (
                          <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-semibold">
                            {canvasCount} active
                          </span>
                        )}
                      </div>
                      <div className="text-[9px] font-mono uppercase text-gray-400 mt-0.5">
                        {srv.category}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setInspectedServiceId(srv.id);
                      }}
                      className="p-1 rounded hover:bg-blue-500/20 text-gray-400 hover:text-blue-300 transition"
                      title={`Learn what ${srv.shortName} is & when to use it`}
                    >
                      <Info className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <p
                    onClick={() => addServiceNode(srv.id)}
                    className="text-[11px] text-gray-400 mt-1 line-clamp-2 leading-tight cursor-pointer"
                  >
                    {srv.desc}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="p-3 border-t border-gray-800 flex justify-between items-center text-xs text-gray-500">
            <div className="flex items-center space-x-1.5">
              <button
                onClick={undo}
                disabled={historyIndex <= 0}
                className="p-1 rounded hover:bg-gray-800 text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition"
                title="Undo (Ctrl+Z)"
                aria-label="Undo"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={redo}
                disabled={historyIndex >= history.length - 1}
                className="p-1 rounded hover:bg-gray-800 text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition"
                title="Redo (Ctrl+Y)"
                aria-label="Redo"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={clearCanvas}
                className="flex items-center space-x-1 text-gray-500 hover:text-rose-400 transition ml-2"
                title="Reset Canvas"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>
            <div className="flex items-center space-x-1 text-[11px] font-mono">
              <Save className="w-3.5 h-3.5 text-emerald-400" />
              <span className="capitalize">{autosaveStatus}</span>
            </div>
          </div>
        </aside>

        {/* Center Canvas (~58%) */}
        <main className="order-1 md:order-none flex-none md:flex-1 md:min-w-0 relative h-[55dvh] md:h-full bg-[#0B0F17] flex flex-col">
          {/* Mission 1 Goal & Guidance Banner */}
          <div className="bg-[#0F141D]/90 border-b border-gray-800 px-4 py-2 flex items-center justify-between text-xs z-10">
            <div className="flex items-center space-x-2">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span className="font-bold text-gray-200">
                MISSION 1: CAMPUS EVENT PLATFORM
              </span>
              <span className="text-gray-500 hidden md:inline">|</span>
              <span className="text-gray-400 hidden md:inline truncate max-w-md">
                Design a resilient architecture for student event browsing, ticket registration, and photo uploads.
              </span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-[10px] text-gray-500 hidden sm:inline">
                Click ✕ on node or Del key to delete • Connect via any of the 4 dots
              </span>
              <button
                onClick={() => setShowBriefingModal(true)}
                className="px-2.5 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center space-x-1 border border-emerald-500/30 transition"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Full Briefing</span>
              </button>
            </div>
          </div>

          <div className="flex-1 relative">
            <ReactFlow
              nodes={preparedNodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onNodesDelete={onNodesDelete}
              deleteKeyCode={["Backspace", "Delete"]}
              connectionMode={ConnectionMode.Loose}
              nodeTypes={nodeTypes}
              fitView
            >
              <Background color="#1F2937" gap={20} size={1} />
              <Controls className="!bg-gray-900 !border-gray-800 !text-gray-200" />
            </ReactFlow>

            {nodes.length === 0 && (
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center p-6">
                <Cloud className="w-12 h-12 text-gray-700 mb-3 animate-pulse" />
                <h3 className="text-sm font-semibold text-gray-300">Canvas Ready for Your Architecture</h3>
                <p className="text-xs text-gray-500 max-w-sm mt-1">
                  Click services in the left palette to add them. Connect components using the green dots on any side (top, bottom, left, right).
                </p>
                <button
                  onClick={() => setShowBriefingModal(true)}
                  className="mt-3 px-3 py-1.5 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-medium pointer-events-auto hover:bg-emerald-500/20 transition flex items-center space-x-1"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Read Mission 1 Briefing</span>
                </button>
              </div>
            )}
          </div>
        </main>

        {/* Right Requirements & Hints Panel (~20%) */}
        <aside className="order-3 md:order-none w-full md:w-72 bg-[#0F141D] border-t md:border-t-0 md:border-l border-gray-800 flex flex-col z-10 flex-shrink-0">
          <div className="p-3 border-b border-gray-800 flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-gray-300">
              Architecture Goals
            </h2>
            <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
              M1: 50 PTS
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-4">
            {/* Checklist items */}
            <div className="space-y-2">
              <div className="flex items-start space-x-2 text-xs">
                {currentTraits.compute_mode !== "none" ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-4 h-4 text-gray-600 flex-shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-semibold text-gray-200">Application Compute</div>
                  <div className="text-[10px] text-gray-400">EC2 server or Lambda compute active</div>
                </div>
              </div>

              <div className="flex items-start space-x-2 text-xs">
                {currentTraits.has_storage ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-4 h-4 text-gray-600 flex-shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-semibold text-gray-200">Static / Media Storage</div>
                  <div className="text-[10px] text-gray-400">Durable storage for event uploads (S3)</div>
                </div>
              </div>

              <div className="flex items-start space-x-2 text-xs">
                {currentTraits.database_mode !== "none" ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-4 h-4 text-gray-600 flex-shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-semibold text-gray-200">Structured Data Layer</div>
                  <div className="text-[10px] text-gray-400">Database for attendee registrations</div>
                </div>
              </div>

              <div className="flex items-start space-x-2 text-xs">
                {currentTraits.has_cdn ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-4 h-4 text-gray-600 flex-shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-semibold text-gray-200">Edge Caching / CDN</div>
                  <div className="text-[10px] text-gray-400">CloudFront content delivery</div>
                </div>
              </div>

              <div className="flex items-start space-x-2 text-xs">
                {currentTraits.has_monitoring ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-4 h-4 text-gray-600 flex-shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-semibold text-gray-200">Telemetry & Observability</div>
                  <div className="text-[10px] text-gray-400">CloudWatch metrics & logging</div>
                </div>
              </div>

              <div className="flex items-start space-x-2 text-xs">
                {currentTraits.has_autoscale || currentTraits.compute_mode === "serverless" ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-4 h-4 text-gray-600 flex-shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-semibold text-gray-200">Elastic Scalability</div>
                  <div className="text-[10px] text-gray-400">Auto Scaling or serverless elasticity</div>
                </div>
              </div>
            </div>

            {/* Hint Drawer */}
            <div className="pt-3 border-t border-gray-800 space-y-2">
              <div className="text-xs font-semibold text-gray-300 flex items-center justify-between">
                <span>Mission Hints</span>
                <span className="text-[10px] text-rose-400">Score Penalty</span>
              </div>

              <div className="space-y-1.5">
                {[
                  { key: "m1-hint-1", penalty: 2, label: "Hint 1 (-2 pts)" },
                  { key: "m1-hint-2", penalty: 3, label: "Hint 2 (-3 pts)" },
                  { key: "m1-hint-3", penalty: 4, label: "Hint 3 (-4 pts)" },
                ].map((hint) => {
                  const used = hintsUsed.includes(hint.key);
                  const unlockedData = unlockedHints.find((h) => h.key === hint.key);
                  return (
                    <div key={hint.key} className="p-2 bg-gray-900 border border-gray-800 rounded text-xs">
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
                        <p className="text-[11px] text-amber-300/90 mt-1 italic leading-tight">
                          &ldquo;{unlockedData.text}&rdquo;
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Submit Button: pinned to the bottom of the screen on phones */}
          <div className="fixed inset-x-0 bottom-0 z-20 md:static p-3 border-t border-gray-800 bg-[#0B0F17] md:bg-[#0B0F17]/80">
            <button
              onClick={() => setShowSubmitModal(true)}
              className="w-full py-2.5 px-4 rounded-md bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs uppercase tracking-wider flex items-center justify-center space-x-2 transition"
            >
              <Send className="w-4 h-4" />
              <span>Deploy Architecture</span>
            </button>
          </div>
        </aside>
      </div>

      {/* Service Details Modal (What it is, When to use, M2 consequence) */}
      {inspectedService && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#0F141D] border border-gray-700 rounded-xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  {inspectedService.category}
                </span>
                <h3 className="text-lg font-bold text-white mt-1">
                  {inspectedService.name}
                </h3>
              </div>
              <button
                onClick={() => setInspectedServiceId(null)}
                className="p-1 text-gray-400 hover:text-white rounded-lg hover:bg-gray-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-gray-900/90 border border-gray-800 rounded-lg">
                <div className="font-semibold text-emerald-400 flex items-center space-x-1.5 mb-1">
                  <Info className="w-3.5 h-3.5" />
                  <span>What is it?</span>
                </div>
                <p className="text-gray-300 leading-relaxed">
                  {inspectedService.whatItIs}
                </p>
              </div>

              <div className="p-3 bg-gray-900/90 border border-gray-800 rounded-lg">
                <div className="font-semibold text-blue-400 flex items-center space-x-1.5 mb-1">
                  <Zap className="w-3.5 h-3.5" />
                  <span>When to use it</span>
                </div>
                <p className="text-gray-300 leading-relaxed">
                  {inspectedService.whenToUse}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] text-gray-500">Pairs best with:</span>
                  {inspectedService.pairsBestWith.map((pair) => (
                    <span
                      key={pair}
                      className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-gray-800 text-gray-300"
                    >
                      {pair}
                    </span>
                  ))}
                </div>
              </div>

              <div className="p-3 bg-rose-950/20 border border-rose-900/30 rounded-lg">
                <div className="font-semibold text-rose-400 flex items-center space-x-1.5 mb-1">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Mission 2 Consequence if Missing</span>
                </div>
                <p className="text-rose-200/90 leading-relaxed">
                  {inspectedService.m2RiskIfMissing}
                </p>
              </div>

              <div className="text-[11px] text-gray-400 italic bg-gray-950 p-2.5 rounded border border-gray-800/60">
                💡 <span className="font-semibold text-gray-300">Pro Tip:</span> {inspectedService.proTip}
              </div>
            </div>

            <div className="flex items-center space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setInspectedServiceId(null)}
                className="w-1/2 py-2 rounded-md bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs font-semibold transition"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  addServiceNode(inspectedService.id);
                  setInspectedServiceId(null);
                }}
                className="w-1/2 py-2 rounded-md bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold transition flex items-center justify-center space-x-1"
              >
                <Plus className="w-4 h-4" />
                <span>Add to Canvas</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mission 1 Full Scenario & Requirements Briefing Modal */}
      {showBriefingModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#0F141D] border border-gray-700 rounded-xl max-w-2xl w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-gray-800 pb-3">
              <div>
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  Mission 1 Briefing • 50 Points
                </span>
                <h2 className="text-xl font-bold text-white mt-1 flex items-center space-x-2">
                  <span>Campus Event Platform Launch</span>
                </h2>
              </div>
              <button
                onClick={() => setShowBriefingModal(false)}
                className="p-1 text-gray-400 hover:text-white rounded-lg hover:bg-gray-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Story Context */}
              <div className="p-3.5 bg-gray-900/80 border border-gray-800 rounded-lg space-y-2">
                <h4 className="font-bold text-emerald-400 uppercase tracking-wider text-[11px]">
                  The Challenge Scenario
                </h4>
                <p className="text-gray-300 leading-relaxed">
                  Your team is launching the official high-concurrency <strong>Campus Event & Hackathon Platform</strong>.
                  Thousands of university students will simultaneously access the web application to browse event schedules, stream live stage updates, upload event photos, and register for limited-capacity workshops.
                </p>
                <p className="text-gray-300 leading-relaxed">
                  Your mission is to architect an authoritative, resilient AWS cloud topology on the canvas.
                  Every component and connection you establish right now creates your production infrastructure — and will determine how well you survive the sudden operational crisis coming in <strong>Mission 2</strong>!
                </p>
              </div>

              {/* What Students Must Accomplish */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                <div className="p-3 bg-gray-900/60 border border-gray-800 rounded-lg">
                  <div className="font-semibold text-gray-200 mb-1 flex items-center space-x-1.5">
                    <Globe className="w-3.5 h-3.5 text-blue-400" />
                    <span>1. Ingress & Edge Caching</span>
                  </div>
                  <p className="text-gray-400 text-[11px] leading-tight">
                    Direct students via <strong>Route 53</strong> and use <strong>CloudFront CDN</strong> to cache static images & schedule assets so backend compute isn&apos;t crushed.
                  </p>
                </div>

                <div className="p-3 bg-gray-900/60 border border-gray-800 rounded-lg">
                  <div className="font-semibold text-gray-200 mb-1 flex items-center space-x-1.5">
                    <Server className="w-3.5 h-3.5 text-amber-400" />
                    <span>2. Scalable Compute Tier</span>
                  </div>
                  <p className="text-gray-400 text-[11px] leading-tight">
                    Provision <strong>EC2</strong> backed by an <strong>ELB</strong> (Elastic Load Balancer) and <strong>Auto Scaling</strong>, or go fully serverless with <strong>Lambda</strong>.
                  </p>
                </div>

                <div className="p-3 bg-gray-900/60 border border-gray-800 rounded-lg">
                  <div className="font-semibold text-gray-200 mb-1 flex items-center space-x-1.5">
                    <HardDrive className="w-3.5 h-3.5 text-emerald-400" />
                    <span>3. Durable Storage</span>
                  </div>
                  <p className="text-gray-400 text-[11px] leading-tight">
                    Store high-resolution event media and static assets durably in <strong>Amazon S3</strong> rather than clogging ephemeral web servers.
                  </p>
                </div>

                <div className="p-3 bg-gray-900/60 border border-gray-800 rounded-lg">
                  <div className="font-semibold text-gray-200 mb-1 flex items-center space-x-1.5">
                    <Database className="w-3.5 h-3.5 text-cyan-400" />
                    <span>4. Structured Data Store</span>
                  </div>
                  <p className="text-gray-400 text-[11px] leading-tight">
                    Persist student registrations, tickets, and user credentials in <strong>Amazon RDS</strong> (relational) or <strong>DynamoDB</strong> (NoSQL).
                  </p>
                </div>

                <div className="p-3 bg-gray-900/60 border border-gray-800 rounded-lg">
                  <div className="font-semibold text-gray-200 mb-1 flex items-center space-x-1.5">
                    <Activity className="w-3.5 h-3.5 text-pink-400" />
                    <span>5. Telemetry & Health</span>
                  </div>
                  <p className="text-gray-400 text-[11px] leading-tight">
                    Wire up <strong>CloudWatch</strong> to collect logs, alarm on high CPU/latency, and give your SRE team instant operational visibility.
                  </p>
                </div>

                <div className="p-3 bg-gray-900/60 border border-gray-800 rounded-lg">
                  <div className="font-semibold text-gray-200 mb-1 flex items-center space-x-1.5">
                    <Shield className="w-3.5 h-3.5 text-purple-400" />
                    <span>6. Perimeter Security</span>
                  </div>
                  <p className="text-gray-400 text-[11px] leading-tight">
                    Deploy <strong>AWS WAF</strong> and configure <strong>IAM</strong> permissions to block malicious scrapers and prevent privilege leaks.
                  </p>
                </div>
              </div>

              {/* Scoring breakdown */}
              <div className="p-3 bg-gray-900/90 border border-emerald-500/20 rounded-lg">
                <div className="font-semibold text-emerald-400 text-xs mb-1.5">
                  Mission 1 Grading Rubric (50 Points Max)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                  <div className="bg-black/40 p-2 rounded border border-gray-800">
                    <div className="text-white font-bold text-sm">15 pts</div>
                    <div className="text-[10px] text-gray-400">Core Services</div>
                  </div>
                  <div className="bg-black/40 p-2 rounded border border-gray-800">
                    <div className="text-white font-bold text-sm">15 pts</div>
                    <div className="text-[10px] text-gray-400">Scalability & High Avail</div>
                  </div>
                  <div className="bg-black/40 p-2 rounded border border-gray-800">
                    <div className="text-white font-bold text-sm">10 pts</div>
                    <div className="text-[10px] text-gray-400">Security & Metrics</div>
                  </div>
                  <div className="bg-black/40 p-2 rounded border border-gray-800">
                    <div className="text-white font-bold text-sm">10 pts</div>
                    <div className="text-[10px] text-gray-400">Clean Topology</div>
                  </div>
                </div>
              </div>

              {/* Canvas Controls Help */}
              <div className="p-3 bg-black/40 border border-gray-800 rounded-lg text-gray-400 space-y-1 text-[11px]">
                <div className="font-semibold text-gray-300">Canvas Controls:</div>
                <ul className="list-disc list-inside space-y-0.5">
                  <li><strong>Add Component:</strong> Click any service in the left palette.</li>
                  <li><strong>Remove Component:</strong> Click the red ✕ in the top-right of the card, or select it and press <kbd className="px-1 bg-gray-800 rounded text-gray-200">Delete</kbd>.</li>
                  <li><strong>Connect:</strong> Drag from any of the 4 green dots (Top, Bottom, Left, Right) to another service.</li>
                  <li><strong>Inspect:</strong> Click the ℹ button on any card or palette item for full architectural guidance.</li>
                </ul>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setShowBriefingModal(false)}
                className="py-2.5 px-6 rounded-md bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold transition flex items-center space-x-1.5"
              >
                <span>Understood — Let&apos;s Build</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Submission Confirmation Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-[#0F141D] border border-gray-800 rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-lg font-bold text-white flex items-center space-x-2">
              <Send className="w-5 h-5 text-emerald-400" />
              <span>Lock & Deploy Mission 1</span>
            </h3>

            <p className="text-xs text-gray-300 leading-relaxed">
              Once submitted, your architecture is deployed to production and locks. Your design choices will directly determine the incident conditions you encounter in Mission 2.
            </p>

            <div className="p-3 bg-gray-900 rounded-lg text-xs font-mono space-y-1">
              <div className="flex justify-between">
                <span className="text-gray-400">Total Provisioned Services:</span>
                <span className="text-white font-bold">{nodes.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Configured Connections:</span>
                <span className="text-white font-bold">{edges.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Hint Penalties Accrued:</span>
                <span className="text-rose-400 font-bold">
                  {hintsUsed.length > 0 ? `-${hintsUsed.length * 2} pts` : "0 pts"}
                </span>
              </div>
            </div>

            {error && (
              <div className="text-xs text-rose-400 bg-rose-500/10 p-2 rounded border border-rose-500/20">
                {error}
              </div>
            )}

            <div className="flex items-center space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setShowSubmitModal(false)}
                className="w-1/2 py-2 rounded-md bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs font-semibold transition"
              >
                Back to Canvas
              </button>
              <button
                type="button"
                onClick={handleFinalSubmit}
                disabled={submitting}
                className="w-1/2 py-2 rounded-md bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold transition disabled:opacity-50"
              >
                {submitting ? "Deploying..." : "Confirm & Submit"}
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

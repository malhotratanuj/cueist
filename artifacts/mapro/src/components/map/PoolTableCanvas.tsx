import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { useAuth } from "@clerk/react";
import { motion, AnimatePresence } from "framer-motion";
import { Lock, CheckCircle2, Circle, RotateCcw, ArrowLeft } from "lucide-react";
import type { MindMapData, ConceptNode, BranchWithNodes } from "@workspace/api-client-react";
import { ConceptCardPanel } from "./ConceptCardPanel";
import { GuestGateModal } from "./GuestGateModal";

interface Props {
  mindMap: MindMapData;
}

type Mode = "aiming" | "rolling" | "branch" | "transition";
type Option = "a" | "b" | "c" | "d";

interface Pocket {
  id: number;
  x: number; // 0-100 percentage
  y: number;
  label: string;
  color: string;
  icon: string;
}

// Real 8-ball pool ball colors (balls 1-8)
const POOL_BALL_COLORS: Record<number, string> = {
  1: "#FBBF24", // yellow
  2: "#1E40AF", // dark blue
  3: "#DC2626", // red
  4: "#7C3AED", // purple
  5: "#F97316", // orange
  6: "#16A34A", // green
  7: "#991B1B", // maroon
  8: "#111827", // black
};

const BRANCH_COLORS = [
  "#25D366", // WhatsApp green
  "#128C7E", // WhatsApp teal
  "#34B7F1", // WhatsApp blue
  "#F59E0B", // warm amber
  "#EC4899", // pink
  "#8B5CF6", // violet
];

// Map Lucide icon names from the API to pool-table-friendly emoji
const LUCIDE_TO_EMOJI: Record<string, string> = {
  Layout: "🧩",
  Users: "🔍",
  BarChart2: "📊",
  Map: "📋",
  Target: "🛡️",
  Rocket: "🚀",
};

const INTENT_KEY = "mapro_pending_concept_level";

function getPockets(branches: BranchWithNodes[]): Pocket[] {
  // 6 pockets: 4 corners + 2 midpoints (top-center, bottom-center)
  return [
    { id: branches[0]?.branch.id ?? 1, x: 4, y: 6, label: branches[0]?.branch.name ?? "Branch 1", color: BRANCH_COLORS[0], icon: LUCIDE_TO_EMOJI[branches[0]?.branch.icon] ?? "●" },
    { id: branches[1]?.branch.id ?? 2, x: 50, y: 4, label: branches[1]?.branch.name ?? "Branch 2", color: BRANCH_COLORS[1], icon: LUCIDE_TO_EMOJI[branches[1]?.branch.icon] ?? "●" },
    { id: branches[2]?.branch.id ?? 3, x: 96, y: 6, label: branches[2]?.branch.name ?? "Branch 3", color: BRANCH_COLORS[2], icon: LUCIDE_TO_EMOJI[branches[2]?.branch.icon] ?? "●" },
    { id: branches[3]?.branch.id ?? 4, x: 4, y: 94, label: branches[3]?.branch.name ?? "Branch 4", color: BRANCH_COLORS[3], icon: LUCIDE_TO_EMOJI[branches[3]?.branch.icon] ?? "●" },
    { id: branches[4]?.branch.id ?? 5, x: 50, y: 96, label: branches[4]?.branch.name ?? "Branch 5", color: BRANCH_COLORS[4], icon: LUCIDE_TO_EMOJI[branches[4]?.branch.icon] ?? "●" },
    { id: branches[5]?.branch.id ?? 6, x: 96, y: 94, label: branches[5]?.branch.name ?? "Branch 6", color: BRANCH_COLORS[5], icon: LUCIDE_TO_EMOJI[branches[5]?.branch.icon] ?? "●" },
  ];
}

export function PoolTableCanvas({ mindMap }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<Mode>("aiming");
  const [selectedBranch, setSelectedBranch] = useState<BranchWithNodes | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<number | null>(null);
  const [hoveredPocket, setHoveredPocket] = useState<Pocket | null>(null);
  const [showGuestGate, setShowGuestGate] = useState(false);
  const [exploredBranches, setExploredBranches] = useState<Set<number>>(() => {
    try {
      const stored = localStorage.getItem("mapro_guest_branches");
      return new Set(stored ? JSON.parse(stored) : []);
    } catch { return new Set(); }
  });
  const { isSignedIn = false } = useAuth();

  const ballPos = useRef({ x: 50, y: 50 });
  const [ballDisplay, setBallDisplay] = useState({ x: 50, y: 50, scale: 1, opacity: 1 });
  const [aimAngle, setAimAngle] = useState(0);
  const [mousePos, setMousePos] = useState({ x: 50, y: 50 });
  const [trajectoryDots, setTrajectoryDots] = useState<{x: number; y: number}[]>([]);

  // Restore pending concept after sign-in
  useEffect(() => {
    if (!isSignedIn) return;
    const pending = sessionStorage.getItem(INTENT_KEY);
    if (pending) {
      sessionStorage.removeItem(INTENT_KEY);
      const id = parseInt(pending, 10);
      if (!isNaN(id)) setSelectedNodeId(id);
    }
  }, [isSignedIn]);

  const branches = mindMap.branches;
  const pockets = useMemo(() => getPockets(branches), [branches]);

  const tableW = useRef(0);
  const tableH = useRef(0);

  const updateTableSize = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    tableW.current = el.clientWidth;
    tableH.current = el.clientHeight;
  }, []);

  useEffect(() => {
    updateTableSize();
    window.addEventListener("resize", updateTableSize);
    return () => window.removeEventListener("resize", updateTableSize);
  }, [updateTableSize]);

  const getPocketFromMouse = useCallback((mx: number, my: number) => {
    let best: Pocket | null = null;
    let bestDist = Infinity;
    for (const p of pockets) {
      const dx = (p.x / 100) * tableW.current - mx;
      const dy = (p.y / 100) * tableH.current - my;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < bestDist) {
        bestDist = dist;
        best = p;
      }
    }
    // Only snap if within reasonable distance (20% of table width)
    const threshold = tableW.current * 0.35;
    return bestDist < threshold ? best : null;
  }, [pockets]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (mode !== "aiming") return;
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    setMousePos({ x: mx, y: my });

    const ballX = (ballPos.current.x / 100) * rect.width;
    const ballY = (ballPos.current.y / 100) * rect.height;
    const angle = Math.atan2(my - ballY, mx - ballX);
    setAimAngle(angle);

    // Generate trajectory dots toward nearest pocket
    const nearest = getPocketFromMouse(mx, my);
    setHoveredPocket(nearest);

    if (nearest) {
      const px = (nearest.x / 100) * rect.width;
      const py = (nearest.y / 100) * rect.height;
      const dots: {x: number; y: number}[] = [];
      const steps = 8;
      for (let i = 1; i <= steps; i++) {
        const t = i / (steps + 1);
        dots.push({
          x: ballX + (px - ballX) * t,
          y: ballY + (py - ballY) * t,
        });
      }
      setTrajectoryDots(dots);
    } else {
      setTrajectoryDots([]);
    }
  }, [mode, getPocketFromMouse]);

  const handleShoot = useCallback(() => {
    if (mode !== "aiming" || !hoveredPocket) return;

    const branch = branches.find(b => b.branch.id === hoveredPocket.id);
    if (!branch) return;

    // Guest gate: first branch free, subsequent require sign-in
    if (!isSignedIn) {
      if (!exploredBranches.has(branch.branch.id) && exploredBranches.size >= 1) {
        setShowGuestGate(true);
        return;
      }
      const next = new Set(exploredBranches).add(branch.branch.id);
      setExploredBranches(next);
      localStorage.setItem("mapro_guest_branches", JSON.stringify([...next]));
    }

    setMode("rolling");

    // Animate ball to pocket
    const targetX = hoveredPocket.x;
    const targetY = hoveredPocket.y;

    setBallDisplay({ x: targetX, y: targetY, scale: 1, opacity: 1 });

    // After roll, drop into pocket
    setTimeout(() => {
      setBallDisplay(prev => ({ ...prev, scale: 0.3, opacity: 0 }));
      setTimeout(() => {
        setSelectedBranch(branch);
        setMode("transition");
        // Reset ball to center for next time
        ballPos.current = { x: 50, y: 50 };
        setBallDisplay({ x: 50, y: 50, scale: 1, opacity: 1 });
        setTimeout(() => setMode("branch"), 50);
      }, 300);
    }, 600);
  }, [mode, hoveredPocket, branches, isSignedIn, exploredBranches]);

  const handleBackToTable = useCallback(() => {
    setMode("aiming");
    setSelectedBranch(null);
    setHoveredPocket(null);
    setTrajectoryDots([]);
  }, []);

  const handleNodeClick = useCallback((node: ConceptNode, branchIndex: number) => {
    if (node.state === "locked") return;

    const branchId = branches[branchIndex].branch.id;

    if (!isSignedIn) {
      if (!exploredBranches.has(branchId) && exploredBranches.size >= 1) {
        sessionStorage.setItem(INTENT_KEY, String(node.id));
        setShowGuestGate(true);
        return;
      }
      const next = new Set(exploredBranches).add(branchId);
      setExploredBranches(next);
      localStorage.setItem("mapro_guest_branches", JSON.stringify([...next]));
    }

    setSelectedNodeId(node.id);
  }, [branches, isSignedIn, exploredBranches]);

  const nodeStateColor = (state: ConceptNode["state"], color: string): string => {
    switch (state) {
      case "completed": return color;
      case "in_progress": return color;
      case "locked": return "#9ca3af";
      default: return "#e2e8f0";
    }
  };

  const currentBranchIndex = branches.findIndex(b => b.branch.id === selectedBranch?.branch.id);

  return (
    <div
      ref={containerRef}
      className="w-full h-full relative select-none"
      style={{ background: "#1a1a2e" }}
      onMouseMove={handleMouseMove}
      onClick={handleShoot}
      data-testid="pool-table-canvas"
    >
      {/* Header branding (hidden in branch view) */}
      {mode !== "branch" && (
        <div className="absolute top-0 left-0 right-0 z-30 flex flex-col items-center pt-2.5 sm:pt-3 pointer-events-none">
          <div className="text-[#25D366]/40 text-[10px] sm:text-[11px] font-medium tracking-[0.3em] uppercase mb-0.5">
            cueist &middot; WhatsApp Edition
          </div>
          <h1 className="text-white text-lg sm:text-xl font-bold tracking-tight">
            Pick your learning path
          </h1>
        </div>
      )}

      {/* Instruction hint above table */}
      {mode === "aiming" && (
        <div className="absolute top-12 sm:top-14 left-1/2 -translate-x-1/2 z-30 text-white/50 text-[10px] sm:text-xs pointer-events-none whitespace-nowrap">
          Move your mouse to aim &middot; click anywhere to shoot
        </div>
      )}

      {/* Pool Table */}
      <div className="absolute inset-x-4 top-24 bottom-16 sm:inset-x-8 sm:top-22 sm:bottom-14 md:inset-x-16 md:top-20 md:bottom-12">
        {/* Wood rail outer */}
        <div
          className="w-full h-full rounded-3xl relative"
          style={{
            background: "linear-gradient(145deg, #5c3d1e 0%, #4a2f15 50%, #3d2612 100%)",
            boxShadow: "inset 0 2px 4px rgba(255,255,255,0.1), 0 8px 32px rgba(0,0,0,0.4), 0 0 0 1px rgba(255,255,255,0.05)",
            padding: "12px",
          }}
        >
          {/* Inner wood edge */}
          <div
            className="w-full h-full rounded-2xl relative"
            style={{
              background: "linear-gradient(180deg, #3d2612 0%, #2d1b0e 100%)",
              padding: "8px",
            }}
          >
            {/* Green felt surface */}
            <div
              className="w-full h-full rounded-xl relative"
              style={{
                background: "linear-gradient(170deg, #0d5c3b 0%, #0a4a30 50%, #073d28 100%)",
                boxShadow: "inset 0 0 60px rgba(0,0,0,0.3), inset 0 0 120px rgba(0,0,0,0.15)",
              }}
            >
              {/* Felt texture overlay */}
              <div
                className="absolute inset-0 rounded-xl opacity-20"
                style={{
                  backgroundImage: `repeating-linear-gradient(
                    0deg,
                    transparent,
                    transparent 2px,
                    rgba(0,0,0,0.03) 2px,
                    rgba(0,0,0,0.03) 4px
                  )`,
                }}
              />

              {/* Diamond markers */}
              {[10, 30, 50, 70, 90].map((pos) => (
                <div key={`t-${pos}`} className="absolute w-1.5 h-1.5 rounded-full bg-white/20" style={{ left: `${pos}%`, top: "3%", transform: "translate(-50%, -50%)" }} />
              ))}
              {[10, 30, 50, 70, 90].map((pos) => (
                <div key={`b-${pos}`} className="absolute w-1.5 h-1.5 rounded-full bg-white/20" style={{ left: `${pos}%`, bottom: "3%", transform: "translate(-50%, 50%)" }} />
              ))}
              {[15, 50, 85].map((pos) => (
                <div key={`l-${pos}`} className="absolute w-1.5 h-1.5 rounded-full bg-white/20" style={{ top: `${pos}%`, left: "3%", transform: "translate(-50%, -50%)" }} />
              ))}
              {[15, 50, 85].map((pos) => (
                <div key={`r-${pos}`} className="absolute w-1.5 h-1.5 rounded-full bg-white/20" style={{ top: `${pos}%`, right: "3%", transform: "translate(50%, -50%)" }} />
              ))}

              {/* Center circle */}
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[18%] aspect-square rounded-full border border-white/10" />
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-white/20" />

              {/* WhatsApp icon watermark */}
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none select-none">
                <svg
                  viewBox="0 0 24 24"
                  className="w-[100px] h-[100px] sm:w-[140px] sm:h-[140px] md:w-[180px] md:h-[180px] opacity-[0.06]"
                  fill="#25D366"
                >
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                </svg>
              </div>

              {/* Pockets */}
              {pockets.map((p, i) => {
                const isHovered = hoveredPocket?.id === p.id;
                const branch = branches.find(b => b.branch.id === p.id);
                const hasUnlocked = branch?.nodes.some(n => n.state !== "locked") ?? false;
                const allCompleted = branch?.nodes.every(n => n.state === "completed") ?? false;

                return (
                  <div key={p.id}>
                    {/* Pocket hole */}
                    <motion.div
                      className="absolute rounded-full"
                      style={{
                        left: `${p.x}%`,
                        top: `${p.y}%`,
                        width: "5.5%",
                        aspectRatio: "1",
                        transform: "translate(-50%, -50%)",
                        background: "radial-gradient(circle at 35% 35%, #2a1a0a 0%, #0f0a05 60%, #000 100%)",
                        boxShadow: isHovered
                          ? `0 0 20px ${p.color}80, inset 0 2px 8px rgba(0,0,0,0.8)`
                          : "inset 0 2px 8px rgba(0,0,0,0.8)",
                      }}
                      animate={{
                        scale: isHovered ? 1.15 : 1,
                      }}
                      transition={{ type: "spring", stiffness: 400, damping: 20 }}
                    >
                      {/* Gold rim */}
                      <div
                        className="absolute inset-[-2px] rounded-full border-2 border-[#c9a84c]/40"
                        style={{
                          boxShadow: isHovered ? `0 0 12px ${p.color}60` : "none",
                        }}
                      />
                      {allCompleted && (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <CheckCircle2 className="w-3 h-3 text-[#25D366]" />
                        </div>
                      )}
                    </motion.div>

                    {/* Branch label on hover */}
                    <AnimatePresence>
                      {isHovered && mode === "aiming" && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.8 }}
                          transition={{ type: "spring", stiffness: 400, damping: 25 }}
                          className="absolute z-20 pointer-events-none"
                          style={{
                            left: `${p.x}%`,
                            top: p.y < 50 ? `${p.y + 10}%` : `${p.y - 10}%`,
                          }}
                        >
                          <div
                            className="px-4 py-2 rounded-full text-sm font-bold text-white whitespace-nowrap shadow-lg flex items-center gap-2"
                            style={{
                              transform: `translate(${p.x < 15 ? "0%" : p.x > 85 ? "-100%" : "-50%"}, -50%)`,
                              background: p.color,
                              boxShadow: `0 4px 20px ${p.color}60`,
                            }}
                          >
                            <span>{p.icon}</span>
                            <span>{p.label}</span>
                            {hasUnlocked && !allCompleted && (
                              <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}

              {/* Trajectory dots */}
              {mode === "aiming" && trajectoryDots.map((dot, i) => (
                <motion.div
                  key={i}
                  className="absolute w-1.5 h-1.5 rounded-full bg-white/30"
                  style={{
                    left: dot.x,
                    top: dot.y,
                    transform: "translate(-50%, -50%)",
                  }}
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: 0.4 - i * 0.04, scale: 1 }}
                  transition={{ delay: i * 0.03 }}
                />
              ))}

              {/* Aim line */}
              {mode === "aiming" && hoveredPocket && (
                <svg className="absolute inset-0 w-full h-full pointer-events-none">
                  <line
                    x1={`${ballDisplay.x}%`}
                    y1={`${ballDisplay.y}%`}
                    x2={`${hoveredPocket.x}%`}
                    y2={`${hoveredPocket.y}%`}
                    stroke={hoveredPocket.color}
                    strokeWidth="1.5"
                    strokeDasharray="6 4"
                    strokeOpacity="0.5"
                  />
                </svg>
              )}

              {/* Cue Ball */}
              <motion.div
                className="absolute z-10"
                style={{
                  left: `${ballDisplay.x}%`,
                  top: `${ballDisplay.y}%`,
                }}
                animate={{
                  left: `${ballDisplay.x}%`,
                  top: `${ballDisplay.y}%`,
                  scale: ballDisplay.scale,
                  opacity: ballDisplay.opacity,
                }}
                transition={mode === "rolling" ? { type: "tween", duration: 0.6, ease: "easeInOut" } : { type: "spring", stiffness: 300, damping: 25 }}
              >
                {/* Centering wrapper — framer motion can't overwrite this transform */}
                <div
                  className="absolute"
                  style={{ transform: "translate(-50%, -50%)" }}
                >
                  <div
                    className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 rounded-full relative"
                    style={{
                      background: "radial-gradient(circle at 35% 35%, #ffffff 0%, #f0f0f0 40%, #d0d0d0 100%)",
                      boxShadow: "0 2px 8px rgba(0,0,0,0.3), inset -1px -1px 2px rgba(0,0,0,0.1)",
                    }}
                  >
                    {/* Red dot for aiming */}
                    <div
                      className="absolute rounded-full bg-red-500/80"
                      style={{
                        width: "20%",
                        height: "20%",
                        left: "55%",
                        top: "35%",
                        transform: "translate(-50%, -50%)",
                      }}
                    />
                  </div>
                </div>
              </motion.div>

            </div>
          </div>
        </div>
      </div>

      {/* Branch View — Concept Balls */}
      <AnimatePresence>
        {mode === "branch" && selectedBranch && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="absolute inset-0 z-20 flex flex-col items-center justify-center"
            style={{ background: "rgba(26, 26, 46, 0.95)" }}
          >
            {/* Back button */}
            <motion.button
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              onClick={(e) => {
                e.stopPropagation();
                handleBackToTable();
              }}
              className="absolute top-4 left-4 flex items-center gap-1.5 text-white/60 hover:text-white transition-colors text-sm font-medium"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to table
            </motion.button>

            {/* Branch title */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15, type: "spring" }}
              className="text-center mb-6 pt-12 sm:pt-10"
            >
              <div className="flex items-center justify-center gap-2 mb-2">
                <span className="text-2xl">{LUCIDE_TO_EMOJI[selectedBranch.branch.icon] ?? "●"}</span>
                <h2
                  className="text-xl sm:text-2xl font-bold text-white"
                  style={{ color: BRANCH_COLORS[currentBranchIndex] }}
                >
                  {selectedBranch.branch.name}
                </h2>
              </div>
              <p className="text-white/40 text-sm max-w-md mx-auto px-4">
                {selectedBranch.branch.description}
              </p>
            </motion.div>

            {/* Concept balls */}
            <div className="flex flex-wrap justify-center gap-4 sm:gap-6 px-8 max-w-2xl">
              {selectedBranch.nodes.map((node, ni) => {
                const branchColor = BRANCH_COLORS[currentBranchIndex];
                const ballColor = POOL_BALL_COLORS[Math.min(ni + 1, 8)];
                const isCompleted = node.state === "completed";
                const isLocked = node.state === "locked";
                const isInProgress = node.state === "in_progress";
                const ballNumber = ni + 1;

                return (
                  <motion.div
                    key={node.id}
                    initial={{ opacity: 0, scale: 0, y: 30 }}
                    animate={{ opacity: isLocked ? 0.4 : 1, scale: 1, y: 0 }}
                    transition={{
                      type: "spring",
                      stiffness: 300,
                      damping: 20,
                      delay: 0.1 + ni * 0.08,
                    }}
                    whileHover={isLocked ? {} : { scale: 1.1, y: -4 }}
                    whileTap={isLocked ? {} : { scale: 0.95 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleNodeClick(node, currentBranchIndex);
                    }}
                    className="flex flex-col items-center gap-2 cursor-pointer"
                    data-testid={`node-concept-${node.id}`}
                  >
                    {/* Pool ball */}
                    <div
                      className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center shadow-lg transition-shadow"
                      style={{
                        background: isLocked
                          ? "radial-gradient(circle at 35% 35%, #374151 0%, #1f2937 100%)"
                          : `radial-gradient(circle at 35% 35%, ${ballColor} 0%, ${ballColor}dd 40%, ${ballColor}aa 100%)`,
                        border: isLocked
                          ? "2px solid #4b5563"
                          : `2px solid ${ballColor}80`,
                        boxShadow: isInProgress ? `0 0 20px ${ballColor}60` : `0 4px 12px ${ballColor}30`,
                      }}
                    >
                      {/* White circle with ball number */}
                      {!isLocked && (
                        <div
                          className="w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center"
                          style={{
                            background: ballNumber === 8 ? "#c9a84c" : "white",
                          }}
                        >
                          {isCompleted ? (
                            <CheckCircle2 className="w-3.5 h-3.5" style={{ color: ballColor }} />
                          ) : (
                            <span className="text-xs font-bold" style={{ color: ballColor }}>
                              {ballNumber}
                            </span>
                          )}
                        </div>
                      )}
                      {isLocked && (
                        <Lock className="w-4 h-4 text-gray-500" />
                      )}

                      {/* Glow for in-progress */}
                      {isInProgress && (
                        <div
                          className="absolute inset-[-4px] rounded-full animate-pulse"
                          style={{
                            border: `2px solid ${branchColor}50`,
                          }}
                        />
                      )}
                    </div>

                    {/* Concept label */}
                    <div className="text-center">
                      <p className={`text-xs font-medium max-w-[100px] leading-tight ${isLocked ? "text-white/30" : "text-white/80"}`}>
                        {node.name}
                      </p>
                      <p className={`text-[10px] mt-0.5 ${isLocked ? "text-white/20" : "text-white/40"}`}>
                        L{node.levelNumber}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reset ball button */}
      {mode === "aiming" && (
        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="absolute bottom-2 sm:bottom-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white/60 hover:text-white/90 transition-colors text-sm backdrop-blur-sm border border-white/10"
          onClick={(e) => {
            e.stopPropagation();
            ballPos.current = { x: 50, y: 50 };
            setBallDisplay({ x: 50, y: 50, scale: 1, opacity: 1 });
            setHoveredPocket(null);
            setTrajectoryDots([]);
          }}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset ball
        </motion.button>
      )}

      {/* Concept Card Panel */}
      <AnimatePresence>
        {selectedNodeId !== null && (
          <ConceptCardPanel
            conceptLevelId={selectedNodeId}
            onClose={() => setSelectedNodeId(null)}
            onAuthRequired={() => {
              sessionStorage.setItem(INTENT_KEY, String(selectedNodeId));
              setSelectedNodeId(null);
              setShowGuestGate(true);
            }}
          />
        )}
      </AnimatePresence>

      <GuestGateModal open={showGuestGate} onClose={() => setShowGuestGate(false)} />
    </div>
  );
}

import { useState, useRef, useCallback, useEffect } from "react";
import { useAuth } from "@clerk/react";
import { motion, AnimatePresence } from "framer-motion";
import { Lock, CheckCircle2, Circle } from "lucide-react";
import type { MindMapData, ConceptNode } from "@workspace/api-client-react";
import { ConceptCardPanel } from "./ConceptCardPanel";
import { OnboardingOverlay } from "./OnboardingOverlay";
import { GuestGateModal } from "./GuestGateModal";

interface Props {
  mindMap: MindMapData;
}

const BRANCH_COLORS = [
  "#6366f1", // indigo
  "#0ea5e9", // sky
  "#10b981", // emerald
  "#f59e0b", // amber
  "#ec4899", // pink
  "#8b5cf6", // violet
];

const CENTER_X = 500;
const CENTER_Y = 400;
const BRANCH_RADIUS = 200;
const NODE_RADIUS = 130;

interface NodePosition {
  x: number;
  y: number;
}

const INTENT_KEY = "mapro_pending_concept_level";

export function MindMapCanvas({ mindMap }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 1 });
  const [selectedNodeId, setSelectedNodeId] = useState<number | null>(null);
  const [exploredBranches, setExploredBranches] = useState<Set<number>>(() => {
    try {
      const stored = localStorage.getItem("mapro_guest_branches");
      return new Set(stored ? JSON.parse(stored) : []);
    } catch {
      return new Set();
    }
  });
  const [showGuestGate, setShowGuestGate] = useState(false);
  const { isSignedIn = false } = useAuth();

  // After sign-in, restore the concept panel the user was trying to complete
  useEffect(() => {
    if (!isSignedIn) return;
    const pending = sessionStorage.getItem(INTENT_KEY);
    if (pending) {
      sessionStorage.removeItem(INTENT_KEY);
      const id = parseInt(pending, 10);
      if (!isNaN(id)) setSelectedNodeId(id);
    }
  }, [isSignedIn]);

  const isDragging = useRef(false);
  const lastTouch = useRef<{ x: number; y: number } | null>(null);
  const lastPinchDist = useRef<number | null>(null);

  const branches = mindMap.branches;

  function getBranchAngle(index: number): number {
    return (index / branches.length) * 2 * Math.PI - Math.PI / 2;
  }

  function getBranchPosition(index: number): NodePosition {
    const angle = getBranchAngle(index);
    return {
      x: CENTER_X + BRANCH_RADIUS * Math.cos(angle),
      y: CENTER_Y + BRANCH_RADIUS * Math.sin(angle),
    };
  }

  function getConceptPosition(
    branchIndex: number,
    nodeIndex: number,
    totalNodes: number,
  ): NodePosition {
    const angle = getBranchAngle(branchIndex);
    const spread = Math.min(0.4, 0.8 / Math.max(totalNodes, 1));
    const offsetAngle = (nodeIndex - (totalNodes - 1) / 2) * spread;
    const dist = NODE_RADIUS + (nodeIndex % 2 === 0 ? 0 : 30);
    const finalAngle = angle + offsetAngle;
    const bp = getBranchPosition(branchIndex);
    return {
      x: bp.x + dist * Math.cos(finalAngle),
      y: bp.y + dist * Math.sin(finalAngle),
    };
  }

  function nodeStateColor(state: ConceptNode["state"], color: string): string {
    switch (state) {
      case "completed":
        return color;
      case "in_progress":
        return color;
      case "locked":
        return "#9ca3af";
      default:
        return "#e2e8f0";
    }
  }

  function handleNodeClick(node: ConceptNode, branchIndex: number) {
    if (node.state === "locked") return;

    const branchId = branches[branchIndex].branch.id;

    if (!isSignedIn) {
      if (!exploredBranches.has(branchId) && exploredBranches.size >= 1) {
        // Persist the intended node so we can reopen it after sign-in
        sessionStorage.setItem(INTENT_KEY, String(node.id));
        setShowGuestGate(true);
        return;
      }
      const next = new Set(exploredBranches).add(branchId);
      setExploredBranches(next);
      localStorage.setItem("mapro_guest_branches", JSON.stringify([...next]));
    }

    setSelectedNodeId(node.id);
  }

  const onMouseDown = useCallback((e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest("[data-node]")) return;
    isDragging.current = true;
    lastTouch.current = { x: e.clientX, y: e.clientY };
  }, []);

  const onMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging.current || !lastTouch.current) return;
    const dx = e.clientX - lastTouch.current.x;
    const dy = e.clientY - lastTouch.current.y;
    setTransform((t) => ({ ...t, x: t.x + dx, y: t.y + dy }));
    lastTouch.current = { x: e.clientX, y: e.clientY };
  }, []);

  const onMouseUp = useCallback(() => {
    isDragging.current = false;
    lastTouch.current = null;
  }, []);

  const onWheel = useCallback((e: WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setTransform((t) => ({
      ...t,
      scale: Math.min(2.5, Math.max(0.3, t.scale * delta)),
    }));
  }, []);

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      lastTouch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    } else if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      lastPinchDist.current = Math.sqrt(dx * dx + dy * dy);
    }
  }, []);

  const onTouchMove = useCallback((e: React.TouchEvent) => {
    e.preventDefault();
    if (e.touches.length === 1 && lastTouch.current) {
      const dx = e.touches[0].clientX - lastTouch.current.x;
      const dy = e.touches[0].clientY - lastTouch.current.y;
      setTransform((t) => ({ ...t, x: t.x + dx, y: t.y + dy }));
      lastTouch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    } else if (e.touches.length === 2 && lastPinchDist.current !== null) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const delta = dist / lastPinchDist.current;
      setTransform((t) => ({
        ...t,
        scale: Math.min(2.5, Math.max(0.3, t.scale * delta)),
      }));
      lastPinchDist.current = dist;
    }
  }, []);

  const onTouchEnd = useCallback(() => {
    lastTouch.current = null;
    lastPinchDist.current = null;
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [onWheel]);

  const svgWidth = 1000;
  const svgHeight = 800;

  return (
    <div
      ref={containerRef}
      className="w-full h-full relative overflow-hidden cursor-grab active:cursor-grabbing select-none bg-slate-50"
      onMouseDown={onMouseDown}
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      onMouseLeave={onMouseUp}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove as unknown as React.TouchEventHandler}
      onTouchEnd={onTouchEnd}
      data-testid="mindmap-canvas"
    >
      {!isSignedIn && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 bg-amber-50 border border-amber-200 text-amber-800 text-xs px-3 py-1.5 rounded-full pointer-events-none">
          Your progress is not saved as a guest
        </div>
      )}

      <div
        style={{
          transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
          transformOrigin: "center center",
          width: svgWidth,
          height: svgHeight,
          position: "absolute",
          left: `calc(50% - ${svgWidth / 2}px)`,
          top: `calc(50% - ${svgHeight / 2}px)`,
        }}
      >
        <svg
          width={svgWidth}
          height={svgHeight}
          className="absolute inset-0 pointer-events-none"
        >
          {branches.map((b, bi) => {
            const bp = getBranchPosition(bi);
            const color = BRANCH_COLORS[bi % BRANCH_COLORS.length];
            return (
              <g key={b.branch.id}>
                <line
                  x1={CENTER_X}
                  y1={CENTER_Y}
                  x2={bp.x}
                  y2={bp.y}
                  stroke={color}
                  strokeWidth="2.5"
                  strokeOpacity="0.4"
                />
                {b.nodes.map((node, ni) => {
                  const np = getConceptPosition(bi, ni, b.nodes.length);
                  return (
                    <line
                      key={node.id}
                      x1={bp.x}
                      y1={bp.y}
                      x2={np.x}
                      y2={np.y}
                      stroke={color}
                      strokeWidth="1.5"
                      strokeOpacity={node.state === "locked" ? 0.15 : 0.3}
                      strokeDasharray={node.state === "locked" ? "4 3" : undefined}
                    />
                  );
                })}
              </g>
            );
          })}
        </svg>

        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 20 }}
          style={{ position: "absolute", left: CENTER_X - 44, top: CENTER_Y - 44 }}
          className="w-[88px] h-[88px] rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center shadow-xl z-10"
          data-testid="node-central"
          data-node
        >
          <div className="text-center">
            <div className="text-white text-xs font-bold leading-tight">
              {mindMap.product.name}
            </div>
          </div>
        </motion.div>

        {branches.map((b, bi) => {
          const bp = getBranchPosition(bi);
          const color = BRANCH_COLORS[bi % BRANCH_COLORS.length];
          return (
            <div key={b.branch.id}>
              <motion.div
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{
                  type: "spring",
                  stiffness: 200,
                  damping: 18,
                  delay: bi * 0.08,
                }}
                style={{
                  position: "absolute",
                  left: bp.x - 34,
                  top: bp.y - 34,
                }}
                className="w-[68px] h-[68px] rounded-full flex items-center justify-center shadow-md z-10 cursor-default"
                data-node
              >
                <div
                  className="w-[68px] h-[68px] rounded-full flex items-center justify-center"
                  style={{ background: `${color}18`, border: `2px solid ${color}44` }}
                  data-testid={`node-branch-${b.branch.id}`}
                >
                  <div className="text-center px-1">
                    <div
                      className="text-[9px] font-semibold leading-tight"
                      style={{ color }}
                    >
                      {b.branch.name.split(" ").slice(0, 2).join(" ")}
                    </div>
                  </div>
                </div>
              </motion.div>

              {b.nodes.map((node, ni) => {
                const np = getConceptPosition(bi, ni, b.nodes.length);
                const isCompleted = node.state === "completed";
                const isLocked = node.state === "locked";
                const nodeColor = nodeStateColor(node.state, color);

                return (
                  <motion.div
                    key={node.id}
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: isLocked ? 0.5 : 1 }}
                    transition={{
                      type: "spring",
                      stiffness: 200,
                      damping: 18,
                      delay: bi * 0.08 + ni * 0.04 + 0.1,
                    }}
                    whileTap={isLocked ? {} : { scale: 0.92 }}
                    style={{
                      position: "absolute",
                      left: np.x - 24,
                      top: np.y - 24,
                      cursor: isLocked ? "not-allowed" : "pointer",
                    }}
                    onClick={() => handleNodeClick(node, bi)}
                    data-node
                    data-testid={`node-concept-${node.id}`}
                    title={isLocked ? `${node.name} — Complete Level ${node.levelNumber - 1} first` : node.name}
                  >
                    <div
                      className="w-12 h-12 rounded-full flex items-center justify-center shadow-sm relative"
                      style={{
                        background: isCompleted ? nodeColor : isLocked ? "#f1f5f9" : `${nodeColor}20`,
                        border: `2px solid ${isLocked ? "#cbd5e1" : nodeColor}`,
                      }}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="h-5 w-5 text-white" />
                      ) : isLocked ? (
                        <Lock className="h-3.5 w-3.5 text-slate-400" />
                      ) : (
                        <Circle className="h-4 w-4" style={{ color: nodeColor }} />
                      )}
                      <div
                        className="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap text-[9px] font-medium text-slate-600 max-w-[80px] truncate"
                      >
                        L{node.levelNumber}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          );
        })}
      </div>

      <AnimatePresence>
        {selectedNodeId !== null && (
          <ConceptCardPanel
            conceptLevelId={selectedNodeId}
            onClose={() => setSelectedNodeId(null)}
            onAuthRequired={() => {
              // Store intent so the panel reopens after sign-in
              sessionStorage.setItem(INTENT_KEY, String(selectedNodeId));
              setSelectedNodeId(null);
              setShowGuestGate(true);
            }}
          />
        )}
      </AnimatePresence>

      <GuestGateModal open={showGuestGate} onClose={() => setShowGuestGate(false)} />
      <OnboardingOverlay />
    </div>
  );
}

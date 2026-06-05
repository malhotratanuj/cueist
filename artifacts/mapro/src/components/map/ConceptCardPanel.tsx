import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@clerk/react";
import { motion } from "framer-motion";
import { X, ExternalLink, BookOpen, Mic } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useGetConceptCard,
  useGetConceptMcqs,
  getGetConceptCardQueryKey,
  getGetConceptMcqsQueryKey,
  getGetMindMapQueryKey,
  useCompleteConceptLevel,
} from "@workspace/api-client-react";
import { McqFlow } from "./McqFlow";
import { CompletionOverlay } from "./CompletionOverlay";
import { BadgeModal } from "./BadgeModal";

interface Props {
  conceptLevelId: number;
  onClose: () => void;
  /** Called when a guest tries to complete — caller should store intent and show auth gate */
  onAuthRequired?: () => void;
}

// Phases: card → celebrating → mcq → done
type Phase = "card" | "celebrating" | "mcq" | "done";

export function ConceptCardPanel({ conceptLevelId, onClose, onAuthRequired }: Props) {
  const queryClient = useQueryClient();
  const { isSignedIn } = useAuth();
  const [phase, setPhase] = useState<Phase>("card");
  const [completionData, setCompletionData] = useState<{
    pointsEarned: number;
    totalPoints: number;
    badgesAwarded: Array<{
      id: number;
      name: string;
      description: string;
      branchName: string;
      levelNumber: number;
    }>;
    levelUnlocked: boolean;
    unlockedLevelNumber?: number | null;
  } | null>(null);
  const [badgeQueue, setBadgeQueue] = useState<
    Array<{
      id: number;
      name: string;
      description: string;
      branchName: string;
      levelNumber: number;
    }>
  >([]);

  const { data: card, isLoading: cardLoading } = useGetConceptCard(
    conceptLevelId,
    {
      query: {
        enabled: !!conceptLevelId,
        queryKey: getGetConceptCardQueryKey(conceptLevelId),
      },
    },
  );

  const { data: mcqs } = useGetConceptMcqs(conceptLevelId, {
    query: {
      enabled: !!conceptLevelId,
      queryKey: getGetConceptMcqsQueryKey(conceptLevelId),
    },
  });

  const complete = useCompleteConceptLevel();

  async function handleGotIt() {
    // Gate completion for guests — preserve intent so it restores after sign-in
    if (!isSignedIn) {
      onAuthRequired?.();
      return;
    }
    try {
      const result = await complete.mutateAsync({ data: { conceptLevelId } });
      setCompletionData(result);
      setBadgeQueue(result.badgesAwarded ?? []);
      // Invalidate mind map so node state updates when we return
      await queryClient.invalidateQueries({
        queryKey: getGetMindMapQueryKey(1),
      });
    } catch {
      // Even on error, move to celebrate phase so UX doesn't block
    }
    setPhase("celebrating");
  }

  function handleCelebrationDone() {
    const hasMcqs = mcqs && mcqs.length > 0;
    setPhase(hasMcqs ? "mcq" : "done");
  }

  function handleMcqDone() {
    setPhase("done");
  }

  // Done: drain badge queue then close
  if (phase === "done") {
    if (badgeQueue.length > 0) {
      const badge = badgeQueue[0];
      return (
        <BadgeModal
          badge={badge}
          onClose={() => {
            setBadgeQueue((q) => q.slice(1));
            if (badgeQueue.length <= 1) onClose();
          }}
        />
      );
    }
    onClose();
    return null;
  }

  return (
    <motion.div
      initial={{ y: "100%" }}
      animate={{ y: 0 }}
      exit={{ y: "100%" }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className="absolute inset-x-0 bottom-0 z-40 rounded-t-3xl shadow-2xl max-h-[92dvh] flex flex-col bg-gradient-to-b from-[#1a4731] via-[#0d3320] to-[#0a2a1a] border-t-4 border-[#c9a84c]/60"
      data-testid="concept-card-panel"
    >
      {/* Phase: celebrating — confetti overlay before MCQs */}
      {phase === "celebrating" && (
        <CompletionOverlay
          conceptName={card?.conceptName ?? ""}
          levelNumber={card?.levelNumber ?? 1}
          pointsEarned={completionData?.pointsEarned ?? 0}
          levelUnlocked={completionData?.levelUnlocked ?? false}
          unlockedLevelNumber={completionData?.unlockedLevelNumber ?? null}
          onDone={handleCelebrationDone}
        />
      )}

      {/* Phase: mcq — MCQ flow after celebration */}
      {phase === "mcq" && mcqs && mcqs.length > 0 && (
        <McqFlow
          mcqs={mcqs}
          completionData={completionData}
          onDone={handleMcqDone}
          onClose={onClose}
        />
      )}

      {/* Phase: card — the learning card */}
      {phase === "card" && (
        <>
          <div className="flex items-center justify-between px-5 pt-5 pb-3 shrink-0">
            <div className="flex items-center gap-2">
              {card && (
                <span className="bg-[#c9a84c]/20 text-[#e8d5a3] text-xs font-bold px-2 py-0.5 rounded-full border border-[#c9a84c]/30">
                  L{card.levelNumber}
                </span>
              )}
              {cardLoading ? (
                <Skeleton className="h-5 w-40" />
              ) : (
                <h2
                  className="font-bold text-base text-white"
                  data-testid="text-concept-name"
                >
                  {card?.conceptName}
                </h2>
              )}
            </div>
            <button
              onClick={onClose}
              className="rounded-full p-1.5 hover:bg-white/10 transition-colors"
              data-testid="btn-close-panel"
            >
              <X className="h-4 w-4 text-white/60" />
            </button>
          </div>

          <div className="overflow-y-auto flex-1 px-5 pb-6 space-y-5">
            {cardLoading ? (
              <>
                <Skeleton className="h-24 w-full rounded-xl" />
                <Skeleton className="h-16 w-full rounded-xl" />
                <Skeleton className="h-20 w-full rounded-xl" />
                <Skeleton className="h-16 w-full rounded-xl" />
              </>
            ) : card ? (
              <>
                <section data-testid="section-analogy">
                  <h3 className="text-xs font-semibold text-[#c9a84c]/80 uppercase tracking-wider mb-2">
                    Think of it like this
                  </h3>
                  <p className="text-sm leading-relaxed text-white/80 bg-[#c9a84c]/10 rounded-xl p-4 border border-[#c9a84c]/20">
                    {card.analogy}
                  </p>
                </section>

                <section data-testid="section-bridge">
                  <h3 className="text-xs font-semibold text-[#c9a84c]/80 uppercase tracking-wider mb-2">
                    Now apply it
                  </h3>
                  <p className="text-sm leading-relaxed text-white/80">
                    {card.bridge}
                  </p>
                </section>

                <section data-testid="section-definition">
                  <h3 className="text-xs font-semibold text-[#c9a84c]/80 uppercase tracking-wider mb-2">
                    The real definition
                  </h3>
                  <p className="text-sm leading-relaxed text-[#c9a84c]/70 italic">
                    {card.formalDefinition}
                  </p>
                </section>

                <section data-testid="section-example">
                  <h3 className="text-xs font-semibold text-[#c9a84c]/80 uppercase tracking-wider mb-2">
                    In WhatsApp
                  </h3>
                  <p className="text-sm leading-relaxed text-white/80 bg-[#25D366]/10 rounded-xl p-4 border border-[#25D366]/20">
                    {card.productExample}
                  </p>
                </section>

                {(card.resources?.length ?? 0) > 0 && (
                  <section data-testid="section-resources">
                    <h3 className="text-xs font-semibold text-[#c9a84c]/80 uppercase tracking-wider mb-3">
                      Dig Deeper
                    </h3>
                    <div className="space-y-2">
                      {card.resources?.map((r) => (
                        <a
                          key={r.id}
                          href={r.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-3 p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors group border border-white/10"
                          data-testid={`link-resource-${r.id}`}
                        >
                          <div className="w-8 h-8 rounded-lg bg-[#c9a84c]/20 flex items-center justify-center shrink-0">
                            {r.type === "podcast" ? (
                              <Mic className="h-3.5 w-3.5 text-[#e8d5a3]" />
                            ) : (
                              <BookOpen className="h-3.5 w-3.5 text-[#e8d5a3]" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate text-white/90">
                              {r.title}
                            </p>
                            {r.author && (
                              <p className="text-xs text-white/50">
                                {r.author}
                              </p>
                            )}
                          </div>
                          <ExternalLink className="h-3.5 w-3.5 text-white/40 opacity-0 group-hover:opacity-100 shrink-0 transition-opacity" />
                        </a>
                      ))}
                    </div>
                  </section>
                )}
              </>
            ) : null}
          </div>

          <div className="px-5 pb-6 pt-2 shrink-0 border-t border-[#c9a84c]/20">
            <Button
              onClick={handleGotIt}
              disabled={complete.isPending || cardLoading}
              className="w-full h-12 rounded-xl font-semibold text-base shadow-md bg-[#c9a84c] hover:bg-[#b8973a] text-[#0a2a1a]"
              data-testid="btn-got-it"
            >
              {complete.isPending ? "Saving..." : "I've got it!"}
            </Button>
          </div>
        </>
      )}
    </motion.div>
  );
}

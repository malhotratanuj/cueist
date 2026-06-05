import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Star, Unlock } from "lucide-react";
import { Button } from "@/components/ui/button";
import Confetti from "@/components/Confetti";

interface Props {
  conceptName: string;
  levelNumber: number;
  pointsEarned: number;
  levelUnlocked: boolean;
  unlockedLevelNumber?: number | null;
  onDone: () => void;
}

export function CompletionOverlay({
  conceptName,
  levelNumber,
  pointsEarned,
  levelUnlocked,
  unlockedLevelNumber,
  onDone,
}: Props) {
  const [showConfetti, setShowConfetti] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setShowConfetti(false), 3000);
    return () => clearTimeout(t);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#0a2a1a]/95 backdrop-blur-sm p-8"
      onClick={onDone}
      data-testid="completion-overlay"
    >
      {showConfetti && <Confetti />}

      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.1 }}
        className="text-center"
      >
        <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-xl">
          <Star className="h-10 w-10 text-white fill-white" />
        </div>

        {conceptName && (
          <h2 className="text-2xl font-extrabold mb-1" data-testid="text-completion-concept">
            {conceptName}
          </h2>
        )}
        {levelNumber > 0 && (
          <p className="text-white/60 text-sm mb-4">Level {levelNumber} complete</p>
        )}

        {pointsEarned > 0 && (
          <div
            className="inline-flex items-center gap-2 bg-[#c9a84c]/20 border border-[#c9a84c]/40 text-[#e8d5a3] font-bold px-4 py-2 rounded-full text-lg mb-4"
            data-testid="text-points-earned"
          >
            <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
            +{pointsEarned} points
          </div>
        )}

        {levelUnlocked && unlockedLevelNumber && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="flex items-center gap-2 bg-[#25D366]/15 text-[#25D366] font-semibold px-4 py-2 rounded-full text-sm mt-2"
            data-testid="text-level-unlocked"
          >
            <Unlock className="h-4 w-4" />
            Level {unlockedLevelNumber} Unlocked!
          </motion.div>
        )}

        <p className="text-xs text-white/40 mt-6">Tap anywhere to continue</p>
      </motion.div>
    </motion.div>
  );
}

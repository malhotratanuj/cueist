import { useState, useEffect } from "react";
import { useAuth } from "@clerk/react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";

const STEPS = [
  {
    id: "central",
    title: "Your learning universe",
    body: "This is your learning universe — tap any node to start exploring PM concepts through real products.",
  },
  {
    id: "branch",
    title: "Skill branches",
    body: "Explore different PM skill areas freely. Each branch covers a core skill like Metrics or User Research.",
  },
  {
    id: "concept",
    title: "Concept nodes",
    body: "Complete concepts to earn points and unlock new levels. Each concept teaches through real product stories.",
  },
];

function getSeenKey(userId: string) {
  return `mapro_onboarding_seen_${userId}`;
}

export function OnboardingOverlay() {
  const { userId, isLoaded } = useAuth();

  // Initialize to "not seen" — the effect below will update once Clerk resolves.
  // We do NOT read from localStorage in the useState initializer because userId
  // is null on first render (Clerk is still loading), which would permanently
  // set seen=true via the null-key guard.
  const [seen, setSeen] = useState(false);
  const [step, setStep] = useState(0);

  // Once Clerk has loaded and we know the userId, check localStorage.
  // If the user has already seen the tour, mark as seen so we skip it.
  useEffect(() => {
    if (!isLoaded) return;
    if (!userId) {
      // Not signed in — guests never see the tour
      setSeen(true);
      return;
    }
    const alreadySeen = localStorage.getItem(getSeenKey(userId)) === "true";
    setSeen(alreadySeen);
  }, [isLoaded, userId]);

  if (!isLoaded || !userId || seen) return null;

  function handleNext() {
    if (step + 1 >= STEPS.length) {
      finish();
    } else {
      setStep((s) => s + 1);
    }
  }

  function finish() {
    if (userId) localStorage.setItem(getSeenKey(userId), "true");
    setSeen(true);
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 z-30 pointer-events-none"
      >
        <div className="absolute inset-0 bg-black/30" />

        <motion.div
          key={step}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="absolute bottom-24 left-4 right-4 bg-white rounded-2xl p-5 shadow-2xl pointer-events-auto"
          data-testid={`onboarding-step-${step}`}
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex gap-1">
              {STEPS.map((_, i) => (
                <div
                  key={i}
                  className={`h-1.5 w-6 rounded-full transition-colors ${i <= step ? "bg-primary" : "bg-slate-200"}`}
                />
              ))}
            </div>
            <button
              onClick={finish}
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
              data-testid="btn-skip-tour"
            >
              Skip tour
            </button>
          </div>
          <h3 className="font-bold text-base mb-1">{STEPS[step].title}</h3>
          <p className="text-sm text-muted-foreground leading-relaxed mb-4">
            {STEPS[step].body}
          </p>
          <Button
            onClick={handleNext}
            className="w-full rounded-xl"
            data-testid="btn-onboarding-next"
          >
            {step + 1 >= STEPS.length ? "Let's go" : "Next"}
          </Button>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

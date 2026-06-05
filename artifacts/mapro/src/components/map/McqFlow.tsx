import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, XCircle, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  useSubmitMcqAnswer,
  type McqQuestion,
} from "@workspace/api-client-react";
import { CompletionOverlay } from "./CompletionOverlay";

interface Props {
  mcqs: McqQuestion[];
  completionData: {
    pointsEarned: number;
    totalPoints: number;
    badgesAwarded: Array<{ id: number; name: string; description: string; branchName: string; levelNumber: number }>;
    levelUnlocked: boolean;
    unlockedLevelNumber?: number | null;
  } | null;
  onDone: () => void;
  onClose: () => void;
}

type Option = "a" | "b" | "c" | "d";

interface Feedback {
  correct: boolean;
  correctOption: Option;
  explanation: string;
  pointsEarned: number;
}

export function McqFlow({ mcqs, completionData, onDone, onClose }: Props) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<Option | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [showCompletion, setShowCompletion] = useState(false);

  const submit = useSubmitMcqAnswer();

  const current = mcqs[currentIndex];

  if (!current) {
    onDone();
    return null;
  }

  if (showCompletion && completionData) {
    return (
      <CompletionOverlay
        conceptName=""
        levelNumber={0}
        pointsEarned={completionData.pointsEarned}
        levelUnlocked={completionData.levelUnlocked}
        unlockedLevelNumber={completionData.unlockedLevelNumber}
        onDone={onDone}
      />
    );
  }

  const options: Array<{ key: Option; label: string; text: string }> = [
    { key: "a", label: "A", text: current.optionA },
    { key: "b", label: "B", text: current.optionB },
    { key: "c", label: "C", text: current.optionC },
    { key: "d", label: "D", text: current.optionD },
  ];

  async function handleSelect(option: Option) {
    if (feedback || submit.isPending) return;
    setSelectedOption(option);
    try {
      const result = await submit.mutateAsync({
        data: { mcqId: current.id, selectedOption: option },
      });
      setFeedback(result as Feedback);
    } catch {
      setFeedback({
        correct: false,
        correctOption: "a",
        explanation: "Could not submit answer.",
        pointsEarned: 0,
      });
    }
  }

  function handleNext() {
    if (currentIndex + 1 >= mcqs.length) {
      if (completionData) {
        setShowCompletion(true);
      } else {
        onDone();
      }
    } else {
      setCurrentIndex((i) => i + 1);
      setSelectedOption(null);
      setFeedback(null);
    }
  }

  function optionStyle(key: Option) {
    if (!feedback) return "border-white/15 bg-white/5 hover:border-[#c9a84c]/50 hover:bg-[#c9a84c]/10 text-white/90";
    if (key === feedback.correctOption) return "border-emerald-500 bg-emerald-500/15 text-white/90";
    if (key === selectedOption && !feedback.correct) return "border-red-400 bg-red-500/15 text-white/90";
    return "border-white/10 bg-white/[0.03] opacity-50 text-white/60";
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-5 pt-5 pb-2 shrink-0">
        <span className="text-sm font-medium text-white/60">
          Question {currentIndex + 1} of {mcqs.length}
        </span>
        <div className="flex gap-1">
          {mcqs.map((_, i) => (
            <div
              key={i}
              className={`h-1.5 w-6 rounded-full transition-colors ${
                i < currentIndex
                  ? "bg-[#c9a84c]"
                  : i === currentIndex
                  ? "bg-[#c9a84c]/50"
                  : "bg-white/15"
              }`}
            />
          ))}
        </div>
      </div>

      <div className="overflow-y-auto flex-1 px-5 py-4">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentIndex}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
          >
            <p className="text-base font-semibold leading-snug mb-5 text-white" data-testid="text-mcq-question">
              {current.question}
            </p>

            <div className="space-y-2.5">
              {options.map(({ key, label, text }) => (
                <button
                  key={key}
                  onClick={() => handleSelect(key)}
                  disabled={!!feedback}
                  className={`w-full flex items-start gap-3 p-3.5 rounded-xl border-2 text-left transition-all ${optionStyle(key)}`}
                  data-testid={`btn-option-${key}`}
                >
                  <span className="shrink-0 w-6 h-6 rounded-full border-2 border-current flex items-center justify-center text-xs font-bold mt-0.5">
                    {label}
                  </span>
                  <span className="text-sm leading-snug">{text}</span>
                  {feedback && key === feedback.correctOption && (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 ml-auto mt-0.5" />
                  )}
                  {feedback && key === selectedOption && !feedback.correct && (
                    <XCircle className="h-4 w-4 text-red-400 shrink-0 ml-auto mt-0.5" />
                  )}
                </button>
              ))}
            </div>

            <AnimatePresence>
              {feedback && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`mt-4 p-4 rounded-xl ${
                    feedback.correct ? "bg-emerald-500/15 border border-emerald-500/30" : "bg-red-500/15 border border-red-500/30"
                  }`}
                  data-testid="mcq-feedback"
                >
                  <p className={`text-sm font-semibold mb-1 ${feedback.correct ? "text-emerald-400" : "text-red-400"}`}>
                    {feedback.correct ? `+${feedback.pointsEarned} pts` : "Not quite"}
                  </p>
                  <p className="text-sm text-white/80">{feedback.explanation}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </AnimatePresence>
      </div>

      {feedback && (
        <div className="px-5 pb-6 pt-2 shrink-0 border-t">
          <Button
            onClick={handleNext}
            className="w-full h-12 rounded-xl font-semibold"
            data-testid="btn-next-question"
          >
            {currentIndex + 1 >= mcqs.length ? "Finish" : "Next"}
            <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
      )}
    </div>
  );
}

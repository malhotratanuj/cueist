import { motion, AnimatePresence } from "framer-motion";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

interface Props {
  open: boolean;
  onClose: () => void;
}

export function GuestGateModal({ open, onClose }: Props) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 z-40 flex items-end justify-center bg-black/40 backdrop-blur-sm"
          onClick={onClose}
          data-testid="guest-gate-overlay"
        >
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full bg-white rounded-t-3xl p-6 pb-10 shadow-2xl"
            data-testid="guest-gate-modal"
          >
            <div className="flex justify-end mb-2">
              <button onClick={onClose} className="rounded-full p-1.5 hover:bg-slate-100" data-testid="btn-close-guest-gate">
                <X className="h-4 w-4 text-muted-foreground" />
              </button>
            </div>
            <h2 className="text-xl font-extrabold mb-2">Unlock all branches</h2>
            <p className="text-sm text-muted-foreground mb-6 leading-relaxed">
              Sign up to explore all PM skill areas and save your progress. Free, always.
            </p>
            <div className="space-y-2">
              <Button asChild className="w-full h-12 rounded-xl font-semibold" data-testid="btn-guest-signup">
                <Link href="/sign-up">Create Free Account</Link>
              </Button>
              <Button asChild variant="ghost" className="w-full h-12 rounded-xl" data-testid="btn-guest-signin">
                <Link href="/sign-in">Sign In</Link>
              </Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

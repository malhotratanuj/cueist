import { motion } from "framer-motion";
import { Award } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  badge: { id: number; name: string; description: string };
  onClose: () => void;
}

export function BadgeModal({ badge, onClose }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-8"
      data-testid="badge-modal"
    >
      <motion.div
        initial={{ scale: 0.7, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.7, opacity: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 25 }}
        className="bg-white rounded-3xl p-8 text-center shadow-2xl max-w-sm w-full"
      >
        <div className="w-24 h-24 mx-auto mb-5 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg">
          <Award className="h-12 w-12 text-white" />
        </div>
        <p className="text-xs font-semibold text-primary uppercase tracking-wider mb-2">
          Badge Earned!
        </p>
        <h2 className="text-2xl font-extrabold mb-2" data-testid="text-badge-name">
          {badge.name}
        </h2>
        <p className="text-sm text-muted-foreground mb-8" data-testid="text-badge-description">
          {badge.description}
        </p>
        <Button
          onClick={onClose}
          className="w-full h-12 rounded-xl font-semibold"
          data-testid="btn-badge-close"
        >
          Back to Map
        </Button>
      </motion.div>
    </motion.div>
  );
}

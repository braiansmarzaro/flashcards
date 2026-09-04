"use client";

import { motion } from "framer-motion";

interface ProgressGlowProps {
  current: number;
  total: number;
}

export default function ProgressGlow({ current, total }: ProgressGlowProps) {
  const progress = total > 0 ? Math.min(1, Math.max(0, current / total)) : 0;
  const percentage = Math.round(progress * 100);

  return (
    <div
      className="relative h-1 w-full overflow-hidden bg-charcoal-800"
      role="progressbar"
      aria-label="Study progress"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percentage}
    >
      <motion.div
        className="absolute inset-y-0 left-0 bg-gradient-to-r from-emerald-glow to-emerald"
        initial={{ width: "0%" }}
        animate={{ width: `${percentage}%` }}
        transition={{ type: "spring", stiffness: 200, damping: 30 }}
        style={{
          boxShadow: "0 0 12px rgba(16, 185, 129, 0.6)",
        }}
      />
    </div>
  );
}

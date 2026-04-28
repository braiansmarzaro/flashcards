"use client";

import { motion } from "framer-motion";

interface ProgressGlowProps {
  current: number;
  total: number;
}

export default function ProgressGlow({ current, total }: ProgressGlowProps) {
  const progress = total > 0 ? current / total : 0;

  return (
    <div className="relative h-1 w-full overflow-hidden bg-charcoal-800">
      <motion.div
        className="absolute inset-y-0 left-0 bg-gradient-to-r from-emerald-glow to-emerald"
        initial={{ width: "0%" }}
        animate={{ width: `${progress * 100}%` }}
        transition={{ type: "spring", stiffness: 200, damping: 30 }}
        style={{
          boxShadow: "0 0 12px rgba(16, 185, 129, 0.6)",
        }}
      />
    </div>
  );
}

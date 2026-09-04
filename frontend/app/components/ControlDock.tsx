"use client";

import type { Rating } from "../lib/domain/types";
import { ArrowLeft, Check, RotateCcw, Zap } from "lucide-react";

interface ControlDockProps {
  onRate: (rating: Rating) => void;
  onFlip: () => void;
  disabled: boolean;
}

export default function ControlDock({ onRate, onFlip, disabled }: ControlDockProps) {
  const buttons: { rating: Rating; label: string; key: string; icon: React.ReactNode; color: string }[] = [
    {
      rating: "hard",
      label: "Hard",
      key: "1",
      icon: <ArrowLeft size={20} />,
      color: "text-amber border-amber/30 bg-amber/5 hover:bg-amber/10",
    },
    {
      rating: "good",
      label: "Good",
      key: "2",
      icon: <Check size={20} />,
      color: "text-emerald border-emerald/30 bg-emerald/5 hover:bg-emerald/10",
    },
    {
      rating: "easy",
      label: "Easy",
      key: "3",
      icon: <Zap size={20} />,
      color: "text-sky border-sky/30 bg-sky/5 hover:bg-sky/10",
    },
  ];

  return (
    <div className="flex items-center justify-center gap-3 px-4 pb-6 pt-3">
      <button
        type="button"
        disabled={disabled}
        onClick={onFlip}
        aria-label="Flip card"
        aria-keyshortcuts="Space"
        className="flex h-12 w-12 items-center justify-center rounded-xl border border-charcoal-600/40 text-white/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald disabled:opacity-30"
      >
        <RotateCcw size={19} />
      </button>
      {buttons.map(({ rating, label, key, icon, color }) => (
        <button
          type="button"
          key={rating}
          disabled={disabled}
          onClick={() => onRate(rating)}
          aria-keyshortcuts={key}
          className={`flex min-w-16 flex-col items-center gap-1 rounded-xl border px-4 py-2.5 backdrop-blur-md transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald active:scale-95 disabled:opacity-30 ${color}`}
        >
          {icon}
          <span className="text-xs font-medium">{label}</span>
          <kbd className="hidden text-[10px] opacity-40 sm:block">{key}</kbd>
        </button>
      ))}
    </div>
  );
}

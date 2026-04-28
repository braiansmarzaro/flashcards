"use client";

import { SwipeRating } from "../lib/types";
import { ArrowLeft, Check, Zap } from "lucide-react";

interface ControlDockProps {
  onRate: (rating: SwipeRating) => void;
  onFlip: () => void;
  disabled: boolean;
}

export default function ControlDock({ onRate, disabled }: ControlDockProps) {
  const buttons: { rating: SwipeRating; label: string; key: string; icon: React.ReactNode; color: string }[] = [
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
    <div className="flex items-center justify-center gap-4 px-6 pb-8 pt-4">
      {buttons.map(({ rating, label, key, icon, color }) => (
        <button
          key={rating}
          disabled={disabled}
          onClick={() => onRate(rating)}
          className={`flex flex-col items-center gap-1 rounded-2xl border px-6 py-3 backdrop-blur-md transition-all active:scale-95 disabled:opacity-30 ${color}`}
        >
          {icon}
          <span className="text-xs font-medium">{label}</span>
          <kbd className="hidden text-[10px] opacity-40 sm:block">{key}</kbd>
        </button>
      ))}
    </div>
  );
}

"use client";

import { motion, useMotionValue, useTransform, PanInfo } from "framer-motion";
import { useState, useCallback } from "react";
import { Flashcard as FlashcardType, SwipeRating } from "../lib/types";
import MarkdownRenderer from "./MarkdownRenderer";

const SWIPE_THRESHOLD = 120;
const SWIPE_UP_THRESHOLD = -100;

interface FlashcardProps {
  card: FlashcardType;
  onRate: (rating: SwipeRating) => void;
  isTop: boolean;
  stackIndex: number;
}

function triggerHaptic(ms = 10) {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    navigator.vibrate(ms);
  }
}

export default function Flashcard({ card, onRate, isTop, stackIndex }: FlashcardProps) {
  const [isFlipped, setIsFlipped] = useState(false);
  const [exiting, setExiting] = useState<SwipeRating | null>(null);

  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const rotateZ = useTransform(x, [-300, 0, 300], [-18, 0, 18]);
  const opacity = useTransform(
    x,
    [-300, -150, 0, 150, 300],
    [0.5, 0.8, 1, 0.8, 0.5]
  );

  // Swipe direction indicators
  const hardOpacity = useTransform(x, [-150, -50], [1, 0]);
  const goodOpacity = useTransform(x, [50, 150], [0, 1]);
  const easyOpacity = useTransform(y, [-120, -40], [1, 0]);

  const handleFlip = useCallback(() => {
    if (!isTop) return;
    setIsFlipped((f) => !f);
    triggerHaptic();
  }, [isTop]);

  const handleDragEnd = useCallback(
    (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
      const { offset, velocity } = info;

      // Swipe up (easy)
      if (offset.y < SWIPE_UP_THRESHOLD && Math.abs(offset.x) < 80) {
        setExiting("easy");
        triggerHaptic(20);
        setTimeout(() => onRate("easy"), 300);
        return;
      }
      // Swipe right (good)
      if (offset.x > SWIPE_THRESHOLD || velocity.x > 500) {
        setExiting("good");
        triggerHaptic(15);
        setTimeout(() => onRate("good"), 300);
        return;
      }
      // Swipe left (hard)
      if (offset.x < -SWIPE_THRESHOLD || velocity.x < -500) {
        setExiting("hard");
        triggerHaptic(15);
        setTimeout(() => onRate("hard"), 300);
        return;
      }
    },
    [onRate]
  );

  const exitVariants: Record<SwipeRating, { x: number; y: number; rotate: number }> = {
    hard: { x: -600, y: 40, rotate: -30 },
    good: { x: 600, y: 40, rotate: 30 },
    easy: { x: 0, y: -600, rotate: 0 },
  };

  const stackScale = 1 - stackIndex * 0.05;
  const stackY = stackIndex * 8;

  return (
    <motion.div
      className="absolute inset-0 flex items-center justify-center"
      style={{
        zIndex: 10 - stackIndex,
      }}
      initial={stackIndex === 0 ? { scale: 0.8, y: 60, opacity: 0 } : false}
      animate={
        exiting
          ? {
              ...exitVariants[exiting],
              opacity: 0,
              transition: { type: "spring", stiffness: 200, damping: 30 },
            }
          : {
              scale: stackScale,
              y: stackY,
              opacity: stackIndex > 2 ? 0 : 1 - stackIndex * 0.2,
              transition: { type: "spring", stiffness: 300, damping: 30 },
            }
      }
    >
      <motion.div
        className="relative w-[min(85vw,380px)] cursor-grab active:cursor-grabbing"
        style={isTop ? { x, y, rotateZ, opacity } : {}}
        drag={isTop && !exiting}
        dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
        dragElastic={0.9}
        onDragEnd={isTop ? handleDragEnd : undefined}
        whileDrag={{ scale: 1.04 }}
      >
        {/* Swipe direction labels */}
        {isTop && (
          <>
            <motion.div
              className="absolute -left-2 top-6 z-20 rounded-lg border-2 border-amber bg-amber/10 px-3 py-1 text-sm font-bold text-amber -rotate-12"
              style={{ opacity: hardOpacity }}
            >
              HARD
            </motion.div>
            <motion.div
              className="absolute -right-2 top-6 z-20 rounded-lg border-2 border-emerald bg-emerald/10 px-3 py-1 text-sm font-bold text-emerald rotate-12"
              style={{ opacity: goodOpacity }}
            >
              GOOD
            </motion.div>
            <motion.div
              className="absolute left-1/2 -top-2 z-20 -translate-x-1/2 rounded-lg border-2 border-sky bg-sky/10 px-3 py-1 text-sm font-bold text-sky"
              style={{ opacity: easyOpacity }}
            >
              EASY
            </motion.div>
          </>
        )}

        {/* 3D Flip Card */}
        <div
          className="perspective-1000 h-[420px] w-full"
          onClick={handleFlip}
        >
          <motion.div
            className="relative h-full w-full"
            animate={{ rotateY: isFlipped ? 180 : 0 }}
            transition={{ type: "spring", stiffness: 400, damping: 35 }}
            style={{ transformStyle: "preserve-3d" }}
          >
            {/* Front */}
            <div className="backface-hidden absolute inset-0 flex flex-col items-center justify-center rounded-3xl border border-charcoal-600/50 bg-charcoal-800 p-8 shadow-[0_0_40px_rgba(16,185,129,0.08)]">
              <span className="mb-4 text-xs font-medium uppercase tracking-widest text-emerald/60">
                Question
              </span>
              <MarkdownRenderer
                content={card.front}
                className="text-center text-xl font-semibold leading-relaxed text-white/90"
              />
              <span className="mt-8 text-xs text-charcoal-600">
                Tap to reveal
              </span>
            </div>

            {/* Back */}
            <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col items-center justify-center rounded-3xl border border-emerald/20 bg-charcoal-800 p-8 shadow-[0_0_40px_rgba(16,185,129,0.12)]">
              <span className="mb-4 text-xs font-medium uppercase tracking-widest text-emerald/60">
                Answer
              </span>
              <MarkdownRenderer
                content={card.back}
                className="text-center text-base leading-relaxed text-white/80"
              />
              <span className="mt-6 text-xs text-charcoal-600">
                Swipe to rate
              </span>
            </div>
          </motion.div>
        </div>
      </motion.div>
    </motion.div>
  );
}

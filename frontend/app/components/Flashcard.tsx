"use client";

import { motion, useMotionValue, useReducedMotion, useTransform, PanInfo } from "framer-motion";
import { useState, useCallback } from "react";
import type { Card, CardSide, Rating } from "../lib/domain/types";
import { triggerHaptic } from "../lib/browser-feedback";
import { getCardBack, getCardFront } from "../lib/domain/cards";
import MarkdownRenderer from "./MarkdownRenderer";

const SWIPE_THRESHOLD = 120;
const SWIPE_UP_THRESHOLD = -100;

interface FlashcardProps {
  card: Card;
  side: CardSide;
  onFlip: () => void;
  onRate: (rating: Rating) => void;
  isTop: boolean;
  stackIndex: number;
  disabled: boolean;
}

export default function Flashcard({ card, side, onFlip, onRate, isTop, stackIndex, disabled }: FlashcardProps) {
  const [exiting, setExiting] = useState<Rating | null>(null);
  const reduceMotion = useReducedMotion();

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
    if (!isTop || disabled) return;
    onFlip();
    triggerHaptic();
  }, [disabled, isTop, onFlip]);

  const handleDragEnd = useCallback(
    (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
      const { offset, velocity } = info;

      // Swipe up (easy)
      if (offset.y < SWIPE_UP_THRESHOLD && Math.abs(offset.x) < 80) {
        setExiting("easy");
        triggerHaptic(20);
        setTimeout(() => onRate("easy"), reduceMotion ? 0 : 300);
        return;
      }
      // Swipe right (good)
      if (offset.x > SWIPE_THRESHOLD || velocity.x > 500) {
        setExiting("good");
        triggerHaptic(15);
        setTimeout(() => onRate("good"), reduceMotion ? 0 : 300);
        return;
      }
      // Swipe left (hard)
      if (offset.x < -SWIPE_THRESHOLD || velocity.x < -500) {
        setExiting("hard");
        triggerHaptic(15);
        setTimeout(() => onRate("hard"), reduceMotion ? 0 : 300);
        return;
      }
    },
    [onRate, reduceMotion]
  );

  const exitVariants: Record<Rating, { x: number; y: number; rotate: number }> = {
    hard: { x: -600, y: 40, rotate: -30 },
    good: { x: 600, y: 40, rotate: 30 },
    easy: { x: 0, y: -600, rotate: 0 },
  };

  const stackScale = 1 - stackIndex * 0.05;
  const stackY = stackIndex * 8;
  const isCorrection = card.kind === "phrase-correction";
  const isCompletion = isCorrection && card.incorrectPhrase.includes("_____");
  const frontLabel = isCompletion ? "Phrase à compléter" : isCorrection ? "Phrase à corriger" : "Mot français";
  const backLabel = isCompletion ? "Réponse et explication" : isCorrection ? "Correction et explication" : "Explication en français";
  const revealLabel = isCompletion ? "Reveal completed French phrase" : isCorrection ? "Reveal French correction" : "Reveal French explanation";
  const concealLabel = isCompletion ? "Show incomplete French phrase" : isCorrection ? "Show incorrect French phrase" : "Show French word";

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
        drag={isTop && !exiting && !disabled}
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
          className="perspective-1000 h-[min(420px,58dvh)] w-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald"
          onClick={handleFlip}
          role={isTop ? "button" : "presentation"}
          aria-label={isTop ? (side === "front" ? revealLabel : concealLabel) : undefined}
          aria-hidden={!isTop}
          tabIndex={isTop ? 0 : -1}
        >
          <motion.div
            className="relative h-full w-full"
            animate={{ rotateY: side === "back" ? 180 : 0 }}
            transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 400, damping: 35 }}
            style={{ transformStyle: "preserve-3d" }}
          >
            {/* Front */}
            <div className="backface-hidden absolute inset-0 flex flex-col items-center justify-center rounded-3xl border border-charcoal-600/50 bg-charcoal-800 p-8 shadow-[0_0_40px_rgba(16,185,129,0.08)]">
              <span className="mb-4 text-xs font-medium uppercase tracking-widest text-emerald/60">
                {frontLabel}
              </span>
              {card.cefrLevel && <span className="mb-3 rounded border border-white/15 px-2 py-0.5 text-xs text-white/60">{card.cefrLevel}</span>}
              <div lang="fr">
                <MarkdownRenderer
                  content={getCardFront(card)}
                  className="study-content text-center text-xl font-semibold leading-relaxed text-white/90"
                />
              </div>
              <span className="mt-8 text-xs text-charcoal-600">
                Tap to reveal the explanation
              </span>
            </div>

            {/* Back */}
            <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col items-center justify-center rounded-3xl border border-emerald/20 bg-charcoal-800 p-8 shadow-[0_0_40px_rgba(16,185,129,0.12)]">
              <span className="mb-4 text-xs font-medium uppercase tracking-widest text-emerald/60">
                {backLabel}
              </span>
              {card.cefrLevel && <span className="mb-3 rounded border border-white/15 px-2 py-0.5 text-xs text-white/60">{card.cefrLevel}</span>}
              <div lang="fr">
                {isCorrection ? (
                  <>
                    <MarkdownRenderer content={card.correctedPhrase} className="study-content text-center text-lg font-semibold leading-relaxed text-white/90" />
                    <MarkdownRenderer content={card.explanation} className="study-content mt-4 text-center text-base leading-relaxed text-white/70" />
                  </>
                ) : (
                  <MarkdownRenderer content={getCardBack(card)} className="study-content text-center text-base leading-relaxed text-white/80" />
                )}
              </div>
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

"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Flashcard } from "./lib/types";
import { loadCards, addCard, deleteCard } from "./lib/storage";
import { Play, Plus, Trash2, X, Layers } from "lucide-react";
import Link from "next/link";

export default function Home() {
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");

  useEffect(() => {
    setCards(loadCards());
  }, []);

  const handleAdd = () => {
    if (!front.trim() || !back.trim()) return;
    addCard(front.trim(), back.trim());
    setCards(loadCards());
    setFront("");
    setBack("");
    setShowAdd(false);
  };

  const handleDelete = (id: string) => {
    deleteCard(id);
    setCards(loadCards());
  };

  const studyCount = cards.filter((c) => !c.mastered).length;

  return (
    <div className="flex min-h-dvh flex-col bg-charcoal-900">
      {/* Header */}
      <header className="flex items-center justify-between px-6 pb-4 pt-12">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Flux<span className="text-emerald">Flash</span>
          </h1>
          <p className="mt-1 text-xs text-white/30">Deep Focus Study</p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-charcoal-600/30 bg-charcoal-800 px-3 py-1.5">
          <Layers size={14} className="text-emerald/60" />
          <span className="text-sm font-medium text-white/60">{cards.length}</span>
        </div>
      </header>

      {/* Study CTA */}
      <div className="px-6 py-4">
        <Link href="/study">
          <motion.div
            className="flex items-center justify-between rounded-3xl border border-emerald/20 bg-gradient-to-br from-charcoal-800 to-charcoal-700 p-6 shadow-[0_0_40px_rgba(16,185,129,0.1)]"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <div>
              <h2 className="text-lg font-semibold text-white">Deep Focus Mode</h2>
              <p className="mt-1 text-sm text-white/40">
                {studyCount > 0
                  ? `${studyCount} card${studyCount !== 1 ? "s" : ""} ready to study`
                  : "All cards mastered!"}
              </p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald/10">
              <Play size={20} className="text-emerald" />
            </div>
          </motion.div>
        </Link>
      </div>

      {/* Cards List */}
      <div className="flex flex-1 flex-col px-6 pb-24">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-medium text-white/40">Your Cards</h3>
          <button
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-1.5 rounded-xl border border-charcoal-600/30 bg-charcoal-800 px-3 py-1.5 text-xs text-white/50 transition-colors hover:text-white"
          >
            <Plus size={14} />
            Add Card
          </button>
        </div>

        <div className="flex flex-col gap-2">
          {cards.map((card) => (
            <motion.div
              key={card.id}
              layout
              className="group flex items-start justify-between rounded-2xl border border-charcoal-600/20 bg-charcoal-800/60 p-4"
            >
              <div className="flex-1 pr-4">
                <p className="text-sm font-medium text-white/80">
                  {card.front.replace(/\*\*(.*?)\*\*/g, "$1")}
                </p>
                {card.mastered && (
                  <span className="mt-1 inline-block rounded-full bg-sky/10 px-2 py-0.5 text-[10px] text-sky">
                    Mastered
                  </span>
                )}
              </div>
              <button
                onClick={() => handleDelete(card.id)}
                className="rounded-lg p-1.5 text-white/20 transition-colors hover:text-red-400"
              >
                <Trash2 size={14} />
              </button>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Quick-Add Modal */}
      <AnimatePresence>
        {showAdd && (
          <motion.div
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowAdd(false)}
          >
            <motion.div
              className="w-full max-w-md rounded-t-3xl border border-charcoal-600/30 bg-charcoal-800 p-6 sm:rounded-3xl"
              initial={{ y: 100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 100, opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-6 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-white">New Card</h3>
                <button
                  onClick={() => setShowAdd(false)}
                  className="rounded-lg p-1 text-white/30 hover:text-white/60"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="flex flex-col gap-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-white/40">
                    Front (Question)
                  </label>
                  <textarea
                    value={front}
                    onChange={(e) => setFront(e.target.value)}
                    placeholder="Enter your question..."
                    rows={3}
                    className="w-full resize-none rounded-xl border border-charcoal-600/30 bg-charcoal-900 p-3 text-sm text-white placeholder:text-white/20 focus:border-emerald/30 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-white/40">
                    Back (Answer)
                  </label>
                  <textarea
                    value={back}
                    onChange={(e) => setBack(e.target.value)}
                    placeholder="Enter the answer..."
                    rows={4}
                    className="w-full resize-none rounded-xl border border-charcoal-600/30 bg-charcoal-900 p-3 text-sm text-white placeholder:text-white/20 focus:border-emerald/30 focus:outline-none"
                  />
                </div>
                <button
                  onClick={handleAdd}
                  disabled={!front.trim() || !back.trim()}
                  className="mt-2 w-full rounded-xl bg-emerald/10 py-3 text-sm font-medium text-emerald transition-colors hover:bg-emerald/20 disabled:opacity-30"
                >
                  Add Card
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

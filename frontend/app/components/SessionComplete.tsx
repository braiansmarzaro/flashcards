"use client";

import { motion } from "framer-motion";
import { StudySession } from "../lib/types";
import { Trophy, Flame, Brain, ArrowLeft } from "lucide-react";
import Link from "next/link";

interface SessionCompleteProps {
  session: StudySession;
}

export default function SessionComplete({ session }: SessionCompleteProps) {
  const stats = [
    { label: "Cards Studied", value: session.totalCards, icon: <Brain size={24} />, color: "text-emerald" },
    { label: "Mastered", value: session.mastered, icon: <Trophy size={24} />, color: "text-sky" },
    { label: "Good", value: session.good, icon: <Flame size={24} />, color: "text-emerald" },
    { label: "Needs Review", value: session.hard, icon: <ArrowLeft size={24} />, color: "text-amber" },
  ];

  return (
    <motion.div
      className="flex min-h-dvh flex-col items-center justify-center gap-8 px-6"
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: "spring", stiffness: 200, damping: 25 }}
    >
      {/* Ambient glow */}
      <motion.div
        className="absolute inset-0 -z-10"
        animate={{ opacity: [0.3, 0.6, 0.3] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
      >
        <div className="absolute left-1/2 top-1/3 h-64 w-64 -translate-x-1/2 rounded-full bg-emerald/10 blur-[100px]" />
        <div className="absolute left-1/3 top-1/2 h-48 w-48 rounded-full bg-sky/8 blur-[80px]" />
      </motion.div>

      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2 }}
      >
        <h1 className="text-center text-3xl font-bold text-white">
          Session Complete
        </h1>
        <p className="mt-2 text-center text-sm text-white/50">
          Great focus session! Here&apos;s your summary.
        </p>
      </motion.div>

      <div className="grid w-full max-w-xs grid-cols-2 gap-4">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            className="flex flex-col items-center gap-2 rounded-2xl border border-charcoal-600/30 bg-charcoal-800/80 p-4 backdrop-blur-md"
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 + i * 0.1, type: "spring", stiffness: 200, damping: 25 }}
          >
            <span className={stat.color}>{stat.icon}</span>
            <span className="text-2xl font-bold text-white">{stat.value}</span>
            <span className="text-xs text-white/40">{stat.label}</span>
          </motion.div>
        ))}
      </div>

      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.8 }}
        className="flex gap-4"
      >
        <Link
          href="/"
          className="rounded-2xl border border-charcoal-600/30 bg-charcoal-800 px-6 py-3 text-sm font-medium text-white/70 transition-colors hover:text-white"
        >
          Dashboard
        </Link>
      </motion.div>
    </motion.div>
  );
}

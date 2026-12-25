"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Code2, Flame, GitCommit, SearchCheck } from "lucide-react";

const LOADING_STEPS = [
  {
    icon: SearchCheck,
    title: "Fetching public repositories...",
    subtitle: "Skipping forks so you can't take credit for someone else's code.",
  },
  {
    icon: GitCommit,
    title: "Inspecting recent commit history...",
    subtitle: "Counting how many times you committed 'fix', 'asdf', or 'final_v2'.",
  },
  {
    icon: Code2,
    title: "Sampling core source files...",
    subtitle: "Evaluating real architecture vs. tutorial copy-paste.",
  },
  {
    icon: Flame,
    title: "Preheating the roast & calibrating roadmap...",
    subtitle: "Turning your codebase into comedic gold and Staff Engineer advice.",
  },
];

export function LoadingState() {
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setStepIndex((prev) => (prev + 1) % LOADING_STEPS.length);
    }, 2400);
    return () => clearInterval(interval);
  }, []);

  const current = LOADING_STEPS[stepIndex];
  const Icon = current.icon;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.97 }}
      className="w-full max-w-2xl mx-auto mt-8 rounded-2xl border border-orange-500/25 bg-zinc-900/70 backdrop-blur-xl p-8 text-center shadow-xl shadow-orange-950/20"
    >
      <div className="relative mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500/20 to-red-600/20 border border-orange-500/30">
        <motion.div
          animate={{ rotate: [0, 8, -8, 0], scale: [1, 1.08, 1] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
        >
          <Icon className="w-8 h-8 text-orange-400" />
        </motion.div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={stepIndex}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25 }}
        >
          <h3 className="text-lg font-semibold text-zinc-100">{current.title}</h3>
          <p className="mt-1.5 text-sm text-zinc-400">{current.subtitle}</p>
        </motion.div>
      </AnimatePresence>

      {/* Step progress indicators */}
      <div className="mt-6 flex items-center justify-center gap-2">
        {LOADING_STEPS.map((_, idx) => (
          <span
            key={idx}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              idx === stepIndex
                ? "w-8 bg-gradient-to-r from-orange-500 to-red-500"
                : idx < stepIndex
                  ? "w-3 bg-orange-500/50"
                  : "w-3 bg-zinc-800"
            }`}
          />
        ))}
      </div>
    </motion.div>
  );
}

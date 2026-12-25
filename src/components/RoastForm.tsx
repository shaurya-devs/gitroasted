"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  Flame,
  GitBranch,
  Globe,
  MessageSquarePlus,
  Sparkles,
} from "lucide-react";
import type { RoastLanguage } from "@/types/analysis";

interface RoastFormProps {
  onSubmit: (payload: {
    input: string;
    language: RoastLanguage;
    extraContext: string;
  }) => void;
  isLoading: boolean;
}

const LANGUAGES: Array<{ value: RoastLanguage; label: string; hint: string }> = [
  { value: "English", label: "English", hint: "Sharp tech roast" },
  { value: "Hinglish", label: "Hinglish", hint: "Desi dev banter" },
  { value: "Hindi", label: "Hindi", hint: "हिन्दी रोस्ट" },
];

const EXAMPLE_PROFILES = ["torvalds", "gaearon", "sindresorhus"];

export function RoastForm({ onSubmit, isLoading }: RoastFormProps) {
  const [input, setInput] = useState("");
  const [language, setLanguage] = useState<RoastLanguage>("English");
  const [showContext, setShowContext] = useState(false);
  const [extraContext, setExtraContext] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    onSubmit({ input: input.trim(), language, extraContext: extraContext.trim() });
  }

  return (
    <motion.form
      onSubmit={handleSubmit}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="w-full max-w-2xl mx-auto rounded-2xl border border-zinc-800/90 bg-zinc-900/75 backdrop-blur-xl p-5 sm:p-7 shadow-2xl shadow-black/50"
    >
      {/* GitHub Input */}
      <label
        htmlFor="github-input"
        className="block text-xs font-mono uppercase tracking-wider text-zinc-400 mb-2"
      >
        GitHub Username or Profile URL
      </label>
      <div className="relative flex items-center">
        <GitBranch className="w-5 h-5 text-zinc-500 absolute left-3.5 pointer-events-none" />
        <input
          id="github-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="e.g. octocat or https://github.com/octocat"
          disabled={isLoading}
          autoComplete="off"
          spellCheck={false}
          className="w-full rounded-xl border border-zinc-700/80 bg-zinc-950/90 pl-11 pr-4 py-3.5 text-sm sm:text-base text-zinc-100 placeholder:text-zinc-500 font-mono focus:outline-none focus:border-orange-500/80 focus:ring-2 focus:ring-orange-500/20 transition-all disabled:opacity-50"
        />
      </div>

      {/* Quick Examples */}
      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
        <span>Try:</span>
        {EXAMPLE_PROFILES.map((handle) => (
          <button
            key={handle}
            type="button"
            disabled={isLoading}
            onClick={() => setInput(handle)}
            className="rounded-md border border-zinc-800 bg-zinc-950/70 px-2 py-0.5 font-mono text-zinc-400 hover:text-orange-300 hover:border-orange-500/40 transition-colors cursor-pointer disabled:opacity-50"
          >
            @{handle}
          </button>
        ))}
      </div>

      {/* Language Pill Selector */}
      <div className="mt-6">
        <div className="flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-zinc-400 mb-2.5">
          <Globe className="w-3.5 h-3.5 text-orange-400" />
          <span>Roast Language</span>
        </div>
        <div className="grid grid-cols-3 gap-2 rounded-xl bg-zinc-950/90 p-1.5 border border-zinc-800/80">
          {LANGUAGES.map((lang) => {
            const active = language === lang.value;
            return (
              <button
                key={lang.value}
                type="button"
                disabled={isLoading}
                onClick={() => setLanguage(lang.value)}
                className={`relative rounded-lg px-3 py-2 text-center transition-colors cursor-pointer disabled:opacity-50 ${
                  active ? "text-white" : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="activeLanguagePill"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-lg bg-gradient-to-r from-orange-600/90 to-red-600/90 shadow-md shadow-orange-950/50"
                  />
                )}
                <span className="relative z-10 block text-sm font-semibold">
                  {lang.label}
                </span>
                <span
                  className={`relative z-10 block text-[11px] ${
                    active ? "text-orange-100/90" : "text-zinc-500"
                  }`}
                >
                  {lang.hint}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Collapsible Extra Context */}
      <div className="mt-5">
        <button
          type="button"
          onClick={() => setShowContext((prev) => !prev)}
          disabled={isLoading}
          className="inline-flex items-center gap-2 text-xs font-medium text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
        >
          <MessageSquarePlus className="w-3.5 h-3.5 text-zinc-400" />
          <span>Add extra context (Optional)</span>
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform duration-200 ${
              showContext ? "rotate-180" : ""
            }`}
          />
        </button>

        <AnimatePresence initial={false}>
          {showContext && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="overflow-hidden"
            >
              <textarea
                value={extraContext}
                onChange={(e) => setExtraContext(e.target.value)}
                maxLength={500}
                rows={3}
                disabled={isLoading}
                placeholder="e.g. 'I am a 2nd-year CS student aiming for backend internships' or 'Roast my TypeScript habits specifically'"
                className="mt-2.5 w-full rounded-xl border border-zinc-800 bg-zinc-950/90 p-3 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-orange-500/60 focus:ring-1 focus:ring-orange-500/30 resize-none"
              />
              <div className="mt-1 flex justify-between text-[11px] text-zinc-500">
                <span>Tailors both the roast and your roadmap.</span>
                <span>{extraContext.length}/500</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={isLoading || !input.trim()}
        className="mt-6 w-full group relative inline-flex items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-orange-500 via-red-500 to-rose-600 px-6 py-3.5 text-sm sm:text-base font-semibold text-white shadow-lg shadow-orange-950/40 hover:brightness-110 active:scale-[0.99] transition-all disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
      >
        <Flame className="w-5 h-5 transition-transform group-hover:scale-110 group-hover:-rotate-6" />
        <span>{isLoading ? "Roasting in progress..." : "Roast My GitHub"}</span>
        <Sparkles className="w-4 h-4 opacity-80" />
      </button>
    </motion.form>
  );
}

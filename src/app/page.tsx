"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, Flame } from "lucide-react";
import { RoastForm } from "@/components/RoastForm";
import { LoadingState } from "@/components/LoadingState";
import { ResultsView } from "@/components/ResultsView";
import type { AnalysisResult, RoastLanguage } from "@/types/analysis";

export default function HomePage() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);

  async function handleAnalyze(payload: {
    input: string;
    language: RoastLanguage;
    extraContext: string;
  }) {
    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Unable to analyze this GitHub profile.");
        return;
      }

      setResult(data as AnalysisResult);
    } catch {
      setError(
        "Network error while contacting the server. Please check your connection and try again."
      );
    } finally {
      setIsLoading(false);
    }
  }

  function handleReset() {
    setResult(null);
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <main className="relative flex-1 bg-grid-pattern overflow-hidden">
      {/* Ambient top glow */}
      <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-80 w-[42rem] rounded-full bg-gradient-to-r from-orange-600/15 via-red-600/10 to-sky-600/10 blur-3xl" />

      <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 py-12 sm:py-16">
        {/* Hero Header */}
        <motion.header
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="text-center mb-10"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-3.5 py-1 text-xs font-mono text-orange-300 mb-4">
            <Flame className="w-3.5 h-3.5 text-orange-400" />
            <span>Code Complexity &amp; Commit Crime Analyzer</span>
          </div>

          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white">
            Git<span className="bg-gradient-to-r from-orange-400 via-red-500 to-rose-500 bg-clip-text text-transparent">Roasted</span>
          </h1>
          <p className="mt-3 max-w-xl mx-auto text-sm sm:text-base text-zinc-400">
            Drop a GitHub profile. Get ruthlessly roasted on your commit messages and
            abandoned side projects—then get a Staff-level reality check on what to
            learn next.
          </p>
        </motion.header>

        {/* Input Form */}
        {!result && <RoastForm onSubmit={handleAnalyze} isLoading={isLoading} />}

        {/* Error Banner */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="w-full max-w-2xl mx-auto mt-6 flex items-start gap-3 rounded-xl border border-red-500/35 bg-red-950/35 p-4 text-sm text-red-200"
            >
              <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-red-100">Roast Aborted</p>
                <p className="mt-0.5 text-red-200/90">{error}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Loading State */}
        <AnimatePresence>{isLoading && <LoadingState />}</AnimatePresence>

        {/* Results View */}
        {result && !isLoading && (
          <ResultsView result={result} onReset={handleReset} />
        )}
      </div>
    </main>
  );
}

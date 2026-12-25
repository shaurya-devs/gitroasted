"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  Award,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  ExternalLink,
  Flame,
  FolderGit2,
  Layers,
  Share2,
  Terminal,
  Users,
} from "lucide-react";
import type { AnalysisResult } from "@/types/analysis";

interface ResultsViewProps {
  result: AnalysisResult;
  onReset: () => void;
}

export function ResultsView({ result, onReset }: ResultsViewProps) {
  const [copied, setCopied] = useState(false);

  const roastShareText = `GitRoasted Verdict for @${result.profile.username}: "${result.developerArchetype}"\n\n${result.roast}`;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(roastShareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  }

  async function handleShare() {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `GitRoasted: @${result.profile.username}`,
          text: roastShareText,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await handleCopy();
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
      className="w-full max-w-4xl mx-auto mt-10 space-y-8"
    >
      {/* Profile Summary Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-zinc-800/90 bg-zinc-900/70 p-4 sm:p-5 backdrop-blur-md">
        <div className="flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={result.profile.avatarUrl}
            alt={result.profile.username}
            className="h-14 w-14 rounded-xl border border-zinc-700 object-cover"
          />
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-zinc-100">
                {result.profile.name || result.profile.username}
              </h2>
              <a
                href={result.profile.htmlUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-mono text-zinc-400 hover:text-orange-400 transition-colors"
              >
                @{result.profile.username}
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            {result.profile.bio && (
              <p className="mt-0.5 text-xs text-zinc-400 line-clamp-1">
                {result.profile.bio}
              </p>
            )}
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-zinc-400 font-mono">
              <span className="inline-flex items-center gap-1">
                <FolderGit2 className="w-3.5 h-3.5 text-zinc-500" />
                {result.profile.publicRepos} public repos
              </span>
              <span className="inline-flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-zinc-500" />
                {result.profile.followers} followers
              </span>
              <span className="text-zinc-500">
                • Sampled {result.meta.reposSampled} repos ({result.meta.filesAnalyzed} files)
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="self-start sm:self-center rounded-xl border border-zinc-700/80 bg-zinc-950 px-3.5 py-2 text-xs font-medium text-zinc-300 hover:border-zinc-500 hover:text-white transition-colors cursor-pointer"
        >
          Roast Another
        </button>
      </div>

      {/* SECTION 1: THE ROAST CARD */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08 }}
        className="relative overflow-hidden rounded-2xl border border-orange-500/35 bg-gradient-to-b from-zinc-900/95 via-zinc-900/90 to-zinc-950 p-6 sm:p-8 shadow-2xl shadow-orange-950/25"
      >
        <div className="pointer-events-none absolute -top-24 -right-24 h-56 w-56 rounded-full bg-orange-600/15 blur-3xl" />

        <div className="relative flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-500/15 border border-orange-500/30 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-orange-300">
              <Flame className="w-3.5 h-3.5 text-orange-400" />
              The Roast
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/15 border border-red-500/30 px-3.5 py-1 text-xs font-mono font-semibold text-red-200">
              <Award className="w-3.5 h-3.5 text-red-400" />
              {result.developerArchetype}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700/80 bg-zinc-950/80 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:border-orange-500/50 hover:text-white transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy Roast
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 rounded-lg border border-orange-500/30 bg-orange-500/10 px-3 py-1.5 text-xs font-medium text-orange-200 hover:bg-orange-500/20 transition-colors cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              Share
            </button>
          </div>
        </div>

        <div className="relative space-y-4 text-zinc-200 text-base sm:text-[17px] leading-relaxed whitespace-pre-line">
          {result.roast}
        </div>

        {result.profile.analyzedRepos.length > 0 && (
          <div className="mt-6 pt-4 border-t border-zinc-800/80 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
            <span className="font-mono">Evidence pulled from:</span>
            {result.profile.analyzedRepos.map((repo) => (
              <span
                key={repo}
                className="rounded-md bg-zinc-950 border border-zinc-800 px-2 py-0.5 font-mono text-zinc-400"
              >
                {repo}
              </span>
            ))}
          </div>
        )}
      </motion.section>

      {/* SECTION 2: THE REALITY CHECK & ROADMAP */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.16 }}
        className="rounded-2xl border border-emerald-500/25 bg-zinc-900/75 p-6 sm:p-8 shadow-xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-zinc-800">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-300">
              <Terminal className="w-3.5 h-3.5" />
              The Reality Check
            </span>
            <h3 className="mt-2 text-xl font-bold text-zinc-100">
              Honest Skill Assessment &amp; Growth Roadmap
            </h3>
          </div>

          <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-2 text-right">
            <span className="block text-[11px] font-mono uppercase tracking-wider text-sky-300/80">
              Primary Language
            </span>
            <span className="text-base font-bold font-mono text-sky-200">
              {result.skillAnalysis.primaryLanguage}
            </span>
          </div>
        </div>

        {/* Mastered vs Surface Level */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Mastered Topics */}
          <div className="rounded-xl border border-emerald-500/20 bg-zinc-950/70 p-5">
            <div className="flex items-center gap-2 mb-4">
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              <h4 className="font-semibold text-emerald-200">
                Genuinely Mastered
              </h4>
            </div>

            {result.skillAnalysis.masteredTopics.length === 0 ? (
              <p className="text-sm text-zinc-400 leading-relaxed">
                No complex architectural patterns were demonstrated with sufficient
                multi-file depth yet. Focus on moving beyond single-file scripts into
                structured projects!
              </p>
            ) : (
              <ul className="space-y-3">
                {result.skillAnalysis.masteredTopics.map((item, idx) => (
                  <li
                    key={idx}
                    className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3"
                  >
                    <span className="inline-block rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-mono font-semibold text-emerald-300">
                      {item.topic}
                    </span>
                    <p className="mt-1.5 text-xs sm:text-sm text-zinc-300 leading-relaxed">
                      {item.evidence}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Surface-Level Topics */}
          <div className="rounded-xl border border-amber-500/20 bg-zinc-950/70 p-5">
            <div className="flex items-center gap-2 mb-4">
              <AlertTriangle className="w-5 h-5 text-amber-400" />
              <h4 className="font-semibold text-amber-200">
                Surface-Level / Tutorial Usage
              </h4>
            </div>

            {result.skillAnalysis.surfaceLevelTopics.length === 0 ? (
              <p className="text-sm text-zinc-400 leading-relaxed">
                No obvious tutorial-only patterns flagged in the sampled files.
              </p>
            ) : (
              <ul className="space-y-3">
                {result.skillAnalysis.surfaceLevelTopics.map((item, idx) => (
                  <li
                    key={idx}
                    className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3"
                  >
                    <span className="inline-block rounded-md bg-amber-500/15 px-2 py-0.5 text-xs font-mono font-semibold text-amber-300">
                      {item.topic}
                    </span>
                    <p className="mt-1.5 text-xs sm:text-sm text-zinc-300 leading-relaxed">
                      {item.context}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* What to Learn Next Card */}
        <div className="mt-6 rounded-xl border border-sky-500/25 bg-gradient-to-br from-sky-950/30 via-zinc-950 to-emerald-950/25 p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-3">
            <Compass className="w-5 h-5 text-sky-400" />
            <h4 className="text-base font-bold text-sky-100">
              What to Learn Next
            </h4>
          </div>

          <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
            {result.roadmap.summary}
          </p>

          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <span className="block text-xs font-mono uppercase tracking-wider text-emerald-300 mb-2.5">
                Deepen in {result.skillAnalysis.primaryLanguage}
              </span>
              <ul className="space-y-2">
                {result.roadmap.nextTopics.map((topic, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-sm text-zinc-200"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-[11px] font-mono font-bold text-emerald-300 border border-emerald-500/30">
                      {idx + 1}
                    </span>
                    <span>{topic}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-sky-500/20 bg-zinc-950/70 p-4">
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-sky-300 mb-2">
                <Layers className="w-4 h-4" />
                <span>Strategic Next Stack</span>
              </div>
              <p className="text-sm text-zinc-200 leading-relaxed">
                {result.roadmap.strategicStack}
              </p>
            </div>
          </div>
        </div>
      </motion.section>
    </motion.div>
  );
}

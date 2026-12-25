import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import type { GitHubAnalysisPayload } from "@/lib/github";
import type { RoastLanguage } from "@/types/analysis";

export const GEMINI_MODELS = [
  "gemini-4-hydrogen",
  "gemini-3.5-flash-lite",
  "gemini-4-neon",
] as const;

export const GEMINI_MODEL = GEMINI_MODELS[0];

const GeminiAnalysisSchema = z.object({
  roast: z.string().min(20),
  developerArchetype: z.string().min(3),
  skillAnalysis: z.object({
    primaryLanguage: z.string().min(1),
    masteredTopics: z.array(
      z.object({
        topic: z.string(),
        evidence: z.string(),
      })
    ),
    surfaceLevelTopics: z.array(
      z.object({
        topic: z.string(),
        context: z.string(),
      })
    ),
  }),
  roadmap: z.object({
    summary: z.string(),
    nextTopics: z.array(z.string()).min(1),
    strategicStack: z.string(),
  }),
});

export type GeminiAnalysisOutput = z.infer<typeof GeminiAnalysisSchema>;

const RESPONSE_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["roast", "developerArchetype", "skillAnalysis", "roadmap"],
  properties: {
    roast: {
      type: "string",
      description:
        "A hilarious, sharp, witty roast of their coding habits, repo names, commit messages, README quality, and abandoned projects in the requested language.",
    },
    developerArchetype: {
      type: "string",
      description:
        "A funny 3-4 word title summarizing their GitHub persona (e.g., 'The Tutorial Collector', 'Commit Message Anarchist').",
    },
    skillAnalysis: {
      type: "object",
      additionalProperties: false,
      required: ["primaryLanguage", "masteredTopics", "surfaceLevelTopics"],
      properties: {
        primaryLanguage: {
          type: "string",
          description: "Their dominant programming language.",
        },
        masteredTopics: {
          type: "array",
          description:
            "Concepts genuinely demonstrated with depth in non-trivial multi-file architecture. Empty array if none qualify.",
          items: {
            type: "object",
            additionalProperties: false,
            required: ["topic", "evidence"],
            properties: {
              topic: { type: "string" },
              evidence: {
                type: "string",
                description:
                  "Brief concrete evidence citing the repo or file where this was demonstrated.",
              },
            },
          },
        },
        surfaceLevelTopics: {
          type: "array",
          description:
            "Complex concepts seen only in basic, boilerplate, or tiny single-file tutorial contexts.",
          items: {
            type: "object",
            additionalProperties: false,
            required: ["topic", "context"],
            properties: {
              topic: { type: "string" },
              context: {
                type: "string",
                description:
                  "Brief note on why it was classified as surface-level.",
              },
            },
          },
        },
      },
    },
    roadmap: {
      type: "object",
      additionalProperties: false,
      required: ["summary", "nextTopics", "strategicStack"],
      properties: {
        summary: {
          type: "string",
          description:
            "Constructive, actionable overview of their current engineering level and biggest growth lever.",
        },
        nextTopics: {
          type: "array",
          items: { type: "string" },
          description:
            "3-5 advanced topics to master next in their primary language/ecosystem.",
        },
        strategicStack: {
          type: "string",
          description:
            "A strategic new language, paradigm, or stack to learn next based on their specific gaps.",
        },
      },
    },
  },
};

function getLanguageInstruction(language: RoastLanguage): string {
  switch (language) {
    case "Hinglish":
      return (
        "Write the `roast` in natural, hilarious Hinglish (Romanized Hindi mixed with English tech slang—like a witty Indian senior engineer roasting a friend's GitHub over chai). Keep `developerArchetype` punchy (English or Hinglish). Write `skillAnalysis` and `roadmap` in clean, easy-to-read English."
      );
    case "Hindi":
      return (
        "Write the `roast` in natural, witty conversational Hindi using Devanagari script (keeping code/repo names and tech terms natural). Keep `developerArchetype` punchy. Write `skillAnalysis` and `roadmap` in clean English (or Hindi if helpful, keeping technical terms accurate)."
      );
    case "English":
    default:
      return (
        "Write the `roast` in sharp, hilarious, witty English. Write `skillAnalysis` and `roadmap` in clean, constructive English."
      );
  }
}

function isTransientCapacityError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  return (
    msg.includes("503") ||
    msg.includes("UNAVAILABLE") ||
    msg.includes("high demand") ||
    msg.includes("429") ||
    msg.includes("RESOURCE_EXHAUSTED")
  );
}

export async function analyzeGitHubWithGemini(
  payload: GitHubAnalysisPayload,
  language: RoastLanguage,
  extraContext?: string
): Promise<{ result: GeminiAnalysisOutput; modelUsed: string }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Please add it to your .env.local file."
    );
  }

  const ai = new GoogleGenAI({ apiKey });

  const systemInstruction = `You are GitRoasted: part ruthless stand-up comedian for software engineers, part Staff Engineer conducting an honest technical calibration.

${getLanguageInstruction(language)}

STRICT GRADING & EVALUATION RULES:
1. Do NOT give credit for basic syntax (if/else, for/while loops, basic functions, console.log/print, trivial CRUD boilerplate) regardless of how often they appear.
2. For complex engineering concepts (e.g., async concurrency, custom React hooks, OOP design patterns, structured error handling, state management, caching, database transactions, type-level TypeScript, middleware, testing architecture):
   - Evaluate CONTEXT, not just keyword presence.
   - If used once in a tiny ~50-line script, tutorial clone, or starter template, classify it under \`surfaceLevelTopics\`.
   - ONLY classify a skill under \`masteredTopics\` if it is used correctly within a complex, multi-file, or non-trivial project architecture, and cite brief concrete evidence from the sampled repos.
3. For the \`roast\`:
   - Be genuinely funny, specific, and observant—reference actual repo names, lazy commit messages (like "fix", "update", "asdf"), missing/default READMEs, abandoned repos, or over-engineered toy scripts.
   - Keep it playful and sharp—roast the code and habits, never attack protected personal characteristics.
   - Format the roast into 2-3 punchy paragraphs so it's fun to read.
4. For \`roadmap\`:
   - Pivot to genuinely helpful, ego-free Staff Engineer mentorship based on their actual code gaps.`;

  const userPrompt = JSON.stringify(
    {
      requestedLanguage: language,
      userProvidedContext: extraContext?.trim() || "None provided",
      githubProfile: payload.profile,
      recentRepositoriesOverview: payload.topReposSummary,
      deepSampledRepositories: payload.sampledRepos,
    },
    null,
    2
  );

  let lastError: unknown;

  for (const model of GEMINI_MODELS) {
    try {
      const interaction = await ai.interactions.create({
        model,
        system_instruction: systemInstruction,
        input: `Analyze this developer's GitHub profile and sampled code, then return the structured JSON assessment:\n\n${userPrompt}`,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: RESPONSE_JSON_SCHEMA,
        },
        store: false,
      });

      const rawText = interaction.output_text;
      if (!rawText) {
        throw new Error("Gemini returned an empty response. Please try again.");
      }

      const parsed = JSON.parse(rawText);
      return {
        result: GeminiAnalysisSchema.parse(parsed),
        modelUsed: model,
      };
    } catch (error) {
      lastError = error;
      if (!isTransientCapacityError(error)) {
        throw error;
      }
      // Try next fallback model on 503/429 high-demand spikes
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("All Gemini models are currently busy. Please try again shortly.");
}

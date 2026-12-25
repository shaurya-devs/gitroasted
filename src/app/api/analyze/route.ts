import { NextResponse } from "next/server";
import { z } from "zod";
import {
  fetchGitHubProfileForAnalysis,
  GitHubFetchError,
} from "@/lib/github";
import { analyzeGitHubWithGemini } from "@/lib/gemini";
import type { AnalysisResult } from "@/types/analysis";

const RequestBodySchema = z.object({
  input: z.string().trim().min(1, "Please enter a GitHub username or URL."),
  language: z.enum(["English", "Hinglish", "Hindi"]).default("English"),
  extraContext: z.string().max(500).optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = RequestBodySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ??
            "Invalid request payload. Please check your input.",
        },
        { status: 400 }
      );
    }

    const { input, language, extraContext } = parsed.data;

    const githubData = await fetchGitHubProfileForAnalysis(input);
    const { result: aiResult, modelUsed } = await analyzeGitHubWithGemini(
      githubData,
      language,
      extraContext
    );

    const result: AnalysisResult = {
      ...aiResult,
      profile: githubData.profile,
      meta: {
        modelUsed,
        reposSampled: githubData.sampledRepos.length,
        filesAnalyzed: githubData.totalFilesAnalyzed,
      },
    };

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    if (error instanceof GitHubFetchError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status }
      );
    }

    const message =
      error instanceof Error
        ? error.message
        : "Something went wrong while roasting this GitHub profile.";

    const isConfigError = message.includes("GEMINI_API_KEY");
    return NextResponse.json(
      { error: message },
      { status: isConfigError ? 500 : 502 }
    );
  }
}

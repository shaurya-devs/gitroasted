export type RoastLanguage = "English" | "Hinglish" | "Hindi";

export interface AnalyzeRequest {
  input: string;
  language: RoastLanguage;
  extraContext?: string;
}

export interface MasteredTopic {
  topic: string;
  evidence: string;
}

export interface SurfaceLevelTopic {
  topic: string;
  context: string;
}

export interface SkillAnalysis {
  primaryLanguage: string;
  masteredTopics: MasteredTopic[];
  surfaceLevelTopics: SurfaceLevelTopic[];
}

export interface RoadmapRecommendation {
  summary: string;
  nextTopics: string[];
  strategicStack: string;
}

export interface GitHubProfileSummary {
  username: string;
  name: string | null;
  avatarUrl: string;
  bio: string | null;
  publicRepos: number;
  followers: number;
  createdAt: string;
  htmlUrl: string;
  analyzedRepos: string[];
}

export interface AnalysisResult {
  roast: string;
  developerArchetype: string;
  skillAnalysis: SkillAnalysis;
  roadmap: RoadmapRecommendation;
  profile: GitHubProfileSummary;
  meta: {
    modelUsed: string;
    reposSampled: number;
    filesAnalyzed: number;
  };
}

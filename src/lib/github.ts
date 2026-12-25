import type { GitHubProfileSummary } from "@/types/analysis";

const GITHUB_API_BASE = "https://api.github.com";
const MAX_LINES_PER_FILE = 300;
const MAX_REPOS_TO_FETCH = 15;
const MAX_REPOS_TO_SAMPLE = 5;
const MAX_FILES_PER_REPO = 3;

export class GitHubFetchError extends Error {
  public readonly status: number;
  public readonly code:
    | "INVALID_USERNAME"
    | "NOT_FOUND"
    | "NO_REPOS"
    | "RATE_LIMITED"
    | "UPSTREAM_ERROR";

  constructor(
    message: string,
    status: number,
    code: GitHubFetchError["code"]
  ) {
    super(message);
    this.name = "GitHubFetchError";
    this.status = status;
    this.code = code;
  }
}

interface RawGitHubUser {
  login: string;
  name: string | null;
  avatar_url: string;
  bio: string | null;
  public_repos: number;
  followers: number;
  created_at: string;
  html_url: string;
}

interface RawGitHubRepo {
  name: string;
  full_name: string;
  description: string | null;
  fork: boolean;
  stargazers_count: number;
  forks_count: number;
  size: number;
  language: string | null;
  default_branch: string;
  updated_at: string;
  pushed_at: string;
  topics?: string[];
  homepage: string | null;
}

interface RawGitHubTreeItem {
  path: string;
  type: "blob" | "tree";
  size?: number;
}

interface RawGitHubCommit {
  commit: {
    message: string;
    author?: {
      date?: string;
    };
  };
}

export interface SampledFile {
  path: string;
  lineCount: number;
  truncated: boolean;
  content: string;
}

export interface SampledRepo {
  name: string;
  description: string | null;
  language: string | null;
  stars: number;
  sizeKb: number;
  updatedAt: string;
  readmeStatus: "missing" | "minimal_or_default" | "present";
  readmeExcerpt: string | null;
  recentCommits: string[];
  files: SampledFile[];
}

export interface GitHubAnalysisPayload {
  profile: GitHubProfileSummary;
  topReposSummary: Array<{
    name: string;
    language: string | null;
    stars: number;
    sizeKb: number;
    description: string | null;
    updatedAt: string;
  }>;
  sampledRepos: SampledRepo[];
  totalFilesAnalyzed: number;
}

const IGNORED_DIR_SEGMENTS = new Set([
  "node_modules",
  "dist",
  "build",
  ".next",
  ".nuxt",
  ".git",
  "vendor",
  "venv",
  ".venv",
  "__pycache__",
  "target",
  "coverage",
  ".turbo",
  ".vercel",
  "out",
  "bin",
  "obj",
]);

const IGNORED_FILENAMES = new Set([
  "package.json",
  "package-lock.json",
  "yarn.lock",
  "pnpm-lock.yaml",
  "bun.lockb",
  "cargo.lock",
  "poetry.lock",
  "gemfile.lock",
  "composer.lock",
  "pipfile.lock",
  "tsconfig.json",
  "jsconfig.json",
  "eslint.config.mjs",
  "eslint.config.js",
  ".eslintrc",
  ".eslintrc.json",
  ".eslintrc.js",
  ".prettierrc",
  ".gitignore",
  ".gitattributes",
  ".env",
  ".env.example",
  ".env.local",
  "dockerfile",
  "docker-compose.yml",
  "docker-compose.yaml",
  "makefile",
  "license",
  "license.md",
  "readme.md",
]);

const IGNORED_CONFIG_PREFIXES = [
  "next.config.",
  "vite.config.",
  "tailwind.config.",
  "postcss.config.",
  "babel.config.",
  "jest.config.",
  "vitest.config.",
  "webpack.config.",
  "rollup.config.",
  "tsconfig.",
];

const SOURCE_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".py",
  ".go",
  ".rs",
  ".java",
  ".kt",
  ".kts",
  ".cs",
  ".cpp",
  ".cc",
  ".c",
  ".h",
  ".hpp",
  ".rb",
  ".php",
  ".swift",
  ".dart",
  ".scala",
  ".vue",
  ".svelte",
  ".astro",
  ".sql",
  ".ex",
  ".exs",
  ".hs",
  ".lua",
  ".r",
  ".sh",
]);

export function parseGitHubUsername(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new GitHubFetchError(
      "Please enter a GitHub username or profile URL.",
      400,
      "INVALID_USERNAME"
    );
  }

  let candidate = trimmed;

  // Handle full URLs or github.com/username strings
  if (
    candidate.includes("github.com") ||
    candidate.startsWith("http://") ||
    candidate.startsWith("https://")
  ) {
    try {
      const normalized = candidate.startsWith("http")
        ? candidate
        : `https://${candidate}`;
      const url = new URL(normalized);
      if (!url.hostname.toLowerCase().endsWith("github.com")) {
        throw new GitHubFetchError(
          "Please provide a valid github.com URL or username.",
          400,
          "INVALID_USERNAME"
        );
      }
      const segments = url.pathname.split("/").filter(Boolean);
      if (segments.length === 0) {
        throw new GitHubFetchError(
          "Could not find a username in that GitHub URL.",
          400,
          "INVALID_USERNAME"
        );
      }
      candidate = segments[0];
    } catch (err) {
      if (err instanceof GitHubFetchError) throw err;
      throw new GitHubFetchError(
        "That doesn't look like a valid GitHub URL.",
        400,
        "INVALID_USERNAME"
      );
    }
  }

  candidate = candidate.replace(/^@/, "").replace(/\/+$/, "");

  const githubUsernameRegex = /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/;
  if (!githubUsernameRegex.test(candidate)) {
    throw new GitHubFetchError(
      `"${candidate}" is not a valid GitHub username.`,
      400,
      "INVALID_USERNAME"
    );
  }

  return candidate;
}

function getHeaders(): HeadersInit {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "GitRoasted-App/1.0",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function githubFetch<T>(path: string): Promise<T> {
  const response = await fetch(`${GITHUB_API_BASE}${path}`, {
    headers: getHeaders(),
    next: { revalidate: 300 },
  });

  if (response.status === 404) {
    throw new GitHubFetchError(
      "GitHub user or resource was not found. Double-check the spelling!",
      404,
      "NOT_FOUND"
    );
  }

  const remaining = response.headers.get("x-ratelimit-remaining");
  if (response.status === 429 || (response.status === 403 && remaining === "0")) {
    const resetEpoch = response.headers.get("x-ratelimit-reset");
    const resetMsg = resetEpoch
      ? ` Rate limit resets around ${new Date(Number(resetEpoch) * 1000).toLocaleTimeString()}.`
      : "";
    throw new GitHubFetchError(
      `GitHub API rate limit reached.${resetMsg} Add a GITHUB_TOKEN in .env.local to increase the limit to 5,000 requests/hour.`,
      429,
      "RATE_LIMITED"
    );
  }

  if (!response.ok) {
    throw new GitHubFetchError(
      `GitHub API returned an unexpected error (${response.status}).`,
      502,
      "UPSTREAM_ERROR"
    );
  }

  return (await response.json()) as T;
}

function scoreRepo(repo: RawGitHubRepo): number {
  let score = 0;
  score += repo.stargazers_count * 12;
  score += repo.forks_count * 5;
  if (repo.description && repo.description.trim().length > 5) score += 25;
  if (repo.language) score += 15;
  if (repo.size > 0) score += Math.min(repo.size, 8000) / 80;
  if (repo.topics && repo.topics.length > 0) score += 10;
  return score;
}

function isEligibleSourceFile(path: string, size?: number): boolean {
  const lowerPath = path.toLowerCase();
  const segments = lowerPath.split("/");
  const fileName = segments[segments.length - 1];

  if (segments.some((seg) => IGNORED_DIR_SEGMENTS.has(seg))) return false;
  if (IGNORED_FILENAMES.has(fileName)) return false;
  if (IGNORED_CONFIG_PREFIXES.some((prefix) => fileName.startsWith(prefix))) {
    return false;
  }
  if (fileName.endsWith(".min.js") || fileName.endsWith(".min.css")) return false;
  if (fileName.endsWith(".d.ts")) return false;

  // Skip unusually huge files (> 120 KB) before fetching
  if (typeof size === "number" && size > 120_000) return false;

  const dotIdx = fileName.lastIndexOf(".");
  if (dotIdx === -1) return false;
  const ext = fileName.slice(dotIdx);
  return SOURCE_EXTENSIONS.has(ext);
}

function scoreSourceFile(path: string, size = 0): number {
  let score = 0;
  const lower = path.toLowerCase();
  if (
    lower.startsWith("src/") ||
    lower.startsWith("app/") ||
    lower.startsWith("lib/") ||
    lower.startsWith("server/") ||
    lower.startsWith("core/") ||
    lower.startsWith("pkg/") ||
    lower.startsWith("cmd/")
  ) {
    score += 30;
  }
  if (lower.includes("test") || lower.includes("spec")) score -= 10;
  // Prefer substantial files (e.g., 1KB - 20KB) over tiny 50-byte stubs
  if (size >= 800 && size <= 25_000) score += 25;
  else if (size > 200) score += 10;
  return score;
}

function truncateLines(
  text: string,
  maxLines: number
): { content: string; lineCount: number; truncated: boolean } {
  const lines = text.split(/\r?\n/);
  const truncated = lines.length > maxLines;
  const sliced = truncated ? lines.slice(0, maxLines) : lines;
  return {
    content: sliced.join("\n"),
    lineCount: lines.length,
    truncated,
  };
}

function classifyReadme(
  content: string | null,
  repoName: string
): { status: SampledRepo["readmeStatus"]; excerpt: string | null } {
  if (!content || !content.trim()) {
    return { status: "missing", excerpt: null };
  }
  const trimmed = content.trim();
  const normalized = trimmed.toLowerCase();
  const isDefaultBoilerplate =
    trimmed.length < 90 ||
    normalized === `# ${repoName.toLowerCase()}` ||
    normalized.includes("this is a [next.js](https://nextjs.org) project bootstrapped with") ||
    normalized.includes("getting started with create react app") ||
    normalized.includes("# react + vite");

  const excerpt = truncateLines(trimmed, 40).content;
  return {
    status: isDefaultBoilerplate ? "minimal_or_default" : "present",
    excerpt,
  };
}

async function fetchFileContent(
  owner: string,
  repo: string,
  path: string
): Promise<string | null> {
  try {
    const encodedPath = path
      .split("/")
      .map((seg) => encodeURIComponent(seg))
      .join("/");
    const data = await githubFetch<{ content?: string; encoding?: string }>(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodedPath}`
    );
    if (!data.content || data.encoding !== "base64") return null;
    return Buffer.from(data.content, "base64").toString("utf-8");
  } catch {
    return null;
  }
}

async function sampleRepository(
  owner: string,
  repo: RawGitHubRepo
): Promise<SampledRepo> {
  const [commitsResult, readmeResult, treeResult] = await Promise.allSettled([
    githubFetch<RawGitHubCommit[]>(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo.name)}/commits?per_page=8`
    ),
    githubFetch<{ content?: string; encoding?: string }>(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo.name)}/readme`
    ),
    githubFetch<{ tree?: RawGitHubTreeItem[] }>(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo.name)}/git/trees/${encodeURIComponent(repo.default_branch)}?recursive=1`
    ),
  ]);

  const recentCommits =
    commitsResult.status === "fulfilled"
      ? commitsResult.value
          .map((c) => c.commit.message.split(/\r?\n/)[0].trim())
          .filter(Boolean)
          .slice(0, 8)
      : [];

  let rawReadme: string | null = null;
  if (
    readmeResult.status === "fulfilled" &&
    readmeResult.value.content &&
    readmeResult.value.encoding === "base64"
  ) {
    rawReadme = Buffer.from(readmeResult.value.content, "base64").toString("utf-8");
  }
  const readmeInfo = classifyReadme(rawReadme, repo.name);

  let candidateFiles: RawGitHubTreeItem[] = [];
  if (treeResult.status === "fulfilled" && Array.isArray(treeResult.value.tree)) {
    candidateFiles = treeResult.value.tree
      .filter((item) => item.type === "blob" && isEligibleSourceFile(item.path, item.size))
      .sort((a, b) => scoreSourceFile(b.path, b.size) - scoreSourceFile(a.path, a.size))
      .slice(0, MAX_FILES_PER_REPO);
  }

  const fileContents = await Promise.all(
    candidateFiles.map(async (item) => {
      const raw = await fetchFileContent(owner, repo.name, item.path);
      if (!raw) return null;
      const truncated = truncateLines(raw, MAX_LINES_PER_FILE);
      return {
        path: item.path,
        lineCount: truncated.lineCount,
        truncated: truncated.truncated,
        content: truncated.content,
      } satisfies SampledFile;
    })
  );

  return {
    name: repo.name,
    description: repo.description,
    language: repo.language,
    stars: repo.stargazers_count,
    sizeKb: repo.size,
    updatedAt: repo.updated_at,
    readmeStatus: readmeInfo.status,
    readmeExcerpt: readmeInfo.excerpt,
    recentCommits,
    files: fileContents.filter((f): f is SampledFile => f !== null),
  };
}

export async function fetchGitHubProfileForAnalysis(
  rawInput: string
): Promise<GitHubAnalysisPayload> {
  const username = parseGitHubUsername(rawInput);

  const [user, rawRepos] = await Promise.all([
    githubFetch<RawGitHubUser>(`/users/${encodeURIComponent(username)}`),
    githubFetch<RawGitHubRepo[]>(
      `/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=30&type=owner`
    ),
  ]);

  const nonForkRepos = rawRepos
    .filter((repo) => !repo.fork)
    .slice(0, MAX_REPOS_TO_FETCH);

  if (nonForkRepos.length === 0) {
    throw new GitHubFetchError(
      `@${user.login} has 0 public non-forked repositories to roast. Push some code first!`,
      422,
      "NO_REPOS"
    );
  }

  const topSubstantialRepos = [...nonForkRepos]
    .sort((a, b) => scoreRepo(b) - scoreRepo(a))
    .slice(0, MAX_REPOS_TO_SAMPLE);

  const sampledRepos = await Promise.all(
    topSubstantialRepos.map((repo) => sampleRepository(user.login, repo))
  );

  const totalFilesAnalyzed = sampledRepos.reduce(
    (sum, r) => sum + r.files.length,
    0
  );

  return {
    profile: {
      username: user.login,
      name: user.name,
      avatarUrl: user.avatar_url,
      bio: user.bio,
      publicRepos: user.public_repos,
      followers: user.followers,
      createdAt: user.created_at,
      htmlUrl: user.html_url,
      analyzedRepos: sampledRepos.map((r) => r.name),
    },
    topReposSummary: nonForkRepos.map((r) => ({
      name: r.name,
      language: r.language,
      stars: r.stargazers_count,
      sizeKb: r.size,
      description: r.description,
      updatedAt: r.updated_at,
    })),
    sampledRepos,
    totalFilesAnalyzed,
  };
}

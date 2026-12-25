# GitRoasted 🔥

> **Drop a GitHub profile. Get ruthlessly roasted on your commit crimes and abandoned side projects — then get a Staff-level reality check on what to learn next.**

GitRoasted is a full-stack Next.js (App Router) application powered by the GitHub REST API and Google Gemini (`@google/genai`). Instead of generic surface-level praise, it samples actual source files, commit history, and READMEs from a developer's top non-forked repositories to deliver a hilarious roast in **English**, **Hinglish**, or **Hindi**, followed by an honest, constructive skill assessment and learning roadmap.

---

## ✨ Features

- **Smart Code Sampling (`/api/analyze`):**
  - Parses either a raw GitHub username (`octocat`) or full profile URL (`https://github.com/octocat`).
  - Fetches profile metadata and top 15 non-forked public repositories sorted by `updated_at`.
  - Scores and samples the top 4–5 most substantial repositories (recent commit messages, `README.md` status, and up to 3 core source files per repo, ignoring `node_modules`, lockfiles, assets, and config boilerplate, truncated to 300 lines per file).
- **Multi-Language Roasts:**
  - **English** — Sharp, witty tech roast
  - **Hinglish** — Natural Romanized Hindi + English developer banter
  - **Hindi** — Conversational Hindi in Devanagari script
- **Nuanced Skill Calibration (The Reality Check):**
  - Ignores basic syntax (`if/else`, loops, trivial boilerplate).
  - Evaluates *context* for complex engineering patterns (async concurrency, custom hooks, error handling, state management, architecture) — distinguishing **Genuinely Mastered** (with repo evidence) from **Surface-Level / Tutorial Usage**.
  - Generates a **What to Learn Next** roadmap with advanced topics in the user's primary language plus a strategic next stack recommendation.
- **Developer-First Dark UI:**
  - Built with Tailwind CSS, Lucide Icons, and Framer Motion, featuring a multi-step animated loader, one-click **Copy Roast** / **Share**, and friendly error states for invalid usernames, 0-repo profiles, and GitHub rate limits.

---

## 🛠 Tech Stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript
- **Styling & Animation:** Tailwind CSS v4, Framer Motion, Lucide Icons
- **AI:** Google Gemini API (`@google/genai` with `gemini-4-hydrogen` + automatic fallback on transient capacity spikes)
- **Validation:** Zod
- **Data Source:** GitHub REST API

---

## 🚀 Getting Started

### 1. Clone the repository
```bash
git clone https://github.com/shaurya-devs/gitroasted.git
cd gitroasted
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment variables
Copy `.env.example` to `.env.local` and add your keys:
```bash
cp .env.example .env.local
```

```env
# Google Gemini API Key (Required)
# Get yours at https://aistudio.google.com/apikey
GEMINI_API_KEY=your_gemini_api_key_here

# GitHub Personal Access Token (Optional - avoids 60 req/hr unauthenticated rate limit)
GITHUB_TOKEN=
```

### 4. Run the development server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📁 Project Structure

```text
src/
├── app/
│   ├── api/analyze/route.ts   # POST endpoint: GitHub fetch + Gemini analysis
│   ├── globals.css            # Tailwind v4 dark theme & grid utilities
│   ├── layout.tsx             # Root layout & metadata
│   └── page.tsx               # Main UI orchestrator
├── components/
│   ├── LoadingState.tsx       # Multi-step animated roast loader
│   ├── ResultsView.tsx        # Roast card + Reality Check & Roadmap UI
│   └── RoastForm.tsx          # Input form, language pills & optional context
├── lib/
│   ├── gemini.ts              # @google/genai structured JSON analyzer + fallbacks
│   └── github.ts              # GitHub REST API client & smart code sampler
└── types/
    └── analysis.ts            # Shared TypeScript interfaces
```

---

## 📄 License

MIT

# Wealth Intelligence — Advisory Research & Compliance Agent

An AI-assisted research desk for wealth advisors, styled in a restrained Swiss private banking aesthetic. Every morning it gathers recent financial news around each client's portfolio, runs hybrid retrieval with prompt-injection screening, drafts a sourced briefing, verifies compliance with deterministic rules vetoing an LLM judge, and routes flagged drafts into a human-in-the-loop review queue.

It prepares the research; the advisor stays in charge. It does not trade, manage money, or give personal financial advice.

## Live Deployment

- **Frontend (Vercel):** https://wealth-intelligence-lemon.vercel.app
- **Backend API (Render):** https://wealth-agent-api.onrender.com
  - Liveness: `/healthz` · Readiness: `/readyz` (Postgres + pgvector + `_PostgresStore` rate limits)
- **Database:** Neon Postgres with `pgvector` (HNSW + GIN indexes applied)
- **Authentication:** Clerk (RS256 JWT verification, per-user data isolation)

## What It Does

1. **Public editorial site:** `Overview`, `Insights`, and `Methodology` landing pages showcase the briefing sequence, architectural notes, and measured benchmark tables (with light and dark themes).
2. **Manages client mandates & holdings:** Advisors add, edit, and delete clients and upload strictly validated holdings CSVs (`ticker, sector, weight`) so search queries follow actual tickers and sectors.
3. **Researches recent news:** Searches Tavily within a 5-day publication window, skips recently ingested queries via `SearchCache`, chunks articles, embeds them with Gemini (`384`-dim vectors), and stores them in `DocumentChunk`.
4. **Hybrid retrieval (BM25 / FTS + pgvector + RRF):** Fuses pgvector L2 distance (HNSW index) with Postgres full-text search (GIN index) using Reciprocal Rank Fusion (`k=60`) so both semantic themes and exact ticker symbols (`NVDA`, `BRK.B`) surface.
5. **Prompt-injection screening:** Retrieved chunks are screened with Llama Prompt Guard 2 (`meta-llama/llama-prompt-guard-2-86m`) before reaching the writer prompt.
6. **Writes & verifies compliance:** Gemini drafts the briefing (falling back to Groq `qwen/qwen3.8-27b` with retries, HTTP timeouts, and circuit breakers). Deterministic rules and an LLM judge check every revision; rules always veto the judge and uncertain drafts route to human review.
7. **Human-in-the-loop Review Queue:** Dedicated `Review queue` view (`GET /api/review-queue`) with inline `<mark>` violation span highlights, an interactive `BriefingRevision` line-by-line diff viewer, Approve (requiring a written `override_reason` when violations remain), Reject, Edit & re-check compliance, and PDF export.

## Screenshots

All screenshots below were captured from the live deployed app (`https://wealth-intelligence-lemon.vercel.app`) on **January 1, 2027** during end-to-end verification (mutating checks ran on a temporary `QA Verification` client that was deleted afterward).

### Editorial Landing Pages (Dark & Light Themes)

| Overview (Dark) | Overview (Light — persisted in Postgres) |
|---|---|
| ![Overview Dark](docs/screenshots/overview-dark.png) | ![Overview Light](docs/screenshots/overview-light.png) |

| Insights & Research Notes | Methodology & Briefing Sequence |
|---|---|
| ![Insights](docs/screenshots/insights.png) | ![Methodology](docs/screenshots/methodology.png) |

#### Live Benchmark Tables on Methodology

![Methodology Evaluation Tables](docs/screenshots/methodology-evals.png)

### Advisory Workspace & Live Multi-Agent Pipeline

| Client Profile (Dark) | Client Profile (Light) |
|---|---|
| ![Workspace Profile Dark](docs/screenshots/workspace-profile.png) | ![Workspace Profile Light](docs/screenshots/workspace-light.png) |

| Holdings CSV Upload | Live SSE Run Progress |
|---|---|
| ![Holdings CSV Upload](docs/screenshots/workspace-holdings-csv.png) | ![Live Run Progress](docs/screenshots/workspace-live-run.png) |

| Run History & Quota | Generated Morning Briefing |
|---|---|
| ![Run History](docs/screenshots/workspace-run-history.png) | ![Generated Morning Briefing](docs/screenshots/workspace-briefing.png) |

#### Admin Usage & Cost Telemetry (Live Provider Calls & Circuit Breakers)

![Usage and Cost Panel](docs/screenshots/workspace-usage-cost.png)

### Human-in-the-Loop Compliance Review Queue

| Unresolved Policy Violations (Rules + LLM Judge) | Inline `<mark>` Span Highlight |
|---|---|
| ![Review Queue Violations](docs/screenshots/review-queue-violations.png) | ![Inline Violation Highlight](docs/screenshots/review-queue-highlight.png) |

#### `BriefingRevision` Line Diff & Override Controls (`Rev 2 → Rev 3`)

![Revision Diff and Actions](docs/screenshots/review-queue-diff.png)

## Measured Evaluation Benchmarks

All numbers below are generated directly from the committed evaluation harness in `eval/` (`python eval/check_thresholds.py` runs in CI with zero live API calls):

### Compliance Evaluation (`n=62` cases, cached on `qwen/qwen3.8-27b`)

| System | Precision | Recall | F1 | FPR | Counts |
|---|---:|---:|---:|---:|---|
| Rules-only | 95.7% | 100.0% | 97.8% | 11.1% | `tp=44 fp=2 tn=16 fn=0` |
| Judge-only (`qwen/qwen3.8-27b`) | 100.0% | 90.9% | 95.2% | 0.0% | `tp=40 fp=0 tn=18 fn=4` |
| **Combined (rules veto judge)** | **95.7%** | **100.0%** | **97.8%** | **11.1%** | `tp=44 fp=2 tn=16 fn=0` |

> The standalone LLM judge missed 4 non-compliant cases (`C029`, `C030`, `C032`, `C044`) with 95%–100% confidence. Layering deterministic policy rules vetoed every miss and lifted combined recall to **100.0%**.

### Retrieval Ablation (`24 docs, 4 themes`, deterministic offline corpus)

| Strategy | Recall@1 | Recall@2 | Recall@4 | Recall@8 | MRR |
|---|---:|---:|---:|---:|---:|
| Dense-only (vector L2) | 12.5% | 25.0% | 41.7% | 70.8% | 0.800 |
| BM25-only (lexical) | 12.5% | 25.0% | 45.8% | 75.0% | 0.763 |
| **Hybrid (BM25 + Dense, RRF k=60)** | 12.5% | 25.0% | **45.8%** | **79.2%** | **0.800** |

## Architecture

```mermaid
flowchart LR
    A[Advisor in React app] -->|Clerk RS256 JWT| B[FastAPI on Render]
    B --> C{Supervisor}
    C --> D[Researcher<br/>Tavily, chunk, embed]
    C --> E[Hybrid Retriever<br/>pgvector + FTS + RRF + Prompt Guard]
    C --> F[Writer<br/>Gemini -> Groq fallback]
    C --> G[Compliance Critic<br/>Rules veto LLM Judge]
    D & E & F & G --> H[(Neon Postgres + pgvector<br/>HNSW + GIN)]
    G -->|compliant or needs review| I[Review Queue & Workspace<br/>Diffs, Edit, Approve, PDF]
```

## Key Technical Highlights

- **Multi-agent LangGraph pipeline** with hard revision caps, transactional `save_node`, and `SearchCache` poison protection.
- **Database-backed everything (zero `localStorage`):** clients, holdings, briefings, revisions, citations, audit logs, run logs, delivery logs, rate-limit hits/locks, search cache, document chunks, and per-user theme preferences (`UserPreference`) all live in Postgres.
- **Hardened concurrency & reliability:** advisory-locked Postgres sliding-window rate limits, owner-token run/delivery locks (`RUN_LOCK_TTL_SECONDS > RUN_TIMEOUT_SECONDS`), atomic SSE replay/subscribe with channel TTL eviction, idempotent retryable email delivery (disabled by default), explicit provider HTTP timeouts, and FastAPI `lifespan` startup/shutdown draining.
- **Security & observability:** strict CSP (external `/theme-init.js`, allowlisted fonts and Unsplash imagery), security headers, redacted JSON logs, Prometheus `/metrics`, LangSmith tracing, and `APP_ENV=prod` fail-fast validation.
- **Swiss private banking UI:** `Cormorant Garamond` + `IBM Plex Sans` + `IBM Plex Mono`, deep navy/royal blue/champagne-gold palette, light & dark modes, responsive editorial landing pages (`Overview`, `Insights`, `Methodology`), live SSE progress timeline, and Review Queue with inline violation highlights and revision diffs.

## Tech Stack

| Layer | Technology |
|---|---|
| Agent orchestration | LangGraph (supervisor pattern) |
| LLMs & embeddings | Google Gemini (`gemini-3.6-flash`, `gemini-embedding-001`) with Groq fallback (`qwen/qwen3.8-27b`) |
| Search | Tavily |
| Safety | Llama Prompt Guard 2 + deterministic rule engine + LLM judge veto |
| Backend | Python 3.12, FastAPI, Prisma Client Python, `pydantic-settings`, ReportLab |
| Database | Neon Postgres + `pgvector` (HNSW + GIN full-text indexes) |
| Auth | Clerk (RS256 JWT) |
| Frontend | React 19, TypeScript, Vite, Motion |
| Hosting | Render (API), Vercel (frontend), Neon (database) |
| Optional scheduler | Inngest weekday cron (`backend/scheduler.py`, optional separate service) |

## Project Layout

```text
backend/    FastAPI API, LangGraph agent, hybrid search, compliance engine, Prisma schema/migrations, SQL indexes
frontend/   React + TypeScript app, Swiss editorial landing pages, Workspace, Review Queue & diff viewer
eval/       Offline/cached compliance, retrieval ablation, and faithfulness evaluation harness + thresholds
docs/       Verified production feature screenshots embedded in this README
scripts/    CI repository hygiene checks
render.yaml Render blueprint for the API (and optional scheduler)
```

## Getting Started

Requires Python 3.12, Node 22+, Postgres with `vector` extension (Neon works well), and free-tier keys for Gemini, Tavily, and Groq.

**Backend**

```bash
cd backend
python -m venv venv && source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt -c requirements.lock
cp .env.example .env                                  # add DATABASE_URL and API keys
python -m prisma generate --schema=schema.prisma
python -m prisma migrate deploy --schema=schema.prisma  # on Neon, use direct host without -pooler or channel_binding
python -m uvicorn api:app --port 8010
```

**Optional Postgres indexes (already applied on Neon)**

- `backend/sql/0001_hnsw_indexes.sql` — HNSW vector indexes for `SearchCache` and `DocumentChunk`
- `backend/sql/0002_hybrid_fts_index.sql` — GIN full-text index for hybrid search

**Frontend**

```bash
cd frontend
npm install
cp .env.example .env                                  # VITE_API_BASE_URL=http://localhost:8010
npm run dev                                           # http://localhost:5173
```

Leave Clerk variables unset locally to run in demo identity mode.

**Tests & Evaluations**

```bash
cd backend && python -m pytest          # 386+ tests (offline via MOCK_DB=1)
cd backend && python -m ruff check . && python -m mypy compliance api.py ratelimit.py llm_client.py
cd frontend && npm run lint && npm run test:ci && npm run build   # 42 tests
cd eval && python run_compliance_eval.py && python retrieval_eval.py && python faithfulness_eval.py && python generate_results.py && python check_thresholds.py
```

## Roadmap / Not Yet Implemented

- Optional Inngest weekday cron service deployment (skipped for now)
- Real tool-calling / MCP server wrapper & LangGraph `PostgresSaver` checkpointed pause/resume
- Inline `[1]` citations + claim-level verification node & parallel theme fan-out (`Send`)
- Persistent cross-run client memory & briefing follow-up Q&A chat
- Real provider token usage (`usage_metadata`) replacing estimated token/cost formulas
- Pagination/filter UI controls, OpenAPI-generated TS types, and real Postgres CI integration tests

## Safety & Compliance

- Research summaries for advisors only, not investment advice.
- Deterministic rules always run and can veto the LLM judge; uncertain drafts never pass silently.
- Email delivery is disabled by default (`EMAIL_DELIVERY_ENABLED=false`) and gated to approved briefings on allowlisted domains.
- Strict per-user isolation on every client, briefing, run, holding, and preference endpoint.

## License

Personal project by Vedant. All rights reserved unless a license file says otherwise.

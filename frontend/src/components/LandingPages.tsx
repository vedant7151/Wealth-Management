import type { ReactNode } from 'react';
import { motion } from 'motion/react';

export type PageRoute = 'home' | 'insights' | 'approach' | 'workspace' | 'review';

const PHOTOS = {
  heroTowers:
    'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1800&q=85',
  swissOffice:
    'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1400&q=85',
  alpsLake:
    'https://images.unsplash.com/photo-1527668752968-14dc70a27c95?auto=format&fit=crop&w=1600&q=85',
  skyline:
    'https://images.unsplash.com/photo-1444653614773-995cb1ef9efa?auto=format&fit=crop&w=1400&q=85',
  facade:
    'https://images.unsplash.com/photo-1554469384-e58fac16e23a?auto=format&fit=crop&w=1200&q=85',
  advisor:
    'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1200&q=85',
  research:
    'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1400&q=85',
  financialDistrict:
    'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=1400&q=85',
  briefingDesk:
    'https://images.unsplash.com/photo-1560472355-536de3962603?auto=format&fit=crop&w=1400&q=85'
};

interface HomeLandingProps {
  onNavigate: (page: PageRoute) => void;
  primaryCtaLabel?: string;
  primaryCtaSlot?: ReactNode;
}

export function HomeLanding({ onNavigate, primaryCtaLabel = 'Open workspace', primaryCtaSlot }: HomeLandingProps) {
  const renderPrimaryCta = () =>
    primaryCtaSlot ?? (
      <button type="button" className="jb-btn jb-btn-primary-light" onClick={() => onNavigate('workspace')}>
        {primaryCtaLabel}
      </button>
    );

  return (
    <div className="editorial-page">
      <section className="jb-hero" aria-label="Introduction">
        <img
          src={PHOTOS.heroTowers}
          alt="Glass financial district architecture looking skyward"
          className="jb-hero-image"
        />
        <div className="jb-hero-scrim" aria-hidden="true" />
        <motion.div
          className="jb-hero-inner"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
        >
          <h1 className="jb-hero-title">Morning research, prepared with Swiss discipline.</h1>
          <p className="jb-hero-lead">
            An autonomous research desk for wealth advisors. Every briefing gathers recent news around client
            holdings, screens sources for safety, verifies compliance before delivery, and leaves final judgment
            with the advisor.
          </p>
          <div className="jb-hero-actions">
            {renderPrimaryCta()}
            <button type="button" className="jb-btn jb-btn-ghost-light" onClick={() => onNavigate('approach')}>
              Explore methodology
            </button>
          </div>
        </motion.div>
      </section>

      <section className="jb-band jb-band-white">
        <div className="jb-container jb-split">
          <div className="jb-split-copy">
            <h2 className="jb-section-title">Clarity before the market opens</h2>
            <p className="jb-body-text">
              Advisors manage dozens of client mandates across shifting sectors. Instead of scanning fragmented
              feeds, upload holdings once and receive a structured morning note grounded strictly in recent
              published reporting.
            </p>
            <p className="jb-body-text">
              Every draft cites up to eight articles published within the past five days, flags questionable
              language automatically, and preserves a complete revision history for oversight.
            </p>
            <button type="button" className="jb-text-link" onClick={() => onNavigate('insights')}>
              Read research notes
            </button>
          </div>
          <figure className="jb-media-frame">
            <img
              src={PHOTOS.swissOffice}
              alt="Minimalist architectural conference room in natural light"
              className="jb-media-img"
              loading="lazy"
            />
          </figure>
        </div>
      </section>

      <section className="jb-band jb-band-mist" aria-label="Measured system benchmarks">
        <div className="jb-container">
          <div className="jb-band-header">
            <h2 className="jb-section-title">Measured against real benchmarks</h2>
            <p className="jb-body-text">
              Offline and live evaluations run inside CI to guard compliance recall and retrieval quality before
              changes reach an advisor desk.
            </p>
          </div>
          <div className="jb-metrics-row">
            <div className="jb-metric-cell">
              <span className="jb-metric-value">100.0%</span>
              <span className="jb-metric-label">Combined compliance recall across 62 labeled test cases</span>
            </div>
            <div className="jb-metric-cell">
              <span className="jb-metric-value">79.2%</span>
              <span className="jb-metric-label">Hybrid retrieval Recall@8, up 8.3 points over vector search alone</span>
            </div>
            <div className="jb-metric-cell">
              <span className="jb-metric-value">5 days</span>
              <span className="jb-metric-label">Maximum publication age enforced on every cited news source</span>
            </div>
          </div>
        </div>
      </section>

      <section className="jb-band jb-band-white">
        <div className="jb-container">
          <div className="jb-band-header">
            <h2 className="jb-section-title">Three pillars of the briefing desk</h2>
          </div>
          <div className="jb-feature-grid">
            <article className="jb-feature-card">
              <div className="jb-feature-img-wrap">
                <img
                  src={PHOTOS.skyline}
                  alt="Modern urban financial skyline at dusk"
                  className="jb-feature-img"
                  loading="lazy"
                />
              </div>
              <h3 className="jb-feature-title">Hybrid portfolio retrieval</h3>
              <p className="jb-feature-copy">
                Combines pgvector semantic similarity with Postgres full-text search via Reciprocal Rank Fusion
                so exact ticker news and thematic shifts both surface.
              </p>
            </article>

            <article className="jb-feature-card">
              <div className="jb-feature-img-wrap">
                <img
                  src={PHOTOS.facade}
                  alt="Symmetrical glass and stone building facade"
                  className="jb-feature-img"
                  loading="lazy"
                />
              </div>
              <h3 className="jb-feature-title">Dual compliance verification</h3>
              <p className="jb-feature-copy">
                Deterministic policy rules run on every draft and veto an LLM reviewer whenever directive advice,
                guarantees, or missing disclaimers appear.
              </p>
            </article>

            <article className="jb-feature-card">
              <div className="jb-feature-img-wrap">
                <img
                  src={PHOTOS.alpsLake}
                  alt="Calm Swiss alpine lake surrounded by mountain peaks"
                  className="jb-feature-img"
                  loading="lazy"
                />
              </div>
              <h3 className="jb-feature-title">Human approval governance</h3>
              <p className="jb-feature-copy">
                Inspect inline violation highlights, compare revision diffs, override only with a written audit
                reason, and export a print-ready client PDF.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section className="jb-band jb-band-navy">
        <div className="jb-container jb-cta-row">
          <div>
            <h2 className="jb-cta-title">Ready to review this morning’s briefings?</h2>
            <p className="jb-cta-copy">
              Manage client mandates, monitor live agent runs, and approve compliant research in one place.
            </p>
          </div>
          {renderPrimaryCta()}
        </div>
      </section>
    </div>
  );
}

export function InsightsLanding({ onNavigate }: { onNavigate: (page: PageRoute) => void }) {
  const articles = [
    {
      image: PHOTOS.research,
      alt: 'Financial charts and research notes on a minimalist desk',
      title: 'Why hybrid retrieval outperforms vectors alone for equity tickers',
      summary:
        'Pure embeddings capture broad themes such as energy transition, yet often miss exact ticker symbols like NVDA or BRK.B. Fusing full-text rank with pgvector lifted Recall@8 from 70.8% to 79.2%.',
      tag: 'Retrieval engineering'
    },
    {
      image: PHOTOS.financialDistrict,
      alt: 'Historic and modern financial buildings in Europe',
      title: 'Why deterministic rules must veto LLM compliance judges',
      summary:
        'Across 62 evaluated cases, the standalone LLM judge achieved 90.9% recall and missed four violations with 95%–100% confidence. Layering deterministic policy rules raised combined recall to 100.0%.',
      tag: 'Compliance governance'
    },
    {
      image: PHOTOS.briefingDesk,
      alt: 'Advisor desk prepared for morning portfolio briefing',
      title: 'Designing audit-ready human-in-the-loop review queues',
      summary:
        'Rather than treating drafts as black-box outputs, every edit creates a persisted revision, re-runs full compliance checks, highlights offending spans inline, and requires written rationale for overrides.',
      tag: 'Advisory workflow'
    }
  ];

  return (
    <div className="editorial-page">
      <section className="jb-subhero">
        <div className="jb-container">
          <h1 className="jb-subhero-title">Insights &amp; research notes</h1>
          <p className="jb-subhero-lead">
            Architectural findings from operating an AI-assisted research desk under strict compliance and
            recency constraints.
          </p>
        </div>
      </section>

      <section className="jb-band jb-band-white">
        <div className="jb-container jb-editorial-list">
          {articles.map((article) => (
            <article key={article.title} className="jb-insight-row">
              <div className="jb-insight-media">
                <img src={article.image} alt={article.alt} className="jb-media-img" loading="lazy" />
              </div>
              <div className="jb-insight-copy">
                <span className="jb-tag">{article.tag}</span>
                <h2 className="jb-insight-title">{article.title}</h2>
                <p className="jb-body-text">{article.summary}</p>
                <button type="button" className="jb-text-link" onClick={() => onNavigate('approach')}>
                  View full evaluation tables
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

export function ApproachLanding({ onNavigate }: { onNavigate: (page: PageRoute) => void }) {
  const steps = [
    {
      num: '01',
      title: 'Portfolio ingestion',
      detail: 'Advisors define themes and optionally upload validated CSV holdings so queries follow actual tickers and sectors.'
    },
    {
      num: '02',
      title: 'Hybrid retrieval & screening',
      detail: 'Fresh news published within five days is chunked, embedded (384-dim), indexed with HNSW + GIN, fused via RRF, and screened with Llama Prompt Guard.'
    },
    {
      num: '03',
      title: 'Drafting & compliance loop',
      detail: 'Gemini drafts a grounded briefing with Groq fallback. Deterministic rules and an LLM judge review each revision; anything uncertain routes to human review.'
    },
    {
      num: '04',
      title: 'Advisor approval & delivery',
      detail: 'Reviewers inspect flagged spans, compare revision diffs, edit and re-check compliance, record audited approvals, and export a client PDF.'
    }
  ];

  return (
    <div className="editorial-page">
      <section className="jb-subhero">
        <div className="jb-container jb-subhero-split">
          <div>
            <h1 className="jb-subhero-title">Methodology &amp; evaluations</h1>
            <p className="jb-subhero-lead">
              A sequential, supervisor-orchestrated pipeline designed for transparency, citation discipline, and
              fail-safe compliance review.
            </p>
          </div>
          <figure className="jb-subhero-thumb">
            <img
              src={PHOTOS.advisor}
              alt="Wealth advisor preparing research review"
              className="jb-media-img"
              loading="lazy"
            />
          </figure>
        </div>
      </section>

      <section className="jb-band jb-band-white">
        <div className="jb-container">
          <h2 className="jb-section-title">Four-stage briefing sequence</h2>
          <ol className="jb-sequence-grid">
            {steps.map((step) => (
              <li key={step.num} className="jb-sequence-item">
                <span className="jb-sequence-num">{step.num}</span>
                <h3 className="jb-sequence-title">{step.title}</h3>
                <p className="jb-feature-copy">{step.detail}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="jb-band jb-band-mist">
        <div className="jb-container jb-eval-grid">
          <div className="jb-table-panel">
            <h2 className="jb-panel-title">Compliance benchmark (62 cases)</h2>
            <p className="jb-panel-sub">Live judge cached on Groq free tier (qwen/qwen3.8-27b).</p>
            <table className="jb-data-table">
              <thead>
                <tr>
                  <th>System</th>
                  <th>Precision</th>
                  <th>Recall</th>
                  <th>FPR</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Rules-only</td>
                  <td>95.7%</td>
                  <td>100.0%</td>
                  <td>11.1%</td>
                </tr>
                <tr>
                  <td>Judge-only</td>
                  <td>100.0%</td>
                  <td>90.9%</td>
                  <td>0.0%</td>
                </tr>
                <tr className="jb-table-highlight">
                  <td>Combined (veto)</td>
                  <td>95.7%</td>
                  <td>100.0%</td>
                  <td>11.1%</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="jb-table-panel">
            <h2 className="jb-panel-title">Retrieval ablation (24 docs, 4 themes)</h2>
            <p className="jb-panel-sub">Offline deterministic corpus comparing ranking strategies.</p>
            <table className="jb-data-table">
              <thead>
                <tr>
                  <th>Strategy</th>
                  <th>Recall@4</th>
                  <th>Recall@8</th>
                  <th>MRR</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Dense-only</td>
                  <td>41.7%</td>
                  <td>70.8%</td>
                  <td>0.800</td>
                </tr>
                <tr>
                  <td>BM25-only</td>
                  <td>45.8%</td>
                  <td>75.0%</td>
                  <td>0.763</td>
                </tr>
                <tr className="jb-table-highlight">
                  <td>Hybrid RRF (k=60)</td>
                  <td>45.8%</td>
                  <td>79.2%</td>
                  <td>0.800</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="jb-band jb-band-white">
        <div className="jb-container jb-cta-inline">
          <p className="jb-body-text">
            Inspect active mandates or run a fresh morning briefing directly in the workspace.
          </p>
          <button type="button" className="jb-btn jb-btn-primary-navy" onClick={() => onNavigate('workspace')}>
            Open workspace
          </button>
        </div>
      </section>
    </div>
  );
}

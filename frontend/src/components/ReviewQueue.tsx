import { useEffect, useRef, useState, type ReactNode } from 'react';
import { fetchReviewQueue } from '../lib/api';
import { computeLineDiff } from '../lib/diff';
import type { Briefing, Client, ComplianceViolation } from '../types';
import { ApprovalActions } from './ApprovalActions';
import { ComplianceBadge } from './ComplianceBadge';

type GetToken = () => Promise<string | null>;

interface ReviewQueueProps {
  clients: Client[];
  getToken?: GetToken;
  refreshToken?: number;
  onCountChange?: (count: number) => void;
  onBriefingUpdated?: (updated: Briefing) => void;
}

/** Renders `content` with non-overlapping violation.span ranges wrapped in
 * severity-colored `<mark>` highlights so reviewers see exactly where each
 * rule triggered. Invalid or missing spans are ignored safely. */
function renderHighlightedDraft(content: string, violations: ComplianceViolation[]): ReactNode {
  const ranges = violations
    .filter((v): v is ComplianceViolation & { span: [number, number] } => {
      if (!v.span) return false;
      const [start, end] = v.span;
      return Number.isInteger(start) && Number.isInteger(end) && start >= 0 && end > start && end <= content.length;
    })
    .sort((a, b) => a.span[0] - b.span[0] || a.span[1] - b.span[1]);

  if (ranges.length === 0) {
    return <pre className="review-draft-text">{content}</pre>;
  }

  const parts: ReactNode[] = [];
  let cursor = 0;
  ranges.forEach((v, idx) => {
    const [start, end] = v.span;
    if (start < cursor) return;
    if (start > cursor) {
      parts.push(content.slice(cursor, start));
    }
    const sev = v.severity ?? 'medium';
    parts.push(
      <mark
        key={`${v.rule}-${start}-${idx}`}
        className={`review-highlight review-highlight-${sev}`}
        title={`${v.rule}: ${v.why} Fix: ${v.fix}`}
      >
        {content.slice(start, end)}
      </mark>
    );
    cursor = end;
  });
  if (cursor < content.length) {
    parts.push(content.slice(cursor));
  }
  return <pre className="review-draft-text">{parts}</pre>;
}

function RevisionDiffViewer({ briefing }: { briefing: Briefing }) {
  const revisions = briefing.revisions;
  const [fromIdx, setFromIdx] = useState(() => Math.max(0, revisions.length - 2));
  const [toIdx, setToIdx] = useState(() => Math.max(0, revisions.length - 1));

  if (revisions.length < 2) return null;

  const safeFrom = Math.min(fromIdx, revisions.length - 1);
  const safeTo = Math.min(toIdx, revisions.length - 1);
  const fromRev = revisions[safeFrom];
  const toRev = revisions[safeTo];
  const diff = computeLineDiff(fromRev.content, toRev.content);

  return (
    <div className="review-diff">
      <div className="review-diff-controls">
        <span className="review-diff-label">Revision diff</span>
        <label>
          From{' '}
          <select value={safeFrom} onChange={(e) => setFromIdx(Number(e.target.value))}>
            {revisions.map((r, i) => (
              <option key={r.revisionIndex} value={i}>
                Rev {r.revisionIndex} ({r.violations.length} issues)
              </option>
            ))}
          </select>
        </label>
        <label>
          To{' '}
          <select value={safeTo} onChange={(e) => setToIdx(Number(e.target.value))}>
            {revisions.map((r, i) => (
              <option key={r.revisionIndex} value={i}>
                Rev {r.revisionIndex} ({r.violations.length} issues)
              </option>
            ))}
          </select>
        </label>
        {toRev.criticModel && <span className="revision-critic-model">{toRev.criticModel}</span>}
      </div>
      <div className="review-diff-body" role="region" aria-label="Revision line diff">
        {diff.map((line, i) => (
          <div key={i} className={`review-diff-line review-diff-${line.kind}`}>
            <span className="review-diff-gutter" aria-hidden="true">
              {line.kind === 'added' ? '+' : line.kind === 'removed' ? '-' : ' '}
            </span>
            <span>{line.text || ' '}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Dedicated Human-in-the-Loop review queue powered by GET /api/review-queue,
 * featuring inline violation span highlights, BriefingRevision diffs, and
 * full Approve / Reject / Edit & re-check controls. */
export function ReviewQueue({ clients, getToken, refreshToken = 0, onCountChange, onBriefingUpdated }: ReviewQueueProps) {
  const [items, setItems] = useState<Briefing[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [openDiffs, setOpenDiffs] = useState<Record<string, boolean>>({});
  const onCountChangeRef = useRef(onCountChange);

  useEffect(() => {
    onCountChangeRef.current = onCountChange;
  }, [onCountChange]);

  useEffect(() => {
    if (!loaded) return;
    onCountChangeRef.current?.(items.length);
  }, [loaded, items.length]);

  useEffect(() => {
    let cancelled = false;
    fetchReviewQueue(getToken).then((rows) => {
      if (cancelled) return;
      setItems(rows);
      setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshToken]);

  const clientNameById = new Map(clients.map((c) => [c.id, c.name]));

  const handleUpdated = (updated: Briefing) => {
    setItems((prev) =>
      updated.status === 'needs_human_review'
        ? prev.map((b) => (b.id === updated.id ? updated : b))
        : prev.filter((b) => b.id !== updated.id)
    );
    onBriefingUpdated?.(updated);
  };

  if (!loaded) {
    return <p className="state-message">Loading review queue…</p>;
  }

  if (items.length === 0) {
    return <p className="state-message">All caught up — no briefings currently need human review.</p>;
  }

  return (
    <div className="review-queue">
      <p className="state-message">
        {items.length} briefing{items.length === 1 ? '' : 's'} awaiting compliance review.
      </p>
      {items.map((briefing) => {
        const clientName = clientNameById.get(briefing.clientProfileId) ?? 'Client';
        const hasDiff = briefing.revisions.length >= 2;
        const diffOpen = Boolean(openDiffs[briefing.id]);

        return (
          <article key={briefing.id} className="briefing-card review-queue-card">
            <header className="briefing-card-header">
              <div className="review-queue-meta">
                <span className="badge badge-accent">{clientName}</span>
                {briefing.isDemo && <span className="badge badge-demo">Demo data</span>}
              </div>
              <time className="briefing-timestamp" dateTime={briefing.createdAt}>
                {new Date(briefing.createdAt).toLocaleString()}
              </time>
            </header>

            <ComplianceBadge briefing={briefing} />

            <div className="review-draft-box">
              <div className="review-draft-header">
                <span>Draft with flagged spans</span>
                {hasDiff && (
                  <button
                    type="button"
                    className="client-actions-button"
                    onClick={() => setOpenDiffs((prev) => ({ ...prev, [briefing.id]: !prev[briefing.id] }))}
                    aria-expanded={diffOpen}
                  >
                    {diffOpen ? 'Hide revision diff' : `Compare revisions (${briefing.revisions.length})`}
                  </button>
                )}
              </div>
              {renderHighlightedDraft(briefing.content, briefing.complianceViolations)}
            </div>

            {hasDiff && diffOpen && <RevisionDiffViewer key={`diff-${briefing.id}-${briefing.revisions.length}`} briefing={briefing} />}

            <ApprovalActions
              key={`actions-${briefing.id}-${briefing.revisionCount}`}
              briefing={briefing}
              getToken={getToken}
              onUpdated={handleUpdated}
            />
          </article>
        );
      })}
    </div>
  );
}

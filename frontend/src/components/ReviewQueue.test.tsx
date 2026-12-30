import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Briefing } from '../types';
import { ReviewQueue } from './ReviewQueue';

const SAMPLE_ITEM: Briefing = {
  id: 'b-rev-1',
  clientProfileId: 'c1',
  content: 'You should buy NVDA now.\nSecond line kept.',
  createdAt: '2026-12-29T10:00:00Z',
  status: 'needs_human_review',
  complianceViolations: [
    {
      rule: 'DIRECTIVE_ADVICE',
      severity: 'high',
      quote: 'You should buy',
      why: 'Directive language',
      fix: 'Reframe neutrally',
      span: [0, 14]
    }
  ],
  revisionCount: 2,
  citations: [],
  revisions: [
    {
      revisionIndex: 1,
      content: 'Old line.\nSecond line kept.',
      violations: [{ rule: 'DIRECTIVE_ADVICE', quote: 'Old line', why: 'Bad', fix: 'Fix' }],
      criticModel: 'rules+qwen',
      isCompliant: false,
      createdAt: '2026-12-29T09:59:00Z'
    },
    {
      revisionIndex: 2,
      content: 'You should buy NVDA now.\nSecond line kept.',
      violations: [],
      criticModel: 'rules+qwen',
      isCompliant: false,
      createdAt: '2026-12-29T10:00:00Z'
    }
  ],
  reviewedAt: null,
  reviewedBy: null,
  overrideReason: null,
  isDemo: false
};

describe('ReviewQueue', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('shows empty state when no briefings need review', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => [] });
    render(<ReviewQueue clients={[]} />);
    expect(await screen.findByText(/All caught up/i)).toBeInTheDocument();
  });

  it('highlights flagged violation spans and toggles BriefingRevision diff', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => [SAMPLE_ITEM] });
    render(<ReviewQueue clients={[{ id: 'c1', name: 'Jordan Chen', portfolio_themes: ['AI'] }]} />);

    expect(await screen.findByText('Jordan Chen')).toBeInTheDocument();
    const mark = screen.getByText('You should buy');
    expect(mark.tagName).toBe('MARK');

    fireEvent.click(screen.getByRole('button', { name: /Compare revisions/i }));
    await waitFor(() => {
      expect(screen.getByRole('region', { name: /Revision line diff/i })).toBeInTheDocument();
    });
    expect(screen.getByText('Old line.')).toBeInTheDocument();
    expect(screen.getByText('You should buy NVDA now.')).toBeInTheDocument();
  });

  it('removes item from queue once approved with override reason', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => [SAMPLE_ITEM] })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ ...SAMPLE_ITEM, status: 'approved', overrideReason: 'Reviewed by advisor' })
      });
    globalThis.fetch = fetchMock;
    const onCountChange = vi.fn();

    render(<ReviewQueue clients={[{ id: 'c1', name: 'Jordan Chen', portfolio_themes: ['AI'] }]} onCountChange={onCountChange} />);
    expect(await screen.findByText('Jordan Chen')).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText(/Override reason/i), { target: { value: 'Reviewed by advisor' } });
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));

    expect(await screen.findByText(/All caught up/i)).toBeInTheDocument();
    expect(onCountChange).toHaveBeenLastCalledWith(0);
  });
});

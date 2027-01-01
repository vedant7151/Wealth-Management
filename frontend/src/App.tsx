import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { ClerkProvider, SignedIn, SignedOut, SignInButton, UserButton, useAuth } from '@clerk/clerk-react';
import './index.css';
import { ThemeProvider } from './theme/ThemeProvider';
import { ThemeToggle } from './components/ThemeToggle';
import { ClientProfileCard } from './components/ClientProfileCard';
import { ClientActions } from './components/ClientActions';
import { ClientSwitcher } from './components/ClientSwitcher';
import { BriefingCard } from './components/BriefingCard';
import { AddClientForm } from './components/AddClientForm';
import { RunBriefingButton } from './components/RunBriefingButton';
import { RunProgress } from './components/RunProgress';
import { RunHistory } from './components/RunHistory';
import { HoldingsUpload } from './components/HoldingsUpload';
import { UsagePanel } from './components/UsagePanel';
import { ReviewQueue } from './components/ReviewQueue';
import { ApproachLanding, HomeLanding, InsightsLanding, type PageRoute } from './components/LandingPages';
import {
  createClient,
  fetchClientBriefings,
  fetchClients,
  fetchMyLimits,
  fetchReviewQueue,
  fetchServerDemoMode,
  startRun
} from './lib/api';
import { CLERK_PUBLISHABLE_KEY, isClerkConfigured } from './auth/clerk';
import type { Briefing, Client, ClientBriefingsResponse, RunLimitInfo } from './types';

type GetToken = () => Promise<string | null>;

interface DashboardContentProps {
  getToken?: GetToken;
  authArea?: ReactNode;
}

function DashboardContent({ getToken, authArea }: DashboardContentProps) {
  const [clients, setClients] = useState<Client[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [briefingData, setBriefingData] = useState<ClientBriefingsResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [clientsLoaded, setClientsLoaded] = useState(false);
  const [briefingError, setBriefingError] = useState<string | null>(null);
  const [runLimit, setRunLimit] = useState<RunLimitInfo | null>(null);
  const [activeRun, setActiveRun] = useState<{ runId: string; clientId: string } | null>(null);
  const [runHistoryRefresh, setRunHistoryRefresh] = useState(0);
  const [serverDemoMode, setServerDemoMode] = useState<'true' | 'false' | 'auto' | null>(null);
  const [page, setPage] = useState<PageRoute>('home');
  const [reviewCount, setReviewCount] = useState(0);
  const [reviewRefresh, setReviewRefresh] = useState(0);
  const selectedClientIdRef = useRef<string | null>(selectedClientId);
  useEffect(() => {
    selectedClientIdRef.current = selectedClientId;
  }, [selectedClientId]);

  const handleSelectClient = useCallback((id: string) => {
    setBriefingError(null);
    setBriefingData((prev) => (prev && prev.client.id === id ? prev : null));
    setSelectedClientId(id);
  }, []);

  const reloadClients = useCallback(
    async (selectId?: string) => {
      const fetchedClients = await fetchClients(getToken);
      setClients(fetchedClients);
      setSelectedClientId(selectId ?? fetchedClients[0]?.id ?? null);
    },
    [getToken]
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const fetchedClients = await fetchClients(getToken);
        if (cancelled) return;
        setLoadError(null);
        setClients(fetchedClients);
        setSelectedClientId(fetchedClients[0]?.id ?? null);
      } catch (err) {
        if (cancelled) return;
        setLoadError(err instanceof Error ? err.message : 'Could not load clients.');
      }
      setClientsLoaded(true);
    })();
    fetchMyLimits(getToken).then((limits) => {
      if (!cancelled && limits) setRunLimit(limits.run);
    });
    fetchServerDemoMode().then((mode) => {
      if (!cancelled) setServerDemoMode(mode);
    });
    return () => {
      cancelled = true;
    };
    // getToken is intentionally excluded: Clerk returns a new function
    // identity on every render, which would otherwise refetch in a loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchReviewQueue(getToken).then((rows) => {
      if (!cancelled) setReviewCount(rows.length);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reviewRefresh]);

  useEffect(() => {
    if (!selectedClientId) return;
    let cancelled = false;
    (async () => {
      try {
        const data = await fetchClientBriefings(selectedClientId, getToken);
        if (cancelled) return;
        setBriefingError(null);
        setBriefingData(data);
      } catch (err) {
        if (cancelled) return;
        setBriefingData(null);
        setBriefingError(err instanceof Error ? err.message : 'Could not load briefings.');
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedClientId]);

  const handleCreateClient = async (input: { name: string; portfolio_themes: string[] }) => {
    const created = await createClient(input, getToken);
    await reloadClients(created.id);
  };

  const handleClientUpdated = async (updated: Client) => {
    setClients((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    setBriefingData((prev) => (prev && prev.client.id === updated.id ? { ...prev, client: updated } : prev));
  };

  const handleClientDeleted = async () => {
    setSelectedClientId(null);
    setBriefingData(null);
    setBriefingError(null);
    setActiveRun(null);
    setReviewRefresh((n) => n + 1);
    await reloadClients();
  };

  const handleRunBriefing = async () => {
    const clientId = selectedClientId;
    if (!clientId) return;
    try {
      const { runId, runLimit: updatedLimit } = await startRun(clientId, getToken);
      setActiveRun({ runId, clientId });
      if (updatedLimit) setRunLimit(updatedLimit);
    } finally {
      fetchMyLimits(getToken).then((limits) => {
        if (limits) setRunLimit(limits.run);
      });
    }
  };

  const handleRunDone = useCallback(
    async ({ status }: { status: string; briefingId: string | null }) => {
      const runClientId = activeRun?.clientId ?? null;
      setActiveRun(null);
      setRunHistoryRefresh((n) => n + 1);
      setReviewRefresh((n) => n + 1);
      if (status === 'success' && runClientId && selectedClientIdRef.current === runClientId) {
        try {
          const data = await fetchClientBriefings(runClientId, getToken);
          if (selectedClientIdRef.current === runClientId) {
            setBriefingData(data);
          }
        } catch (err) {
          if (selectedClientIdRef.current === runClientId) {
            setBriefingError(err instanceof Error ? err.message : 'Could not reload briefings.');
          }
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeRun?.clientId]
  );

  const handleReviewBriefingUpdated = useCallback((updated: Briefing) => {
    setBriefingData((prev) =>
      prev ? { ...prev, briefings: prev.briefings.map((b) => (b.id === updated.id ? updated : b)) } : prev
    );
  }, []);

  const handleWorkspaceBriefingUpdated = useCallback((updated: Briefing) => {
    setBriefingData((prev) =>
      prev ? { ...prev, briefings: prev.briefings.map((b) => (b.id === updated.id ? updated : b)) } : prev
    );
    setReviewRefresh((n) => n + 1);
  }, []);

  const lastUpdated = briefingData?.briefings[0]
    ? new Date(briefingData.briefings[0].createdAt).toLocaleDateString()
    : null;

  const briefingsLoading =
    !clientsLoaded || (selectedClientId !== null && briefingData?.client.id !== selectedClientId);

  const isWorkspacePage = page === 'workspace' || page === 'review';

  return (
    <div className="layout">
      <header className="jb-header">
        <div className="jb-header-inner">
          <button type="button" className="jb-brand" onClick={() => setPage('home')}>
            <span className="jb-brand-wordmark">Wealth Intelligence</span>
            <span className="jb-brand-rule" aria-hidden="true" />
            <span className="jb-brand-sub">Private Advisory Research</span>
          </button>

          <nav className="jb-nav" aria-label="Primary navigation">
            {(
              [
                ['home', 'Overview'],
                ['insights', 'Insights'],
                ['approach', 'Methodology'],
                ['workspace', 'Workspace'],
                ['review', reviewCount > 0 ? `Review queue (${reviewCount})` : 'Review queue']
              ] as [PageRoute, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`jb-nav-link${page === key ? ' is-active' : ''}`}
                aria-current={page === key ? 'page' : undefined}
                onClick={() => setPage(key)}
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="header-actions">
            {authArea}
            <ThemeToggle />
          </div>
        </div>
      </header>

      {page === 'home' && <HomeLanding onNavigate={setPage} />}
      {page === 'insights' && <InsightsLanding onNavigate={setPage} />}
      {page === 'approach' && <ApproachLanding onNavigate={setPage} />}

      {isWorkspacePage && (
      <main className="main-content">
        <div className="jb-workspace-heading">
          <h1 className="jb-workspace-title">{page === 'review' ? 'Compliance review queue' : 'Advisory workspace'}</h1>
          <p className="jb-workspace-sub">
            {page === 'review'
              ? 'Inspect flagged spans, compare draft revisions, and record audited approvals.'
              : 'Manage client mandates, monitor live research runs, and review morning briefings.'}
          </p>
        </div>

        {page === 'review' ? (
          <ReviewQueue
            clients={clients}
            getToken={getToken}
            refreshToken={reviewRefresh}
            onCountChange={setReviewCount}
            onBriefingUpdated={handleReviewBriefingUpdated}
          />
        ) : (
          <>
        {loadError && (
          <p className="state-message" role="alert">
            {loadError}
          </p>
        )}

        {clientsLoaded && !loadError && clients.length === 0 && (
          <p className="state-message">No clients yet — use “Add client” to create one.</p>
        )}

        <AnimatePresence>
          {serverDemoMode === 'true' && (
            <motion.div
              className="sample-banner demo-mode-banner"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              Demo mode is active on this server — briefings are served from pre-recorded real runs, not live
              providers.
            </motion.div>
          )}
        </AnimatePresence>

        <div className="toolbar">
          {clients.length > 1 && selectedClientId && (
            <ClientSwitcher clients={clients} selectedId={selectedClientId} onSelect={handleSelectClient} />
          )}
          <AddClientForm onCreate={handleCreateClient} />
        </div>

        {briefingData && (
          <ClientProfileCard
            client={briefingData.client}
            briefingCount={briefingData.briefings.length}
            lastUpdated={lastUpdated}
          />
        )}

        {briefingData && (
          <ClientActions
            key={briefingData.client.id}
            client={briefingData.client}
            getToken={getToken}
            onUpdated={handleClientUpdated}
            onDeleted={handleClientDeleted}
          />
        )}

        {selectedClientId && <HoldingsUpload key={selectedClientId} clientId={selectedClientId} getToken={getToken} />}

        <UsagePanel getToken={getToken} />

        {selectedClientId && <RunBriefingButton onRun={handleRunBriefing} runLimit={runLimit} />}

        {activeRun && (
          <div hidden={activeRun.clientId !== selectedClientId}>
            <RunProgress key={activeRun.runId} runId={activeRun.runId} getToken={getToken} onDone={handleRunDone} />
          </div>
        )}

        {selectedClientId && (
          <RunHistory
            key={selectedClientId}
            clientId={selectedClientId}
            getToken={getToken}
            refreshToken={runHistoryRefresh}
            onRetry={handleRunBriefing}
            onSelectBriefing={(briefingId) => {
              const el = document.getElementById(`briefing-${briefingId}`);
              el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
          />
        )}

        <h2 className="section-heading">Morning Briefings</h2>

        {briefingError && (
          <p className="state-message" role="alert">
            {briefingError}
          </p>
        )}

        {briefingsLoading && !briefingData && !briefingError && <p className="state-message">Loading briefings…</p>}

        {briefingData && briefingData.briefings.length === 0 && (
          <p className="state-message">No briefings have been generated yet for this client.</p>
        )}

        <div key={selectedClientId ?? 'none'} className="briefings-list">
          <AnimatePresence mode="popLayout">
            {briefingData?.briefings.map((briefing, index) => (
              <BriefingCard
                key={briefing.id}
                briefing={briefing}
                index={index}
                getToken={getToken}
                onBriefingUpdated={handleWorkspaceBriefingUpdated}
              />
            ))}
          </AnimatePresence>
        </div>
          </>
        )}
      </main>
      )}

      <footer className="jb-footer">
        <div className="jb-container jb-footer-inner">
          <div>
            <p className="jb-footer-brand">Wealth Intelligence</p>
            <p className="jb-footer-copy">
              Research preparation for licensed wealth advisors. Informational use only; not investment advice.
            </p>
          </div>
          <div className="jb-footer-links">
            <button type="button" onClick={() => setPage('home')}>Overview</button>
            <button type="button" onClick={() => setPage('insights')}>Insights</button>
            <button type="button" onClick={() => setPage('approach')}>Methodology</button>
            <button type="button" onClick={() => setPage('workspace')}>Workspace</button>
          </div>
          <p className="jb-footer-meta">© 2026 Wealth Intelligence</p>
        </div>
      </footer>
    </div>
  );
}

function PublicSignedOutSite() {
  const [page, setPage] = useState<'home' | 'insights' | 'approach'>('home');

  return (
    <div className="layout">
      <header className="jb-header">
        <div className="jb-header-inner">
          <button type="button" className="jb-brand" onClick={() => setPage('home')}>
            <span className="jb-brand-wordmark">Wealth Intelligence</span>
            <span className="jb-brand-rule" aria-hidden="true" />
            <span className="jb-brand-sub">Private Advisory Research</span>
          </button>

          <nav className="jb-nav" aria-label="Primary navigation">
            {(
              [
                ['home', 'Overview'],
                ['insights', 'Insights'],
                ['approach', 'Methodology']
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`jb-nav-link${page === key ? ' is-active' : ''}`}
                aria-current={page === key ? 'page' : undefined}
                onClick={() => setPage(key)}
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="header-actions">
            <SignInButton mode="modal">
              <button type="button" className="jb-btn jb-btn-primary-navy jb-btn-compact">
                Sign in
              </button>
            </SignInButton>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {page === 'home' && (
        <HomeLanding
          onNavigate={(target) => {
            if (target === 'insights' || target === 'approach' || target === 'home') setPage(target);
          }}
          primaryCtaSlot={
            <SignInButton mode="modal">
              <button type="button" className="jb-btn jb-btn-primary-light">
                Sign in to workspace
              </button>
            </SignInButton>
          }
        />
      )}
      {page === 'insights' && (
        <InsightsLanding
          onNavigate={(target) => {
            if (target === 'approach' || target === 'home') setPage(target);
          }}
        />
      )}
      {page === 'approach' && (
        <ApproachLanding
          onNavigate={(target) => {
            if (target === 'insights' || target === 'home') setPage(target);
          }}
        />
      )}

      <footer className="jb-footer">
        <div className="jb-container jb-footer-inner">
          <div>
            <p className="jb-footer-brand">Wealth Intelligence</p>
            <p className="jb-footer-copy">
              Research preparation for licensed wealth advisors. Informational use only; not investment advice.
            </p>
          </div>
          <p className="jb-footer-meta">© 2026 Wealth Intelligence</p>
        </div>
      </footer>
    </div>
  );
}

function AuthedDashboard() {
  const { getToken } = useAuth();

  return (
    <>
      <SignedOut>
        <ThemeProvider persist={false}>
          <PublicSignedOutSite />
        </ThemeProvider>
      </SignedOut>
      <SignedIn>
        <ThemeProvider getToken={getToken}>
          <DashboardContent getToken={getToken} authArea={<UserButton />} />
        </ThemeProvider>
      </SignedIn>
    </>
  );
}

function App() {
  if (isClerkConfigured) {
    return (
      <ClerkProvider publishableKey={CLERK_PUBLISHABLE_KEY!} afterSignOutUrl="/">
        <MotionConfig reducedMotion="user">
          <AuthedDashboard />
        </MotionConfig>
      </ClerkProvider>
    );
  }

  return (
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
        <DashboardContent />
      </MotionConfig>
    </ThemeProvider>
  );
}

export default App;

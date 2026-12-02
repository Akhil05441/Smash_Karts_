import { Suspense, lazy, useEffect, useState } from 'react';
import { MotionConfig, AnimatePresence, motion } from 'framer-motion';
import { AmbientBackground } from './components/AmbientBackground';
import { BracketCanvas } from './components/BracketCanvas';
import { CursorTrail } from './components/CursorTrail';
import { HeaderBar } from './components/HeaderBar';
import { MobileBracket } from './components/MobileBracket';
import { RoundNavigator, type NavStage } from './components/RoundNavigator';
import { MatchResultModal } from './components/MatchResultModal';
import { AdminDrawer } from './components/AdminDrawer';
import { AdminAuthModal } from './components/AdminAuthModal';
import { useMediaQuery } from './hooks/useMediaQuery';
import { usePanZoom } from './hooks/usePanZoom';
import { useReducedMotionPref } from './hooks/useReducedMotionPref';
import { STAGE_HEIGHT, STAGE_WIDTH } from './lib/bracketLayout';
import { useTournamentStore } from './store/tournamentStore';

const LightboxModal = lazy(() =>
  import('./components/LightboxModal').then((m) => ({ default: m.LightboxModal })),
);
const IntroSequence = lazy(() =>
  import('./components/IntroSequence').then((m) => ({ default: m.IntroSequence })),
);
const ChampionScene = lazy(() =>
  import('./components/ChampionScene').then((m) => ({ default: m.ChampionScene })),
);

export function App() {
  const isMobile = useMediaQuery('(max-width: 1023px)');
  const reducedMotion = useReducedMotionPref();
  const panZoom = usePanZoom();

  const showIntroOverlay = useTournamentStore((s) => s.showIntroOverlay);
  const showChampionScene = useTournamentStore((s) => s.showChampionScene);
  const lightboxMatchId = useTournamentStore((s) => s.lightboxMatchId);
  const adminMode = useTournamentStore((s) => s.adminMode);
  const toastMessage = useTournamentStore((s) => s.toastMessage);
  const clearToast = useTournamentStore((s) => s.clearToast);

  const [adminDrawerOpen, setAdminDrawerOpen] = useState(false);

  useEffect(() => {
    if (!adminMode && adminDrawerOpen) {
      setAdminDrawerOpen(false);
    }
  }, [adminMode, adminDrawerOpen]);

  // Auto-dismiss visual toast after 4.2s
  useEffect(() => {
    if (!toastMessage) return;
    const id = setTimeout(() => clearToast(), 4200);
    return () => clearTimeout(id);
  }, [toastMessage, clearToast]);

  const handleSelectStage = (stage: NavStage) => {
    if (isMobile) {
      const targetId =
        stage === 'r1'
          ? 'mobile-round-1'
          : stage === 'r2'
            ? 'mobile-round-2'
            : stage === 'r3'
              ? 'mobile-round-3'
              : 'mobile-round-league';
      document.getElementById(targetId)?.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
      return;
    }

    if (stage === 'r1') {
      panZoom.fitToContainer();
    } else if (stage === 'r2') {
      panZoom.focusStagePoint(STAGE_WIDTH / 2, STAGE_HEIGHT / 2, 0.78);
    } else if (stage === 'r3') {
      panZoom.focusStagePoint(STAGE_WIDTH / 2, 200, 1.05);
    } else if (stage === 'league') {
      panZoom.focusStagePoint(STAGE_WIDTH / 2, 720, 0.98);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className={`relative ${isMobile ? 'min-h-dvh' : 'h-dvh overflow-hidden'} flex flex-col`}>
        <a
          href="#main-content"
          className="visually-hidden focus:not-sr-only fixed top-2 left-2 z-50 px-4 py-2 rounded-xl bg-[#FFD500] text-[#090c24] font-display text-xs border-2 border-[#090c24]"
        >
          Skip to tournament bracket
        </a>

        <AmbientBackground />
        <CursorTrail />

        <HeaderBar onOpenAdmin={() => setAdminDrawerOpen(true)} />
        <RoundNavigator onSelectStage={handleSelectStage} />

        <main id="main-content" tabIndex={-1} className="relative z-10 flex-1 min-h-0 min-w-0 w-full overflow-hidden flex flex-col outline-none">
          {isMobile ? (
            <MobileBracket />
          ) : (
            <motion.div
              key={showIntroOverlay ? 'intro-active' : 'bracket-live'}
              initial={reducedMotion || showIntroOverlay ? false : { opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              className="flex-1 min-h-0 w-full overflow-hidden flex flex-col"
            >
              <BracketCanvas panZoom={panZoom} />
            </motion.div>
          )}
        </main>

        {/* Modals & Drawers */}
        <AdminAuthModal />
        <MatchResultModal />
        <AdminDrawer
          open={adminDrawerOpen && adminMode}
          onClose={() => setAdminDrawerOpen(false)}
        />

        <Suspense fallback={null}>
          {lightboxMatchId && <LightboxModal />}
        </Suspense>

        <Suspense fallback={null}>
          {showIntroOverlay && !reducedMotion && <IntroSequence />}
        </Suspense>

        <Suspense fallback={null}>
          {showChampionScene && <ChampionScene />}
        </Suspense>

        {/* Centralized Screen-Reader Announcer + Visual Arcade Toast */}
        <div aria-live="polite" className="visually-hidden">
          {toastMessage ?? ''}
        </div>

        <AnimatePresence>
          {toastMessage && (
            <motion.div
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12 }}
              className="fixed bottom-4 left-4 z-40 max-w-sm rounded-2xl border-[3px] border-[#090c24] bg-gradient-to-r from-[#1E90FF] to-[#7B2FF7] px-4 py-2.5 text-xs sm:text-sm font-arcade font-bold text-white shadow-[0_6px_0_#090c24] pointer-events-auto flex items-center gap-2"
            >
              <span aria-hidden="true">🏁</span>
              <span className="flex-1">{toastMessage}</span>
              <button
                type="button"
                onClick={clearToast}
                aria-label="Dismiss notification"
                className="text-xs px-1.5 py-0.5 rounded bg-black/25 hover:bg-black/40 cursor-pointer"
              >
                ✕
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

export default App;

import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  Flame,
  KeyRound,
  Lock,
  Play,
  RotateCcw,
  Shuffle,
  Trophy,
  Upload,
  X,
} from 'lucide-react';
import { useTournamentStore, type ExportedTournamentBundle } from '../store/tournamentStore';
import { KartIcon } from './KartIcon';

interface AdminDrawerProps {
  open: boolean;
  onClose: () => void;
}

export const AdminDrawer: React.FC<AdminDrawerProps> = ({ open, onClose }) => {
  const teams = useTournamentStore((s) => s.teams);
  const adminMode = useTournamentStore((s) => s.adminMode);
  const leagueMode = useTournamentStore((s) => s.leagueMode);
  const playIntroOnce = useTournamentStore((s) => s.playIntroOnce);
  const setPlayIntroOnce = useTournamentStore((s) => s.setPlayIntroOnce);
  const replayIntro = useTournamentStore((s) => s.replayIntro);
  const updateTeamName = useTournamentStore((s) => s.updateTeamName);
  const shuffleSeeding = useTournamentStore((s) => s.shuffleSeeding);
  const setLeagueMode = useTournamentStore((s) => s.setLeagueMode);
  const resetTournament = useTournamentStore((s) => s.resetTournament);
  const loadPresetScenario = useTournamentStore((s) => s.loadPresetScenario);
  const exportFullBundle = useTournamentStore((s) => s.exportFullBundle);
  const importFullBundle = useTournamentStore((s) => s.importFullBundle);
  const changeAdminPasscode = useTournamentStore((s) => s.changeAdminPasscode);
  const lockAdmin = useTournamentStore((s) => s.lockAdmin);
  const setToast = useTournamentStore((s) => s.setToast);

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [pinMsg, setPinMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && adminMode) {
      setConfirmReset(false);
      setImportError(null);
      setCurrentPin('');
      setNewPin('');
      setPinMsg(null);
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open, adminMode]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) onClose();
      pressedOutside = false;
    };
    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, [onClose]);

  const handleExportJson = async () => {
    const bundle = await exportFullBundle();
    const json = JSON.stringify(bundle, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smash-karts-grand-prix-backup.json`;
    a.click();
    URL.revokeObjectURL(url);
    setToast('Exported full tournament JSON (including screenshots).');
  };

  const handleImportJson = async (file: File) => {
    setImportError(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as ExportedTournamentBundle;
      await importFullBundle(parsed);
      onClose();
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : 'Failed to parse backup JSON file.',
      );
    }
  };

  const sortedTeams = [...teams].sort((a, b) => a.seed - b.seed);

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="admin-panel-title"
      onClose={onClose}
      className="w-full max-w-4xl"
    >
      <div className="arcade-panel rounded-3xl bg-gradient-to-b from-[#1e1654] to-[#101338] text-white p-4 sm:p-6 max-h-[88dvh] overflow-y-auto space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 id="admin-panel-title" className="font-display text-lg sm:text-xl text-[#FF2D95]">
              ADMIN PIT LANE · TOURNAMENT CONTROLS
            </h1>
            <p className="text-xs text-indigo-200/80">
              Edit all 24 team names, manage Final League format, run simulations, and backup JSON + screenshots.
            </p>
          </div>
          <button
            type="button"
            autoFocus
            onClick={onClose}
            aria-label="Close admin panel"
            className="arcade-btn w-9 h-9 rounded-xl bg-[#262b6b] text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Admin Security & Passcode Section */}
        <section
          aria-labelledby="security-heading"
          className="rounded-2xl border-2 border-[#090c24] bg-[#0b0e2a]/85 p-3.5 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 id="security-heading" className="font-display text-sm text-[#FF2D95] flex items-center gap-1.5">
                <KeyRound className="w-4 h-4" aria-hidden="true" />
                ADMIN ACCESS SECURITY
              </h2>
              <p className="text-[11px] text-indigo-200/80">
                Players can browse and view/zoom uploaded screenshots only. Only the Admin passcode unlocks edits and uploads.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                lockAdmin();
                onClose();
              }}
              className="arcade-btn px-3 py-1.5 rounded-xl bg-[#FF2D95] text-white text-xs font-display inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              Switch to Player View (Lock)
            </button>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setPinMsg(null);
              const res = await changeAdminPasscode(currentPin, newPin);
              if (res.ok) {
                setCurrentPin('');
                setNewPin('');
                setPinMsg({ ok: true, text: 'Admin passcode updated!' });
              } else {
                setPinMsg({ ok: false, text: res.error ?? 'Failed to update passcode.' });
              }
            }}
            className="flex flex-wrap items-end gap-2 pt-2 border-t border-indigo-400/20"
          >
            <div>
              <label htmlFor="cur-pin" className="block text-[11px] font-bold text-indigo-200 mb-1">
                Current Passcode
              </label>
              <input
                id="cur-pin"
                type="password"
                value={currentPin}
                onChange={(e) => setCurrentPin(e.target.value)}
                required
                className="rounded-xl border-2 border-[#090c24] bg-[#141845] px-2.5 py-1.5 text-xs font-bold text-white"
              />
            </div>
            <div>
              <label htmlFor="new-pin" className="block text-[11px] font-bold text-indigo-200 mb-1">
                New Passcode (min 4 chars)
              </label>
              <input
                id="new-pin"
                type="password"
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
                required
                className="rounded-xl border-2 border-[#090c24] bg-[#141845] px-2.5 py-1.5 text-xs font-bold text-white"
              />
            </div>
            <button
              type="submit"
              className="arcade-btn px-3.5 py-1.5 rounded-xl bg-[#7CFC00] text-[#090c24] text-xs font-arcade font-bold cursor-pointer"
            >
              Update Passcode
            </button>
            {pinMsg && (
              <span
                role="status"
                className={`text-xs font-bold ${pinMsg.ok ? 'text-[#7CFC00]' : 'text-rose-400'}`}
              >
                {pinMsg.text}
              </span>
            )}
          </form>
        </section>

        {/* Tournament Controls + Backup */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl border-2 border-[#090c24] bg-[#0b0e2a]/85 p-3.5 space-y-3">
            <h2 className="font-display text-sm text-[#FFD500]">
              FORMAT & QUICK ACTIONS
            </h2>

            <div className="space-y-1.5">
              <span className="block text-xs font-bold text-indigo-200">
                Final League Mode
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setLeagueMode('single')}
                  aria-pressed={leagueMode === 'single'}
                  className={`arcade-btn px-3 py-1.5 rounded-xl text-xs font-arcade font-bold cursor-pointer ${
                    leagueMode === 'single'
                      ? 'bg-[#7CFC00] text-[#090c24]'
                      : 'bg-[#1d235a] text-white'
                  }`}
                >
                  Single Round-Robin (3 Matches)
                </button>
                <button
                  type="button"
                  onClick={() => setLeagueMode('double')}
                  aria-pressed={leagueMode === 'double'}
                  className={`arcade-btn px-3 py-1.5 rounded-xl text-xs font-arcade font-bold cursor-pointer ${
                    leagueMode === 'double'
                      ? 'bg-[#7CFC00] text-[#090c24]'
                      : 'bg-[#1d235a] text-white'
                  }`}
                >
                  Double Round-Robin (6 Matches)
                </button>
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-indigo-100 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={playIntroOnce}
                onChange={(e) => setPlayIntroOnce(e.target.checked)}
                className="w-4 h-4 accent-[#FFD500]"
              />
              Play Intro Sequence once per browser (remember in localStorage)
            </label>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={shuffleSeeding}
                className="arcade-btn px-3 py-2 rounded-xl bg-[#7B2FF7] text-white text-xs font-arcade font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
                Shuffle Seeds & Reset Bracket
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  replayIntro();
                }}
                className="arcade-btn px-3 py-2 rounded-xl bg-[#1E90FF] text-white text-xs font-arcade font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                Replay Intro
              </button>

              {confirmReset ? (
                <button
                  type="button"
                  onClick={() => {
                    void resetTournament();
                    setConfirmReset(false);
                  }}
                  className="arcade-btn px-3 py-2 rounded-xl bg-[#FF3B30] text-white text-xs font-display inline-flex items-center gap-1.5 cursor-pointer"
                >
                  Confirm Full Reset!
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="arcade-btn px-3 py-2 rounded-xl bg-rose-700 text-white text-xs font-arcade font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  Reset All
                </button>
              )}
            </div>
          </div>

          <div className="rounded-2xl border-2 border-[#090c24] bg-[#0b0e2a]/85 p-3.5 space-y-3">
            <h2 className="font-display text-sm text-[#7CFC00]">
              SIMULATION PRESETS & JSON BACKUP
            </h2>
            <p className="text-xs text-indigo-200/80">
              Instantly simulate complete Grand Prix outcomes or Sudden Death tiebreakers, or export/import full JSON backups including IndexedDB screenshots.
            </p>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  loadPresetScenario('full-win');
                  onClose();
                }}
                className="arcade-btn px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#FFD500] to-[#FF9F1A] text-[#090c24] text-xs font-arcade font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
                Simulate Full Win
              </button>

              <button
                type="button"
                onClick={() => {
                  loadPresetScenario('3-way-tie');
                  onClose();
                }}
                className="arcade-btn px-3 py-1.5 rounded-xl bg-[#FF3B30] text-white text-xs font-arcade font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                Simulate 3-Way Tie
              </button>

              <button
                type="button"
                onClick={() => {
                  loadPresetScenario('2-way-tie');
                  onClose();
                }}
                className="arcade-btn px-3 py-1.5 rounded-xl bg-[#FF6B1A] text-white text-xs font-arcade font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                Simulate 2-Way Tie
              </button>
            </div>

            <div className="flex flex-wrap gap-2 pt-2 border-t border-indigo-400/20">
              <button
                type="button"
                onClick={() => void handleExportJson()}
                className="arcade-btn px-3.5 py-2 rounded-xl bg-[#1E90FF] text-white text-xs font-arcade font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Export JSON + Screenshots
              </button>

              <input
                ref={importInputRef}
                type="file"
                accept="application/json,.json"
                className="visually-hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleImportJson(f);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => importInputRef.current?.click()}
                className="arcade-btn px-3.5 py-2 rounded-xl bg-[#2ED573] text-[#090c24] text-xs font-arcade font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                Import JSON Backup
              </button>
            </div>

            {importError && (
              <p role="alert" className="text-xs font-bold text-rose-400">
                {importError}
              </p>
            )}
          </div>
        </section>

        {/* Editable 24-Team Grid */}
        <section aria-labelledby="edit-teams-heading">
          <h2 id="edit-teams-heading" className="font-display text-sm text-[#1E90FF] mb-2.5">
            EDIT 24 TEAM NAMES (SEEDED 1–24)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {sortedTeams.map((team) => (
              <div
                key={team.id}
                className="flex items-center gap-2 rounded-xl border-2 border-[#090c24] bg-[#0b0e2a] px-2.5 py-1.5"
              >
                <span className="text-[11px] font-display text-indigo-300 w-6">
                  #{team.seed}
                </span>
                <KartIcon color={team.color} accent={team.accent} size={24} />
                <span aria-hidden="true">{team.emoji}</span>
                <label htmlFor={`edit-team-${team.id}`} className="visually-hidden">
                  Team name for seed {team.seed}
                </label>
                <input
                  id={`edit-team-${team.id}`}
                  type="text"
                  value={team.name}
                  onChange={(e) => updateTeamName(team.id, e.target.value)}
                  maxLength={24}
                  className="flex-1 min-w-0 bg-transparent border-b border-indigo-400/30 focus:border-[#FFD500] px-1 py-0.5 text-xs font-arcade font-bold text-white outline-none"
                />
              </div>
            ))}
          </div>
        </section>
      </div>
    </dialog>
  );
};

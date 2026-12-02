import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  Crown,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { getAffectedDependentMatches } from '../lib/bracket';
import { compressScreenshot } from '../lib/imageCompression';
import { getScreenshot, saveScreenshot } from '../lib/screenshotStore';
import { useTournamentStore } from '../store/tournamentStore';
import { KartIcon } from './KartIcon';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const MatchResultModal: React.FC = () => {
  const activeMatchId = useTournamentStore((s) => s.activeModalMatchId);
  const adminMode = useTournamentStore((s) => s.adminMode);
  const openMatchModal = useTournamentStore((s) => s.openMatchModal);
  const matches = useTournamentStore((s) => s.matches);
  const teams = useTournamentStore((s) => s.teams);
  const setMatchResult = useTournamentStore((s) => s.setMatchResult);

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const match = useMemo(
    () => matches.find((m) => m.id === activeMatchId) ?? null,
    [matches, activeMatchId],
  );
  const teamMap = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);

  const [winnerId, setWinnerId] = useState<string | null>(null);
  const [runnerUpId, setRunnerUpId] = useState<string | null>(null);
  const [scoreA, setScoreA] = useState('');
  const [scoreB, setScoreB] = useState('');
  const [scoreC, setScoreC] = useState('');
  const [pendingScreenshotId, setPendingScreenshotId] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [compressionNote, setCompressionNote] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [confirmCascadeAction, setConfirmCascadeAction] = useState<
    'save' | 'clear' | null
  >(null);

  // Sync local form state when match opens
  useEffect(() => {
    if (!match) return;
    setWinnerId(match.winner);
    setRunnerUpId(match.runnerUp ?? null);
    setScoreA(match.score?.teamA ?? '');
    setScoreB(match.score?.teamB ?? '');
    setScoreC(match.score?.teamC ?? '');
    setPendingScreenshotId(match.screenshotId);
    setCompressionNote(null);
    setUploadError(null);
    setConfirmCascadeAction(null);
  }, [match?.id]);

  // Manage preview ObjectURL
  useEffect(() => {
    if (!pendingScreenshotId) {
      setPreviewUrl(null);
      return;
    }
    let cancelled = false;
    let url: string | null = null;
    void getScreenshot(pendingScreenshotId).then((rec) => {
      if (cancelled || !rec) return;
      url = URL.createObjectURL(rec.blob);
      setPreviewUrl(url);
    });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [pendingScreenshotId]);

  // Open/close native modal <dialog>
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (match && adminMode) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [match, adminMode]);

  // Light dismiss outside-rect fallback for browsers lacking closedby="any"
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
      if (pressedOutside && isOutside(e)) {
        openMatchModal(null);
      }
      pressedOutside = false;
    };
    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, [openMatchModal]);

  const handleImageFile = async (file: File | Blob) => {
    if (!match) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a valid image file (PNG, JPEG, WebP).');
      return;
    }
    setIsProcessingImage(true);
    setUploadError(null);
    try {
      const compressed = await compressScreenshot(file);
      const id = `shot-${match.id}-${Date.now()}`;
      await saveScreenshot({
        id,
        blob: compressed.blob,
        mimeType: compressed.mimeType,
        width: compressed.width,
        height: compressed.height,
        createdAt: Date.now(),
      });
      setPendingScreenshotId(id);
      setCompressionNote(
        `Saved ${compressed.width}×${compressed.height} (${formatBytes(compressed.originalSize)} → ${formatBytes(compressed.compressedSize)})`,
      );
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Could not process screenshot.',
      );
    } finally {
      setIsProcessingImage(false);
    }
  };

  // Support Ctrl+V image paste while modal is open
  useEffect(() => {
    if (!match) return;
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (blob) {
            e.preventDefault();
            void handleImageFile(blob);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [match]);

  const affectedDependents = useMemo(() => {
    if (!match) return [];
    return getAffectedDependentMatches(matches, match.id);
  }, [matches, match]);

  const teamA = match?.teamA ? teamMap.get(match.teamA) ?? null : null;
  const teamB = match?.teamB ? teamMap.get(match.teamB) ?? null : null;
  const teamC = match?.teamC ? teamMap.get(match.teamC) ?? null : null;
  const isThreeWay = Boolean(teamC || match?.eliminatorStage === '3-way');

  const commitSave = () => {
    if (!match) return;
    const hasScores = scoreA.trim() || scoreB.trim() || scoreC.trim();
    setMatchResult(match.id, {
      winner: winnerId,
      runnerUp: isThreeWay ? runnerUpId : undefined,
      screenshotId: pendingScreenshotId,
      score: hasScores
        ? {
            teamA: scoreA.trim() || undefined,
            teamB: scoreB.trim() || undefined,
            teamC: isThreeWay ? scoreC.trim() || undefined : undefined,
          }
        : null,
    });
    openMatchModal(null);
  };

  const commitClear = () => {
    if (!match) return;
    setMatchResult(match.id, {
      winner: null,
      runnerUp: null,
      screenshotId: null,
      score: null,
    });
    openMatchModal(null);
  };

  const handleSaveClick = (e: React.FormEvent) => {
    e.preventDefault();
    if (!match) return;
    const winnerChanged = match.winner !== null && match.winner !== winnerId;
    if (winnerChanged && affectedDependents.length > 0 && confirmCascadeAction !== 'save') {
      setConfirmCascadeAction('save');
      return;
    }
    commitSave();
  };

  const handleClearClick = () => {
    if (!match) return;
    if (match.winner !== null && affectedDependents.length > 0 && confirmCascadeAction !== 'clear') {
      setConfirmCascadeAction('clear');
      return;
    }
    commitClear();
  };

  const candidates = [
    teamA ? { key: 'A' as const, team: teamA, score: scoreA, setScore: setScoreA } : null,
    teamB ? { key: 'B' as const, team: teamB, score: scoreB, setScore: setScoreB } : null,
    teamC ? { key: 'C' as const, team: teamC, score: scoreC, setScore: setScoreC } : null,
  ].filter((x): x is NonNullable<typeof x> => Boolean(x));

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="match-modal-title"
      onClose={() => openMatchModal(null)}
      className="w-full max-w-2xl"
    >
      {match && (
        <div className="arcade-panel rounded-3xl bg-gradient-to-b from-[#1e1857] to-[#111338] text-white p-4 sm:p-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#FFD500] text-[#090c24] font-display text-[11px] border-2 border-[#090c24] mb-1">
                {match.id}
              </span>
              <h1
                id="match-modal-title"
                className="font-display text-lg sm:text-xl text-white tracking-wide"
              >
                MATCH RESULT · {match.label}
              </h1>
            </div>
            <button
              type="button"
              onClick={() => openMatchModal(null)}
              aria-label="Close match result dialog"
              className="arcade-btn w-9 h-9 rounded-xl bg-[#262b6b] text-white flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <form onSubmit={handleSaveClick} className="space-y-5">
            {/* Step 1: Winning Screenshot Upload / Paste / Drag-Drop */}
            <section aria-labelledby="upload-shot-heading">
              <div className="flex items-center justify-between mb-2">
                <h2
                  id="upload-shot-heading"
                  className="font-arcade font-bold text-sm text-sky-200 flex items-center gap-1.5"
                >
                  <Camera className="w-4 h-4 text-[#7CFC00]" aria-hidden="true" />
                  1. Winning Screenshot (Optional — Paste Ctrl+V, Drag-Drop, or Browse)
                </h2>
                {pendingScreenshotId && (
                  <button
                    type="button"
                    onClick={() => {
                      setPendingScreenshotId(null);
                      setCompressionNote(null);
                    }}
                    className="text-xs font-bold text-rose-300 hover:text-rose-200 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Remove image
                  </button>
                )}
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingFile(true);
                }}
                onDragLeave={() => setIsDraggingFile(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingFile(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) void handleImageFile(file);
                }}
                className={`relative rounded-2xl border-[3px] border-dashed p-3 transition-colors ${
                  isDraggingFile
                    ? 'border-[#7CFC00] bg-[#7CFC00]/15'
                    : 'border-indigo-400/45 bg-[#0b0e2a]/85'
                }`}
              >
                <input
                  ref={fileInputRef}
                  id="match-screenshot-file"
                  type="file"
                  accept="image/*"
                  className="visually-hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleImageFile(file);
                    e.target.value = '';
                  }}
                />

                {previewUrl ? (
                  <div className="flex flex-col sm:flex-row items-center gap-3">
                    <img
                      src={previewUrl}
                      alt={`Uploaded screenshot preview for ${match.label}`}
                      className="w-full sm:w-48 h-28 object-cover rounded-xl border-2 border-[#7CFC00]"
                    />
                    <div className="flex-1 text-xs space-y-1.5">
                      <p className="font-bold text-[#7CFC00]">
                        Screenshot ready! Auto-compressed for fast storage.
                      </p>
                      {compressionNote && (
                        <p className="text-indigo-200/85">{compressionNote}</p>
                      )}
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="arcade-btn px-3 py-1.5 rounded-xl bg-[#1E90FF] text-white font-arcade font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                        Replace Screenshot
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="py-4 text-center space-y-2">
                    <p className="text-xs sm:text-sm font-arcade text-indigo-100">
                      {isProcessingImage
                        ? 'Compressing screenshot...'
                        : 'Drop winning screenshot here, press Ctrl+V to paste, or choose file'}
                    </p>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isProcessingImage}
                      className="arcade-btn px-4 py-2 rounded-xl bg-[#1E90FF] text-white font-arcade font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-4 h-4" aria-hidden="true" />
                      Choose Screenshot
                    </button>
                  </div>
                )}
                {uploadError && (
                  <p role="alert" className="mt-2 text-xs font-bold text-rose-400">
                    {uploadError}
                  </p>
                )}
              </div>
            </section>

            {/* Step 2: Pick Winning Team + Optional Scores */}
            <section aria-labelledby="pick-winner-heading">
              <h2
                id="pick-winner-heading"
                className="font-arcade font-bold text-sm text-sky-200 mb-2"
              >
                2. Pick Winning Team & Optional Score
              </h2>

              <div
                className={`grid gap-2.5 ${
                  candidates.length === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2'
                }`}
              >
                {candidates.map(({ key, team, score, setScore }, idx) => {
                  const isWin = winnerId === team.id;
                  const isSecond = isThreeWay && runnerUpId === team.id;
                  return (
                    <div
                      key={team.id}
                      className={`rounded-2xl border-[3px] p-3 transition-all ${
                        isWin
                          ? 'border-[#FFD500] bg-[#2a2270] shadow-[0_0_20px_rgba(255,213,0,0.35)]'
                          : 'border-[#090c24] bg-[#141845]'
                      }`}
                    >
                      <button
                        type="button"
                        autoFocus={idx === 0}
                        onClick={() => {
                          setWinnerId(team.id);
                          if (runnerUpId === team.id) setRunnerUpId(null);
                          setConfirmCascadeAction(null);
                        }}
                        aria-pressed={isWin}
                        className="w-full text-left flex items-center gap-2 cursor-pointer"
                      >
                        <span
                          className="w-3 h-8 rounded-full border border-[#090c24] shrink-0"
                          style={{ backgroundColor: team.color }}
                          aria-hidden="true"
                        />
                        <KartIcon color={team.color} accent={team.accent} size={30} />
                        <span className="text-base" aria-hidden="true">
                          {team.emoji}
                        </span>
                        <span className="font-arcade font-bold text-sm text-white truncate flex-1">
                          {team.name}
                        </span>
                        {isWin && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFD500] text-[#090c24] font-display text-[10px]">
                            <Crown className="w-3 h-3 fill-current" aria-hidden="true" />
                            WINNER
                          </span>
                        )}
                      </button>

                      {/* Optional 2nd Place selector for 3-way Eliminator */}
                      {isThreeWay && !isWin && (
                        <button
                          type="button"
                          onClick={() => setRunnerUpId(isSecond ? null : team.id)}
                          aria-pressed={isSecond}
                          className={`mt-2 w-full py-1 px-2 rounded-lg border-2 border-[#090c24] text-[11px] font-bold cursor-pointer ${
                            isSecond
                              ? 'bg-slate-200 text-[#090c24]'
                              : 'bg-[#0b0e2a] text-indigo-200 hover:bg-[#1b2058]'
                          }`}
                        >
                          {isSecond ? '🥈 2nd Place Selected' : 'Mark 2nd Place (Optional)'}
                        </button>
                      )}

                      <div className="mt-2.5">
                        <label
                          htmlFor={`score-input-${key}`}
                          className="block text-[11px] font-semibold text-indigo-200/80 mb-1"
                        >
                          Score / Kills (Optional)
                        </label>
                        <input
                          id={`score-input-${key}`}
                          type="text"
                          value={score}
                          onChange={(e) => setScore(e.target.value)}
                          placeholder="e.g. 15"
                          maxLength={12}
                          className="w-full rounded-xl border-2 border-[#090c24] bg-[#0b0e2a] px-2.5 py-1.5 text-sm font-bold text-white placeholder:text-indigo-300/35"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {isThreeWay && (
                <p className="mt-2 text-xs text-amber-200/90">
                  Tip: Select the 1st-place winner only to spawn a 2-way Sudden Death playoff for 2nd/3rd, or also mark 2nd place directly.
                </p>
              )}
            </section>

            {/* Cascade Reset Warning Panel */}
            {confirmCascadeAction && affectedDependents.length > 0 && (
              <div
                role="alert"
                className="rounded-2xl border-[3px] border-[#FF6B1A] bg-[#361522] p-3.5 space-y-2"
              >
                <div className="flex items-center gap-2 font-display text-sm text-[#FFD500]">
                  <AlertTriangle className="w-5 h-5 text-[#FF6B1A] shrink-0" aria-hidden="true" />
                  CASCADE RESET WARNING
                </div>
                <p className="text-xs text-rose-100 leading-relaxed">
                  {confirmCascadeAction === 'clear' ? 'Clearing' : 'Changing'} this winner will automatically reset{' '}
                  <strong>{affectedDependents.length}</strong> dependent downstream{' '}
                  {affectedDependents.length === 1 ? 'match' : 'matches'}:{' '}
                  <span className="text-[#FFD500] font-bold">
                    {affectedDependents.map((d) => d.label).join(', ')}
                  </span>
                  . (You can still Undo afterward!)
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={
                      confirmCascadeAction === 'clear' ? commitClear : commitSave
                    }
                    className="arcade-btn px-3.5 py-1.5 rounded-xl bg-[#FF3B30] text-white font-display text-xs cursor-pointer"
                  >
                    Confirm & Cascade Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmCascadeAction(null)}
                    className="arcade-btn px-3.5 py-1.5 rounded-xl bg-[#262b6b] text-white font-arcade font-bold text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Footer Action Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-indigo-400/20">
              {match.winner ? (
                <button
                  type="button"
                  onClick={handleClearClick}
                  className="arcade-btn px-3.5 py-2 rounded-xl bg-rose-700 text-white font-arcade font-bold text-xs cursor-pointer"
                >
                  Clear Result
                </button>
              ) : (
                <span className="text-xs text-indigo-200/70">
                  Winner auto-advances immediately on Save.
                </span>
              )}

              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => openMatchModal(null)}
                  className="arcade-btn px-4 py-2 rounded-xl bg-[#262b6b] text-white font-arcade font-bold text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!winnerId && !pendingScreenshotId}
                  className="arcade-btn px-5 py-2 rounded-xl bg-gradient-to-r from-[#7CFC00] to-[#2ED573] text-[#090c24] font-display text-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4 stroke-[3]" aria-hidden="true" />
                  Save Match
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </dialog>
  );
};

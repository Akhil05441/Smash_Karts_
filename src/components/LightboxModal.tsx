import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Maximize2,
  Pencil,
  Trash2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { compressScreenshot } from '../lib/imageCompression';
import { saveScreenshot } from '../lib/screenshotStore';
import { useScreenshotUrl } from '../hooks/useScreenshotUrl';
import { useTournamentStore } from '../store/tournamentStore';

export const LightboxModal: React.FC = () => {
  const lightboxMatchId = useTournamentStore((s) => s.lightboxMatchId);
  const adminMode = useTournamentStore((s) => s.adminMode);
  const openLightboxModal = useTournamentStore((s) => s.openLightboxModal);
  const openMatchModal = useTournamentStore((s) => s.openMatchModal);
  const matches = useTournamentStore((s) => s.matches);
  const setMatchResult = useTournamentStore((s) => s.setMatchResult);
  const removeMatchScreenshot = useTournamentStore((s) => s.removeMatchScreenshot);
  const setToast = useTournamentStore((s) => s.setToast);

  const match = useMemo(
    () => matches.find((m) => m.id === lightboxMatchId) ?? null,
    [matches, lightboxMatchId],
  );
  const imageUrl = useScreenshotUrl(match?.screenshotId);

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [confirmDelete, setConfirmDelete] = useState(false);
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(
    null,
  );

  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setConfirmDelete(false);
  }, [lightboxMatchId]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (match) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [match]);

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
        openLightboxModal(null);
      }
      pressedOutside = false;
    };
    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, [openLightboxModal]);

  const handleReplace = async (file: File) => {
    if (!match || !file.type.startsWith('image/')) return;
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
    setMatchResult(match.id, { screenshotId: id });
    setToast(`Replaced screenshot for ${match.label}.`);
  };

  const handleDownload = () => {
    if (!imageUrl || !match) return;
    const a = document.createElement('a');
    a.href = imageUrl;
    a.download = `smash-karts-${match.id.toLowerCase()}.webp`;
    a.click();
  };

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="lightbox-title"
      onClose={() => openLightboxModal(null)}
      className="w-full max-w-5xl"
    >
      {match && (
        <div className="arcade-panel rounded-3xl bg-[#0e1133] text-white p-3 sm:p-5 flex flex-col gap-3 max-h-[90dvh]">
          {/* Header Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 id="lightbox-title" className="font-display text-base sm:text-lg text-[#FFD500]">
                SCREENSHOT EVIDENCE · {match.label}
              </h1>
              {!adminMode && (
                <span className="px-2.5 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/50 text-[11px] font-bold text-sky-200">
                  👁️ View Only
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))}
                aria-label="Zoom out screenshot"
                className="arcade-btn w-9 h-9 rounded-xl bg-[#222866] text-white flex items-center justify-center cursor-pointer"
              >
                <ZoomOut className="w-4 h-4" aria-hidden="true" />
              </button>
              <span className="font-display text-xs text-sky-200 min-w-[46px] text-center tabular-nums">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)))}
                aria-label="Zoom in screenshot"
                className="arcade-btn w-9 h-9 rounded-xl bg-[#222866] text-white flex items-center justify-center cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(1);
                  setPan({ x: 0, y: 0 });
                }}
                aria-label="Reset zoom"
                className="arcade-btn h-9 px-2.5 rounded-xl bg-[#222866] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                Reset
              </button>

              <button
                type="button"
                onClick={handleDownload}
                disabled={!imageUrl}
                className="arcade-btn h-9 px-3 rounded-xl bg-[#7CFC00] text-[#090c24] text-xs font-arcade font-bold flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Download
              </button>

              {adminMode && (
                <>
                  <input
                    ref={replaceInputRef}
                    type="file"
                    accept="image/*"
                    className="visually-hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleReplace(f);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => replaceInputRef.current?.click()}
                    className="arcade-btn h-9 px-3 rounded-xl bg-[#1E90FF] text-white text-xs font-arcade font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    Replace
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const id = match.id;
                      openLightboxModal(null);
                      openMatchModal(id);
                    }}
                    className="arcade-btn h-9 px-3 rounded-xl bg-[#7B2FF7] text-white text-xs font-arcade font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    Edit Result
                  </button>

                  {confirmDelete ? (
                    <button
                      type="button"
                      onClick={() => void removeMatchScreenshot(match.id)}
                      className="arcade-btn h-9 px-3 rounded-xl bg-[#FF3B30] text-white text-xs font-display cursor-pointer"
                    >
                      Confirm Delete
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      aria-label="Delete screenshot"
                      className="arcade-btn h-9 px-2.5 rounded-xl bg-rose-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </>
              )}

              <button
                type="button"
                autoFocus
                onClick={() => openLightboxModal(null)}
                aria-label="Close screenshot lightbox"
                className="arcade-btn w-9 h-9 rounded-xl bg-[#262b6b] text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Interactive Zoomable Viewport */}
          <div
            onWheel={(e) => {
              e.preventDefault();
              setZoom((z) => {
                const next = e.deltaY < 0 ? z + 0.15 : z - 0.15;
                return Math.max(0.5, Math.min(3, +next.toFixed(2)));
              });
            }}
            onPointerDown={(e) => {
              dragRef.current = {
                startX: e.clientX,
                startY: e.clientY,
                origX: pan.x,
                origY: pan.y,
              };
            }}
            onPointerMove={(e) => {
              if (!dragRef.current) return;
              setPan({
                x: dragRef.current.origX + (e.clientX - dragRef.current.startX),
                y: dragRef.current.origY + (e.clientY - dragRef.current.startY),
              });
            }}
            onPointerUp={() => {
              dragRef.current = null;
            }}
            className="relative h-[62dvh] min-h-[320px] rounded-2xl border-[3px] border-[#090c24] bg-[#06081d] overflow-hidden flex items-center justify-center cursor-grab active:cursor-grabbing select-none"
          >
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={`Full winning screenshot for ${match.label}`}
                draggable={false}
                style={{
                  transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                  transition: dragRef.current ? 'none' : 'transform 0.12s ease-out',
                }}
                className="max-w-full max-h-full object-contain pointer-events-none"
              />
            ) : (
              <p className="text-sm text-indigo-200/70">Loading screenshot...</p>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
};

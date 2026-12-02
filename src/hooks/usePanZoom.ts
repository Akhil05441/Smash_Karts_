import { useCallback, useEffect, useRef, useState } from 'react';
import { STAGE_HEIGHT, STAGE_WIDTH } from '../lib/bracketLayout';

export interface PanZoomTransform {
  x: number;
  y: number;
  scale: number;
}

const MIN_SCALE = 0.42;
const MAX_SCALE = 1.9;

function clamp(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val));
}

export function usePanZoom() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [transform, setTransform] = useState<PanZoomTransform>({
    x: 0,
    y: 0,
    scale: 0.72,
  });
  const [isDragging, setIsDragging] = useState(false);

  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragAnchorRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const pinchRef = useRef<{
    dist: number;
    midX: number;
    midY: number;
    origScale: number;
    origX: number;
    origY: number;
  } | null>(null);

  const fitToContainer = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const padX = 28;
    const padY = 24;
    const scaleX = (rect.width - padX) / STAGE_WIDTH;
    const scaleY = (rect.height - padY) / STAGE_HEIGHT;
    const fitScale = clamp(Math.min(scaleX, scaleY), MIN_SCALE, 1.08);
    const x = (rect.width - STAGE_WIDTH * fitScale) / 2;
    const y = Math.max(12, (rect.height - STAGE_HEIGHT * fitScale) / 2);

    setTransform({ x, y, scale: fitScale });
  }, []);

  useEffect(() => {
    fitToContainer();
    const onResize = () => fitToContainer();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [fitToContainer]);

  const zoomAt = useCallback((nextScaleRaw: number, clientX?: number, clientY?: number) => {
    const el = containerRef.current;
    setTransform((prev) => {
      const nextScale = clamp(nextScaleRaw, MIN_SCALE, MAX_SCALE);
      if (!el) return { ...prev, scale: nextScale };

      const rect = el.getBoundingClientRect();
      const px = clientX !== undefined ? clientX - rect.left : rect.width / 2;
      const py = clientY !== undefined ? clientY - rect.top : rect.height / 2;

      const stageX = (px - prev.x) / prev.scale;
      const stageY = (py - prev.y) / prev.scale;

      return {
        scale: nextScale,
        x: px - stageX * nextScale,
        y: py - stageY * nextScale,
      };
    });
  }, []);

  const zoomIn = useCallback(() => {
    setTransform((prev) => {
      const el = containerRef.current;
      const nextScale = clamp(prev.scale * 1.18, MIN_SCALE, MAX_SCALE);
      if (!el) return { ...prev, scale: nextScale };
      const rect = el.getBoundingClientRect();
      const px = rect.width / 2;
      const py = rect.height / 2;
      const stageX = (px - prev.x) / prev.scale;
      const stageY = (py - prev.y) / prev.scale;
      return {
        scale: nextScale,
        x: px - stageX * nextScale,
        y: py - stageY * nextScale,
      };
    });
  }, []);

  const zoomOut = useCallback(() => {
    setTransform((prev) => {
      const el = containerRef.current;
      const nextScale = clamp(prev.scale / 1.18, MIN_SCALE, MAX_SCALE);
      if (!el) return { ...prev, scale: nextScale };
      const rect = el.getBoundingClientRect();
      const px = rect.width / 2;
      const py = rect.height / 2;
      const stageX = (px - prev.x) / prev.scale;
      const stageY = (py - prev.y) / prev.scale;
      return {
        scale: nextScale,
        x: px - stageX * nextScale,
        y: py - stageY * nextScale,
      };
    });
  }, []);

  const focusStagePoint = useCallback((stageX: number, stageY: number, targetScale = 0.95) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const scale = clamp(targetScale, MIN_SCALE, MAX_SCALE);
    setTransform({
      scale,
      x: rect.width / 2 - stageX * scale,
      y: rect.height / 2 - stageY * scale,
    });
  }, []);

  // Native non-passive wheel listener for smooth cursor-centered zoom
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.09 : 1 / 1.09;
      setTransform((prev) => {
        const nextScale = clamp(prev.scale * factor, MIN_SCALE, MAX_SCALE);
        const rect = el.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        const stageX = (px - prev.x) / prev.scale;
        const stageY = (py - prev.y) / prev.scale;
        return {
          scale: nextScale,
          x: px - stageX * nextScale,
          y: py - stageY * nextScale,
        };
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('button, input, textarea, select, a, [data-no-pan="true"]')) {
        return;
      }

      const el = containerRef.current;
      if (!el) return;
      el.setPointerCapture?.(e.pointerId);
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointersRef.current.size === 1) {
        dragAnchorRef.current = {
          startX: e.clientX,
          startY: e.clientY,
          origX: transform.x,
          origY: transform.y,
        };
        pinchRef.current = null;
        setIsDragging(true);
      } else if (pointersRef.current.size === 2) {
        const pts = Array.from(pointersRef.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const midX = (pts[0].x + pts[1].x) / 2;
        const midY = (pts[0].y + pts[1].y) / 2;
        pinchRef.current = {
          dist: Math.max(1, dist),
          midX,
          midY,
          origScale: transform.scale,
          origX: transform.x,
          origY: transform.y,
        };
        dragAnchorRef.current = null;
      }
    },
    [transform.scale, transform.x, transform.y],
  );

  const onPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2 && pinchRef.current) {
      const el = containerRef.current;
      if (!el) return;
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      const rect = el.getBoundingClientRect();
      const { dist: origDist, midX: oMidX, midY: oMidY, origScale, origX, origY } = pinchRef.current;

      const nextScale = clamp(origScale * (dist / origDist), MIN_SCALE, MAX_SCALE);
      const localMidX = oMidX - rect.left;
      const localMidY = oMidY - rect.top;
      const stageX = (localMidX - origX) / origScale;
      const stageY = (localMidY - origY) / origScale;

      setTransform({
        scale: nextScale,
        x: midX - rect.left - stageX * nextScale,
        y: midY - rect.top - stageY * nextScale,
      });
      return;
    }

    if (pointersRef.current.size === 1 && dragAnchorRef.current) {
      const dx = e.clientX - dragAnchorRef.current.startX;
      const dy = e.clientY - dragAnchorRef.current.startY;
      setTransform((prev) => ({
        ...prev,
        x: dragAnchorRef.current!.origX + dx,
        y: dragAnchorRef.current!.origY + dy,
      }));
    }
  }, []);

  const endPointer = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      pinchRef.current = null;
    }
    if (pointersRef.current.size === 0) {
      dragAnchorRef.current = null;
      setIsDragging(false);
    }
  }, []);

  return {
    containerRef,
    transform,
    isDragging,
    fitToContainer,
    zoomIn,
    zoomOut,
    zoomAt,
    focusStagePoint,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: endPointer,
      onPointerCancel: endPointer,
    },
  };
}

import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Compass,
  Lock,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { MouseEvent, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CONVERGENCES, WORLDS } from '../data/worlds';
import { ConvergenceSecret, Hotspot, UnseenProgress, WorldDefinition } from '../types/unseen';
import {
  getPreloadedImageStatus,
  isSaveDataEnabled,
  preloadImage,
} from '../utils/imagePreload';
import { AmbientCanvas } from './AmbientCanvas';
import { PortalSigil, SpecimenGlyph } from './ArtifactGlyphs';
import { ResilientImage } from './ResilientImage';

interface WorldExplorerProps {
  world: WorldDefinition;
  progress: UnseenProgress;
  audioEnabled: boolean;
  onToggleAudio: () => void;
  onDiscover: (hotspot: Hotspot) => { newlyDiscovered: boolean; unlockedConvergenceIds: string[] };
  onSwitchWorld: (world: WorldDefinition) => void;
  onClose: () => void;
}

export function WorldExplorer({
  world,
  progress,
  audioEnabled,
  onToggleAudio,
  onDiscover,
  onSwitchWorld,
  onClose,
}: WorldExplorerProps) {
  const [selectedHotspot, setSelectedHotspot] = useState<Hotspot | null>(null);
  const [isEntering, setIsEntering] = useState(true);
  const [unlockNotice, setUnlockNotice] = useState<{
    secretUnlocked: boolean;
    convergences: ConvergenceSecret[];
  } | null>(null);
  const [activeConnectionStory, setActiveConnectionStory] = useState<ConvergenceSecret | null>(null);
  const [imageState, setImageState] = useState<{
    src: string;
    status: 'loading' | 'ready' | 'error';
  }>(() => ({
    src: world.imagePath,
    status: getPreloadedImageStatus(world.imagePath) === 'ready' ? 'ready' : 'loading',
  }));
  const [stageSize, setStageSize] = useState({
    width: 0,
    height: 0,
    isDesktop: false,
    isLandscapePhone: false,
  });

  const currentImageStatus =
    imageState.src === world.imagePath
      ? imageState.status
      : getPreloadedImageStatus(world.imagePath) === 'ready'
        ? 'ready'
        : 'loading';

  const handleImageLoadStateChange = useCallback(
    (status: 'loading' | 'ready' | 'error') => {
      setImageState((prev) =>
        prev.src === world.imagePath && prev.status === status
          ? prev
          : { src: world.imagePath, status }
      );
    },
    [world.imagePath]
  );

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const backButtonRef = useRef<HTMLButtonElement | null>(null);
  const closeStoryBtnRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const prefersReducedMotion = useReducedMotion();
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const springX = useSpring(pointerX, { stiffness: 60, damping: 20 });
  const springY = useSpring(pointerY, { stiffness: 60, damping: 20 });
  const parallaxX = useTransform(springX, [-0.5, 0.5], [8, -8]);
  const parallaxY = useTransform(springY, [-0.5, 0.5], [6, -6]);

  const discoveredSet = useMemo(() => new Set(progress.discoveredIds), [progress.discoveredIds]);
  const hasOpenPanel = Boolean(selectedHotspot || activeConnectionStory);

  const coreHotspots = useMemo(() => world.hotspots.filter((h) => !h.isSecret), [world.hotspots]);
  const allCoreFound = useMemo(
    () => coreHotspots.every((h) => discoveredSet.has(h.id)),
    [coreHotspots, discoveredSet]
  );

  const worldDiscoveredCount = useMemo(
    () => world.hotspots.filter((h) => discoveredSet.has(h.id)).length,
    [world.hotspots, discoveredSet]
  );

  // Measure interactive stage so hotspots stay aligned with object-cover artwork on all viewports
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      const desktopMatch =
        typeof window !== 'undefined'
          ? window.matchMedia('(min-width: 1024px)').matches
          : rect.width >= 1024;
      const landscapePhoneMatch =
        typeof window !== 'undefined'
          ? !desktopMatch && window.innerWidth > window.innerHeight && window.innerHeight <= 520
          : false;
      setStageSize((prev) =>
        prev.width === rect.width &&
        prev.height === rect.height &&
        prev.isDesktop === desktopMatch &&
        prev.isLandscapePhone === landscapePhoneMatch
          ? prev
          : {
              width: rect.width,
              height: rect.height,
              isDesktop: desktopMatch,
              isLandscapePhone: landscapePhoneMatch,
            }
      );
    };

    updateSize();

    const mq =
      typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)') : null;
    mq?.addEventListener('change', updateSize);

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateSize);
      observer.observe(el);
      return () => {
        observer.disconnect();
        mq?.removeEventListener('change', updateSize);
      };
    }

    window.addEventListener('resize', updateSize);
    return () => {
      window.removeEventListener('resize', updateSize);
      mq?.removeEventListener('change', updateSize);
    };
  }, []);

  const stageGeometry = useMemo(() => {
    const IMAGE_ASPECT = 1376 / 768;
    const { width: containerW, height: containerH, isDesktop, isLandscapePhone } = stageSize;

    if (containerW <= 0 || containerH <= 0) {
      return {
        measured: false,
        isDesktop: false,
        isLandscapePhone: false,
        isPortraitStage: false,
        boxWidth: undefined as number | undefined,
        boxHeight: undefined as number | undefined,
        renderWidth: undefined as number | undefined,
        renderHeight: undefined as number | undefined,
        offsetX: 0,
        offsetY: 0,
        mobilePanelMaxHeight: undefined as number | undefined,
      };
    }

    const containerRatio = containerW / Math.max(containerH, 1);
    const isPortraitStage = containerRatio < 1.5;

    let boxW = containerW;
    let boxH = containerH;
    let mobilePanelMaxHeight: number | undefined;

    if (!isDesktop && !isLandscapePhone) {
      if (hasOpenPanel) {
        const maxArtworkH = Math.max(160, Math.min(Math.round(containerH * 0.5), containerH - 250));
        boxH = Math.min(Math.round(containerW / 1.62), maxArtworkH);
        boxW = Math.min(containerW, Math.round(boxH * 1.62));
        mobilePanelMaxHeight = Math.max(160, containerH - boxH - 28);
      } else if (isPortraitStage) {
        boxH = Math.min(containerH, Math.round(containerW / 1.62));
      }
    }

    const boxRatio = boxW / Math.max(boxH, 1);
    let renderW = boxW;
    let renderH = boxH;
    let offsetX = 0;
    let offsetY = 0;

    if (boxRatio > IMAGE_ASPECT) {
      renderW = boxW;
      renderH = boxW / IMAGE_ASPECT;
      offsetY = (boxH - renderH) / 2;
    } else {
      renderH = boxH;
      renderW = boxH * IMAGE_ASPECT;
      offsetX = (boxW - renderW) / 2;
    }

    return {
      measured: true,
      isDesktop,
      isLandscapePhone,
      isPortraitStage,
      boxWidth: boxW,
      boxHeight: boxH,
      renderWidth: renderW,
      renderHeight: renderH,
      offsetX,
      offsetY,
      mobilePanelMaxHeight,
    };
  }, [stageSize, hasOpenPanel]);

  // On desktop & landscape phone, shift/scale the entire scene smoothly so all markers stay clear of the open panel
  const sceneTransform = useMemo(() => {
    if (
      !hasOpenPanel ||
      !stageGeometry.measured ||
      (!stageGeometry.isDesktop && !stageGeometry.isLandscapePhone) ||
      stageGeometry.renderWidth === undefined ||
      stageGeometry.boxWidth === undefined
    ) {
      return { x: 0, scale: 1 };
    }

    const containerW = stageGeometry.boxWidth;
    const renderW = stageGeometry.renderWidth;
    const offsetX = stageGeometry.offsetX;
    const markerRadius = 22;

    const panelWidth = stageGeometry.isDesktop ? 400 : 300;
    const panelRightMargin = stageGeometry.isDesktop ? 24 : 8;
    const clearance = stageGeometry.isDesktop ? 40 : 14;
    const safeLeftLimit = stageGeometry.isDesktop ? 16 : 8;
    const safeRightLimit = containerW - panelRightMargin - panelWidth - clearance;

    let minLeft = Infinity;
    let maxRight = -Infinity;
    for (const h of world.hotspots) {
      const cx = offsetX + (h.x / 100) * renderW;
      minLeft = Math.min(minLeft, cx - markerRadius);
      maxRight = Math.max(maxRight, cx + markerRadius);
    }

    if (maxRight <= safeRightLimit) {
      return { x: 0, scale: 1 };
    }

    const pureShift = safeRightLimit - maxRight;
    if (minLeft + pureShift >= safeLeftLimit) {
      return { x: pureShift, scale: 1 };
    }

    const availableWidth = Math.max(1, safeRightLimit - safeLeftLimit);
    const markerSpan = Math.max(1, maxRight - minLeft);
    const scale = Math.max(0.55, Math.min(1, availableWidth / markerSpan));
    const scaledMaxRight = containerW / 2 + scale * (maxRight - containerW / 2);
    const shiftX = safeRightLimit - scaledMaxRight;

    return { x: shiftX, scale };
  }, [hasOpenPanel, stageGeometry, world.hotspots]);

  // Move focus into dialog on mount and restore focus on close
  useEffect(() => {
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    backButtonRef.current?.focus();
    return () => {
      previousFocusRef.current?.focus();
    };
  }, []);

  // Brief dimensional transition veil whenever entering or switching worlds
  useEffect(() => {
    setIsEntering(true);
    setSelectedHotspot(null);
    setUnlockNotice(null);
    setActiveConnectionStory(null);
    pointerX.set(0);
    pointerY.set(0);
    const timer = window.setTimeout(() => setIsEntering(false), 520);
    return () => window.clearTimeout(timer);
  }, [world.id, pointerX, pointerY]);

  // Focus Connection Story close button when opened via Read
  useEffect(() => {
    if (activeConnectionStory) {
      closeStoryBtnRef.current?.focus();
    }
  }, [activeConnectionStory]);

  // Escape key closes story/inspector first, then returns to portals & Tab focus trap inside dialog
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activeConnectionStory) {
          setActiveConnectionStory(null);
        } else if (selectedHotspot) {
          setSelectedHotspot(null);
        } else {
          onClose();
        }
        return;
      }

      if (e.key === 'Tab' && dialogRef.current) {
        const focusable = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeConnectionStory, selectedHotspot, onClose]);

  const handlePointerMove = (e: MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;
    pointerX.set(nx);
    pointerY.set(ny);
  };

  const handleInspectHotspot = (hotspot: Hotspot) => {
    if (hotspot.isSecret && !allCoreFound) return;

    const wasCoreComplete = allCoreFound;
    const result = onDiscover(hotspot);
    setActiveConnectionStory(null);
    setSelectedHotspot(hotspot);

    if (result.newlyDiscovered) {
      const nextCoreComplete = coreHotspots.every(
        (h) => h.id === hotspot.id || discoveredSet.has(h.id)
      );
      const secretUnlocked = !wasCoreComplete && nextCoreComplete;
      const unlockedConvs = result.unlockedConvergenceIds
        .map((id) => CONVERGENCES.find((c) => c.id === id))
        .filter((c): c is ConvergenceSecret => Boolean(c));

      if (secretUnlocked || unlockedConvs.length > 0) {
        setUnlockNotice((prev) => ({
          secretUnlocked: secretUnlocked || Boolean(prev?.secretUnlocked),
          convergences: [
            ...(prev?.convergences ?? []).filter(
              (c) => !unlockedConvs.some((u) => u.id === c.id)
            ),
            ...unlockedConvs,
          ],
        }));
      }
    }
  };

  const currentIdx = WORLDS.findIndex((w) => w.id === world.id);
  const prevWorld = WORLDS[(currentIdx - 1 + WORLDS.length) % WORLDS.length];
  const nextWorld = WORLDS[(currentIdx + 1) % WORLDS.length];
  const canSwitchWorlds = WORLDS.length > 1;

  // Ensure active world image starts preloading immediately and preload nextWorld once current image is decoded
  useEffect(() => {
    void preloadImage(world.imagePath, { priority: 'high' });
  }, [world.imagePath]);

  useEffect(() => {
    if (currentImageStatus === 'ready' && !isSaveDataEnabled() && nextWorld.imagePath !== world.imagePath) {
      void preloadImage(nextWorld.imagePath, { priority: 'low' });
    }
  }, [currentImageStatus, nextWorld.imagePath, world.imagePath]);
  const visibleConnectionStory =
    activeConnectionStory && progress.unlockedConvergences.includes(activeConnectionStory.id)
      ? activeConnectionStory
      : null;

  return (
    <motion.div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Exploring ${world.objectName}: ${world.worldTitle}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-[#030912] text-[#E6F4F8]"
    >
      {/* Top Exploration HUD */}
      <div
        className={`relative z-30 flex flex-nowrap items-center justify-between border-b border-[#7DD3FC]/12 bg-[#040B14]/88 backdrop-blur-md ${
          stageSize.isLandscapePhone
            ? 'gap-2 px-3 py-1.5'
            : 'gap-2 px-3 py-2.5 sm:gap-4 sm:px-8 sm:py-3'
        }`}
      >
        <div className="flex min-w-0 items-center gap-2 sm:gap-4">
          <button
            ref={backButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Back to Worlds"
            className={`inline-flex items-center gap-1.5 border border-[#7DD3FC]/18 bg-[#071624] text-xs font-medium tracking-wide text-[#E6F4F8] whitespace-nowrap shrink-0 transition-colors hover:border-[#2EE6D6]/60 hover:text-[#2EE6D6] ${
              stageSize.isLandscapePhone
                ? 'min-h-[34px] px-2.5 py-1'
                : 'min-h-[40px] px-2.5 py-2 sm:gap-2 sm:px-3.5'
            }`}
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              Back<span className="hidden sm:inline"> to Worlds</span>
            </span>
          </button>

          <div className="hidden min-w-0 items-center gap-2.5 md:flex">
            <PortalSigil worldId={world.id} className="h-5 w-5 shrink-0" styleColor={world.accentColor} />
            <div className="flex min-w-0 items-baseline gap-2">
              <span className="truncate font-serif text-lg tracking-wide text-[#E6F4F8]">
                {world.worldTitle}
              </span>
              <span className="hidden lg:inline text-xs text-[#88A9BA] whitespace-nowrap">
                · {world.objectName}
              </span>
            </div>
          </div>
        </div>

        {/* Discovery Counter & Utility Controls */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <div
            className={`flex items-center gap-1.5 border border-[#7DD3FC]/14 bg-[#071522] font-mono text-xs tabular-nums whitespace-nowrap ${
              stageSize.isLandscapePhone ? 'px-2.5 py-1.5' : 'px-2.5 py-2 sm:gap-2 sm:px-3.5'
            }`}
          >
            <Compass className="h-3.5 w-3.5 text-[#2EE6D6]" aria-hidden="true" />
            <span>
              {worldDiscoveredCount} / {world.hotspots.length}
              <span className="hidden sm:inline"> Found</span>
            </span>
          </div>

          <div className="flex items-center border border-[#7DD3FC]/14 bg-[#071522]">
            <button
              type="button"
              disabled={!canSwitchWorlds}
              onMouseEnter={() => void preloadImage(prevWorld.imagePath, { priority: 'high' })}
              onFocus={() => void preloadImage(prevWorld.imagePath, { priority: 'high' })}
              onTouchStart={() => void preloadImage(prevWorld.imagePath, { priority: 'high' })}
              onClick={() => onSwitchWorld(prevWorld)}
              aria-label={`Previous world: ${prevWorld.objectName}`}
              className={`inline-flex items-center justify-center text-[#88A9BA] transition-colors hover:text-[#E6F4F8] disabled:cursor-not-allowed disabled:opacity-40 ${
                stageSize.isLandscapePhone
                  ? 'min-h-[34px] min-w-[34px]'
                  : 'min-h-[40px] min-w-[36px] sm:min-h-[38px] sm:min-w-[38px]'
              }`}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="border-x border-[#7DD3FC]/14 px-2 font-mono text-[11px] tracking-wider text-[#88A9BA] tabular-nums sm:px-3">
              {world.indexLabel} / 05
            </span>
            <button
              type="button"
              disabled={!canSwitchWorlds}
              onMouseEnter={() => void preloadImage(nextWorld.imagePath, { priority: 'high' })}
              onFocus={() => void preloadImage(nextWorld.imagePath, { priority: 'high' })}
              onTouchStart={() => void preloadImage(nextWorld.imagePath, { priority: 'high' })}
              onClick={() => onSwitchWorld(nextWorld)}
              aria-label={`Next world: ${nextWorld.objectName}`}
              className={`inline-flex items-center justify-center text-[#88A9BA] transition-colors hover:text-[#E6F4F8] disabled:cursor-not-allowed disabled:opacity-40 ${
                stageSize.isLandscapePhone
                  ? 'min-h-[34px] min-w-[34px]'
                  : 'min-h-[40px] min-w-[36px] sm:min-h-[38px] sm:min-w-[38px]'
              }`}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleAudio}
            aria-pressed={audioEnabled}
            aria-label={audioEnabled ? 'Mute ambient audio' : 'Enable ambient audio'}
            className={`inline-flex items-center justify-center gap-2 border border-[#7DD3FC]/18 bg-[#071624] text-xs font-medium text-[#E6F4F8] whitespace-nowrap transition-colors hover:border-[#2EE6D6]/60 ${
              stageSize.isLandscapePhone
                ? 'min-h-[34px] min-w-[34px] px-2'
                : 'min-h-[40px] min-w-[40px] px-2.5 py-2 sm:min-w-0 sm:px-3.5'
            }`}
          >
            {audioEnabled ? (
              <Volume2 className="h-3.5 w-3.5 text-[#2EE6D6]" aria-hidden="true" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-[#88A9BA]" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{audioEnabled ? 'Mute' : 'Sound'}</span>
          </button>
        </div>
      </div>

      {/* Combined Dismissible Unlock Notification Strip (Secret Sanctuary & Cross-World Connections) */}
      <AnimatePresence>
        {unlockNotice && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className={`relative z-30 border-b border-[#2EE6D6]/35 bg-[#06131E]/95 backdrop-blur-md ${
              stageSize.isLandscapePhone ? 'px-3 py-1.5' : 'px-4 py-2 sm:px-8'
            }`}
          >
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                {unlockNotice.secretUnlocked && (
                  <p className="font-medium tracking-wide text-[#5EEAD4]">
                    You found all four landmarks. A hidden place has just opened.
                  </p>
                )}
                {unlockNotice.convergences.map((conv) => (
                  <div key={conv.id} className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 font-medium tracking-wide text-[#C4B5FD]">
                      <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>New Connection Found: {conv.title}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveConnectionStory(conv)}
                      className="inline-flex min-h-[30px] items-center border border-[#C4B5FD]/50 bg-[#C4B5FD]/14 px-2.5 py-0.5 text-[11px] font-medium tracking-wide text-[#E6F4F8] transition-colors hover:border-[#C4B5FD] hover:bg-[#C4B5FD]/25"
                    >
                      Read
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setUnlockNotice(null)}
                aria-label="Dismiss notification"
                className="inline-flex min-h-[32px] min-w-[32px] shrink-0 items-center justify-center border border-[#7DD3FC]/15 text-[#88A9BA] transition-colors hover:border-[#2EE6D6]/50 hover:text-[#E6F4F8]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive Miniature Stage */}
      <div
        ref={stageRef}
        onMouseMove={handlePointerMove}
        className={`relative flex flex-1 flex-col items-center overflow-hidden bg-[#030810] ${
          hasOpenPanel && !stageGeometry.isDesktop && !stageGeometry.isLandscapePhone
            ? 'justify-start pt-2'
            : 'justify-center'
        }`}
      >
        {/* Unified Animated Scene (artwork, particles, framing, and markers move/scale together) */}
        <motion.div
          animate={{
            x: sceneTransform.x,
            scale: sceneTransform.scale,
          }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: 0.45, ease: [0.16, 1, 0.3, 1] }
          }
          style={{ transformOrigin: 'center center' }}
          className={`relative flex items-center justify-center ${
            stageGeometry.isDesktop || stageGeometry.isLandscapePhone || !stageGeometry.measured
              ? 'h-full w-full'
              : ''
          }`}
        >
          {/* Responsive Stage keeping artwork and hotspot coordinates aligned */}
          <div
            style={
              stageGeometry.measured
                ? { width: stageGeometry.boxWidth, height: stageGeometry.boxHeight }
                : undefined
            }
            className={`relative overflow-hidden ${stageGeometry.measured ? '' : 'h-full w-full'}`}
          >
            <motion.div
              style={
                prefersReducedMotion || !stageGeometry.isDesktop || hasOpenPanel
                  ? undefined
                  : { x: parallaxX, y: parallaxY, scale: 1.03 }
              }
              className="relative h-full w-full"
            >
              <div
                style={
                  stageGeometry.measured
                    ? {
                        left: stageGeometry.offsetX,
                        top: stageGeometry.offsetY,
                        width: stageGeometry.renderWidth,
                        height: stageGeometry.renderHeight,
                      }
                    : undefined
                }
                className={stageGeometry.measured ? 'absolute' : 'relative h-full w-full'}
              >
                <ResilientImage
                  src={world.imagePath}
                  alt={`${world.worldTitle} inside ${world.objectName}`}
                  worldId={world.id}
                  fallbackTitle={world.worldTitle}
                  priority
                  fadeInOnReady
                  onLoadStateChange={handleImageLoadStateChange}
                  width={1376}
                  height={768}
                  sizes="100vw"
                  className="h-full w-full object-cover"
                />
                {currentImageStatus === 'loading' && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-[#040B14] transition-opacity duration-300"
                  >
                    <div
                      style={{
                        background: `radial-gradient(circle at center, ${world.accentColor}1c 0%, rgba(4,11,20,0.92) 62%, #030810 100%)`,
                      }}
                      className="absolute inset-0 animate-pulse"
                    />
                    <PortalSigil
                      worldId={world.id}
                      className="relative h-8 w-8 opacity-65"
                      styleColor={world.accentColor}
                    />
                  </div>
                )}
              </div>
            </motion.div>

            {/* Subtle atmospheric vignette for contrast */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_35%,rgba(3,8,16,0.78)_100%)]"
            />
            {!stageGeometry.isDesktop && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#030810]/65 via-transparent to-[#030810]/65"
              />
            )}

            {/* World-specific Canvas Particles inside the unified scene */}
            <AmbientCanvas mode={world.particleType} density={44} />

            {/* Subtle SVG architectural framing overlay */}
            <svg
              aria-hidden="true"
              viewBox="0 0 1200 700"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
            >
              <circle
                cx="600"
                cy="350"
                r="290"
                fill="none"
                stroke={world.accentColor}
                strokeWidth="0.7"
                strokeDasharray="3 9"
              />
              <line
                x1="40"
                y1="350"
                x2="130"
                y2="350"
                stroke={world.accentColor}
                strokeWidth="0.6"
              />
              <line
                x1="1070"
                y1="350"
                x2="1160"
                y2="350"
                stroke={world.accentColor}
                strokeWidth="0.6"
              />
            </svg>

            {/* Interactive Hotspots Layer aligned 1:1 with rendered artwork */}
            <motion.div
              style={
                prefersReducedMotion || !stageGeometry.isDesktop || hasOpenPanel
                  ? undefined
                  : { x: parallaxX, y: parallaxY, scale: 1.03 }
              }
              className="pointer-events-none absolute inset-0 z-10"
            >
              <div
                style={
                  stageGeometry.measured
                    ? {
                        left: stageGeometry.offsetX,
                        top: stageGeometry.offsetY,
                        width: stageGeometry.renderWidth,
                        height: stageGeometry.renderHeight,
                      }
                    : undefined
                }
                className={
                  stageGeometry.measured
                    ? 'pointer-events-auto absolute'
                    : 'pointer-events-auto absolute inset-0'
                }
              >
            {world.hotspots.map((hotspot, index) => {
              const isDiscovered = discoveredSet.has(hotspot.id);
              const isLockedSecret = Boolean(hotspot.isSecret && !allCoreFound);
              const isSelected = selectedHotspot?.id === hotspot.id;
              const coreIndex = coreHotspots.findIndex((c) => c.id === hotspot.id);

              if (isLockedSecret) {
                return (
                  <div
                    key={hotspot.id}
                    style={{ left: `${hotspot.x}%`, top: `${hotspot.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2"
                  >
                    <div
                      role="img"
                      aria-label="Locked secret: find the first 4 landmarks here to reveal this hidden secret"
                      title="Find the first 4 landmarks here to reveal this hidden secret"
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-dashed border-white/25 bg-[#040B14]/65 text-[#88A9BA]/75 backdrop-blur-sm"
                    >
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    </div>
                  </div>
                );
              }

              const markerAriaLabel = isDiscovered
                ? `${hotspot.title} (${hotspot.category}) — Found`
                : hotspot.isSecret
                  ? `Hidden secret, ${hotspot.category}, not yet found`
                  : `Landmark ${coreIndex + 1} of ${coreHotspots.length}, ${hotspot.category}, not yet found`;

              return (
                <button
                  key={hotspot.id}
                  type="button"
                  onClick={() => handleInspectHotspot(hotspot)}
                  aria-pressed={isSelected}
                  aria-label={markerAriaLabel}
                  style={{ left: `${hotspot.x}%`, top: `${hotspot.y}%` }}
                  className="group absolute -translate-x-1/2 -translate-y-1/2 focus-visible:outline-none"
                >
                  <span className="relative flex h-11 w-11 items-center justify-center">
                    {/* Expanding subtle bioluminescent aura when the secret eye unlocks */}
                    {hotspot.isSecret && (
                      <motion.span
                        aria-hidden="true"
                        initial={{ scale: 0.75, opacity: 0.7 }}
                        animate={{ scale: 1.65, opacity: 0 }}
                        transition={{ duration: 1.15, ease: [0.16, 1, 0.3, 1] }}
                        className="pointer-events-none absolute inset-0 rounded-full border border-[#2EE6D6]/75"
                      />
                    )}
                    {/* Expanding architectural reticle ring */}
                    <span
                      className={`absolute inset-0 rounded-full border transition-transform duration-300 group-hover:scale-125 ${
                        hotspot.isSecret
                          ? 'border-[#2EE6D6]/80 bg-[#040B14]/75 shadow-[0_0_22px_rgba(46,230,214,0.34)]'
                          : isSelected
                            ? 'scale-125 border-[#7DD3FC] bg-[#7DD3FC]/20 shadow-[0_0_18px_rgba(125,211,252,0.28)]'
                            : isDiscovered
                              ? 'border-[#5EEAD4]/65 bg-[#040B14]/60'
                              : 'border-[#E6F4F8]/75 bg-[#040B14]/65'
                      }`}
                    />
                    <span
                      className={`relative flex items-center justify-center rounded-full font-mono text-[10px] font-medium transition-colors ${
                        hotspot.isSecret
                          ? 'h-7 w-7 border border-[#C4B5FD]/65 bg-[#061522] text-[#2EE6D6] shadow-[0_0_14px_rgba(46,230,214,0.28)]'
                          : isDiscovered
                            ? 'h-6 w-6 bg-[#2EE6D6]/20 text-[#5EEAD4]'
                            : 'h-6 w-6 bg-[#E6F4F8]/15 text-[#E6F4F8]'
                      }`}
                    >
                      {hotspot.isSecret ? (
                        <motion.svg
                          viewBox="0 0 24 24"
                          fill="none"
                          aria-hidden="true"
                          className="h-4 w-4 overflow-visible"
                          initial={{ opacity: 0.4 }}
                          animate={{ opacity: 1 }}
                          transition={{ duration: 0.45 }}
                        >
                          <motion.path
                            d="M12 2.5V4.2M12 19.8V21.5"
                            stroke="#C4B5FD"
                            strokeWidth="1.15"
                            strokeLinecap="round"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 0.85 }}
                            transition={{ duration: 0.5, delay: 0.3 }}
                          />
                          <motion.g
                            style={{ transformOrigin: '12px 12px' }}
                            initial={{ scaleY: 0.06, opacity: 0.35 }}
                            animate={{ scaleY: 1, opacity: 1 }}
                            transition={{ duration: 0.72, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
                          >
                            <path
                              d="M2.5 12C5.2 7.5 8.6 5.5 12 5.5C15.4 5.5 18.8 7.5 21.5 12C18.8 16.5 15.4 18.5 12 18.5C8.6 18.5 5.2 16.5 2.5 12Z"
                              stroke="#2EE6D6"
                              strokeWidth="1.35"
                              strokeLinejoin="round"
                              fill="rgba(46, 230, 214, 0.1)"
                            />
                            <circle
                              cx="12"
                              cy="12"
                              r="3.1"
                              stroke="#7DD3FC"
                              strokeWidth="1.1"
                            />
                            <circle cx="12" cy="12" r="1.35" fill="#5EEAD4" />
                          </motion.g>
                        </motion.svg>
                      ) : (
                        index + 1
                      )}
                    </span>
                  </span>

                  {/* Hover / Focus Floating Label */}
                  <span
                    className={`pointer-events-none absolute top-full mt-2 hidden border border-[#7DD3FC]/20 bg-[#040B14]/92 px-3 py-1.5 text-left backdrop-blur-md group-hover:block group-focus-visible:block ${
                      isDiscovered ? 'whitespace-nowrap' : 'w-max max-w-[220px] whitespace-normal'
                    } ${
                      hotspot.x < 22
                        ? 'left-0'
                        : hotspot.x > 78
                          ? 'right-0'
                          : 'left-1/2 -translate-x-1/2'
                    }`}
                  >
                    <span className="block font-serif text-sm leading-snug text-[#E6F4F8]">
                      {isDiscovered ? hotspot.title : hotspot.shortClue}
                    </span>
                    <span className="mt-0.5 block font-mono text-[10px] tracking-wider text-[#88A9BA]">
                      {hotspot.category} · {isDiscovered ? 'Found' : 'Look Closer'}
                    </span>
                  </span>
                </button>
              );
            })}
              </div>
            </motion.div>
          </div>
        </motion.div>

        {/* Cross-World Connection Story Panel OR Landmark Detail Inspector Panel */}
        <AnimatePresence>
          {visibleConnectionStory ? (
            <motion.aside
              key={`conv-${visibleConnectionStory.id}`}
              initial={
                stageGeometry.isDesktop || stageGeometry.isLandscapePhone
                  ? { opacity: 0, x: 24 }
                  : { opacity: 0, y: 16 }
              }
              animate={{ opacity: 1, x: 0, y: 0 }}
              exit={
                stageGeometry.isDesktop || stageGeometry.isLandscapePhone
                  ? { opacity: 0, x: 24 }
                  : { opacity: 0, y: 16 }
              }
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { duration: 0.28, ease: [0.16, 1, 0.3, 1] }
              }
              aria-label={`Connection story: ${visibleConnectionStory.title}`}
              style={
                stageGeometry.isLandscapePhone
                  ? { maxHeight: Math.max(160, stageSize.height - 16) }
                  : !stageGeometry.isDesktop && stageGeometry.mobilePanelMaxHeight
                    ? { maxHeight: stageGeometry.mobilePanelMaxHeight }
                    : undefined
              }
              className={`absolute z-30 overflow-y-auto border border-[#C4B5FD]/45 bg-[#06131E]/95 shadow-[0_0_45px_rgba(4,11,20,0.75)] backdrop-blur-xl ${
                stageGeometry.isLandscapePhone
                  ? 'bottom-2 left-auto right-2 top-2 w-[300px] p-4'
                  : 'bottom-3 left-3 right-3 p-5 sm:bottom-4 sm:left-6 sm:right-6 sm:p-6 lg:bottom-6 lg:left-auto lg:right-6 lg:top-6 lg:w-[400px] lg:max-h-none lg:p-8'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#C4B5FD]/35 bg-[#081A28] text-[#C4B5FD]">
                    <Sparkles className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="font-mono text-[11px] tracking-wider uppercase text-[#C4B5FD]">
                      {visibleConnectionStory.subtitle}
                    </p>
                    <h3 className="mt-1 font-serif text-xl font-normal text-[#E6F4F8] sm:text-2xl">
                      {visibleConnectionStory.title}
                    </h3>
                  </div>
                </div>
                <button
                  ref={closeStoryBtnRef}
                  type="button"
                  onClick={() => setActiveConnectionStory(null)}
                  aria-label="Close connection story"
                  className="inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center border border-[#7DD3FC]/15 text-[#88A9BA] transition-colors hover:border-[#C4B5FD]/50 hover:text-[#E6F4F8]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="my-4 h-px bg-[#7DD3FC]/14" />

              <p className="text-sm leading-relaxed text-[#C6DCE6]">{visibleConnectionStory.story}</p>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#7DD3FC]/12 pt-4">
                {selectedHotspot && (
                  <button
                    type="button"
                    onClick={() => setActiveConnectionStory(null)}
                    className="inline-flex min-h-[38px] items-center border border-[#7DD3FC]/20 bg-[#071522] px-3 py-1.5 text-xs font-medium text-[#E6F4F8] transition-colors hover:border-[#2EE6D6]/60 hover:text-[#2EE6D6]"
                  >
                    Back to {selectedHotspot.title}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActiveConnectionStory(null)}
                  className="ml-auto inline-flex min-h-[38px] items-center border border-[#C4B5FD]/40 bg-[#C4B5FD]/12 px-3 py-1.5 text-xs font-medium text-[#E6F4F8] transition-colors hover:bg-[#C4B5FD]/24"
                >
                  Dismiss
                </button>
              </div>
            </motion.aside>
          ) : (
            selectedHotspot && (
              <motion.aside
                key={`spot-${selectedHotspot.id}`}
                initial={
                  stageGeometry.isDesktop || stageGeometry.isLandscapePhone
                    ? { opacity: 0, x: 24 }
                    : { opacity: 0, y: 16 }
                }
                animate={{ opacity: 1, x: 0, y: 0 }}
                exit={
                  stageGeometry.isDesktop || stageGeometry.isLandscapePhone
                    ? { opacity: 0, x: 24 }
                    : { opacity: 0, y: 16 }
                }
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { duration: 0.28, ease: [0.16, 1, 0.3, 1] }
                }
                aria-label={selectedHotspot.title}
                style={
                  stageGeometry.isLandscapePhone
                    ? { maxHeight: Math.max(160, stageSize.height - 16) }
                    : !stageGeometry.isDesktop && stageGeometry.mobilePanelMaxHeight
                      ? { maxHeight: stageGeometry.mobilePanelMaxHeight }
                      : undefined
                }
                className={`absolute z-30 overflow-y-auto border border-[#7DD3FC]/20 bg-[#06131E]/94 shadow-[0_0_45px_rgba(4,11,20,0.75)] backdrop-blur-xl ${
                  stageGeometry.isLandscapePhone
                    ? 'bottom-2 left-auto right-2 top-2 w-[300px] p-4'
                    : 'bottom-3 left-3 right-3 p-5 sm:bottom-4 sm:left-6 sm:right-6 sm:p-6 lg:bottom-6 lg:left-auto lg:right-6 lg:top-6 lg:w-[400px] lg:max-h-none lg:p-8'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <SpecimenGlyph
                      glyph={selectedHotspot.glyph}
                      className={`${
                        stageGeometry.isLandscapePhone ? 'h-9 w-9' : 'h-12 w-12'
                      } shrink-0 text-[#2EE6D6]`}
                    />
                    <div>
                      <p className="font-mono text-[11px] tracking-wider uppercase text-[#7DD3FC]">
                        {selectedHotspot.category} · {world.worldTitle}
                      </p>
                      <h3
                        className={`mt-1 font-serif font-normal text-[#E6F4F8] ${
                          stageGeometry.isLandscapePhone ? 'text-xl' : 'text-2xl'
                        }`}
                      >
                        {selectedHotspot.title}
                      </h3>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedHotspot(null)}
                    aria-label="Close discovery panel"
                    className="inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center border border-[#7DD3FC]/15 text-[#88A9BA] transition-colors hover:border-[#2EE6D6]/50 hover:text-[#E6F4F8]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <p className="mt-4 font-serif text-base italic leading-relaxed text-[#E6F4F8]/92">
                  {selectedHotspot.shortClue}
                </p>

                <div className="my-4 h-px bg-[#7DD3FC]/14" />

                <p className="text-sm leading-relaxed text-[#C6DCE6]">{selectedHotspot.story}</p>

                <div className="mt-5 border border-[#7DD3FC]/14 bg-[#081A28] p-3.5 sm:p-4">
                  <p className="font-mono text-[11px] tracking-wider uppercase text-[#88A9BA]">
                    What You Noticed
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#E6F4F8]/88">
                    {selectedHotspot.fieldNote}
                  </p>
                </div>
              </motion.aside>
            )
          )}
        </AnimatePresence>

        {/* Dimensional Entrance Transition Veil */}
        <AnimatePresence>
          {isEntering && (
            <motion.div
              initial={{ opacity: 1 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45 }}
              className="pointer-events-none absolute inset-0 z-40 flex flex-col items-center justify-center bg-[#030912] px-6 text-center"
            >
              <PortalSigil worldId={world.id} className="h-10 w-10" styleColor={world.accentColor} />
              <p className="mt-4 font-mono text-xs tracking-[0.25em] uppercase text-[#88A9BA]">
                Stepping Inside {world.objectName}
              </p>
              <h2 className="mt-2 font-serif text-3xl font-normal text-[#E6F4F8] sm:text-4xl">
                {world.worldTitle}
              </h2>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Landmark Tray (Accessibility & Mobile Discovery Strip) */}
      <div
        className={`relative z-30 border-t border-[#7DD3FC]/12 bg-[#040B14]/95 ${
          stageSize.isLandscapePhone ? 'px-3 py-1.5' : 'px-4 py-3 sm:px-8'
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 overflow-x-auto">
          <div className="flex items-center gap-2">
            {world.hotspots.map((hotspot, idx) => {
              const isDiscovered = discoveredSet.has(hotspot.id);
              const isLockedSecret = Boolean(hotspot.isSecret && !allCoreFound);
              const isActive = selectedHotspot?.id === hotspot.id;
              const coreIndex = coreHotspots.findIndex((c) => c.id === hotspot.id);

              const trayAriaLabel = isLockedSecret
                ? 'Hidden secret, locked until 4 landmarks are found'
                : isDiscovered
                  ? `${hotspot.title} (${hotspot.category}) — Found`
                  : hotspot.isSecret
                    ? `Hidden secret, ${hotspot.category}, not yet found`
                    : `Landmark ${coreIndex + 1} of ${coreHotspots.length}, ${hotspot.category}, not yet found`;

              return (
                <button
                  key={hotspot.id}
                  type="button"
                  disabled={isLockedSecret}
                  onClick={() => handleInspectHotspot(hotspot)}
                  aria-label={trayAriaLabel}
                  className={`inline-flex items-center gap-2 border px-3.5 text-xs whitespace-nowrap transition-colors ${
                    stageSize.isLandscapePhone ? 'min-h-[34px] py-1' : 'min-h-[40px] py-1.5'
                  } ${
                    isLockedSecret
                      ? 'cursor-not-allowed border-white/5 bg-transparent text-[#88A9BA]/45'
                      : isActive
                        ? 'border-[#7DD3FC] bg-[#7DD3FC]/16 text-[#E6F4F8]'
                        : isDiscovered
                          ? 'border-[#2EE6D6]/40 bg-[#081A28] text-[#E6F4F8] hover:border-[#2EE6D6]/75'
                          : 'border-[#7DD3FC]/12 bg-[#071522] text-[#88A9BA] hover:border-[#7DD3FC]/35 hover:text-[#E6F4F8]'
                  }`}
                >
                  <span className="font-mono text-[11px] tabular-nums">
                    {isLockedSecret
                      ? 'Locked'
                      : hotspot.isSecret
                        ? 'Secret'
                        : `0${idx + 1}`}
                  </span>
                  {isLockedSecret ? (
                    <span className="hidden md:inline">Hidden Secret</span>
                  ) : isDiscovered ? (
                    <span>{hotspot.title}</span>
                  ) : null}
                </button>
              );
            })}
          </div>

          <span className="hidden shrink-0 text-xs text-[#88A9BA] lg:inline">
            {allCoreFound
              ? 'A hidden secret has opened inside this object'
              : 'Click the markers in the scene to look closer'}
          </span>
        </div>
      </div>
    </motion.div>
  );
}

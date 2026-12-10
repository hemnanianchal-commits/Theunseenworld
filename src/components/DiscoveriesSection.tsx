import { ArrowUpRight, Lock, Sparkles, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ALL_HOTSPOTS, CONVERGENCES, WORLDS } from '../data/worlds';
import { DiscoveryCategory, Hotspot, UnseenProgress, WorldDefinition } from '../types/unseen';
import { preloadImage } from '../utils/imagePreload';
import { SpecimenGlyph } from './ArtifactGlyphs';

interface DiscoveriesSectionProps {
  progress: UnseenProgress;
  onSelectWorld: (world: WorldDefinition) => void;
}

type FilterOption = 'All' | DiscoveryCategory | 'Convergences';

const FILTERS: FilterOption[] = [
  'All',
  'Creature',
  'Location',
  'Artifact',
  'Secret',
  'Convergences',
];

const FILTER_LABELS: Record<FilterOption, string> = {
  All: 'Everything',
  Creature: 'Creatures',
  Location: 'Places',
  Artifact: 'Objects',
  Secret: 'Hidden Secrets',
  Convergences: 'Connections',
};

export function DiscoveriesSection({ progress, onSelectWorld }: DiscoveriesSectionProps) {
  const [activeFilter, setActiveFilter] = useState<FilterOption>('All');
  const [inspectedHotspot, setInspectedHotspot] = useState<Hotspot | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!inspectedHotspot) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setInspectedHotspot(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [inspectedHotspot]);

  const discoveredSet = useMemo(() => new Set(progress.discoveredIds), [progress.discoveredIds]);
  const convergenceSet = useMemo(
    () => new Set(progress.unlockedConvergences),
    [progress.unlockedConvergences]
  );

  const worldMap = useMemo(() => new Map(WORLDS.map((w) => [w.id, w])), []);

  const filteredHotspots = useMemo(() => {
    if (activeFilter === 'Convergences') return [];
    const list =
      activeFilter === 'All'
        ? ALL_HOTSPOTS
        : ALL_HOTSPOTS.filter((h) => h.category === activeFilter);
    // Show discovered entries first, then undiscovered
    return [...list].sort((a, b) => {
      const aFound = discoveredSet.has(a.id) ? 0 : 1;
      const bFound = discoveredSet.has(b.id) ? 0 : 1;
      return aFound - bFound;
    });
  }, [activeFilter, discoveredSet]);

  const totalCount = ALL_HOTSPOTS.length;
  const foundCount = progress.discoveredIds.length;
  const completionPct = Math.round((foundCount / totalCount) * 100);

  return (
    <section
      id="discoveries"
      className="relative border-t border-[#7DD3FC]/12 bg-[#06121D] px-6 py-12 lg:px-10 lg:py-16"
    >
      <div className="mx-auto max-w-7xl">
        {/* Header & Completion Meter */}
        <div className="flex flex-col justify-between gap-6 border-b border-[#7DD3FC]/12 pb-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="font-mono text-xs tracking-[0.2em] uppercase text-[#2EE6D6]">
              02. What You Have Found
            </p>
            <h2 className="mt-1.5 font-serif text-[clamp(1.75rem,3.2vw,2.75rem)] leading-tight font-normal text-[#E6F4F8]">
              Every interactive discovery opens a hidden story.
            </h2>
          </div>

          <div className="w-full max-w-sm">
            <div className="flex items-baseline justify-between font-mono text-xs tabular-nums text-[#88A9BA]">
              <span>
                {foundCount} / {totalCount} Discoveries
              </span>
              <span className="text-[#2EE6D6]">{completionPct}%</span>
            </div>
            <div className="mt-2 h-1 w-full overflow-hidden bg-[#7DD3FC]/12">
              <div
                className="h-full bg-gradient-to-r from-[#2EE6D6] via-[#7DD3FC] to-[#C4B5FD] transition-all duration-500"
                style={{ width: `${completionPct}%` }}
              />
            </div>
            <p className="mt-2 font-mono text-[11px] tabular-nums text-[#88A9BA]">
              {progress.unlockedConvergences.length} / {CONVERGENCES.length} Hidden Connections Found
            </p>
          </div>
        </div>

        {/* Interactive Filter Controls */}
        <div
          role="group"
          aria-label="Filter discoveries"
          className="mt-6 flex flex-wrap items-center gap-2 border-b border-[#7DD3FC]/12 pb-5"
        >
          {FILTERS.map((filter) => {
            const active = activeFilter === filter;
            return (
              <button
                key={filter}
                type="button"
                aria-pressed={active}
                onClick={() => setActiveFilter(filter)}
                className={`min-h-[38px] border px-3.5 py-1.5 text-xs font-medium tracking-wide whitespace-nowrap transition-colors ${
                  active
                    ? 'border-[#2EE6D6]/80 bg-[#2EE6D6]/14 text-[#E6F4F8] shadow-[0_0_16px_rgba(46,230,214,0.12)]'
                    : 'border-[#7DD3FC]/12 bg-[#071725] text-[#88A9BA] hover:border-[#7DD3FC]/35 hover:text-[#E6F4F8]'
                }`}
              >
                {FILTER_LABELS[filter]}
              </button>
            );
          })}
        </div>

        {/* Special Cross-World Convergences */}
        {(activeFilter === 'All' || activeFilter === 'Convergences') && (
          <div className="mt-8">
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-4">
              <h3 className="font-serif text-2xl font-normal text-[#E6F4F8]">
                Unexpected Connections
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {CONVERGENCES.map((conv) => {
                const unlocked = convergenceSet.has(conv.id);
                const reqItems = conv.requiredDiscoveryIds.map((id) =>
                  ALL_HOTSPOTS.find((h) => h.id === id)
                );

                return (
                  <div
                    key={conv.id}
                    className={`border p-5 transition-colors ${
                      unlocked
                        ? 'border-[#C4B5FD]/45 bg-[#0A1E2E] shadow-[0_0_28px_rgba(196,181,253,0.08)]'
                        : 'border-[#7DD3FC]/12 bg-[#071522]/80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 font-mono text-[11px] tracking-wider uppercase">
                      <span className={unlocked ? 'text-[#C4B5FD]' : 'text-[#88A9BA]'}>
                        {conv.subtitle}
                      </span>
                      {unlocked ? (
                        <Sparkles className="h-3.5 w-3.5 text-[#C4B5FD]" aria-hidden="true" />
                      ) : (
                        <Lock className="h-3.5 w-3.5 text-[#88A9BA]/60" aria-hidden="true" />
                      )}
                    </div>

                    <h4 className="mt-2.5 font-serif text-xl font-normal text-[#E6F4F8]">
                      {unlocked ? conv.title : 'Hidden Connection'}
                    </h4>

                    <p className="mt-2 text-sm leading-relaxed text-[#96B6C7]">
                      {unlocked ? conv.story : conv.fieldNote}
                    </p>

                    <div className="mt-4 border-t border-[#7DD3FC]/12 pt-3 text-xs text-[#88A9BA]">
                      {reqItems.map((req, i) => {
                        if (!req) return null;
                        const found = discoveredSet.has(req.id);
                        return (
                          <div key={req.id} className={i > 0 ? 'mt-1' : ''}>
                            <span className={found ? 'text-[#5EEAD4]' : 'text-[#88A9BA]'}>
                              {found ? 'Found' : 'Still hidden'} · {req.title}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* World Discoveries Grid */}
        {activeFilter !== 'Convergences' && (
          <div className="mt-6 grid grid-cols-2 gap-2.5 md:grid-cols-3 lg:gap-3 xl:grid-cols-5">
            {filteredHotspots.map((hotspot) => {
              const isFound = discoveredSet.has(hotspot.id);
              const world = worldMap.get(hotspot.worldId);
              if (!world) return null;

              return (
                <button
                  key={hotspot.id}
                  type="button"
                  onMouseEnter={() => {
                    if (!isFound) void preloadImage(world.imagePath, { priority: 'high' });
                  }}
                  onFocus={() => {
                    if (!isFound) void preloadImage(world.imagePath, { priority: 'high' });
                  }}
                  onTouchStart={() => {
                    if (!isFound) void preloadImage(world.imagePath, { priority: 'high' });
                  }}
                  onClick={() => {
                    if (isFound) {
                      setInspectedHotspot(hotspot);
                    } else {
                      onSelectWorld(world);
                    }
                  }}
                  className={`group flex flex-col justify-between border p-3.5 text-left transition-colors sm:p-4 ${
                    isFound
                      ? 'border-[#7DD3FC]/20 bg-[#081A28] hover:border-[#2EE6D6]/55'
                      : 'border-[#7DD3FC]/10 bg-[#05101A] hover:border-[#7DD3FC]/30'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-mono text-[10px] tracking-wider text-[#88A9BA] sm:text-[11px]">
                        <span className={isFound ? 'text-[#5EEAD4]' : 'text-[#88A9BA]'}>
                          {isFound ? hotspot.category : 'Hidden'}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span>{world.objectName.replace('THE ', '')}</span>
                      </div>
                      {isFound ? (
                        <SpecimenGlyph
                          glyph={hotspot.glyph}
                          className="h-7 w-7 shrink-0 text-[#7DD3FC] transition-transform duration-300 group-hover:scale-105 group-hover:text-[#2EE6D6]"
                        />
                      ) : (
                        <Lock className="h-3.5 w-3.5 shrink-0 text-[#88A9BA]/55" aria-hidden="true" />
                      )}
                    </div>

                    <h3 className="mt-2.5 font-serif text-base font-normal text-[#E6F4F8] sm:text-lg">
                      {isFound ? hotspot.title : world.worldTitle}
                    </h3>

                    {isFound ? (
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#88A9BA]">
                        {hotspot.shortClue}
                      </p>
                    ) : (
                      <p className="mt-1 text-xs text-[#88A9BA]/85">
                        {hotspot.isSecret
                          ? 'Unlocks after 4 landmarks'
                          : 'Inside this world'}
                      </p>
                    )}
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-[#7DD3FC]/12 pt-2.5 text-[11px] sm:text-xs">
                    <span className="text-[#88A9BA]">
                      {isFound ? 'Read story' : `Open ${world.objectName.replace('THE ', '')}`}
                    </span>
                    <ArrowUpRight
                      className="h-3.5 w-3.5 shrink-0 text-[#2EE6D6] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Discovery Detail Modal */}
      <AnimatePresence>
        {inspectedHotspot && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#02070D]/80 p-4 backdrop-blur-sm"
            onClick={() => setInspectedHotspot(null)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={inspectedHotspot.title}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg border border-[#7DD3FC]/20 bg-[#071624] p-6 shadow-[0_0_50px_rgba(46,230,214,0.12)] sm:p-8"
            >
              {(() => {
                const originWorld = worldMap.get(inspectedHotspot.worldId);
                return (
                  <>
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <SpecimenGlyph
                          glyph={inspectedHotspot.glyph}
                          className="h-12 w-12 shrink-0 text-[#2EE6D6]"
                        />
                        <div>
                          <p className="font-mono text-[11px] tracking-wider uppercase text-[#7DD3FC]">
                            {inspectedHotspot.category} · {originWorld?.worldTitle}
                          </p>
                          <h3 className="mt-1 font-serif text-2xl font-normal text-[#E6F4F8]">
                            {inspectedHotspot.title}
                          </h3>
                        </div>
                      </div>
                      <button
                        ref={closeBtnRef}
                        type="button"
                        onClick={() => setInspectedHotspot(null)}
                        aria-label="Close entry"
                        className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center border border-[#7DD3FC]/15 text-[#88A9BA] transition-colors hover:border-[#2EE6D6]/50 hover:text-[#E6F4F8]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <p className="mt-5 font-serif text-base italic text-[#E6F4F8]/92">
                      {inspectedHotspot.shortClue}
                    </p>
                    <div className="my-5 h-px bg-[#7DD3FC]/14" />
                    <p className="text-sm leading-relaxed text-[#C6DCE6]">
                      {inspectedHotspot.story}
                    </p>

                    <div className="mt-5 border border-[#7DD3FC]/14 bg-[#040E17] p-4">
                      <p className="font-mono text-[11px] tracking-wider uppercase text-[#88A9BA]">
                        What You Noticed
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#E6F4F8]/88">
                        {inspectedHotspot.fieldNote}
                      </p>
                    </div>

                    {originWorld && (
                      <div className="mt-6 flex justify-end">
                        <button
                          type="button"
                          onMouseEnter={() =>
                            void preloadImage(originWorld.imagePath, { priority: 'high' })
                          }
                          onFocus={() =>
                            void preloadImage(originWorld.imagePath, { priority: 'high' })
                          }
                          onTouchStart={() =>
                            void preloadImage(originWorld.imagePath, { priority: 'high' })
                          }
                          onClick={() => {
                            setInspectedHotspot(null);
                            onSelectWorld(originWorld);
                          }}
                          className="inline-flex min-h-[44px] items-center gap-2 border border-[#2EE6D6]/55 bg-[#2EE6D6]/12 px-5 py-2.5 text-xs font-medium tracking-wider uppercase text-[#E6F4F8] transition-colors hover:bg-[#2EE6D6]/24"
                        >
                          <span>Return to {originWorld.objectName}</span>
                          <ArrowUpRight className="h-4 w-4 text-[#2EE6D6]" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </>
                );
              })()}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

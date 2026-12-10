import { ArrowUpRight, BookOpen, RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ALL_HOTSPOTS, CONVERGENCES, WORLDS } from '../data/worlds';
import { UnseenProgress, WorldDefinition } from '../types/unseen';
import { preloadImage } from '../utils/imagePreload';
import { PortalSigil } from './ArtifactGlyphs';

interface JournalSectionProps {
  progress: UnseenProgress;
  onSelectWorld: (world: WorldDefinition) => void;
  onResetProgress: () => void;
}

export function JournalSection({
  progress,
  onSelectWorld,
  onResetProgress,
}: JournalSectionProps) {
  const [confirmingReset, setConfirmingReset] = useState(false);

  const discoveredSet = useMemo(() => new Set(progress.discoveredIds), [progress.discoveredIds]);
  const worldMap = useMemo(() => new Map(WORLDS.map((w) => [w.id, w])), []);

  const collectedEntries = useMemo(() => {
    const items = ALL_HOTSPOTS.filter((h) => discoveredSet.has(h.id));
    return items.sort((a, b) => {
      const timeA = progress.discoveryTimestamps[a.id] || '';
      const timeB = progress.discoveryTimestamps[b.id] || '';
      return timeB.localeCompare(timeA);
    });
  }, [discoveredSet, progress.discoveryTimestamps]);

  const handleConfirmReset = () => {
    onResetProgress();
    setConfirmingReset(false);
  };

  return (
    <section
      id="journal"
      className="relative border-t border-[#7DD3FC]/12 bg-[#040B14] px-6 py-12 lg:px-10 lg:py-16"
    >
      <div className="mx-auto max-w-7xl">
        {/* Header & Reset Action */}
        <div className="flex flex-col justify-between gap-6 border-b border-[#7DD3FC]/12 pb-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="font-mono text-xs tracking-[0.2em] uppercase text-[#2EE6D6]">
              03. Your Journal
            </p>
            <h2 className="mt-1.5 font-serif text-[clamp(1.75rem,3.2vw,2.75rem)] leading-tight font-normal text-[#E6F4F8]">
              Your journal of hidden miniature worlds.
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {!confirmingReset ? (
              <button
                type="button"
                onClick={() => setConfirmingReset(true)}
                disabled={
                  progress.discoveredIds.length === 0 && progress.visitedWorlds.length === 0
                }
                className="inline-flex min-h-[42px] items-center gap-2 border border-[#7DD3FC]/18 bg-[#071522] px-4 py-2 text-xs font-medium tracking-wide text-[#88A9BA] transition-colors hover:border-[#2EE6D6]/50 hover:text-[#E6F4F8] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset Progress</span>
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2 border border-[#2EE6D6]/50 bg-[#081A28] px-4 py-2">
                <span className="mr-2 text-xs text-[#E6F4F8]">Start fresh and clear your journal?</span>
                <button
                  type="button"
                  onClick={handleConfirmReset}
                  className="min-h-[36px] border border-[#2EE6D6] bg-[#2EE6D6] px-3 py-1 text-xs font-medium text-[#040B14] transition-opacity hover:opacity-90"
                >
                  Yes, Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingReset(false)}
                  className="min-h-[36px] border border-[#7DD3FC]/18 px-3 py-1 text-xs text-[#88A9BA] hover:text-[#E6F4F8]"
                >
                  Keep Journal
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Summary Metrics Strip */}
        <div className="grid grid-cols-1 border-b border-[#7DD3FC]/12 sm:grid-cols-3">
          <div className="border-b border-[#7DD3FC]/12 py-5 sm:border-b-0 sm:border-r sm:pr-6">
            <p className="font-mono text-[11px] tracking-wider uppercase text-[#88A9BA]">
              Worlds You Have Visited
            </p>
            <p className="mt-1.5 font-serif text-3xl font-normal tabular-nums text-[#E6F4F8]">
              {progress.visitedWorlds.length}{' '}
              <span className="text-lg text-[#88A9BA]">/ {WORLDS.length}</span>
            </p>
          </div>
          <div className="border-b border-[#7DD3FC]/12 py-5 sm:border-b-0 sm:border-r sm:px-6">
            <p className="font-mono text-[11px] tracking-wider uppercase text-[#88A9BA]">
              Secrets You Have Uncovered
            </p>
            <p className="mt-1.5 font-serif text-3xl font-normal tabular-nums text-[#E6F4F8]">
              {progress.discoveredIds.length}{' '}
              <span className="text-lg text-[#88A9BA]">/ {ALL_HOTSPOTS.length}</span>
            </p>
          </div>
          <div className="py-5 sm:pl-6">
            <p className="font-mono text-[11px] tracking-wider uppercase text-[#88A9BA]">
              Connections Found
            </p>
            <p className="mt-1.5 font-serif text-3xl font-normal tabular-nums text-[#E6F4F8]">
              {progress.unlockedConvergences.length}{' '}
              <span className="text-lg text-[#88A9BA]">/ {CONVERGENCES.length}</span>
            </p>
          </div>
        </div>

        {/* Two-Column Archival Journal Layout */}
        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Left: Portal Archive Status */}
          <div className="lg:col-span-5">
            <h3 className="font-serif text-2xl font-normal text-[#E6F4F8]">Worlds Archive</h3>

            <div className="mt-4 divide-y divide-[#7DD3FC]/12 border-y border-[#7DD3FC]/12">
              {WORLDS.map((world) => {
                const foundInWorld = world.hotspots.filter((h) => discoveredSet.has(h.id)).length;
                const totalInWorld = world.hotspots.length;
                const visited = progress.visitedWorlds.includes(world.id);
                const statusLabel =
                  foundInWorld === totalInWorld
                    ? 'Finished'
                    : foundInWorld > 0 || visited
                      ? 'Exploring'
                      : 'Unopened';

                return (
                  <div
                    key={world.id}
                    className="flex items-center justify-between gap-4 py-3.5"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <PortalSigil
                        worldId={world.id}
                        className="h-6 w-6 shrink-0"
                        styleColor={world.accentColor}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 font-mono text-[11px] text-[#88A9BA] tabular-nums">
                          <span>{world.indexLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              statusLabel === 'Finished'
                                ? 'text-[#5EEAD4]'
                                : statusLabel === 'Exploring'
                                  ? 'text-[#7DD3FC]'
                                  : 'text-[#88A9BA]'
                            }
                          >
                            {statusLabel}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {foundInWorld}/{totalInWorld}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate font-serif text-lg text-[#E6F4F8]">
                          {world.objectName} — {world.worldTitle}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onMouseEnter={() => void preloadImage(world.imagePath, { priority: 'high' })}
                      onFocus={() => void preloadImage(world.imagePath, { priority: 'high' })}
                      onTouchStart={() => void preloadImage(world.imagePath, { priority: 'high' })}
                      onClick={() => onSelectWorld(world)}
                      className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 border border-[#7DD3FC]/18 bg-[#071522] px-3 py-1.5 text-xs text-[#E6F4F8] whitespace-nowrap transition-colors hover:border-[#2EE6D6]/60 hover:text-[#2EE6D6]"
                    >
                      <span>{visited ? 'Return' : 'Enter'}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Collected Field Notes */}
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-serif text-2xl font-normal text-[#E6F4F8]">
                Your Discoveries So Far
              </h3>
              {collectedEntries.length === ALL_HOTSPOTS.length && (
                <span className="font-mono text-xs text-[#5EEAD4]">All 25 secrets found</span>
              )}
            </div>

            {collectedEntries.length === 0 ? (
              <div className="mt-4 flex flex-col items-start justify-center border border-[#7DD3FC]/14 bg-[#071522] p-7">
                <BookOpen className="h-5 w-5 text-[#2EE6D6]/80" aria-hidden="true" />
                <p className="mt-3 font-serif text-xl text-[#E6F4F8]">
                  Your journey is only beginning.
                </p>
                <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[#88A9BA]">
                  Open any object above and click the glowing markers inside to save your discoveries here.
                </p>
                <button
                  type="button"
                  onMouseEnter={() => void preloadImage(WORLDS[0].imagePath, { priority: 'high' })}
                  onFocus={() => void preloadImage(WORLDS[0].imagePath, { priority: 'high' })}
                  onTouchStart={() => void preloadImage(WORLDS[0].imagePath, { priority: 'high' })}
                  onClick={() => onSelectWorld(WORLDS[0])}
                  className="mt-5 inline-flex min-h-[42px] items-center gap-2 border border-[#2EE6D6]/55 bg-[#2EE6D6]/12 px-5 py-2 text-xs font-medium tracking-wider uppercase text-[#E6F4F8] transition-colors hover:bg-[#2EE6D6]/24"
                >
                  <span>Start with the Raindrop</span>
                  <ArrowUpRight className="h-4 w-4 text-[#2EE6D6]" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="mt-4 max-h-[420px] space-y-3 overflow-y-auto pr-1">
                {collectedEntries.length === ALL_HOTSPOTS.length && (
                  <div className="border border-[#C4B5FD]/45 bg-[#0A1E2E] p-5">
                    <p className="font-serif text-xl text-[#E6F4F8]">
                      Every world is now open to you.
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#96B6C7]">
                      You uncovered all 25 hidden places across all five objects.
                    </p>
                  </div>
                )}

                {collectedEntries.map((entry) => {
                  const origin = worldMap.get(entry.worldId);
                  const recordedAt = progress.discoveryTimestamps[entry.id];
                  const parsedDate = recordedAt ? new Date(recordedAt) : null;
                  const formattedDate =
                    parsedDate && !Number.isNaN(parsedDate.getTime())
                      ? parsedDate.toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                        })
                      : 'Saved';

                  return (
                    <article
                      key={entry.id}
                      className="border border-[#7DD3FC]/14 bg-[#071522] p-5 transition-colors hover:border-[#2EE6D6]/35"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] tracking-wider text-[#88A9BA]">
                        <span>
                          {origin?.objectName} · {entry.category}
                        </span>
                        <span>{formattedDate}</span>
                      </div>

                      <div className="mt-1.5 flex items-baseline justify-between gap-4">
                        <h4 className="font-serif text-xl font-normal text-[#E6F4F8]">
                          {entry.title}
                        </h4>
                        {origin && (
                          <button
                            type="button"
                            onMouseEnter={() =>
                              void preloadImage(origin.imagePath, { priority: 'high' })
                            }
                            onFocus={() =>
                              void preloadImage(origin.imagePath, { priority: 'high' })
                            }
                            onTouchStart={() =>
                              void preloadImage(origin.imagePath, { priority: 'high' })
                            }
                            onClick={() => onSelectWorld(origin)}
                            className="text-xs text-[#2EE6D6] hover:underline whitespace-nowrap"
                          >
                            Return to World
                          </button>
                        )}
                      </div>

                      <p className="mt-1.5 text-sm leading-relaxed text-[#96B6C7]">
                        {entry.fieldNote}
                      </p>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

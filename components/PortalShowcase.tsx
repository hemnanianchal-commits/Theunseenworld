import { ArrowUpRight } from 'lucide-react';
import { motion } from 'motion/react';
import { WORLDS } from '../data/worlds';
import { UnseenProgress, WorldDefinition } from '../types/unseen';
import { preloadImage } from '../utils/imagePreload';
import { PortalSigil } from './ArtifactGlyphs';
import { ResilientImage } from './ResilientImage';

interface PortalShowcaseProps {
  progress: UnseenProgress;
  onSelectWorld: (world: WorldDefinition) => void;
}

export function PortalShowcase({ progress, onSelectWorld }: PortalShowcaseProps) {
  const discoveredSet = new Set(progress.discoveredIds);

  const renderPortalCard = (world: WorldDefinition, layoutClass: string) => {
    const foundCount = world.hotspots.filter((h) => discoveredSet.has(h.id)).length;
    const totalCount = world.hotspots.length;
    const visited = progress.visitedWorlds.includes(world.id);

    return (
      <motion.article
        key={world.id}
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className={`group relative border border-[#7DD3FC]/14 bg-[#071522] transition-all duration-300 hover:border-[#2EE6D6]/50 hover:shadow-[0_12px_40px_-14px_rgba(46,230,214,0.18)] ${layoutClass}`}
      >
        <button
          type="button"
          onClick={() => onSelectWorld(world)}
          onMouseEnter={() => void preloadImage(world.imagePath, { priority: 'high' })}
          onFocus={() => void preloadImage(world.imagePath, { priority: 'high' })}
          onTouchStart={() => void preloadImage(world.imagePath, { priority: 'high' })}
          className="flex h-full w-full flex-col text-left focus-visible:outline-none"
        >
          {/* Artwork Surface */}
          <div className="relative aspect-[16/9] overflow-hidden bg-[#040B14]">
            <ResilientImage
              src={world.imagePath}
              alt={`${world.objectName} miniature world — ${world.worldTitle}, ${world.subtitle}`}
              worldId={world.id}
              fallbackTitle={world.worldTitle}
              width={1376}
              height={768}
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#071522] via-[#071522]/25 to-transparent opacity-85 transition-opacity duration-300 group-hover:opacity-65"
            />
            {/* Subtle per-world bioluminescent atmospheric tint */}
            <div
              aria-hidden="true"
              style={{
                background: `radial-gradient(circle at 86% 16%, ${world.accentColor}22 0%, transparent 58%)`,
              }}
              className="pointer-events-none absolute inset-0 opacity-70 transition-opacity duration-300 group-hover:opacity-100"
            />
            <div
              aria-hidden="true"
              style={{ color: world.accentColor }}
              className="pointer-events-none absolute right-4 top-4 flex h-10 w-10 items-center justify-center border border-[#7DD3FC]/20 bg-[#040B14]/75 backdrop-blur-sm transition-colors duration-300 group-hover:border-[#2EE6D6]/60"
            >
              <PortalSigil worldId={world.id} className="h-5 w-5" />
            </div>
          </div>

          {/* Compact Editorial Content Surface */}
          <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs tracking-wider text-[#88A9BA] tabular-nums">
                <span style={{ color: world.accentColor }}>{world.indexLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{world.realmTag}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {foundCount} / {totalCount} Found
                </span>
              </div>

              <h3 className="mt-3 font-serif text-2xl font-normal tracking-wide text-[#E6F4F8] transition-colors group-hover:text-[#F0FAFF]">
                {world.objectName}
              </h3>

              <p
                style={{ color: world.accentColor }}
                className="mt-1 font-serif text-base italic opacity-95"
              >
                {world.subtitle}
              </p>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-[#7DD3FC]/12 pt-4">
              <span className="text-xs tracking-wide text-[#88A9BA]">
                {foundCount === totalCount
                  ? 'All 5 secrets found'
                  : visited
                    ? 'Still exploring'
                    : 'Unopened'}
              </span>

              <span className="inline-flex items-center gap-2 text-xs font-medium tracking-widest uppercase text-[#E6F4F8] transition-colors group-hover:text-[#2EE6D6]">
                <span>{world.enterPrompt}</span>
                <ArrowUpRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </span>
            </div>
          </div>
        </button>
      </motion.article>
    );
  };

  return (
    <section
      id="portals"
      className="relative border-t border-[#7DD3FC]/12 bg-[#040B14] px-6 py-12 lg:px-10 lg:py-16"
    >
      <div className="mx-auto max-w-7xl">
        {/* Section Header */}
        <div className="flex flex-col justify-between gap-3 border-b border-[#7DD3FC]/12 pb-5 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-xs tracking-[0.2em] uppercase text-[#2EE6D6]">
              01. Five Hidden Worlds
            </p>
            <h2 className="mt-1.5 font-serif text-[clamp(1.75rem,3.2vw,2.75rem)] leading-tight font-normal text-[#E6F4F8]">
              Explore five miniature worlds
            </h2>
          </div>
          <p className="text-sm text-[#88A9BA]">
            Pick an ordinary object to begin an interactive story.
          </p>
        </div>

        {/* Compact 2 + 3 Curated Worlds Grid */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {renderPortalCard(WORLDS[0], 'lg:col-span-3')}
          {renderPortalCard(WORLDS[1], 'lg:col-span-3')}
          {renderPortalCard(WORLDS[2], 'lg:col-span-2')}
          {renderPortalCard(WORLDS[3], 'lg:col-span-2')}
          {renderPortalCard(WORLDS[4], 'sm:col-span-2 lg:col-span-2')}
        </div>
      </div>
    </section>
  );
}

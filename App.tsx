/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AnimatePresence, MotionConfig } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { DiscoveriesSection } from './components/DiscoveriesSection';
import { HeroSection } from './components/HeroSection';
import { JournalSection } from './components/JournalSection';
import { Navbar } from './components/Navbar';
import { PortalShowcase } from './components/PortalShowcase';
import { WorldExplorer } from './components/WorldExplorer';
import { Hotspot, UnseenProgress, WorldDefinition } from './types/unseen';
import { ambientAudio } from './utils/ambientAudio';
import { preloadImage } from './utils/imagePreload';
import {
  clearProgress,
  computeUnlockedConvergences,
  DEFAULT_PROGRESS,
  loadProgress,
  saveProgress,
} from './utils/storage';

export default function App() {
  const [progress, setProgress] = useState<UnseenProgress>(DEFAULT_PROGRESS);
  const progressRef = useRef<UnseenProgress>(progress);
  progressRef.current = progress;

  const [activeWorld, setActiveWorld] = useState<WorldDefinition | null>(null);
  const [audioEnabled, setAudioEnabled] = useState(false);

  // Hydrate saved localStorage progress after initial mount to match static prerendered HTML cleanly
  useEffect(() => {
    const saved = loadProgress();
    if (
      saved.discoveredIds.length > 0 ||
      saved.visitedWorlds.length > 0 ||
      saved.unlockedConvergences.length > 0
    ) {
      progressRef.current = saved;
      setProgress(saved);
    }
  }, []);

  // Sync ambient audio harmonic profile with active world or main gallery
  useEffect(() => {
    ambientAudio.setScene(activeWorld ? activeWorld.id : 'ambient');
  }, [activeWorld]);

  // Lock background scroll while immersed inside a miniature universe
  useEffect(() => {
    if (activeWorld) {
      const previous = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = previous;
      };
    }
    return undefined;
  }, [activeWorld]);

  useEffect(() => {
    return () => {
      ambientAudio.dispose();
    };
  }, []);

  const handleToggleAudio = useCallback(() => {
    const next = ambientAudio.toggle();
    setAudioEnabled(next);
  }, []);

  const handleEnableAudio = useCallback(() => {
    if (!audioEnabled) {
      ambientAudio.start(activeWorld ? activeWorld.id : 'ambient');
      setAudioEnabled(true);
    }
  }, [audioEnabled, activeWorld]);

  const scrollToPortals = useCallback(() => {
    const el = document.getElementById('portals');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleSelectWorld = useCallback((world: WorldDefinition) => {
    void preloadImage(world.imagePath, { priority: 'high' });
    setActiveWorld(world);
    setProgress((prev) => {
      if (prev.visitedWorlds.includes(world.id)) return prev;
      const updated: UnseenProgress = {
        ...prev,
        visitedWorlds: [...prev.visitedWorlds, world.id],
      };
      progressRef.current = updated;
      saveProgress(updated);
      return updated;
    });
  }, []);

  const handleDiscover = useCallback(
    (hotspot: Hotspot): { newlyDiscovered: boolean; unlockedConvergenceIds: string[] } => {
      const current = progressRef.current;
      if (current.discoveredIds.includes(hotspot.id)) {
        return { newlyDiscovered: false, unlockedConvergenceIds: [] };
      }

      const nextDiscoveredIds = [...current.discoveredIds, hotspot.id];
      const nextConvergences = computeUnlockedConvergences(nextDiscoveredIds);
      const newlyUnlockedConvergences = nextConvergences.filter(
        (id) => !current.unlockedConvergences.includes(id)
      );

      const updated: UnseenProgress = {
        ...current,
        discoveredIds: nextDiscoveredIds,
        unlockedConvergences: nextConvergences,
        discoveryTimestamps: {
          ...current.discoveryTimestamps,
          [hotspot.id]: new Date().toISOString(),
        },
      };

      progressRef.current = updated;
      setProgress(updated);
      saveProgress(updated);
      ambientAudio.playDiscoveryChime(Boolean(hotspot.isSecret));

      return { newlyDiscovered: true, unlockedConvergenceIds: newlyUnlockedConvergences };
    },
    []
  );

  const handleResetProgress = useCallback(() => {
    clearProgress();
    progressRef.current = DEFAULT_PROGRESS;
    setProgress(DEFAULT_PROGRESS);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen bg-[#040B14] text-[#E6F4F8]">
        {/* Subtle atmospheric film grain */}
        <div aria-hidden="true" className="film-grain pointer-events-none fixed inset-0 z-[60]" />

        <Navbar audioEnabled={audioEnabled} onToggleAudio={handleToggleAudio} />

        <main>
          <HeroSection
            onBeginExploring={scrollToPortals}
            isExploring={Boolean(activeWorld)}
            audioEnabled={audioEnabled}
            onEnableAudio={handleEnableAudio}
          />
          <PortalShowcase progress={progress} onSelectWorld={handleSelectWorld} />
          <DiscoveriesSection progress={progress} onSelectWorld={handleSelectWorld} />
          <JournalSection
            progress={progress}
            onSelectWorld={handleSelectWorld}
            onResetProgress={handleResetProgress}
          />
        </main>

        <footer className="border-t border-[#7DD3FC]/12 bg-[#030810] px-6 py-6 lg:px-10">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 text-xs text-[#88A9BA] sm:flex-row sm:items-center">
            <span className="font-serif text-sm tracking-[0.14em] text-[#E6F4F8]">
              THE UNSEEN WORLD
            </span>

            <div className="flex flex-wrap items-center gap-6">
              <a href="#portals" className="transition-colors hover:text-[#2EE6D6]">
                Hidden Worlds
              </a>
              <a href="#discoveries" className="transition-colors hover:text-[#2EE6D6]">
                Discoveries
              </a>
              <a href="#journal" className="transition-colors hover:text-[#2EE6D6]">
                Journal
              </a>
            </div>

            <span>Your discoveries stay saved in this browser</span>
          </div>
        </footer>

        <AnimatePresence>
          {activeWorld && (
            <WorldExplorer
              world={activeWorld}
              progress={progress}
              audioEnabled={audioEnabled}
              onToggleAudio={handleToggleAudio}
              onDiscover={handleDiscover}
              onSwitchWorld={handleSelectWorld}
              onClose={() => setActiveWorld(null)}
            />
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

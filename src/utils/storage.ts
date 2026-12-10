import { ALL_HOTSPOTS, CONVERGENCES } from '../data/worlds';
import { UnseenProgress, WorldId } from '../types/unseen';

const STORAGE_KEY = 'the_unseen_world_progress_v1';

export const DEFAULT_PROGRESS: UnseenProgress = {
  discoveredIds: [],
  visitedWorlds: [],
  unlockedConvergences: [],
  discoveryTimestamps: {},
};

const VALID_WORLDS = new Set<WorldId>(['raindrop', 'leaf', 'stone', 'flower', 'key']);
const VALID_HOTSPOT_IDS = new Set<string>(ALL_HOTSPOTS.map((h) => h.id));

export function loadProgress(): UnseenProgress {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return DEFAULT_PROGRESS;
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<UnseenProgress>;

    const discoveredIds = Array.isArray(parsed.discoveredIds)
      ? Array.from(
          new Set(
            parsed.discoveredIds.filter(
              (id): id is string => typeof id === 'string' && VALID_HOTSPOT_IDS.has(id)
            )
          )
        )
      : [];

    const visitedWorlds = Array.isArray(parsed.visitedWorlds)
      ? Array.from(
          new Set(
            parsed.visitedWorlds.filter(
              (w): w is WorldId => typeof w === 'string' && VALID_WORLDS.has(w as WorldId)
            )
          )
        )
      : [];

    // Always derive convergences from valid discoveredIds so saved state stays consistent
    const unlockedConvergences = computeUnlockedConvergences(discoveredIds);

    const discoveryTimestamps: Record<string, string> = {};
    if (parsed.discoveryTimestamps && typeof parsed.discoveryTimestamps === 'object') {
      for (const id of discoveredIds) {
        const ts = (parsed.discoveryTimestamps as Record<string, unknown>)[id];
        if (typeof ts === 'string' && !Number.isNaN(Date.parse(ts))) {
          discoveryTimestamps[id] = ts;
        }
      }
    }

    return {
      discoveredIds,
      visitedWorlds,
      unlockedConvergences,
      discoveryTimestamps,
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveProgress(progress: UnseenProgress): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Gracefully ignore unavailable or quota-limited storage
  }
}

export function clearProgress(): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Gracefully ignore unavailable storage
  }
}

export function computeUnlockedConvergences(discoveredIds: string[]): string[] {
  const set = new Set(discoveredIds);
  return CONVERGENCES.filter((c) => c.requiredDiscoveryIds.every((req) => set.has(req))).map(
    (c) => c.id
  );
}

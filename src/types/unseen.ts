export type DiscoveryCategory = 'Creature' | 'Location' | 'Artifact' | 'Secret';

export type WorldId = 'raindrop' | 'leaf' | 'stone' | 'flower' | 'key';

export interface Hotspot {
  id: string;
  worldId: WorldId;
  title: string;
  category: DiscoveryCategory;
  x: number; // percentage 0-100
  y: number; // percentage 0-100
  isSecret?: boolean;
  shortClue: string;
  story: string;
  fieldNote: string;
  glyph: 'jelly' | 'spire' | 'crystal' | 'kelp' | 'sanctuary' | 'lantern' | 'bridge' | 'sap' | 'sprite' | 'canopy' | 'quartz' | 'arch' | 'obelisk' | 'lake' | 'vault' | 'petal' | 'moth' | 'island' | 'pollen' | 'crescent' | 'astrolabe' | 'stair' | 'library' | 'candle' | 'keyhole';
}

export interface WorldDefinition {
  id: WorldId;
  indexLabel: string;
  objectName: string;
  worldTitle: string;
  subtitle: string;
  realmTag: string;
  description: string;
  enterPrompt: string;
  imagePath: string;
  accentColor: string;
  secondaryGlow: string;
  particleType: 'bubbles' | 'spores' | 'mineral' | 'pollen' | 'embers';
  hotspots: Hotspot[];
}

export interface ConvergenceSecret {
  id: string;
  title: string;
  subtitle: string;
  requiredDiscoveryIds: [string, string];
  story: string;
  fieldNote: string;
}

export interface UnseenProgress {
  discoveredIds: string[];
  visitedWorlds: WorldId[];
  unlockedConvergences: string[];
  discoveryTimestamps: Record<string, string>;
}

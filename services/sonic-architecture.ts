
export interface VelvetFloorSettings {
  translation: 'deep' | 'standard' | 'tight';
  warmth: number; // 0-100
  depth: number; // 0-100
}

export interface HarmonicLatticeSettings {
  character: 'vintage' | 'warm' | 'bright' | 'neutral';
  presence: number; // 0-100
  airiness: number; // 0-100
}

export interface PhaseWeaveSettings {
  width: number; // 0-100, where 50 is original
}

export interface MasteringProfile {
  name: string;
  description: string;
  targetLUFS: number;
  velvetFloor: VelvetFloorSettings;
  harmonicLattice: HarmonicLatticeSettings;
  phaseWeave: PhaseWeaveSettings;
}

export const MASTERING_PROFILES: { [key: string]: MasteringProfile } = {
  streaming: {
    name: 'Streaming Standard',
    description: 'Clean and clear for streaming platforms. Preserves dynamics while enhancing detail.',
    targetLUFS: -14,
    velvetFloor: { translation: 'tight', warmth: 20, depth: 20 },
    harmonicLattice: { character: 'neutral', presence: 60, airiness: 60 },
    phaseWeave: { width: 50 },
  },
  club: {
    name: 'Club Mix',
    description: 'Warm, punchy, and wide for loud playback systems.',
    targetLUFS: -9,
    velvetFloor: { translation: 'deep', warmth: 75, depth: 60 },
    harmonicLattice: { character: 'warm', presence: 70, airiness: 65 },
    phaseWeave: { width: 70 },
  },
};

export type EffectsLevel = "off" | "light" | "full";

export interface EffectsConfig {
  level: EffectsLevel;
  cometTail: boolean;
  clickRipple: boolean;
  customCursor: boolean;
  stardust: boolean;
  spotlightCards: boolean;
  magneticButtons: boolean;
  interactiveBg: boolean;
  scrollAnimations: boolean;
}

export interface EffectsContextValue {
  config: EffectsConfig;
  updateConfig: (patch: Partial<EffectsConfig>) => void;
  setLevel: (level: EffectsLevel) => void;
  resetToDefaults: () => void;
  fps: number;
  isReducedMotionSystem: boolean;
  isTouchDevice: boolean;
  isDegradedForPerformance: boolean;
}

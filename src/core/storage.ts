import type { PersistentSaveData, SandboxSettings } from './types';

const STORAGE_KEY = 'ut_resonance_of_judgement_save_v1';

export const DEFAULT_SANDBOX_SETTINGS: SandboxSettings = {
  friskLv: 19,
  friskMaxHp: 92,
  startingAiTier: 0,
  infiniteStamina: false,
  startingFatigueMode: 'fresh',
  turnDurationSec: 6.5,
  unlockAllDoors: true,
};

export function createDefaultSaveData(): PersistentSaveData {
  return {
    version: 1,
    totalKillsOnFrisk: 0,
    highestResetReached: 0,
    temporalTension: 0,
    survivedLastBreath: false,
    endlessUnlocked: false,
    unlockedDoors: ['last-breath'],
    visualStyle: 'golden-corridor',
    audioMuted: false,
    equippedBeltIds: [
      'preset-opening-hell',
      'preset-blue-corridor',
      'preset-platform-trap',
      'preset-blaster-crossfire',
    ],
    customCards: [],
    sandbox: { ...DEFAULT_SANDBOX_SETTINGS },
  };
}

let memoryFallback: string | null = null;

export function loadSaveData(): PersistentSaveData {
  const defaults = createDefaultSaveData();
  try {
    const raw =
      typeof window !== 'undefined' && window.localStorage
        ? window.localStorage.getItem(STORAGE_KEY)
        : memoryFallback;
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PersistentSaveData>;
    return {
      ...defaults,
      ...parsed,
      sandbox: {
        ...defaults.sandbox,
        ...(parsed.sandbox ?? {}),
      },
      equippedBeltIds:
        Array.isArray(parsed.equippedBeltIds) && parsed.equippedBeltIds.length === 4
          ? parsed.equippedBeltIds
          : defaults.equippedBeltIds,
      customCards: Array.isArray(parsed.customCards) ? parsed.customCards : [],
      unlockedDoors: Array.isArray(parsed.unlockedDoors)
        ? parsed.unlockedDoors
        : defaults.unlockedDoors,
    };
  } catch {
    return defaults;
  }
}

export function writeSaveData(save: PersistentSaveData): void {
  const serialized = JSON.stringify(save);
  memoryFallback = serialized;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, serialized);
    }
  } catch {
    // WebView / private iframe fallback kept in memoryFallback
  }
}

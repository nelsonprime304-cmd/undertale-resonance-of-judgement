import type { PatternCardDef, PatternEventDef } from '../core/types';

export function computeCardStaminaCost(events: readonly PatternEventDef[]): number {
  let cost = 8;
  for (const ev of events) {
    switch (ev.kind) {
      case 'bone_wall':
        cost += 2.5;
        break;
      case 'bone_gap_wave':
        cost += 4;
        break;
      case 'platform':
        cost += 2;
        break;
      case 'blaster':
        cost += 5;
        break;
      case 'blaster_wheel':
        cost += 11;
        break;
      case 'gravity_slam':
        cost += 4.5;
        break;
      case 'box_morph':
        cost += 3;
        break;
      case 'black_cut':
        cost += 6;
        break;
    }
  }
  return Math.min(55, Math.round(cost));
}

export const BUILTIN_PATTERN_CARDS: readonly PatternCardDef[] = [
  {
    id: 'preset-opening-hell',
    name: 'UN DÍA PRECIOSO',
    description: 'Apertura canónica: Azote al suelo + cama de huesos + oleada de huecos + cruce de Gaster Blasters.',
    durationSec: 6.4,
    staminaCost: 26,
    builtIn: true,
    events: [
      { id: 'op-1', timeSec: 0.2, kind: 'gravity_slam', nx: 0.5, ny: 0.5, direction: 'down' },
      { id: 'op-2', timeSec: 0.55, kind: 'bone_wall', nx: 0.5, ny: 0.92, boneKind: 'white', direction: 'up', size: 0.34, speed: 0 },
      { id: 'op-3', timeSec: 1.35, kind: 'bone_gap_wave', nx: 0.0, ny: 0.5, boneKind: 'white', direction: 'right', gapCenter: 0.42, speed: 125 },
      { id: 'op-4', timeSec: 2.35, kind: 'bone_gap_wave', nx: 1.0, ny: 0.5, boneKind: 'white', direction: 'left', gapCenter: 0.62, speed: 132 },
      { id: 'op-5', timeSec: 3.4, kind: 'blaster', nx: 0.05, ny: 0.15, angleDeg: 32, size: 1 },
      { id: 'op-6', timeSec: 3.4, kind: 'blaster', nx: 0.95, ny: 0.15, angleDeg: 148, size: 1 },
      { id: 'op-7', timeSec: 4.55, kind: 'blaster', nx: 0.5, ny: -0.25, angleDeg: 90, size: 1.25 },
    ],
  },
  {
    id: 'preset-blue-corridor',
    name: 'PASILLO AZUL',
    description: 'Estira la caja en túnel ancho y alterna saltos sobre huesos blancos con huesos azules de alto.',
    durationSec: 6.2,
    staminaCost: 23,
    builtIn: true,
    events: [
      { id: 'bc-1', timeSec: 0.15, kind: 'box_morph', nx: 0.5, ny: 0.5, boxWidthScale: 1.48, boxHeightScale: 0.92 },
      { id: 'bc-2', timeSec: 0.3, kind: 'gravity_slam', nx: 0.5, ny: 0.5, direction: 'down' },
      { id: 'bc-3', timeSec: 0.9, kind: 'bone_wall', nx: 1.0, ny: 0.78, boneKind: 'white', direction: 'left', size: 0.38, speed: 138 },
      { id: 'bc-4', timeSec: 1.65, kind: 'bone_wall', nx: 1.0, ny: 0.5, boneKind: 'blue', direction: 'left', size: 0.92, speed: 145 },
      { id: 'bc-5', timeSec: 2.45, kind: 'bone_wall', nx: 0.0, ny: 0.78, boneKind: 'white', direction: 'right', size: 0.42, speed: 142 },
      { id: 'bc-6', timeSec: 3.25, kind: 'bone_wall', nx: 0.0, ny: 0.5, boneKind: 'orange', direction: 'right', size: 0.92, speed: 155 },
      { id: 'bc-7', timeSec: 4.3, kind: 'blaster', nx: -0.2, ny: 0.78, angleDeg: 0, size: 1.1 },
    ],
  },
  {
    id: 'preset-platform-trap',
    name: 'CARRUSEL ÓSEO',
    description: 'Suelo letal + plataformas móviles con barridos naranjas y Blasters laterales.',
    durationSec: 6.5,
    staminaCost: 25,
    builtIn: true,
    events: [
      { id: 'pt-1', timeSec: 0.15, kind: 'box_morph', nx: 0.5, ny: 0.5, boxWidthScale: 1.35, boxHeightScale: 1.08 },
      { id: 'pt-2', timeSec: 0.25, kind: 'platform', nx: 0.32, ny: 0.62, direction: 'right', speed: 68, size: 46 },
      { id: 'pt-3', timeSec: 0.35, kind: 'gravity_slam', nx: 0.5, ny: 0.5, direction: 'down' },
      { id: 'pt-4', timeSec: 0.7, kind: 'bone_wall', nx: 0.5, ny: 0.95, boneKind: 'white', direction: 'up', size: 0.24, speed: 0 },
      { id: 'pt-5', timeSec: 1.6, kind: 'platform', nx: 0.75, ny: 0.44, direction: 'left', speed: 74, size: 44 },
      { id: 'pt-6', timeSec: 2.4, kind: 'bone_wall', nx: 1.0, ny: 0.45, boneKind: 'orange', direction: 'left', size: 0.85, speed: 135 },
      { id: 'pt-7', timeSec: 3.7, kind: 'blaster', nx: 1.2, ny: 0.62, angleDeg: 180, size: 1.0 },
      { id: 'pt-8', timeSec: 4.8, kind: 'blaster', nx: -0.2, ny: 0.44, angleDeg: 0, size: 1.0 },
    ],
  },
  {
    id: 'preset-blaster-crossfire',
    name: 'ANILLO DE GASTER',
    description: 'Comprime la caja y desata una rueda orbital de Gaster Blasters en secuencia.',
    durationSec: 6.6,
    staminaCost: 31,
    builtIn: true,
    events: [
      { id: 'bw-1', timeSec: 0.15, kind: 'box_morph', nx: 0.5, ny: 0.5, boxWidthScale: 0.86, boxHeightScale: 1.05 },
      { id: 'bw-2', timeSec: 0.5, kind: 'blaster_wheel', nx: 0.5, ny: 0.5, size: 6, speed: 1 },
      { id: 'bw-3', timeSec: 3.4, kind: 'bone_wall', nx: 0.0, ny: 0.5, boneKind: 'orange', direction: 'right', size: 0.9, speed: 150 },
      { id: 'bw-4', timeSec: 4.4, kind: 'blaster', nx: 0.1, ny: -0.2, angleDeg: 62, size: 1.1 },
      { id: 'bw-5', timeSec: 4.4, kind: 'blaster', nx: 0.9, ny: -0.2, angleDeg: 118, size: 1.1 },
    ],
  },
  {
    id: 'preset-black-shortcut',
    name: 'ATAJO EN NEGRO',
    description: 'Cortes bruscos de cámara que teletransportan amenazas y cambian la gravedad sin aviso.',
    durationSec: 6.0,
    staminaCost: 29,
    builtIn: true,
    events: [
      { id: 'bs-1', timeSec: 0.35, kind: 'gravity_slam', nx: 0.5, ny: 0.5, direction: 'left' },
      { id: 'bs-2', timeSec: 0.75, kind: 'bone_wall', nx: 0.08, ny: 0.5, boneKind: 'white', direction: 'right', size: 0.32, speed: 0 },
      { id: 'bs-3', timeSec: 1.65, kind: 'black_cut', nx: 0.5, ny: 0.5 },
      { id: 'bs-4', timeSec: 1.75, kind: 'gravity_slam', nx: 0.5, ny: 0.5, direction: 'right' },
      { id: 'bs-5', timeSec: 1.9, kind: 'blaster', nx: 0.5, ny: -0.22, angleDeg: 90, size: 1.15 },
      { id: 'bs-6', timeSec: 3.25, kind: 'black_cut', nx: 0.5, ny: 0.5 },
      { id: 'bs-7', timeSec: 3.35, kind: 'bone_gap_wave', nx: 0.0, ny: 0.5, boneKind: 'white', direction: 'right', gapCenter: 0.3, speed: 145 },
      { id: 'bs-8', timeSec: 4.4, kind: 'blaster', nx: -0.2, ny: 0.5, angleDeg: 0, size: 1.2 },
    ],
  },
  {
    id: 'preset-final-gauntlet',
    name: 'JUICIO FINAL 4D',
    description: 'Azotes 4D en cadena (techo, pared, suelo) combinados con rueda de Blasters.',
    durationSec: 7.2,
    staminaCost: 36,
    builtIn: true,
    events: [
      { id: 'fg-1', timeSec: 0.2, kind: 'gravity_slam', nx: 0.5, ny: 0.5, direction: 'up' },
      { id: 'fg-2', timeSec: 0.55, kind: 'bone_wall', nx: 0.5, ny: 0.08, boneKind: 'white', direction: 'down', size: 0.32, speed: 0 },
      { id: 'fg-3', timeSec: 1.3, kind: 'gravity_slam', nx: 0.5, ny: 0.5, direction: 'right' },
      { id: 'fg-4', timeSec: 1.65, kind: 'bone_wall', nx: 0.92, ny: 0.5, boneKind: 'white', direction: 'left', size: 0.32, speed: 0 },
      { id: 'fg-5', timeSec: 2.4, kind: 'gravity_slam', nx: 0.5, ny: 0.5, direction: 'down' },
      { id: 'fg-6', timeSec: 2.9, kind: 'bone_gap_wave', nx: 1.0, ny: 0.5, boneKind: 'white', direction: 'left', gapCenter: 0.5, speed: 148 },
      { id: 'fg-7', timeSec: 4.1, kind: 'blaster_wheel', nx: 0.5, ny: 0.5, size: 8, speed: 1.15 },
    ],
  },
];

export function resolveAllPatternCards(customCards: readonly PatternCardDef[]): PatternCardDef[] {
  return [...BUILTIN_PATTERN_CARDS, ...customCards];
}

export function findPatternCard(id: string, customCards: readonly PatternCardDef[]): PatternCardDef {
  const all = resolveAllPatternCards(customCards);
  return all.find((c) => c.id === id) ?? BUILTIN_PATTERN_CARDS[0];
}

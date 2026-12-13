import { describe, expect, it } from 'vitest';
import { createDefaultSaveData } from '../src/core/storage';
import { FIXED_DT } from '../src/core/types';
import { auRegistry } from '../src/multiverse/registry';
import { Overworld2DEngine } from '../src/overworld/overworldEngine';

describe('Overworld 2D Hub, Secret Workshop & 8 Community AU Doors', () => {
  it('registers LT-000 plus all 8 canon-researched community AU doors', () => {
    const doors = auRegistry.getDoorsOnly();
    expect(doors).toHaveLength(8);
    const ids = doors.map((d) => d.id);
    expect(ids).toEqual([
      'last-breath',
      'disbelief',
      'storyshift',
      'underswap',
      'dusttale',
      'underfell',
      'horrortale',
      'xtale-underverse',
    ]);

    // Todas las puertas se desbloquean al sobrevivir el Último Aliento
    for (const d of doors) {
      expect(auRegistry.isDoorUnlocked(d.id, 10, true, false)).toBe(true);
    }
  });

  it('walks across Corridor pillar shadows, uses Shortcut to Workshop, inspects Photo Album & AU Doors', () => {
    const save = createDefaultSaveData();
    let inspectedDoor = '';
    let inspectedMachineLore = '';

    const ow = new Overworld2DEngine({
      onStartJudgement: () => {},
      onInspectMachine: (lore) => {
        inspectedMachineLore = lore;
      },
      onInspectAUDoor: (auId) => {
        inspectedDoor = auId;
      },
      onSfx: () => {},
    });

    expect(ow.state.roomId).toBe('corridor');

    // Caminar por el corredor y verificar detección de columnas de sombra
    let enteredShadow = false;
    for (let i = 0; i < 120; i++) {
      ow.update(FIXED_DT, { x: 1, y: 0 });
      if (ow.state.inShadowColumn) enteredShadow = true;
    }
    expect(enteredShadow).toBe(true);

    // Usar Atajo de teletransporte
    const beforeX = ow.state.sansPos.x;
    ow.triggerDashShortcut();
    expect(ow.state.sansPos.x).toBeGreaterThan(beforeX + 100);
    for (let i = 0; i < 20; i++) ow.update(FIXED_DT, { x: 0, y: 0 });

    // Saltar al Taller Secreto e inspeccionar el Álbum con "no lo olvides."
    ow.jumpToRoom('workshop', 235, 206);
    ow.update(FIXED_DT, { x: 0, y: 0 });
    expect(ow.state.nearbyInteractable?.id).toBe('workshop-drawer-album');
    ow.interact(save);
    expect(ow.state.activeDialogue?.text).toContain('no lo olvides.');
    ow.advanceOrCloseDialogue();
    ow.advanceOrCloseDialogue();

    // Inspeccionar la Máquina Extraña cubierta por una sábana
    ow.jumpToRoom('workshop', 700, 264);
    ow.update(FIXED_DT, { x: 0, y: 0 });
    expect(ow.state.nearbyInteractable?.id).toBe('workshop-veiled-machine');
    ow.interact(save);
    expect(inspectedMachineLore).toContain('sábana');

    // Entrar a la Cámara de Resonancia e inspeccionar la Puerta #02 (Disbelief Papyrus)
    ow.jumpToRoom('resonance-hall', 424, 212);
    ow.update(FIXED_DT, { x: 0, y: 0 });
    expect(ow.state.nearbyInteractable?.auId).toBe('disbelief');
    ow.interact(save);
    expect(inspectedDoor).toBe('disbelief');
  });
});

import { describe, expect, it } from 'vitest';
import { FIXED_DT, type PatternCardDef } from '../src/core/types';
import { FirstPersonBattleEngine } from '../src/battle/battleEngine';

function makeSilentBattle(opts: ConstructorParameters<typeof FirstPersonBattleEngine>[1] = {}) {
  return new FirstPersonBattleEngine({ onSfx: () => {} }, opts);
}

describe('FirstPersonBattleEngine & FriskMind Adaptive AI', () => {
  it('executes 4D Blue-Soul Gravity Slams and animates Sans first-person hands', () => {
    const engine = makeSilentBattle();
    engine.skipIntroIfActive();
    expect(engine.state.phase).toBe('player_attack');

    const ok = engine.castGravitySlam('up');
    expect(ok).toBe(true);
    expect(engine.state.soul.mode).toBe('blue');
    expect(engine.state.soul.gravityDir).toBe('up');
    expect(engine.state.soul.vy).toBeLessThan(-200);
    expect(engine.state.leftHand.pose).toBe('slam_up');
  });

  it('deforms the Battle Box live when dragging its edges', () => {
    const engine = makeSilentBattle();
    engine.skipIntroIfActive();
    const initialW = engine.state.box.w;

    engine.morphBoxEdge('right', { x: 510, y: 200 });
    for (let i = 0; i < 30; i++) {
      engine.update(FIXED_DT);
    }
    expect(engine.state.box.w).toBeGreaterThan(initialW + 40);
    expect(engine.state.leftHand.pose).toBe('idle_float');
  });

  it('memorizes custom user-created Pattern Cards across turns/Resets and updates Sans Eye', () => {
    const customCard: PatternCardDef = {
      id: 'custom-user-trap',
      name: 'TRAMPA DE TECHO',
      description: 'Azote superior y cama de huesos',
      durationSec: 2.0,
      staminaCost: 18,
      events: [
        { id: 'e1', timeSec: 0.1, kind: 'gravity_slam', nx: 0.5, ny: 0.5, direction: 'up' },
        { id: 'e2', timeSec: 0.35, kind: 'bone_wall', nx: 0.5, ny: 0.08, boneKind: 'white', direction: 'down', size: 0.35, speed: 0 },
      ],
    };

    const engine = makeSilentBattle();
    engine.skipIntroIfActive();
    expect(engine.mind.hasMemorizedCard(customCard.id)).toBe(false);

    engine.state.turnTimeLeft = 2.0;
    expect(engine.playPatternCard(customCard)).toBe(true);

    // Simular todo el turno para que FriskMind observe y registre los buckets de peligro
    for (let i = 0; i < 130; i++) {
      engine.update(FIXED_DT);
    }

    expect(engine.mind.hasMemorizedCard(customCard.id)).toBe(true);
    expect(engine.mind.getCardMasteryLevel(customCard.id)).toBeGreaterThan(0.4);
  });

  it('drains KARMA (KR) poison down to 1 HP without killing via poison alone', () => {
    const engine = makeSilentBattle();
    engine.skipIntroIfActive();
    engine.state.friskHp = 10;
    engine.state.friskKr = 25;

    for (let i = 0; i < 240; i++) {
      // Sin proyectiles activos, solo drenaje KR
      engine.state.turnTimeLeft = 5;
      engine.update(FIXED_DT);
    }

    expect(engine.state.friskHp).toBe(1);
  });

  it('executes Get Dunked On once and permanently burns fake MERCY in FriskMind', () => {
    const engine = makeSilentBattle();
    engine.skipIntroIfActive();
    expect(engine.mind.fakeMercyBurned).toBe(false);

    expect(engine.offerFakeMercy()).toBe(true);
    expect(engine.state.phase).toBe('frisk_menu');

    // Avanzar la decisión de menú de Frisk en Reset 0 -> cae en PERDONAR -> Dunked On
    for (let i = 0; i < 110; i++) {
      engine.update(FIXED_DT);
      if (engine.state.phase === 'dunked_on') break;
    }
    expect(engine.state.phase).toBe('dunked_on');
    expect(engine.mind.fakeMercyBurned).toBe(true);

    // En futuros turnos jamás vuelve a elegir slot 3 (MERCY)
    const nextChoice = engine.mind.chooseMenuAction({
      hp: 92,
      maxHp: 92,
      kr: 0,
      fakeMercyOffered: true,
      menuTraps: [],
    });
    expect(nextChoice.slot).not.toBe(3);
  });

  it('transitions from Special Attack sleep trap into playable 0.0001 HP Last Breath and unlocks the breach', () => {
    let survivedFlag = false;
    const engine = new FirstPersonBattleEngine(
      {
        onSfx: () => {},
        onLastBreathSurvived: () => {
          survivedFlag = true;
        },
      },
      {
        runMode: 'judgement',
        initialResetCount: 4,
      },
    );

    engine.skipIntroIfActive();
    expect(engine.activateSpecialSleepHold()).toBe(true);
    expect(engine.state.phase).toBe('special_sleep');

    // Avanzar 3 segundos para que ocurra el Doble Tajo y se active Último Aliento (0.0001 HP)
    for (let i = 0; i < 190; i++) {
      engine.update(FIXED_DT);
    }

    expect(engine.state.isLastBreathActive).toBe(true);
    expect(engine.state.sansHpDisplay).toBe('0.0001 / 1');
    expect(engine.state.rightHand.pose).toBe('bone_parry');

    // Completar las rondas de resistencia del Último Aliento esquivando las embestidas
    for (let step = 0; step < 1600; step++) {
      if (engine.state.phase === 'frisk_lunge') {
        engine.performFirstPersonDodge('blink');
      }
      engine.update(FIXED_DT);
      if (engine.state.phase === 'victory_breach') break;
    }

    expect(engine.state.phase).toBe('victory_breach');
    expect(survivedFlag).toBe(true);
  });
});

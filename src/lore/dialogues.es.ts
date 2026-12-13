export type VoiceId = 'sans' | 'narrator' | 'chara' | 'gaster';

export interface DialogueEntry {
  speaker: VoiceId;
  text: string;
  durationSec?: number;
}

export function getIntroDialogueForReset(resetCount: number): DialogueEntry {
  if (resetCount <= 0) {
    return {
      speaker: 'sans',
      text: '* hace un día precioso afuera. los pájaros cantan, las flores florecen... en días así, niños como tú... deberían arder en el infierno.',
      durationSec: 4.8,
    };
  }
  if (resetCount === 1) {
    return {
      speaker: 'sans',
      text: '* je. esa cara de quien acaba de ver un fantasma. parece que ya nos presentamos una vez, ¿eh?',
      durationSec: 4.0,
    };
  }
  if (resetCount === 2) {
    return {
      speaker: 'sans',
      text: '* mírate. dos veces bajo tierra y ya caminas esquivando las baldosas donde te clavé antes. aprendes deprisa, chico.',
      durationSec: 4.2,
    };
  }
  if (resetCount === 3) {
    return {
      speaker: 'sans',
      text: '* esa expresión de fastidio... tres muertes. y la máquina detrás de casa empezó a zumbar justo cuando volviste.',
      durationSec: 4.3,
    };
  }
  if (resetCount <= 5) {
    return {
      speaker: 'sans',
      text: `* vamos por la vuelta #${resetCount + 1}. ya casi ni parpadeas. si repito el mismo truco dos veces, me vas a pasar por encima.`,
      durationSec: 4.4,
    };
  }
  return {
    speaker: 'chara',
    text: `* Vuelta #${resetCount + 1}. Tus manos tiemblan un poco más cada vez que cargamos, comediante. Terminemos esto.`,
    durationSec: 4.4,
  };
}

export function getSansEyeObservation(opts: {
  memorizedCurrentCard: boolean;
  topHabit: 'gravity' | 'blaster' | 'menu' | 'balanced';
  mercyBurned: boolean;
  resetCount: number;
  lowHp: boolean;
}): string {
  if (opts.memorizedCurrentCard) {
    return '* ojo de sans: mírale los pies... ya se sabe los tiempos de esa carta de memoria. improvisa o usa un atajo.';
  }
  if (opts.lowHp) {
    return '* ojo de sans: tiene la mano cerca del bolsillo. calcula el veneno KR para curarse en su turno.';
  }
  if (opts.topHabit === 'gravity') {
    return '* ojo de sans: flexiona las rodillas antes de que chasquees los dedos. espera otro azote de gravedad.';
  }
  if (opts.topHabit === 'blaster') {
    return '* ojo de sans: sigue tus hombros con la mirada para esquivar en perpendicular a los gaster blasters.';
  }
  if (opts.topHabit === 'menu') {
    return '* ojo de sans: mueve el cursor con fintas cortas por los botones. ya huele tus huesos en el menú.';
  }
  if (opts.mercyBurned) {
    return '* ojo de sans: ni siquiera mira el botón de perdonar. su mirada está fría como una cuchilla.';
  }
  if (opts.resetCount === 0) {
    return '* ojo de sans: todavía reacciona tarde a los cambios bruscos. buen momento para tantearlo.';
  }
  return '* ojo de sans: postura tensa y calculadora. mezcla colores, deforma la caja y no le regales un patrón fijo.';
}

export function getKillQuip(newTotalKills: number): DialogueEntry {
  const lines: DialogueEntry[] = [
    {
      speaker: 'sans',
      text: '* si de verdad somos amigos... no vuelvas.',
      durationSec: 3.2,
    },
    {
      speaker: 'sans',
      text: '* y quédate abajo... aunque ambos sabemos que ya estás tocando el botón de cargar.',
      durationSec: 3.5,
    },
    {
      speaker: 'sans',
      text: '* otra muesca más. ¿oyes ese chasquido metálico? viene del sótano en snowdin.',
      durationSec: 3.6,
    },
    {
      speaker: 'narrator',
      text: `* El corredor tiembla un instante antes del RESET. (Muertes acumuladas: ${newTotalKills})`,
      durationSec: 3.4,
    },
  ];
  return lines[(newTotalKills - 1) % lines.length];
}

export const WORKSHOP_INSPECTION_TEXTS = {
  machineDormant:
    '* (Es la máquina extraña cubierta por una sábana blanca. Siempre estuvo rota e imposible de arreglar... pero hoy la tela vibra levemente con estática tibia.)',
  machineAwakening:
    '* (Bajo la sábana parpadean lecturas cian. Cada muerte en el Corredor está alimentando bobinas que no tocábamos desde hace años. Pulsa [ESTUDIO] para calibrar patrones o [SANDBOX].)',
  machineBreached:
    '* (La sábana se deslizó a un lado. La máquina sintoniza ocho frecuencias imposibles y abrió de par en par la pared trasera hacia la Cámara de Resonancia.)',
  drawerPhotoAlbum:
    '* (Primer cajón: un álbum lleno de fotos tuyas sonriendo con gente que el humano no reconocería. En la solapa trasera asoma un dibujo torpe de tres personas sonriendo: "no lo olvides.")',
  drawerBadge:
    '* (Segundo cajón: una insignia plateada desgastada. No recuerdas de qué guardia ni de qué línea salió exactamente.)',
  drawerBlueprints:
    '* (Estante sobre los cajones derechos: planos técnicos llenos de símbolos ilegibles y trazos angulares. Huelen a ozono y a un viejo laboratorio bajo tierra.)',
};

import type { AUId, BattlePerspectiveMode } from '../core/types';

export interface AUManifest {
  id: AUId;
  doorNumber: string;
  title: string;
  subtitle: string;
  originalCreator: string;
  plannedPhase: string;
  primaryMode: BattlePerspectiveMode;
  secondaryMode?: BattlePerspectiveMode;
  unlockTensionPct: number;
  resonanceHz: number;
  accentPrimary: string;
  accentSecondary: string;
  frameMaterial: string;
  dioramaSummary: string;
  canonLoreDossier: string;
  sansReflection: string;
  combatModifiers: {
    krMultiplier: number;
    gravityMultiplier: number;
    asymmetricBoxAllowed: boolean;
    menuHazardsActive: boolean;
  };
}

export const AU_MANIFESTS: readonly AUManifest[] = [
  {
    id: 'lt-000',
    doorNumber: '00',
    title: 'UNDERTALE // LÍNEA TEMPORAL #000',
    subtitle: 'El Último Corredor Original',
    originalCreator: 'Toby Fox (Base Canónica)',
    plannedPhase: 'Fase 1 (Jugable Ahora)',
    primaryMode: 'monster-pov',
    unlockTensionPct: 0,
    resonanceHz: 432,
    accentPrimary: '#ffd54a',
    accentSecondary: '#3ee6ff',
    frameMaterial: 'Vitral dorado del Delta Rune y columnas de ámbar',
    dioramaSummary:
      'El pasillo bañado por el sol donde los pájaros cantan y las flores florecen antes del juicio final.',
    canonLoreDossier:
      'Instancia raíz. Frisk (LV 19, 92 HP, Cuchillo Real) repite el duelo tras cada muerte, acumulando Tensión Temporal que despierta la máquina cubierta del Taller Secreto.',
    sansReflection:
      '* nuestro viejo pasillo. antes creía que nada de lo que hiciéramos aquí importaba... ahora el cristal está empezando a recordar.',
    combatModifiers: {
      krMultiplier: 1,
      gravityMultiplier: 1,
      asymmetricBoxAllowed: true,
      menuHazardsActive: true,
    },
  },
  {
    id: 'last-breath',
    doorNumber: '01',
    title: 'UNDERTALE: LAST BREATH',
    subtitle: 'An Enigmatic Encounter',
    originalCreator: 'ZerJox / Team Last Breath',
    plannedPhase: 'Fase 2 — Expansión POV Multifase + Gaster',
    primaryMode: 'monster-pov',
    unlockTensionPct: 0,
    resonanceHz: 66.6,
    accentPrimary: '#3ee6ff',
    accentSecondary: '#e8eef5',
    frameMaterial: 'Puerta gris misteriosa de Waterfall partida por una fisura del Vacío',
    dioramaSummary:
      'El Corredor inclinado en ángulo imposible: dos manos colosales de W.D. Gaster con agujeros en las palmas flotan tras un Sans herido (0.0001 HP) que bloquea con un hueso largo entre glifos Wingdings.',
    canonLoreDossier:
      'Tras 30 rutas genocidas consecutivas, el humano abrió la puerta gris en Waterfall. La figura inmóvil escapó hacia Snowdin y volcó en la mente de Sans las visiones de cada masacre previa ("Not a Slacker Anymore" -> "The Slaughter Continues" -> "An Enigmatic Encounter"). Sans jura no volver a caer en el truco de dormirse.',
    sansReflection:
      '* a través de la grieta me veo a mí mismo... con el pecho abierto y alguien muy alto sonriendo detrás de mi hombro derecho. uff. qué mal rollo.',
    combatModifiers: {
      krMultiplier: 1.35,
      gravityMultiplier: 1.25,
      asymmetricBoxAllowed: true,
      menuHazardsActive: true,
    },
  },
  {
    id: 'disbelief',
    doorNumber: '02',
    title: 'UNDERTALE: DISBELIEF',
    subtitle: 'Las Cuatro Etapas del Duelo de Papyrus',
    originalCreator: 'FlamesAtGames (animación orig. Liquid Mog)',
    plannedPhase: 'Fase 3 — Modo Undertale Clásico + POV Dual',
    primaryMode: 'classic-soul',
    secondaryMode: 'monster-pov',
    unlockTensionPct: 20,
    resonanceHz: 528,
    accentPrimary: '#ff8c24',
    accentSecondary: '#4aa3ff',
    frameMaterial: 'Arco real de marfil agrietado con una chaqueta azul polvorienta',
    dioramaSummary:
      'Papyrus espera solo entre las columnas doradas vistiendo la chaqueta azul de Sans sobre su armadura; su ojo izquierdo arde en llama naranja entre lágrimas mientras sostiene un Bastón de Hueso tan alto como él.',
    canonLoreDossier:
      'Una anomalía alteró Snowdin: Sans intervino temprano para salvar a su hermano y cayó convertido en polvo. Ahora Papyrus aguanta en el Último Corredor atravesando Negación, Ira, Negociación y Aceptación, bloqueando golpes con su bastón óseo.',
    sansReflection:
      '* ...lleva puesta mi chaqueta. oye, paps, te queda fatal... no tenías que quedarte tú solo en este pasillo. esa puerta duele mirarla.',
    combatModifiers: {
      krMultiplier: 1.1,
      gravityMultiplier: 1.15,
      asymmetricBoxAllowed: true,
      menuHazardsActive: false,
    },
  },
  {
    id: 'storyshift',
    doorNumber: '03',
    title: 'STORYSHIFT',
    subtitle: 'El Juicio entre Lianas y Cuchillos Etéreos',
    originalCreator: 'Voltra (voltrathelively)',
    plannedPhase: 'Fase 3 — Modo Undertale Clásico & Mapa 2D',
    primaryMode: 'classic-soul',
    unlockTensionPct: 35,
    resonanceHz: 494,
    accentPrimary: '#56e37f',
    accentSecondary: '#ff3b56',
    frameMaterial: 'Piedra antigua de las Ruinas abrazada por enredaderas y botones de oro',
    dioramaSummary:
      'Chara, con capucha verde holgada y mirada serena pero implacable, ocupa el puesto de juez en el Corredor; magia de lianas luminosas y cuchillos carmesí flotan a su alrededor junto al eco estelar de Asriel.',
    canonLoreDossier:
      'Diez pares de roles desplazados sin perder su esencia interior: Chara y Asriel viven en Snowdin como hermanos centinelas. Aquí Chara no es un demonio corruptor, sino quien llora a Asriel en el Último Corredor combinando magia vegetal con filos mágicos.',
    sansReflection:
      '* qué raro. esa humana de capucha verde está parada justo en mi baldosa favorita... y nos protege a los monstruos. el multiverso sí que tiene sentido del humor.',
    combatModifiers: {
      krMultiplier: 1.0,
      gravityMultiplier: 1.0,
      asymmetricBoxAllowed: false,
      menuHazardsActive: false,
    },
  },
  {
    id: 'underswap',
    doorNumber: '04',
    title: 'UNDERSWAP',
    subtitle: 'Humo Naranja y Escarcha Azul',
    originalCreator: 'Popcornpr1nce & Comunidad Canon',
    plannedPhase: 'Fase 3 — Duelo Espejo Dual',
    primaryMode: 'monster-pov',
    secondaryMode: 'classic-soul',
    unlockTensionPct: 45,
    resonanceHz: 396,
    accentPrimary: '#ff9838',
    accentSecondary: '#3bc8ff',
    frameMaterial: 'Madera centinela azul cobalto escarchada con emblema estelar',
    dioramaSummary:
      'Un Papyrus relajado con sudadera naranja holgada y zapatillas deportivas se apoya contra una columna fría con su ojo derecho encendido en ámbar, custodiando un pañuelo azul desgarrado.',
    canonLoreDossier:
      ' Espejo de personalidades y puestos en el Subsuelo: el despreocupado pero letal Papyrus de sudadera naranja toma el lugar de vigía temporal cuando alguien apaga la sonrisa incansable de su hermano menor Swap!Sans.',
    sansReflection:
      '* je. paps en sudadera naranja haciendo el vago hasta el último segundo. apuesto a que sus chistes siguen siendo mejores que los míos.',
    combatModifiers: {
      krMultiplier: 1.05,
      gravityMultiplier: 1.1,
      asymmetricBoxAllowed: true,
      menuHazardsActive: true,
    },
  },
  {
    id: 'dusttale',
    doorNumber: '05',
    title: 'DUSTTALE',
    subtitle: 'Polvo en la Ventisca de Snowdin',
    originalCreator: 'Ask-Dusttale (Osteophile / Evan Streblow)',
    plannedPhase: 'Fase 4 — Mapa 2D Extenso de Snowdin & Caza de LV',
    primaryMode: 'monster-pov',
    secondaryMode: 'classic-soul',
    unlockTensionPct: 60,
    resonanceHz: 174,
    accentPrimary: '#c7ccd8',
    accentSecondary: '#ff2e4c',
    frameMaterial: 'Pino helado de Snowdin cubierto de ceniza y polvo gris de monstruo',
    dioramaSummary:
      'En medio de un bosque oscuro nevado de polvo gris, Murder!Sans con la capucha subida brilla con una pupila dual roja y cian; tras él flota Phantom Papyrus, solo bufanda roja, guantes y cuencas carmesí susurrando en la tormenta.',
    canonLoreDossier:
      'Tras cientos de genocidios recordados sin salida, ese Sans tomó la decisión impensable: cosechar él mismo el LOVE del Subsuelo para superar la Determinación humana, quebrándose mentalmente hasta ver el fantasma de Papyrus.',
    sansReflection:
      '* ...cierra esa mirilla si quieres. cruzar esa línea para ganarles en su propio juego... incluso desde aquí huelo el polvo en su capucha.',
    combatModifiers: {
      krMultiplier: 1.5,
      gravityMultiplier: 1.3,
      asymmetricBoxAllowed: true,
      menuHazardsActive: true,
    },
  },
  {
    id: 'underfell',
    doorNumber: '06',
    title: 'UNDERFELL',
    subtitle: 'Colmillo de Oro bajo Luz Carmesí',
    originalCreator: 'Vic the Underfella (Fella)',
    plannedPhase: 'Fase 4 — Overworld 2D Hostil & Modo Alma Clásica',
    primaryMode: 'classic-soul',
    unlockTensionPct: 75,
    resonanceHz: 220,
    accentPrimary: '#ff2638',
    accentSecondary: '#f7c834',
    frameMaterial: 'Hierro forjado negro con púas góticas y Delta Rune escarlata',
    dioramaSummary:
      'Un Corredor teñido de rojo sangre: Fell!Sans suda bajo su pesada chaqueta negra con pelaje y suéter rojo, mostrando dientes afilados con un colmillo de oro y un ojo rojo agotado que parpadea en amarillo junto a la capa carmesí de su hermano.',
    canonLoreDossier:
      'Un reino subterráneo endurecido bajo la ley de matar o morir tras el decreto implacable de Asgore. Debajo del sarcasmo hostil y el agotamiento constante, ambos hermanos guardan cicatrices por protegerse mutuamente.',
    sansReflection:
      '* diente de oro y chaqueta negra con peluche. se nota que ese tipo no duerme ni cinco minutos seguidos. qué calor debe pasar ahí dentro.',
    combatModifiers: {
      krMultiplier: 1.4,
      gravityMultiplier: 1.35,
      asymmetricBoxAllowed: true,
      menuHazardsActive: true,
    },
  },
  {
    id: 'horrortale',
    doorNumber: '07',
    title: 'HORRORTALE',
    subtitle: 'El Núcleo Muerto y el Ojo Hambriento',
    originalCreator: 'Sour-Apple-Studios',
    plannedPhase: 'Fase 4 — Supervivencia 2D a Oscuras en Snowdin',
    primaryMode: 'classic-soul',
    unlockTensionPct: 88,
    resonanceHz: 108,
    accentPrimary: '#d91e2e',
    accentSecondary: '#6a7587',
    frameMaterial: 'Tablones podridos claveteados con cadenas oxidadas',
    dioramaSummary:
      'Entre tablas rotas sin luz del NÚCLEO se asoma un puesto de perritos calientes abandonado en la penumbra: el cráneo abierto y fracturado de Horror!Sans clava una diminuta pupila roja sobre la silueta de vestido púrpura de Aliza.',
    canonLoreDossier:
      'Muchos años después de un final Neutral de Reina Exiliada: el NÚCLEO falló, la hambruna consumió la cordura del Subsuelo tras el conflicto con Undyne y una nueva humana llamada Aliza intenta sobrevivir únicamente con piedad.',
    sansReflection:
      '* ...el núcleo está apagado al otro lado de esa madera. no queda magia limpia ahí dentro, solo hambre y frío. mejor no hacer ruido.',
    combatModifiers: {
      krMultiplier: 1.25,
      gravityMultiplier: 1.4,
      asymmetricBoxAllowed: true,
      menuHazardsActive: false,
    },
  },
  {
    id: 'xtale-underverse',
    doorNumber: '08',
    title: 'XTALE // UNDERVERSE',
    subtitle: 'El Horizonte [OVERWRITE]',
    originalCreator: 'Jakei (Jael Peñaloza)',
    plannedPhase: 'Fase 5 — Convergencia Multiversal & Importador AU',
    primaryMode: 'monster-pov',
    secondaryMode: 'classic-soul',
    unlockTensionPct: 100,
    resonanceHz: 999,
    accentPrimary: '#c66bff',
    accentSecondary: '#3ee6ff',
    frameMaterial: 'Monolito blanco y negro en X atado con hilos azules y trazos de tinta',
    dioramaSummary:
      'Un vacío blanco fracturado por páginas flotantes de la Doodle Sphere: Cross!Sans empuña su gran cuchillo monocromo frente a un rombo púrpura brillante [OVERWRITE], cruzado por hilos azules de Error y pinceladas vivas de Ink.',
    canonLoreDossier:
      'La décima línea sobrescrita una y otra vez por el perfeccionismo frío de XGaster ("La evolución requiere sacrificio"). Cuando nuestra Máquina alcanzó el Último Aliento, su señal apareció en el mapa entre la tregua rota de Ink y Error.',
    sansReflection:
      '* hilos azules, pintura fresca y un botón que dice "sobrescribir". si la máquina sigue encendida mucho rato... tarde o temprano alguien va a tocar nuestra puerta desde fuera.',
    combatModifiers: {
      krMultiplier: 1.6,
      gravityMultiplier: 1.4,
      asymmetricBoxAllowed: true,
      menuHazardsActive: true,
    },
  },
];

export class AURegistry {
  private readonly map = new Map<AUId, AUManifest>();

  constructor() {
    for (const item of AU_MANIFESTS) {
      this.map.set(item.id, item);
    }
  }

  public get(id: AUId): AUManifest {
    const found = this.map.get(id);
    if (!found) {
      throw new Error(`AU desconocido: ${id}`);
    }
    return found;
  }

  public getDoorsOnly(): AUManifest[] {
    return AU_MANIFESTS.filter((m) => m.id !== 'lt-000');
  }

  public isDoorUnlocked(id: AUId, tensionPct: number, survivedLastBreath: boolean, forceUnlock = false): boolean {
    if (forceUnlock || survivedLastBreath) return true;
    const m = this.get(id);
    return tensionPct >= m.unlockTensionPct;
  }
}

export const auRegistry = new AURegistry();

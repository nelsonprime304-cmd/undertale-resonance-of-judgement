# Arquitectura Técnica — UNDERTALE: RESONANCE OF JUDGEMENT

Construido **100% desde cero** para escalar desde la **Fase 1 (POV Sans en 1ra Persona + Hub 2D + 8 Puertas AU)** hacia la exploración completa de los AUs en mapas 2D anchos y combate dual (`monster-pov` y `classic-soul`).

## Contratos Fundamentales

1. **Pixel Buffer Nativo `640×360` (`16:9` Landscape Exclusivo):**
   - Escalado nítido sin filtrado borroso (`imageSmoothingEnabled = false`), manteniendo 60fps estables en móviles/tablets y escritorio.
   - Conversión exacta de gestos táctiles y puntero al espacio lógico `640×360`.
2. **Simulación Determinista a 60Hz (`FIXED_DT = 1 / 60`):**
   - `src/battle/`, `src/ai/` y `src/overworld/` funcionan sin acoplamiento al DOM, permitiendo verificación instantánea con Vitest.
3. **Motor Dual de Batalla (`BattlePerspectiveMode`):**
   - `'monster-pov'`: El jugador controla al monstruo juez en primera persona (manos de Sans, cinturón de 4 Cartas de Patrón + gestos táctiles de Gravedad 4D, Gaster Blasters, deformación de Caja y trucos meta) mientras `FriskMind` pilota el Alma.
   - `'classic-soul'`: Contrato simétrico sobre la misma física `BoxPhysics` y `ProjectileSystem` para que en Fases 2–5 el jugador controle directamente el Alma humana frente a Papyrus (*Disbelief*), Chara (*Storyshift*) o *Underfell*.
4. **`AURegistry` y Dioramas Procedurales de Puertas:**
   - Cada AU define su `AUManifest` en `src/multiverse/registry.ts` con paleta, modificadores de física/KR, modo de combate primario, frecuencia sonora y especificación de su Puerta + Diorama animado interior.

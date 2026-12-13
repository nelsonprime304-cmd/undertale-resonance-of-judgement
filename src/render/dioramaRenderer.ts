import type { AUId } from '../core/types';
import { auRegistry } from '../multiverse/registry';

/**
 * Dibuja cada una de las 8 Puertas Pixel Art en la Cámara de Resonancia del Overworld 2D (`68x108` px),
 * mostrando su arquitectura propia y una mirilla viva hacia el interior del AU.
 */
export function drawOverworldAUDoor(
  ctx: CanvasRenderingContext2D,
  auId: AUId,
  x: number,
  y: number,
  w: number,
  h: number,
  unlocked: boolean,
  timeSec: number,
): void {
  const m = auRegistry.get(auId);
  const rx = Math.round(x);
  const ry = Math.round(y);

  // Pedestal base
  ctx.fillStyle = '#07080d';
  ctx.fillRect(rx - 6, ry + h - 4, w + 12, 8);
  ctx.fillStyle = unlocked ? m.accentPrimary : '#2c2f3d';
  ctx.fillRect(rx - 4, ry + h - 2, w + 8, 2);

  // Marco arquitectónico único por AU
  switch (auId) {
    case 'last-breath': {
      // Puerta gris misteriosa de Waterfall partida por una fisura cian/blanca
      ctx.fillStyle = '#6c707a';
      ctx.fillRect(rx, ry, w, h);
      ctx.fillStyle = '#484b54';
      ctx.fillRect(rx + 6, ry + 6, w - 12, h - 10);
      break;
    }
    case 'disbelief': {
      // Arco real de marfil y oro con la chaqueta azul de Sans colgada
      ctx.fillStyle = '#d9cfb8';
      ctx.fillRect(rx, ry, w, h);
      ctx.fillStyle = '#d49a2a';
      ctx.fillRect(rx + 3, ry + 3, w - 6, 5);
      // Chaqueta azul de Sans colgada en el pilar izquierdo
      ctx.fillStyle = '#2862ad';
      ctx.fillRect(rx - 3, ry + 26, 13, 34);
      ctx.fillStyle = '#e0dcd3';
      ctx.fillRect(rx - 3, ry + 24, 13, 5);
      break;
    }
    case 'storyshift': {
      // Piedra púrpura de las Ruinas con lianas verdes y flores doradas
      ctx.fillStyle = '#4b365e';
      ctx.fillRect(rx, ry, w, h);
      ctx.fillStyle = '#47b862';
      ctx.fillRect(rx + 2, ry + 8, 5, h - 16);
      ctx.fillRect(rx + w - 7, ry + 14, 5, h - 22);
      ctx.fillStyle = '#ffd54a';
      ctx.fillRect(rx + 3, ry + 22, 3, 3);
      ctx.fillRect(rx + w - 6, ry + 38, 3, 3);
      break;
    }
    case 'underswap': {
      // Madera azul cobalto con escarcha y motivo estelar naranja
      ctx.fillStyle = '#1f4f8a';
      ctx.fillRect(rx, ry, w, h);
      ctx.fillStyle = '#bdeaff';
      ctx.fillRect(rx, ry, w, 6);
      ctx.fillStyle = '#ff9838';
      ctx.fillRect(rx + w * 0.5 - 4, ry + 9, 8, 8);
      break;
    }
    case 'dusttale': {
      // Pino oscuro de Snowdin enterrado en montículos de polvo gris de monstruo
      ctx.fillStyle = '#332c38';
      ctx.fillRect(rx, ry, w, h);
      ctx.fillStyle = '#b9bec9';
      ctx.fillRect(rx - 4, ry + h - 14, w + 8, 14);
      ctx.fillRect(rx, ry, w, 5);
      break;
    }
    case 'underfell': {
      // Hierro negro gótico con púas y bordes oro/carmesí
      ctx.fillStyle = '#161317';
      ctx.fillRect(rx, ry, w, h);
      ctx.fillStyle = '#c71e2e';
      ctx.fillRect(rx, ry, 4, h);
      ctx.fillRect(rx + w - 4, ry, 4, h);
      ctx.fillStyle = '#e8b923';
      for (let sx = rx + 6; sx < rx + w - 6; sx += 12) {
        ctx.fillRect(sx, ry - 5, 4, 5);
      }
      break;
    }
    case 'horrortale': {
      // Tablones podridos claveteados y cadenas oxidadas
      ctx.fillStyle = '#291d1a';
      ctx.fillRect(rx, ry, w, h);
      ctx.fillStyle = '#6e141c';
      ctx.fillRect(rx + 8, ry + 64, 14, 24);
      break;
    }
    default: {
      // XTale / Underverse: monolito blanco y negro con hilos azules de Error y pintura de Ink
      ctx.fillStyle = '#e8e8ee';
      ctx.fillRect(rx, ry, w, h);
      ctx.fillStyle = '#0b0c12';
      ctx.fillRect(rx + 4, ry + 4, w - 8, h - 8);
      // Hilos azules de Error
      ctx.fillStyle = '#29b6ff';
      ctx.fillRect(rx - 4, ry + 16, w + 8, 2);
      ctx.fillRect(rx + 12, ry - 8, 2, 26);
      break;
    }
  }

  // Ventana / Grieta interior mostrando un destello animado de ese mundo
  const winX = rx + 11;
  const winY = ry + 18;
  const winW = w - 22;
  const winH = h - 34;

  ctx.fillStyle = '#040508';
  ctx.fillRect(winX, winY, winW, winH);

  if (unlocked) {
    renderMiniWindowEssence(ctx, auId, winX, winY, winW, winH, timeSec);
  } else {
    // Sellada por falta de Tensión Temporal, pero filtrando su pulso latente
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(winX + winW * 0.5 - 1, winY + 8, 2, winH - 16);
    ctx.fillStyle = m.accentPrimary;
    ctx.fillRect(
      Math.round(winX + winW * 0.5 - 2),
      Math.round(winY + winH * 0.5 + Math.sin(timeSec * 3) * 4),
      4,
      4,
    );
  }

  // Placa con número de puerta
  ctx.fillStyle = '#05060a';
  ctx.fillRect(rx + w * 0.5 - 12, ry - 14, 24, 11);
  ctx.fillStyle = unlocked ? m.accentPrimary : '#787a84';
  ctx.font = '8px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`#${m.doorNumber}`, rx + w * 0.5, ry - 6);
}

function renderMiniWindowEssence(
  ctx: CanvasRenderingContext2D,
  auId: AUId,
  x: number,
  y: number,
  w: number,
  h: number,
  t: number,
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  const cx = x + w * 0.5;
  const cy = y + h * 0.5;

  switch (auId) {
    case 'last-breath': {
      ctx.fillStyle = '#111827';
      ctx.fillRect(x, y, w, h);
      // Dos manos blancas de Gaster con agujeros en la oscuridad + ojo cian
      const bob = Math.sin(t * 3) * 3;
      ctx.fillStyle = '#f5f0e6';
      ctx.fillRect(cx - 16, cy - 16 + bob, 9, 11);
      ctx.fillRect(cx + 7, cy - 14 - bob, 9, 11);
      ctx.fillStyle = '#05060a';
      ctx.fillRect(cx - 13, cy - 12 + bob, 3, 3);
      ctx.fillRect(cx + 10, cy - 10 - bob, 3, 3);
      ctx.fillStyle = '#3ee6ff';
      ctx.fillRect(cx - 2, cy + 4, 5, 3);
      break;
    }
    case 'disbelief': {
      ctx.fillStyle = '#3d2610';
      ctx.fillRect(x, y, w, h);
      // Papyrus con chaqueta azul, llama naranja y bastón de hueso alto
      ctx.fillStyle = '#2862ad';
      ctx.fillRect(cx - 8, cy + 2, 16, 18);
      ctx.fillStyle = '#f5f0e6';
      ctx.fillRect(cx - 5, cy - 10, 10, 11);
      ctx.fillStyle = '#ff8c24';
      ctx.fillRect(cx - 4, cy - 7, 4, 3);
      ctx.fillStyle = '#fff5e4';
      ctx.fillRect(cx + 10, y + 6, 3, h - 12);
      break;
    }
    case 'storyshift': {
      ctx.fillStyle = '#1a2b1f';
      ctx.fillRect(x, y, w, h);
      // Capucha verde de Chara + cuchillos rojos flotando
      ctx.fillStyle = '#44ad5e';
      ctx.fillRect(cx - 8, cy - 4, 16, 22);
      ctx.fillStyle = '#ff334b';
      ctx.fillRect(cx - 15, cy - 12 + Math.sin(t * 4) * 3, 3, 10);
      ctx.fillRect(cx + 12, cy - 10 - Math.sin(t * 4) * 3, 3, 10);
      break;
    }
    case 'underswap': {
      ctx.fillStyle = '#16283d';
      ctx.fillRect(x, y, w, h);
      // Sudadera naranja de Swap!Papyrus + ojo ámbar
      ctx.fillStyle = '#e87a24';
      ctx.fillRect(cx - 9, cy + 2, 18, 18);
      ctx.fillStyle = '#f5f0e6';
      ctx.fillRect(cx - 5, cy - 10, 10, 11);
      ctx.fillStyle = '#ffb338';
      ctx.fillRect(cx + 1, cy - 7, 3, 3);
      break;
    }
    case 'dusttale': {
      ctx.fillStyle = '#14151c';
      ctx.fillRect(x, y, w, h);
      // Capucha gris + pupila dual roja/cian + bufanda fantasma de Papyrus arriba
      ctx.fillStyle = '#5c6070';
      ctx.fillRect(cx - 9, cy, 18, 20);
      ctx.fillStyle = '#ff2942';
      ctx.fillRect(cx - 3, cy + 5, 2, 2);
      ctx.fillStyle = '#3ee6ff';
      ctx.fillRect(cx + 1, cy + 5, 2, 2);
      ctx.fillStyle = '#d92b3a';
      ctx.fillRect(cx - 6, cy - 16 + Math.sin(t * 2.6) * 2, 14, 4);
      break;
    }
    case 'underfell': {
      ctx.fillStyle = '#2b090e';
      ctx.fillRect(x, y, w, h);
      // Chaqueta negra, diente de oro y ojo carmesí
      ctx.fillStyle = '#121216';
      ctx.fillRect(cx - 10, cy + 2, 20, 18);
      ctx.fillStyle = '#f5f0e6';
      ctx.fillRect(cx - 6, cy - 9, 12, 11);
      ctx.fillStyle = '#ff2233';
      ctx.fillRect(cx - 4, cy - 6, 3, 3);
      ctx.fillStyle = '#ffd54a';
      ctx.fillRect(cx - 3, cy - 1, 2, 2);
      break;
    }
    case 'horrortale': {
      ctx.fillStyle = '#070608';
      ctx.fillRect(x, y, w, h);
      // Cráneo roto en la oscuridad con una sola pupila roja diminuta
      ctx.fillStyle = '#c9c2b8';
      ctx.fillRect(cx - 7, cy - 8, 14, 13);
      ctx.fillStyle = '#070608';
      ctx.fillRect(cx + 1, cy - 9, 7, 8);
      ctx.fillStyle = '#ff1926';
      ctx.fillRect(cx - 4, cy - 3, 2, 2);
      break;
    }
    default: {
      ctx.fillStyle = '#110d1a';
      ctx.fillRect(x, y, w, h);
      // Botón púrpura [OVERWRITE] + hilos azules
      ctx.fillStyle = '#b95cff';
      ctx.fillRect(cx - 11, cy - 5, 22, 10);
      ctx.fillStyle = '#29b6ff';
      ctx.fillRect(x, cy - 14, w, 1);
      ctx.fillRect(x, cy + 14, w, 1);
      break;
    }
  }

  ctx.restore();
}

/**
 * Renderiza el DIORAMA PIXEL ART VIVO A PANTALLA COMPLETA (`320x180`) cuando Sans se asoma
 * por cualquiera de las 8 Puertas Dimensionales para ver la esencia de ese AU por dentro.
 */
export function renderFullAUDoorDiorama(
  ctx: CanvasRenderingContext2D,
  auId: AUId,
  timeSec: number,
): void {
  const W = 320;
  const H = 180;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#05060a';
  ctx.fillRect(0, 0, W, H);

  switch (auId) {
    case 'last-breath': {
      // Corredor inclinado y agrietado + Manos gigantes de W.D. Gaster + Sans 0.0001 HP bloqueando con hueso
      ctx.save();
      ctx.translate(W * 0.5, H * 0.5);
      ctx.rotate(-0.07);
      ctx.fillStyle = '#131926';
      ctx.fillRect(-180, -110, 360, 220);
      // Columnas fracturadas y vitrales rotos cian
      for (let i = -2; i <= 2; i++) {
        ctx.fillStyle = '#1e2c42';
        ctx.fillRect(i * 64 - 16, -80, 28, 120);
        ctx.fillStyle = 'rgba(62, 230, 255, 0.14)';
        ctx.fillRect(i * 64 + 14, -64, 24, 92);
      }
      ctx.restore();

      // Silueta colosal de Gaster y sus dos manos perforadas en la penumbra
      const gBob = Math.sin(timeSec * 2.2) * 4;
      ctx.fillStyle = '#0a0c12';
      ctx.fillRect(148, 18 + gBob * 0.5, 44, 92);
      ctx.fillStyle = '#e8eef7';
      ctx.fillRect(160, 24 + gBob * 0.5, 20, 24);
      ctx.fillStyle = '#05060a';
      ctx.fillRect(164, 30 + gBob * 0.5, 4, 5);
      ctx.fillRect(172, 32 + gBob * 0.5, 4, 4);
      ctx.fillRect(165, 25 + gBob * 0.5, 2, 7); // grieta vertical Gaster

      // Dos manos flotantes con agujeros
      for (const side of [-1, 1]) {
        const hx = 160 + side * 62;
        const hy = 66 + Math.sin(timeSec * 3 + side) * 6;
        ctx.fillStyle = '#f5f0e6';
        ctx.fillRect(hx - 12, hy - 14, 24, 26);
        ctx.fillStyle = '#05060a';
        ctx.fillRect(hx - 4, hy - 5, 8, 8);
        ctx.fillStyle = '#3ee6ff';
        ctx.fillRect(hx - 2, hy - 3, 4, 4);
      }

      // Sans en primer término con corte diagonal y hueso largo cruzado
      ctx.fillStyle = '#255ca3';
      ctx.fillRect(138, 106, 44, 42);
      ctx.fillStyle = '#f5f0e6';
      ctx.fillRect(146, 82, 28, 24);
      ctx.fillStyle = '#ff2438';
      ctx.fillRect(144, 110, 30, 4); // Tajo en el pecho
      ctx.fillStyle = '#3ee6ff';
      ctx.fillRect(162, 90, 5, 5);
      // Hueso bloqueador largo
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(114, 118, 94, 6);
      break;
    }

    case 'disbelief': {
      // Corredor dorado melancólico + Papyrus con chaqueta azul de Sans, lágrimas, ojo naranja y Bastón de Hueso
      ctx.fillStyle = '#2b1c0c';
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = 'rgba(255, 196, 77, 0.16)';
        ctx.fillRect(26 + i * 62, 14, 34, 118);
        ctx.fillStyle = '#120c06';
        ctx.fillRect(62 + i * 62, 0, 22, 180);
      }
      // Polvo flotando en el aire
      ctx.fillStyle = '#d8d2c5';
      for (let p = 0; p < 18; p++) {
        const px = ((p * 47 + Math.floor(timeSec * 18)) % 300) + 10;
        const py = ((p * 29 + Math.floor(timeSec * 9)) % 140) + 16;
        ctx.fillRect(px, py, 2, 2);
      }
      // Papyrus alto en el centro con la chaqueta azul de Sans
      ctx.fillStyle = '#265ea8';
      ctx.fillRect(136, 78, 48, 54);
      ctx.fillStyle = '#e0dcd2';
      ctx.fillRect(134, 74, 52, 7);
      ctx.fillStyle = '#d93829'; // bufanda roja rasgada
      ctx.fillRect(142, 70, 38, 8);
      ctx.fillStyle = '#f5f0e6';
      ctx.fillRect(146, 42, 28, 28);
      // Llama naranja intensa en ojo izquierdo
      const flameH = 8 + Math.round(Math.sin(timeSec * 14) * 3);
      ctx.fillStyle = '#ff8c24';
      ctx.fillRect(151, 52 - flameH * 0.5, 6, flameH);
      // Bastón de Hueso tan alto como Papyrus
      ctx.fillStyle = '#fff9ee';
      ctx.fillRect(194, 28, 7, 134);
      ctx.fillRect(191, 26, 13, 6);
      ctx.fillRect(191, 158, 13, 6);
      break;
    }

    case 'storyshift': {
      // Piedra real y vitrales esmeralda + Chara con capucha verde, lianas luminosas y cuchillos etéreos rojos
      ctx.fillStyle = '#121f18';
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = 'rgba(86, 227, 127, 0.14)';
        ctx.fillRect(36 + i * 72, 16, 40, 114);
      }
      // Lianas mágicas emergiendo del suelo
      ctx.fillStyle = '#4be377';
      for (let v = 0; v < 6; v++) {
        const vx = 44 + v * 46;
        const sway = Math.round(Math.sin(timeSec * 3 + v) * 5);
        ctx.fillRect(vx + sway, 92, 4, 72);
        ctx.fillStyle = '#ffd54a';
        ctx.fillRect(vx + sway - 1, 90, 6, 5);
        ctx.fillStyle = '#4be377';
      }
      // Chara con capucha verde en calma al centro
      ctx.fillStyle = '#3da355';
      ctx.fillRect(140, 88, 40, 48);
      ctx.fillStyle = '#f0cba8';
      ctx.fillRect(146, 62, 28, 26);
      ctx.fillStyle = '#593728';
      ctx.fillRect(144, 56, 32, 10);
      // Cuchillos mágicos rojos flotando en abanico
      ctx.fillStyle = '#ff2e4c';
      for (let k = -2; k <= 2; k++) {
        if (k === 0) continue;
        const kx = 160 + k * 28;
        const ky = 58 + Math.abs(k) * 8 + Math.sin(timeSec * 4 + k) * 4;
        ctx.fillRect(kx, ky, 4, 18);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(kx + 1, ky, 2, 14);
        ctx.fillStyle = '#ff2e4c';
      }
      break;
    }

    case 'underswap': {
      // Corredor frío azulado + Swap!Papyrus en sudadera naranja holgada + pañuelo azul
      ctx.fillStyle = '#0f1c2e';
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = 'rgba(59, 200, 255, 0.15)';
        ctx.fillRect(34 + i * 74, 18, 42, 112);
      }
      // Swap!Papyrus apoyado con sudadera naranja
      ctx.fillStyle = '#e87a24';
      ctx.fillRect(136, 78, 48, 56);
      ctx.fillStyle = '#f5f0e6';
      ctx.fillRect(146, 46, 28, 30);
      ctx.fillStyle = '#ff9838';
      ctx.fillRect(163, 56, 6, 6);
      // Pañuelo azul de Swap!Sans sobre una baldosa cercana
      ctx.fillStyle = '#29a8ff';
      ctx.fillRect(92, 146, 26, 9);
      break;
    }

    case 'dusttale': {
      // Bosque oscuro de Snowdin en tormenta de polvo gris + Murder!Sans encapuchado + Phantom Papyrus flotando
      ctx.fillStyle = '#0c0d14';
      ctx.fillRect(0, 0, W, H);
      // Pinos oscuros
      ctx.fillStyle = '#171924';
      for (let t = 0; t < 7; t++) {
        ctx.fillRect(20 + t * 46, 24, 18, 126);
      }
      // Suelo cubierto de polvo gris
      ctx.fillStyle = '#8e94a3';
      ctx.fillRect(0, 142, W, 38);

      // Phantom Papyrus (solo cabeza fantasmal, ojos rojos, bufanda y guantes flotando sin piernas)
      const pBob = Math.sin(timeSec * 2.5) * 5;
      ctx.fillStyle = 'rgba(220, 225, 235, 0.45)';
      ctx.fillRect(198, 34 + pBob, 24, 24);
      ctx.fillStyle = '#ff2238';
      ctx.fillRect(203, 42 + pBob, 4, 4);
      ctx.fillRect(213, 42 + pBob, 4, 4);
      ctx.fillStyle = '#c92434';
      ctx.fillRect(192, 60 + pBob, 38, 9);
      ctx.fillRect(182, 74 + pBob, 10, 10);
      ctx.fillRect(228, 74 + pBob, 10, 10);

      // Murder!Sans con la capucha puesta y ojo dual rojo + cian
      ctx.fillStyle = '#3c455c';
      ctx.fillRect(118, 74, 48, 34); // capucha
      ctx.fillStyle = '#244673';
      ctx.fillRect(116, 98, 52, 48);
      ctx.fillStyle = '#08090e';
      ctx.fillRect(126, 80, 32, 22);
      ctx.fillStyle = '#ff2238';
      ctx.fillRect(133, 89, 5, 5);
      ctx.fillStyle = '#3ee6ff';
      ctx.fillRect(146, 89, 5, 5);
      ctx.fillStyle = '#ffd54a';
      ctx.fillRect(148, 90, 2, 2);

      // Ventisca diagonal de polvo gris
      ctx.fillStyle = '#cfd4e0';
      for (let s = 0; s < 36; s++) {
        const sx = (s * 37 - Math.floor(timeSec * 90)) % W;
        const sy = (s * 23 + Math.floor(timeSec * 45)) % H;
        ctx.fillRect((sx + W) % W, sy, 3, 2);
      }
      break;
    }

    case 'underfell': {
      // Corredor gótico rojo sangre + Fell!Sans con pelaje, suéter rojo, diente de oro y ojo carmesí
      ctx.fillStyle = '#1c0508';
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = 'rgba(255, 38, 56, 0.2)';
        ctx.fillRect(32 + i * 74, 16, 40, 118);
      }
      ctx.fillStyle = '#101014';
      ctx.fillRect(130, 92, 60, 54);
      ctx.fillStyle = '#c41d2b'; // suéter rojo
      ctx.fillRect(148, 96, 24, 46);
      ctx.fillStyle = '#d4cec3'; // pelaje despeinado de la capucha
      ctx.fillRect(126, 86, 68, 10);
      ctx.fillStyle = '#f5f0e6';
      ctx.fillRect(142, 56, 36, 32);
      // Ojo rojo con parpadeo amarillo + diente de oro
      ctx.fillStyle = Math.floor(timeSec * 8) % 5 === 0 ? '#ffd54a' : '#ff1e2e';
      ctx.fillRect(148, 66, 7, 7);
      ctx.fillStyle = '#ffd54a';
      ctx.fillRect(152, 79, 5, 5);
      break;
    }

    case 'horrortale': {
      // Penumbra total sin NÚCLEO vista entre tablones + Horror!Sans con cráneo roto y Aliza al fondo
      ctx.fillStyle = '#050406';
      ctx.fillRect(0, 0, W, H);
      // Puesto de madera abandonado en Snowdin oscuro
      ctx.fillStyle = '#1d1412';
      ctx.fillRect(68, 72, 130, 74);
      ctx.fillRect(62, 64, 142, 12);
      // Silueta pequeña de Aliza en vestido púrpura temblando a la derecha
      ctx.fillStyle = '#683b82';
      ctx.fillRect(244, 112, 18, 34);
      ctx.fillStyle = '#ccb39b';
      ctx.fillRect(246, 96, 14, 16);
      // Cráneo fracturado de Horror!Sans en primer término oscuro con pupila roja diminuta
      ctx.fillStyle = '#d9d2c7';
      ctx.fillRect(108, 48, 46, 40);
      // Gran agujero oscuro fracturado en el lado derecho de su cráneo
      ctx.fillStyle = '#050406';
      ctx.fillRect(134, 46, 22, 24);
      ctx.fillRect(128, 52, 10, 14);
      // Única pupila roja contraída mirándote
      ctx.fillStyle = '#ff1726';
      ctx.fillRect(118, 65, 4, 4);
      break;
    }

    default: {
      // XTale / Underverse: Vacío de la Doodle Sphere, Cross!Sans, hilos azules de Error, tinta y botón [OVERWRITE]
      ctx.fillStyle = '#0d0b14';
      ctx.fillRect(0, 0, W, H);
      // Hojas flotantes de otros universos atadas por hilos azules de Error
      ctx.fillStyle = '#29b6ff';
      for (let s = 0; s < 6; s++) {
        const sx = 32 + s * 52;
        ctx.fillRect(sx, 0, 1, 74);
        ctx.fillStyle = '#f2efe9';
        ctx.fillRect(sx - 10, 48 + Math.sin(timeSec * 2 + s) * 6, 20, 26);
        ctx.fillStyle = '#29b6ff';
      }
      // Manchas de pintura viva de Ink
      ctx.fillStyle = '#ff4d79';
      ctx.fillRect(42, 134, 24, 8);
      ctx.fillStyle = '#3ee6ff';
      ctx.fillRect(246, 126, 28, 10);

      // Silueta monocroma de Cross!Sans con bufanda en X
      ctx.fillStyle = '#f5f5fa';
      ctx.fillRect(102, 86, 36, 56);
      ctx.fillStyle = '#111218';
      ctx.fillRect(108, 94, 24, 24);

      // Botón púrpura luminoso [OVERWRITE] latiendo
      const pulse = Math.round(Math.sin(timeSec * 5) * 2);
      ctx.fillStyle = '#2b1245';
      ctx.fillRect(166 - pulse, 88 - pulse, 104 + pulse * 2, 34 + pulse * 2);
      ctx.strokeStyle = '#c86bff';
      ctx.lineWidth = 2;
      ctx.strokeRect(166 - pulse, 88 - pulse, 104 + pulse * 2, 34 + pulse * 2);
      ctx.fillStyle = '#e0a6ff';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('[OVERWRITE]', 218, 109);
      break;
    }
  }
}

/**
 * Holograma de la tarjeta digital (three.js → glTF).
 *
 * Arma en el navegador una escena con:
 *  - la tarjeta (frente: foto, nombre, cargo; reverso: logo JENRETT),
 *  - los tres cubos del logo flotando sobre ella,
 *  - una base de luz con un haz que "proyecta" la tarjeta.
 * La exporta como GLB (con animación) para <model-viewer>, que la muestra en 3D
 * y la lleva a realidad aumentada en iPhone (Quick Look) y Android (Scene Viewer/WebXR).
 * Las medidas están en metros: la tarjeta mide ~30 cm de alto sobre la mesa.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";

export interface HoloData {
  first: string;
  last: string;
  title: string;
  photo: string;
  initials: string;
  accent: string;
  /** Tarjeta de la empresa: logo y eslogan en vez de foto y nombre. */
  company?: boolean;
}

const BRAND = { blue: "#0a9ff0", white: "#eef3f7", green: "#93cf2b", cyan: "#0cd6ff", night: "#030c15" };
const FONT = `system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif`;

function loadImage(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/** Ajusta el tamaño de letra para que el texto quepa en el ancho dado. */
function fitText(g: CanvasRenderingContext2D, text: string, weight: number, size: number, maxW: number) {
  let s = size;
  do { g.font = `${weight} ${s}px ${FONT}`; s -= 2; } while (g.measureText(text).width > maxW && s > 20);
}

function cardBase(W: number, H: number) {
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  // Fondo: vidrio oscuro con degradado y cuadrícula técnica
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#0b2236");
  bg.addColorStop(0.55, "#06141f");
  bg.addColorStop(1, "#030c15");
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  g.strokeStyle = "rgba(120,190,255,0.07)";
  g.lineWidth = 2;
  for (let x = 0; x < W; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
  for (let y = 0; y < H; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  // Marco de luz (con margen: las esquinas del panel son redondeadas)
  const m = 46;
  g.shadowColor = BRAND.cyan;
  g.shadowBlur = 28;
  g.strokeStyle = BRAND.cyan;
  g.lineWidth = 6;
  roundRect(g, m, m, W - m * 2, H - m * 2, 46);
  g.stroke();
  g.shadowBlur = 0;
  return { c, g, m };
}

async function frontTexture(d: HoloData) {
  const W = 1024, H = 1400;
  const { c, g, m } = cardBase(W, H);
  const [logo, photo] = await Promise.all([loadImage("/brand/jenrett-lockup.png"), loadImage(d.photo)]);

  // Logo arriba
  if (logo) {
    const lw = 240, lh = (lw * logo.height) / logo.width;
    g.drawImage(logo, (W - lw) / 2, m + 40, lw, lh);
  }

  // Foto grande: ocupa casi todo el ancho de la tarjeta (o iniciales si no hay foto)
  const cx = W / 2;
  const px = m + 34, py = m + 150, pw = W - 2 * (m + 34), ph = 700;
  g.save();
  g.shadowColor = BRAND.cyan; g.shadowBlur = 36;
  roundRect(g, px - 6, py - 6, pw + 12, ph + 12, 40);
  const ring = g.createLinearGradient(px, py, px + pw, py + ph);
  ring.addColorStop(0, BRAND.blue); ring.addColorStop(0.5, BRAND.cyan); ring.addColorStop(1, BRAND.green);
  g.fillStyle = ring; g.fill();
  g.restore();
  g.save();
  roundRect(g, px, py, pw, ph, 34); g.clip();
  if (photo) {
    const s = Math.max(pw / photo.width, ph / photo.height);
    const iw = photo.width * s, ih = photo.height * s;
    g.drawImage(photo, px + (pw - iw) / 2, py + (ph - ih) * 0.35, iw, ih);
  } else {
    g.fillStyle = "#0e3550"; g.fillRect(px, py, pw, ph);
    g.fillStyle = "#e8f0f7"; g.font = `800 260px ${FONT}`;
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(d.initials, cx, py + ph / 2);
  }
  g.restore();

  // Nombre, cargo y dirección
  g.textAlign = "center"; g.textBaseline = "alphabetic";
  g.fillStyle = "#ffffff";
  fitText(g, d.first, 400, 92, W - 180);
  g.fillText(d.first, cx, 1000);
  const lastGrad = g.createLinearGradient(200, 0, W - 200, 0);
  lastGrad.addColorStop(0, "#ffffff"); lastGrad.addColorStop(0.55, "#dff8ff"); lastGrad.addColorStop(1, "#a5da2e");
  g.fillStyle = lastGrad;
  fitText(g, d.last, 800, 104, W - 180);
  g.fillText(d.last, cx, 1100);
  g.fillStyle = "#8fb0c6";
  fitText(g, d.title, 600, 50, W - 160);
  g.fillText(d.title, cx, 1180);
  // Línea y pie
  g.fillStyle = "rgba(12,214,255,0.55)";
  g.fillRect(cx - 70, 1218, 140, 4);
  g.fillStyle = BRAND.cyan; g.font = `700 42px ui-monospace, Menlo, monospace`;
  g.fillText("TARJETA.JENRETT.COM", cx, 1286);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.userData.mimeType = "image/jpeg"; // GLB más liviano
  return t;
}

async function backTexture() {
  const W = 1024, H = 1400;
  const { c, g } = cardBase(W, H);
  const logo = await loadImage("/brand/jenrett-logo.png");
  if (logo) {
    const lw = 640, lh = (lw * logo.height) / logo.width;
    g.drawImage(logo, (W - lw) / 2, H / 2 - lh / 2 - 40, lw, lh);
  }
  g.textAlign = "center";
  g.fillStyle = "#8fb0c6"; g.font = `500 40px ${FONT}`;
  g.fillText("SI PUEDE IMAGINARSE,", W / 2, H / 2 + 220);
  g.fillStyle = "#ffffff"; g.font = `800 46px ${FONT}`;
  g.fillText("PUEDE CONSTRUIRSE.", W / 2, H / 2 + 280);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.userData.mimeType = "image/jpeg";
  return t;
}

function cube(color: string, size: number) {
  const base = new THREE.Color(color);
  return new THREE.Mesh(
    new RoundedBoxGeometry(size, size, size, 4, size * 0.12),
    new THREE.MeshStandardMaterial({ color: base, roughness: 0.3, metalness: 0.05, emissive: base, emissiveIntensity: 0.18 }),
  );
}

/** Construye el holograma y devuelve una URL (blob) del GLB listo para <model-viewer>. */
export async function buildHologram(d: HoloData): Promise<string> {
  const scene = new THREE.Scene();
  const accent = new THREE.Color(d.accent || BRAND.cyan);

  // --- Base de luz (proyector)
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.105, 0.12, 0.018, 64),
    new THREE.MeshStandardMaterial({ color: "#0b1a27", metalness: 0.85, roughness: 0.32 }),
  );
  base.name = "Base";
  base.position.y = 0.009;
  scene.add(base);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.092, 0.0045, 16, 96),
    new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 2.2 }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.0185;
  scene.add(ring);
  const lens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.082, 0.082, 0.003, 64),
    new THREE.MeshStandardMaterial({ color: "#0a2132", emissive: accent, emissiveIntensity: 0.18, roughness: 0.25, metalness: 0.4 }),
  );
  lens.position.y = 0.019;
  scene.add(lens);

  // --- Haz de luz
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.078, 0.06, 64, 1, true),
    new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.09, side: THREE.DoubleSide, depthWrite: false }),
  );
  beam.position.y = 0.05;
  scene.add(beam);

  // --- Tarjeta (frente y reverso)
  const front = d.company ? await backTexture() : await frontTexture(d);
  const CW = 0.26, CH = (CW * 1400) / 1024, CD = 0.006;
  const edge = new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 1.1, roughness: 0.4 });
  const faceMat = (map: THREE.Texture) =>
    new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.85, roughness: 0.35, metalness: 0.1 });
  // Orden de caras de BoxGeometry: +x, -x, +y, -y, +z (frente), -z (reverso)
  const card = new THREE.Mesh(
    new RoundedBoxGeometry(CW, CH, CD, 4, 0.012),
    [edge, edge, edge, edge, faceMat(front), faceMat(front)],  // igual por ambos lados
  );
  card.name = "Tarjeta";
  const cardY = 0.085 + CH / 2;
  card.position.set(0, cardY, 0);
  scene.add(card);

  // --- Cubos del logo, flotando sobre la tarjeta (formación del logo JENRETT)
  const s = 0.034;
  const cubes = [
    // separados de la tarjeta y entre sí (antes se incrustaban en el borde superior)
    { m: cube(BRAND.blue, s), p: new THREE.Vector3(0.032, cardY + CH / 2 + 0.13, 0) },
    { m: cube(BRAND.white, s), p: new THREE.Vector3(-0.032, cardY + CH / 2 + 0.088, 0) },
    { m: cube(BRAND.green, s), p: new THREE.Vector3(0.032, cardY + CH / 2 + 0.046, 0) },
  ];
  const iso = new THREE.Euler(Math.atan(1 / Math.SQRT2), Math.PI / 4, 0);
  cubes.forEach((c, i) => { c.m.name = `Cubo${i}`; c.m.position.copy(c.p); c.m.rotation.copy(iso); scene.add(c.m); });

  // --- Animación suave: la tarjeta flota y los cubos laten (se reproduce en el visor 3D)
  const T = [0, 1.5, 3, 4.5, 6];
  const tracks: THREE.KeyframeTrack[] = [
    new THREE.VectorKeyframeTrack("Tarjeta.position", T, T.flatMap((t) => [0, cardY + Math.sin((t / 6) * Math.PI * 2) * 0.006, 0])),
  ];
  cubes.forEach((c, i) => {
    tracks.push(new THREE.VectorKeyframeTrack(`Cubo${i}.position`, T,
      T.flatMap((t) => [c.p.x, c.p.y + Math.sin((t / 6) * Math.PI * 2 + i * 2.1) * 0.008, c.p.z])));
  });
  const clip = new THREE.AnimationClip("Flotar", 6, tracks);

  const glb = (await new GLTFExporter().parseAsync(scene, { binary: true, animations: [clip], maxTextureSize: 1400 })) as ArrayBuffer;
  return URL.createObjectURL(new Blob([glb], { type: "model/gltf-binary" }));
}

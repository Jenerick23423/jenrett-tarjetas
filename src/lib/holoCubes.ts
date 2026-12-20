/**
 * Holograma de los cubos JENRETT para mostrar sobre la cámara.
 *
 * - Material de holograma propio: bordes brillantes (fresnel), líneas de escaneo,
 *   banda de luz que recorre, parpadeo e "impresión" de abajo hacia arriba.
 * - Proyector: base con anillo de luz, haz y partículas que suben.
 * - Cable de luz con pulso entre los cubos, como en el logo.
 * - Giroscopio: el holograma se queda "quieto en el espacio" al mover el teléfono.
 */
import * as THREE from "three";

const BRAND = { blue: "#1a8fff", white: "#9fdcf0", green: "#7fd42e", cyan: "#0cd6ff" };

const vert = /* glsl */ `
  varying vec3 vN;
  varying vec3 vView;
  varying vec3 vWorld;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorld = wp.xyz;
    vec4 mv = viewMatrix * wp;
    vN = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

const frag = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  uniform float uReveal;   // altura (mundo) hasta donde ya se "imprimió"
  uniform float uOpacity;
  varying vec3 vN;
  varying vec3 vView;
  varying vec3 vWorld;
  float hash(float n) { return fract(sin(n) * 43758.5453); }
  void main() {
    if (vWorld.y > uReveal) discard;
    float fres = pow(1.0 - abs(dot(normalize(vN), normalize(vView))), 2.0);
    float scan = smoothstep(0.7, 1.0, sin(vWorld.y * 70.0 - uTime * 6.0) * 0.5 + 0.5);
    float band = smoothstep(0.12, 0.0, abs(fract(vWorld.y * 0.35 - uTime * 0.28) - 0.5) - 0.38);
    float edge = smoothstep(0.08, 0.0, uReveal - vWorld.y);           // borde de impresión
    float flick = 0.92 + 0.08 * sin(uTime * 37.0) - 0.35 * step(0.985, hash(floor(uTime * 14.0)));
    vec3 col = uColor * (0.35 + fres * 1.5 + scan * 0.22) + vec3(0.75, 0.95, 1.0) * (band * 0.25 + edge * 1.2);
    float a = (0.08 + fres * 0.7 + scan * 0.08 + band * 0.12 + edge) * flick * uOpacity;
    gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
  }
`;

function holoMaterial(color: string) {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uTime: { value: 0 }, uReveal: { value: -10 }, uOpacity: { value: 1 } },
    vertexShader: vert,
    fragmentShader: frag,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}

function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, "rgba(255,255,255,1)");
  grd.addColorStop(0.25, "rgba(140,235,255,.8)");
  grd.addColorStop(0.6, "rgba(12,214,255,.18)");
  grd.addColorStop(1, "rgba(12,214,255,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export interface HoloScene {
  rematerialize(): void;
  setGyro(enabled: boolean): void;
  dispose(): void;
}

export function createHoloScene(canvas: HTMLCanvasElement): HoloScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(52, 1, 0.05, 50);
  camera.rotation.order = "YXZ";

  // Todo el holograma vive en "anchor", delante de la cámara.
  const anchor = new THREE.Group();
  anchor.position.set(0, -0.6, -5.2);
  scene.add(anchor);
  const spin = new THREE.Group();
  anchor.add(spin);

  const glow = glowTexture();
  const cyan = new THREE.Color(BRAND.cyan);
  const revealPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), -10);

  // --- Proyector
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.025, 12, 96),
    new THREE.MeshBasicMaterial({ color: cyan, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  ring.rotation.x = Math.PI / 2;
  anchor.add(ring);
  const ring2 = ring.clone();
  ring2.scale.setScalar(0.72);
  (ring2.material as THREE.MeshBasicMaterial) = (ring.material as THREE.MeshBasicMaterial).clone();
  (ring2.material as THREE.MeshBasicMaterial).opacity = 0.5;
  anchor.add(ring2);
  const pad = new THREE.Mesh(
    new THREE.CircleGeometry(1.25, 64),
    new THREE.MeshBasicMaterial({ map: glow, color: cyan, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  pad.rotation.x = -Math.PI / 2;
  anchor.add(pad);

  // Haz: cono abierto con degradé vertical
  const beamMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uColor: { value: cyan } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform float uTime; uniform vec3 uColor; varying vec2 vUv;
      void main(){ float a = pow(1.0 - vUv.y, 1.6) * 0.32 * (0.85 + 0.15 * sin(vUv.x * 60.0 + uTime * 3.0));
      gl_FragColor = vec4(uColor, a); }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.9, 2.9, 64, 1, true), beamMat);
  beam.position.y = 1.45;
  anchor.add(beam);

  // Partículas que suben desde el proyector
  const N = 260;
  const pPos = new Float32Array(N * 3);
  const pSpeed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const r = Math.sqrt(Math.random()) * 0.95, a = Math.random() * Math.PI * 2;
    pPos.set([Math.cos(a) * r, Math.random() * 3, Math.sin(a) * r], i * 3);
    pSpeed[i] = 0.25 + Math.random() * 0.55;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
  const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({
    map: glow, color: cyan, size: 0.07, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  anchor.add(particles);

  // --- Cubos del logo (formación JENRETT)
  const S = 0.62;
  const iso = new THREE.Euler(Math.atan(1 / Math.SQRT2), Math.PI / 4, 0);
  const defs = [
    { color: BRAND.blue, pos: new THREE.Vector3(0.36, 2.35, 0) },
    { color: BRAND.white, pos: new THREE.Vector3(-0.36, 1.62, 0) },
    { color: BRAND.green, pos: new THREE.Vector3(0.36, 0.89, 0) },
  ];
  const holoMats: THREE.ShaderMaterial[] = [];
  const lineMats: THREE.LineBasicMaterial[] = [];
  const cubes = defs.map((d, i) => {
    const g = new THREE.Group();
    g.position.copy(d.pos);
    const body = new THREE.Group();
    body.rotation.copy(iso);
    const mat = holoMaterial(d.color);
    holoMats.push(mat);
    body.add(new THREE.Mesh(new THREE.BoxGeometry(S, S, S), mat));
    // Aristas nítidas + una grilla interior tenue: lectura de "holograma técnico"
    const lm = new THREE.LineBasicMaterial({ color: d.color, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, clippingPlanes: [revealPlane] });
    lineMats.push(lm);
    body.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(S, S, S)), lm));
    const inner = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(S * 0.55, S * 0.55, S * 0.55)), lm.clone());
    (inner.material as THREE.LineBasicMaterial).opacity = 0.35;
    lineMats.push(inner.material as THREE.LineBasicMaterial);
    body.add(inner);
    g.add(body);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: d.color, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.scale.setScalar(S * 2.6);
    g.add(halo);
    spin.add(g);
    return { g, body, base: d.pos.clone(), phase: i * 2.1 };
  });

  // --- Cable de luz entre los cubos (sale de la cara izquierda del azul, pasa por el blanco y llega al verde)
  const cableMat = new THREE.MeshBasicMaterial({ color: cyan, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, clippingPlanes: [revealPlane] });
  const cable = new THREE.Mesh(new THREE.BufferGeometry(), cableMat);
  spin.add(cable);
  const pulse = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: "#ffffff", transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  pulse.scale.setScalar(0.28);
  spin.add(pulse);
  let curve = new THREE.CatmullRomCurve3([]);
  function updateCable() {
    const [b, w, gr] = cubes.map((c) => c.g.position);
    curve = new THREE.CatmullRomCurve3([
      b.clone().add(new THREE.Vector3(0.38, -0.05, 0.1)),
      b.clone().add(new THREE.Vector3(0.75, -0.3, 0.35)),
      w.clone().add(new THREE.Vector3(0.45, 0.15, 0.45)),
      w.clone().add(new THREE.Vector3(-0.55, -0.15, 0.35)),
      gr.clone().add(new THREE.Vector3(-0.7, 0.05, 0.4)),
      gr.clone().add(new THREE.Vector3(-0.36, -0.1, 0.12)),
    ]);
    cable.geometry.dispose();
    cable.geometry = new THREE.TubeGeometry(curve, 90, 0.016, 8, false);
  }

  // --- Interacción: arrastrar para girar + giroscopio
  let dragYaw = 0, targetYaw = 0, dragging = false, lastX = 0;
  canvas.addEventListener("pointerdown", (e) => { dragging = true; lastX = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", (e) => { if (!dragging) return; targetYaw += (e.clientX - lastX) * 0.01; lastX = e.clientX; });
  canvas.addEventListener("pointerup", () => { dragging = false; });

  let gyro = false;
  let base: { a: number; b: number } | null = null;
  let yaw = 0, pitch = 0;
  function onOrient(e: DeviceOrientationEvent) {
    if (e.alpha == null || e.beta == null) return;
    if (!base) base = { a: e.alpha, b: e.beta };
    let da = e.alpha - base.a;
    if (da > 180) da -= 360;
    if (da < -180) da += 360;
    yaw = THREE.MathUtils.degToRad(da);
    pitch = THREE.MathUtils.degToRad(THREE.MathUtils.clamp(e.beta - base.b, -60, 60));
  }
  function setGyro(on: boolean) {
    gyro = on;
    base = null;
    if (on) addEventListener("deviceorientation", onOrient);
    else removeEventListener("deviceorientation", onOrient);
  }

  // --- Materialización (de abajo hacia arriba)
  let revealStart = performance.now();
  function rematerialize() { revealStart = performance.now(); }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // En pantallas angostas (celular vertical) se aleja un poco para que entre completo.
    const portrait = w / h < 0.7;
    anchor.position.set(0, portrait ? -1.15 : -0.6, portrait ? -7.4 : -5.2);
    camera.updateProjectionMatrix();
  }
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  const timer = new THREE.Timer();
  let raf = 0;
  const worldPos = new THREE.Vector3();
  function frame() {
    raf = requestAnimationFrame(frame);
    timer.update();
    const t = timer.getElapsed();
    const dt = Math.min(timer.getDelta(), 0.05);

    // Cámara: sigue el giroscopio (suavizado) → el holograma queda fijo en el espacio
    camera.rotation.y += ((gyro ? yaw : 0) - camera.rotation.y) * 0.15;
    camera.rotation.x += ((gyro ? pitch : 0) - camera.rotation.x) * 0.15;

    dragYaw += (targetYaw - dragYaw) * 0.12;
    spin.rotation.y = dragYaw + t * 0.25;

    cubes.forEach((c) => {
      c.g.position.y = c.base.y + Math.sin(t * 1.1 + c.phase) * 0.06;
      c.body.rotation.y = iso.y + Math.sin(t * 0.6 + c.phase) * 0.08;
    });
    updateCable();
    const p = (t * 0.35) % 1;
    pulse.position.copy(curve.getPoint(p));
    (pulse.material as THREE.SpriteMaterial).opacity = Math.sin(p * Math.PI);

    // Impresión: sube en ~2.6 s desde la base hasta sobre el cubo azul
    anchor.getWorldPosition(worldPos);
    const k = Math.min(1, (performance.now() - revealStart) / 2600);
    const ease = 1 - Math.pow(1 - k, 3);
    const revealY = worldPos.y - 0.1 + ease * 3.4;
    holoMats.forEach((m) => { m.uniforms.uTime.value = t; m.uniforms.uReveal.value = k >= 1 ? 99 : revealY; });
    revealPlane.constant = k >= 1 ? 99 : revealY;
    beamMat.uniforms.uTime.value = t;
    ring.rotation.z = t * 0.4;
    (ring.material as THREE.MeshBasicMaterial).opacity = 0.75 + Math.sin(t * 3) * 0.2;

    const pos = pGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < N; i++) {
      let y = pos.getY(i) + pSpeed[i] * dt;
      if (y > 3) y = 0;
      pos.setY(i, y);
    }
    pos.needsUpdate = true;

    renderer.render(scene, camera);
  }
  frame();

  return {
    rematerialize,
    setGyro,
    dispose() { cancelAnimationFrame(raf); ro.disconnect(); setGyro(false); renderer.dispose(); },
  };
}

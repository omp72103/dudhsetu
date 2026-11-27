// Procedural low-poly dairy kit for the landing page (no downloaded models).
import * as THREE from 'three';

export const C = {
  milk: 0xfbfdff, cream: 0xfff7e6, teal: 0x0d9488, sky: 0x0ea5e9, butter: 0xfbbf24, grass: 0x4ade80, grassD: 0x16a34a,
  soil: 0x8b5e34, barn: 0xdc2626, roof: 0x7f1d1d, steel: 0xcbd5e1, steelD: 0x94a3b8, white: 0xffffff, dark: 0x0f2a33, glass: 0xe0f2fe,
};
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, ...o });
export const mat = {
  milk: std(C.milk, { roughness: 0.25, emissive: 0xffffff, emissiveIntensity: 0.06 }),
  grass: std(C.grass, { roughness: 0.9, flatShading: true }), grassD: std(C.grassD, { roughness: 0.9, flatShading: true }),
  soil: std(C.soil, { roughness: 1, flatShading: true }), barn: std(C.barn, { flatShading: true }), roof: std(C.roof, { flatShading: true }),
  white: std(C.white, { flatShading: true }), steel: std(C.steel, { metalness: 0.75, roughness: 0.28 }), steelD: std(C.steelD, { metalness: 0.6, roughness: 0.35 }),
  teal: std(C.teal, { roughness: 0.4 }), butter: std(C.butter, { roughness: 0.5 }), dark: std(C.dark, { roughness: 0.6 }),
  road: std(0x64748b, { roughness: 1 }), tyre: std(0x1f2937, { roughness: 0.9 }),
};

export function makeRenderer(canvas, { alpha = true, shadows = false } = {}) {
  const mobile = matchMedia('(max-width: 900px)').matches;
  const r = new THREE.WebGLRenderer({ canvas, antialias: !mobile, alpha, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  if (shadows && !mobile) { r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; }
  return r;
}

export function lights(scene, { shadow = false } = {}) {
  scene.add(new THREE.HemisphereLight(0xe0f7ff, 0x9ad9a0, 1.15));
  const sun = new THREE.DirectionalLight(0xfff4e0, 2.1);
  sun.position.set(6, 10, 7);
  if (shadow) { sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10 }); sun.shadow.bias = -0.0005; }
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0x7dd3fc, 0.9); rim.position.set(-6, 4, -6); scene.add(rim);
  return sun;
}

// Milk drop: a lathe whose profile is round at the bottom and pointed at the top.
export function dropGeometry(seg = 24) {
  // Teardrop: pointed tip at the top, round belly at the bottom.
  const pts = [];
  for (let i = 0; i <= 28; i++) {
    const t = (i / 28) * Math.PI;
    pts.push(new THREE.Vector2(Math.max(0.55 * Math.sin(t) * Math.pow(Math.sin(t / 2), 1.3), 0.0001), 0.7 * Math.cos(t)));
  }
  const g = new THREE.LatheGeometry(pts.reverse(), seg); g.computeVertexNormals(); return g;
}

// Classic Indian aluminium milk can (कॅन)
export function makeCan(scale = 1) {
  const g = new THREE.Group();
  const prof = [[0.42, 0], [0.46, 0.04], [0.46, 0.9], [0.4, 1.02], [0.24, 1.14], [0.2, 1.2], [0.2, 1.28], [0.26, 1.3], [0.26, 1.36], [0, 1.36]].map(([x, y]) => new THREE.Vector2(x, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 32), mat.steel); body.castShadow = true; g.add(body);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.12, 32, 1, true), mat.teal); band.position.y = 0.55; g.add(band);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 8, 20, Math.PI), mat.steelD); handle.position.set(0, 1.36, 0); g.add(handle);
  g.scale.setScalar(scale); return g;
}

// Glass milk bottle with milk inside; returns { group, surface } so the milk top can wave.
export function makeBottle({ label } = {}) {
  const g = new THREE.Group();
  const outer = [[0, 0], [0.62, 0], [0.66, 0.05], [0.68, 1.45], [0.62, 1.7], [0.36, 2.05], [0.3, 2.3], [0.33, 2.36], [0.33, 2.46], [0.3, 2.5]].map(([x, y]) => new THREE.Vector2(x, y));
  const glass = new THREE.Mesh(new THREE.LatheGeometry(outer, 48), new THREE.MeshPhysicalMaterial({ color: C.glass, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.28, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide, depthWrite: false }));
  const milkLevel = 1.55;
  const inner = [[0, 0.04], [0.6, 0.04], [0.63, 0.08], [0.645, milkLevel]].map(([x, y]) => new THREE.Vector2(x, y));
  const milk = new THREE.Mesh(new THREE.LatheGeometry(inner, 48), mat.milk); milk.castShadow = true;
  const surfGeo = new THREE.CircleGeometry(0.645, 48, 0, Math.PI * 2); surfGeo.rotateX(-Math.PI / 2);
  const surface = new THREE.Mesh(surfGeo, mat.milk); surface.position.y = milkLevel;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.16, 32), mat.teal); cap.position.y = 2.46;
  g.add(milk, surface, glass, cap);
  if (label) {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256; const x = cv.getContext('2d');
    const grd = x.createLinearGradient(0, 0, 1024, 0); grd.addColorStop(0, '#0d9488'); grd.addColorStop(1, '#0ea5e9');
    x.fillStyle = grd; x.fillRect(0, 0, 1024, 256);
    x.fillStyle = '#fff'; x.font = '800 112px Sora, Manrope, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(label, 512, 120);
    x.fillStyle = '#fde68a'; x.fillRect(312, 200, 400, 10);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(2, 1);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.69, 0.69, 0.55, 48, 1, true), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 }));
    band.position.y = 0.85; g.add(band);
  }
  const base = surfGeo.attributes.position.array.slice();
  const wave = (t) => {
    const p = surfGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = base[i * 3], z = base[i * 3 + 2];
      p.array[i * 3 + 1] = Math.sin(x * 6 + t * 2.2) * 0.025 + Math.cos(z * 5 + t * 1.7) * 0.02;
    }
    p.needsUpdate = true; surfGeo.computeVertexNormals();
  };
  return { group: g, wave };
}

export function makeTree(h = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.4 * h, 6), mat.soil); trunk.position.y = 0.2 * h;
  const top = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34 * h, 0), mat.grassD); top.position.y = 0.6 * h; top.castShadow = true;
  g.add(trunk, top); return g;
}

export function makeBarn(s = 1) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 1), mat.barn); body.position.y = 0.4; body.castShadow = true;
  const roofShape = new THREE.Shape(); roofShape.moveTo(-0.7, 0); roofShape.lineTo(0, 0.55); roofShape.lineTo(0.7, 0); roofShape.lineTo(-0.7, 0);
  const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(roofShape, { depth: 1.1, bevelEnabled: false }), mat.roof); roof.position.set(0, 0.8, -0.55); roof.castShadow = true;
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 0.02), mat.white); door.position.set(0, 0.25, 0.51);
  const x1 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.02), mat.white); x1.position.set(0, 0.25, 0.53); x1.rotation.z = 0.9;
  const x2 = x1.clone(); x2.rotation.z = -0.9;
  g.add(body, roof, door, x1, x2); g.scale.setScalar(s); return g;
}

// A generic low-poly cow (white with dark patches)
export function makeCow(s = 1) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.45, 0.42), mat.white); body.position.y = 0.55; body.castShadow = true;
  const patch = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 0.44), mat.dark); patch.position.set(0.12, 0.6, 0);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), mat.white); head.position.set(0.58, 0.72, 0);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.24), new THREE.MeshStandardMaterial({ color: 0xf9a8d4 })); snout.position.set(0.76, 0.66, 0);
  const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.12, 5), mat.white); hornL.position.set(0.58, 0.92, 0.1);
  const hornR = hornL.clone(); hornR.position.z = -0.1;
  g.add(body, patch, head, snout, hornL, hornR);
  [[0.3, 0.15], [0.3, -0.15], [-0.3, 0.15], [-0.3, -0.15]].forEach(([x, z]) => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.35, 0.1), mat.white); l.position.set(x, 0.17, z); g.add(l); });
  g.scale.setScalar(s); return g;
}

export function makeTanker() {
  const g = new THREE.Group();
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.62, 0.8), mat.teal); cab.position.set(1.05, 0.55, 0); cab.castShadow = true;
  const win = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.24, 0.66), new THREE.MeshStandardMaterial({ color: 0xbae6fd, metalness: 0.4, roughness: 0.1 })); win.position.set(1.41, 0.68, 0);
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 0.78), mat.dark); chassis.position.set(0.2, 0.26, 0);
  const tank = new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 1.1, 6, 24), mat.steel); tank.rotation.z = Math.PI / 2; tank.position.set(-0.15, 0.72, 0); tank.castShadow = true;
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.405, 0.405, 0.18, 24, 1, true), mat.butter); stripe.rotation.z = Math.PI / 2; stripe.position.set(-0.15, 0.72, 0);
  g.add(cab, win, chassis, tank, stripe);
  const wheels = [];
  [[1.05, 0.42], [1.05, -0.42], [-0.15, 0.42], [-0.15, -0.42], [-0.65, 0.42], [-0.65, -0.42]].forEach(([x, z]) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 14), mat.tyre); w.rotation.x = Math.PI / 2; w.position.set(x, 0.17, z); g.add(w); wheels.push(w);
  });
  g.userData.wheels = wheels; return g;
}

export function makePlant() {
  const g = new THREE.Group();
  const hall = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.2, 1.6), mat.white); hall.position.y = 0.6; hall.castShadow = true;
  const band = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.18, 1.62), mat.teal); band.position.y = 1.1;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.08, 1.7), mat.steelD); roof.position.y = 1.24;
  g.add(hall, band, roof);
  [-0.7, 0.05].forEach((x) => {
    const silo = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 2.2, 24), mat.steel); silo.position.set(x, 1.1, -1.25); silo.castShadow = true;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat.steel); dome.position.set(x, 2.2, -1.25);
    g.add(silo, dome);
  });
  const chim = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 1.4, 12), mat.steelD); chim.position.set(1.0, 1.9, -0.5); g.add(chim);
  return g;
}

export function makeHut(color = 0xfde68a) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.6), new THREE.MeshStandardMaterial({ color, flatShading: true })); body.position.y = 0.25; body.castShadow = true;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.4, 4), mat.roof); roof.position.y = 0.7; roof.rotation.y = Math.PI / 4;
  g.add(body, roof); return g;
}

export function textSprite(text, { bg = '#0d9488', fg = '#ffffff', w = 512, h = 128, font = 700 } = {}) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d');
  x.fillStyle = bg; const r = 40; x.beginPath(); x.roundRect(4, 4, w - 8, h - 8, r); x.fill();
  x.fillStyle = fg; x.font = `${font} ${Math.round(h * 0.42)}px Sora, Manrope, 'Mukta', sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, h / 2 + 2);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false })); s.scale.set(w / h, 1, 1); s.renderOrder = 10; return s;
}

// Pause rendering when the canvas is off-screen or the tab is hidden; honour reduced motion.
export function runLoop(renderer, canvas, frame) {
  let visible = true, stopped = false;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0 });
  io.observe(canvas);
  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    if (stopped || !visible || document.hidden) return;
    frame(reduced ? 0 : clock.getElapsedTime(), clock.getDelta());
  });
  if (reduced) frame(0, 0);
  return () => { stopped = true; io.disconnect(); renderer.setAnimationLoop(null); };
}

export function fit(renderer, camera, canvas) {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}

export function disposeScene(scene) {
  scene.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.map && m.map.dispose(); m.dispose(); });
  });
}

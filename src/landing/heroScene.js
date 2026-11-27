import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { runLoop, fit, disposeScene } from './kit.js';

// Studio product shot: glass milk bottle, steel can and a glass of milk on a glossy podium.
// Physically based materials lit by a studio environment map. A milk drop falls into the glass
// on a loop (ripples + crown), the bottle fills as the page scrolls, the camera drifts with the pointer.
export function createHeroScene(canvas, { compact = false } = {}) {
  const mobile = matchMedia('(max-width: 900px)').matches;
  const hq = !mobile && !compact;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  if (hq) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.85;

  const camera = new THREE.PerspectiveCamera(compact ? 32 : 28, 1, 0.1, 100);
  const camBase = new THREE.Vector3(0.3, 2.6, compact ? 11.5 : 12.8);
  const target = new THREE.Vector3(0.2, 1.15, 0);

  // Lights: soft key from the upper left, teal rim from behind, warm low fill.
  const key = new THREE.DirectionalLight(0xfff6ea, 2.4); key.position.set(-5, 8, 6);
  if (hq) { key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 6; key.shadow.bias = -0.0004; Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 30 }); }
  const rim = new THREE.DirectionalLight(0x5eead4, 1.6); rim.position.set(4, 3, -6);
  const fill = new THREE.DirectionalLight(0xffe4c4, 0.5); fill.position.set(6, 1, 4);
  scene.add(key, rim, fill, new THREE.AmbientLight(0xffffff, 0.08));

  const world = new THREE.Group(); scene.add(world);

  // ---------- Materials ----------
  const glassMat = hq
    ? new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.04, transmission: 1, thickness: 0.35, ior: 1.5, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.2, side: THREE.DoubleSide })
    : new THREE.MeshPhysicalMaterial({ color: 0xe6f4f6, metalness: 0, roughness: 0.05, transparent: true, opacity: 0.22, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide, depthWrite: false });
  const milkMat = new THREE.MeshPhysicalMaterial({ color: 0xfbf8f1, roughness: 0.32, metalness: 0, sheen: 0.8, sheenColor: new THREE.Color(0xffffff), sheenRoughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.25 });
  const steelMat = new THREE.MeshPhysicalMaterial({ color: 0xdfe6ea, metalness: 1, roughness: 0.16, clearcoat: 0.4, clearcoatRoughness: 0.1 });
  const brushedMat = new THREE.MeshStandardMaterial({ color: 0xc9d2d8, metalness: 1, roughness: 0.32 });
  const podiumMat = new THREE.MeshPhysicalMaterial({ color: 0x0b3238, roughness: 0.22, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.08 });

  // ---------- Podium + soft contact shadow ----------
  const podium = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.62, 0.3, 96), podiumMat);
  podium.position.y = -0.16; podium.receiveShadow = true; world.add(podium);
  const edge = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.012, 8, 160), new THREE.MeshBasicMaterial({ color: 0x5eead4, transparent: true, opacity: 0.55 }));
  edge.rotation.x = Math.PI / 2; edge.position.y = 0.002; world.add(edge);
  const shadowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); })();
  const contact = (w, d, x, z, o = 1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: o })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.004, z); world.add(m); return m; };

  // ---------- Glass milk bottle ----------
  const bottle = new THREE.Group(); bottle.position.set(-0.95, 0, -0.15); world.add(bottle);
  const outer = [[0, 0.002], [0.6, 0.002], [0.66, 0.05], [0.68, 0.14], [0.68, 1.5], [0.64, 1.72], [0.42, 2.02], [0.33, 2.28], [0.35, 2.34], [0.35, 2.44], [0.32, 2.47]].map(([x, y]) => new THREE.Vector2(x, y));
  const bottleGlass = new THREE.Mesh(new THREE.LatheGeometry(outer, 96), glassMat); bottleGlass.castShadow = hq; bottle.add(bottleGlass);
  const milkProfile = [[0, 0.06], [0.6, 0.06], [0.635, 0.1], [0.645, 0.2], [0.645, 1]].map(([x, y]) => new THREE.Vector2(x, y));
  const bottleMilk = new THREE.Mesh(new THREE.LatheGeometry(milkProfile, 96), milkMat); bottleMilk.castShadow = hq; bottle.add(bottleMilk);
  const bSurfGeo = new THREE.CircleGeometry(0.643, 64); bSurfGeo.rotateX(-Math.PI / 2);
  const bottleSurf = new THREE.Mesh(bSurfGeo, milkMat); bottle.add(bottleSurf);
  const foil = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.14, 64), new THREE.MeshPhysicalMaterial({ color: 0x14b8a6, metalness: 0.9, roughness: 0.28, clearcoat: 0.6 }));
  foil.position.y = 2.42; bottle.add(foil);
  const foilTop = new THREE.Mesh(new THREE.CircleGeometry(0.37, 64), foil.material); foilTop.rotation.x = -Math.PI / 2; foilTop.position.y = 2.491; bottle.add(foilTop);
  // Printed paper label
  const labelTex = (() => {
    const c = document.createElement('canvas'); c.width = 2048; c.height = 300; const x = c.getContext('2d');
    x.fillStyle = '#fbf7ee'; x.fillRect(0, 0, 2048, 300);
    x.fillStyle = '#0f766e'; x.fillRect(0, 18, 2048, 6); x.fillRect(0, 276, 2048, 6);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#0b3a40'; x.font = '700 112px Sora, Manrope, sans-serif'; x.fillText('DudhSetu', 1024, 128);
    x.fillStyle = '#0f766e'; x.font = '600 42px Manrope, Mukta, sans-serif'; x.fillText('दूधसेतू  ·  FULL CREAM  ·  1 L', 1024, 218);
    x.strokeStyle = '#c9a227'; x.lineWidth = 3; x.beginPath(); x.moveTo(700, 178); x.lineTo(1348, 178); x.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  })();
  const label = new THREE.Mesh(new THREE.CylinderGeometry(0.688, 0.688, 0.62, 96, 1, true), new THREE.MeshPhysicalMaterial({ map: labelTex, roughness: 0.55, clearcoat: 0.2 }));
  label.position.y = 0.88; label.rotation.y = Math.PI * 1.08; bottle.add(label);
  contact(2.4, 2.4, -0.95, -0.15, 0.9);

  // ---------- Stainless steel milk can (कॅन) ----------
  const can = new THREE.Group(); can.position.set(1.15, 0, -1.0); world.add(can);
  const canProf = [[0, 0.002], [0.55, 0.002], [0.6, 0.05], [0.6, 1.12], [0.55, 1.26], [0.3, 1.44], [0.26, 1.52], [0.26, 1.6], [0.33, 1.62], [0.33, 1.7], [0, 1.7]].map(([x, y]) => new THREE.Vector2(x, y));
  const canBody = new THREE.Mesh(new THREE.LatheGeometry(canProf, 96), steelMat); canBody.castShadow = hq; can.add(canBody);
  [0.12, 0.6, 1.08].forEach((y) => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.605, 0.018, 12, 96), brushedMat); r.rotation.x = Math.PI / 2; r.position.y = y; can.add(r); });
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.028, 12, 40, Math.PI), brushedMat); handle.position.y = 1.7; can.add(handle);
  can.scale.setScalar(1.15);
  contact(2.6, 2.6, 1.15, -1.0, 0.85);

  // ---------- Glass of milk with drip, ripples and crown ----------
  const cup = new THREE.Group(); cup.position.set(0.45, 0, 0.95); world.add(cup);
  const cupProf = [[0, 0.002], [0.4, 0.002], [0.43, 0.04], [0.47, 1.0], [0.45, 1.0], [0.41, 0.07], [0, 0.07]].map(([x, y]) => new THREE.Vector2(x, y));
  const cupGlass = new THREE.Mesh(new THREE.LatheGeometry(cupProf, 96), glassMat); cupGlass.castShadow = hq; cup.add(cupGlass);
  const cupLevel = 0.72;
  const cupMilk = new THREE.Mesh(new THREE.LatheGeometry([[0, 0.075], [0.405, 0.075], [0.405 + 0.04 * (cupLevel / 0.95), cupLevel]].map(([x, y]) => new THREE.Vector2(x, y)), 96), milkMat); cup.add(cupMilk);
  const cupR = 0.405 + 0.04 * (cupLevel / 0.95);
  const cSurfGeo = new THREE.CircleGeometry(cupR, 72, 0, Math.PI * 2); cSurfGeo.rotateX(-Math.PI / 2);
  const cupSurf = new THREE.Mesh(cSurfGeo, milkMat); cupSurf.position.y = cupLevel; cup.add(cupSurf);
  contact(1.6, 1.6, 0.45, 0.95, 0.8);
  const drop = new THREE.Mesh(new THREE.SphereGeometry(0.075, 32, 16), milkMat); drop.scale.set(1, 1.35, 1); cup.add(drop);
  const rings = [0, 1, 2].map(() => { const r = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.085, 64), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.2, clearcoat: 1, transparent: true, opacity: 0 })); r.rotation.x = -Math.PI / 2; r.position.y = cupLevel + 0.004; cup.add(r); return r; });
  const crownN = 14;
  const crown = [...Array(crownN)].map((_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.022 + (i % 3) * 0.006, 16, 8), milkMat); m.visible = false; cup.add(m); return { m, a: (i / crownN) * Math.PI * 2, v: 0.9 + (i % 4) * 0.18 }; });
  const sBase = cSurfGeo.attributes.position.array.slice();

  // ---------- Out-of-focus light motes (depth) ----------
  const bokehTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.45, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const BN = compact ? 24 : 46; const bPos = new Float32Array(BN * 3); const bSeed = [];
  for (let i = 0; i < BN; i++) { const r = 4 + Math.random() * 6; const a = Math.random() * Math.PI * 2; bPos.set([Math.cos(a) * r, Math.random() * 5 - 0.5, Math.sin(a) * r - 2], i * 3); bSeed.push(Math.random() * 10); }
  const bGeo = new THREE.BufferGeometry(); bGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
  const bokeh = new THREE.Points(bGeo, new THREE.PointsMaterial({ map: bokehTex, size: 0.55, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending, color: 0x99f6e4 }));
  scene.add(bokeh);

  // ---------- Interaction ----------
  let px = 0, py = 0, tx = 0, ty = 0, scroll = 0, sShown = 0;
  const onPointer = (e) => { tx = (e.clientX / window.innerWidth - 0.5) * 2; ty = (e.clientY / window.innerHeight - 0.5) * 2; };
  window.addEventListener('pointermove', onPointer, { passive: true });
  const onResize = () => fit(renderer, camera, canvas); onResize();
  const ro = new ResizeObserver(onResize); ro.observe(canvas);

  const CYCLE = 3.4;
  const stop = runLoop(renderer, canvas, (t) => {
    px += (tx - px) * 0.04; py += (ty - py) * 0.04; sShown += (scroll - sShown) * 0.08;

    // Bottle fills as you scroll
    const level = 1.2 + sShown * 0.26;
    bottleMilk.scale.y = level; bottleSurf.position.y = level + 0.002;

    // Milk drop cycle into the glass
    const c = (t % CYCLE) / CYCLE;
    const impact = 0.32;
    if (c < impact) { const k = c / impact; drop.visible = true; drop.position.set(0, 3.4 - (3.4 - cupLevel) * k * k, 0); drop.scale.set(1 - k * 0.15, 1.35 + k * 0.5, 1 - k * 0.15); }
    else drop.visible = false;
    const after = c >= impact ? (c - impact) / (1 - impact) : -1;
    rings.forEach((r, i) => {
      const k = after - i * 0.12;
      if (k > 0 && k < 1) { const s = 1 + k * (cupR / 0.085 - 1) * 0.95; r.scale.setScalar(s); r.material.opacity = (1 - k) * 0.85; } else r.material.opacity = 0;
    });
    crown.forEach((p) => {
      const k = after * 2.2;
      if (k > 0 && k < 1) { p.m.visible = true; const d = 0.06 + k * 0.22 * p.v; p.m.position.set(Math.cos(p.a) * d, cupLevel + Math.sin(k * Math.PI) * 0.28 * p.v, Math.sin(p.a) * d); } else p.m.visible = false;
    });
    // Surface ripple
    const amp = after > 0 ? 0.018 * Math.max(0, 1 - after) : 0.002;
    const sp = cSurfGeo.attributes.position;
    for (let i = 0; i < sp.count; i++) { const x = sBase[i * 3], z = sBase[i * 3 + 2]; const d = Math.hypot(x, z); sp.array[i * 3 + 1] = Math.sin(d * 34 - (after > 0 ? after : t) * 18) * amp * (1 - d / cupR); }
    sp.needsUpdate = true; cSurfGeo.computeVertexNormals();
    const bp = bSurfGeo.attributes.position;
    for (let i = 0; i < bp.count; i++) { const x = bp.array[i * 3], z = bp.array[i * 3 + 2]; bp.array[i * 3 + 1] = Math.sin(x * 5 + t * 1.6) * 0.008 + Math.cos(z * 4 + t * 1.2) * 0.006; }
    bp.needsUpdate = true;

    // Bokeh drift
    for (let i = 0; i < BN; i++) bPos[i * 3 + 1] += Math.sin(t * 0.3 + bSeed[i]) * 0.0016;
    bGeo.attributes.position.needsUpdate = true;

    // Camera: slow orbit + pointer parallax + scroll dolly
    const orbit = Math.sin(t * 0.12) * 0.18 + px * 0.22;
    const dist = camBase.z - sShown * 2.2;
    camera.position.set(Math.sin(orbit) * dist + camBase.x, camBase.y - py * 0.35 + sShown * 0.9, Math.cos(orbit) * dist);
    camera.lookAt(target.x, target.y + sShown * 0.25, target.z);
    world.rotation.y = Math.sin(t * 0.18) * 0.06;
    renderer.render(scene, camera);
  });

  return {
    setScroll: (p) => { scroll = Math.max(0, Math.min(1, p)); },
    dispose: () => { stop(); ro.disconnect(); window.removeEventListener('pointermove', onPointer); disposeScene(scene); envTex.dispose(); pmrem.dispose(); renderer.dispose(); },
  };
}

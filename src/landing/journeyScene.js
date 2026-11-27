import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { runLoop, fit, disposeScene } from './kit.js';

// "Architectural model" journey: matte white massing, real steel tanks and silos, a glowing route
// with light pulses flowing village → chilling centre → sangh plant, and a stainless tanker.
// setProgress(0..1) drives a cinematic camera (aerial → follow → rise). `labels` are HTML elements
// pinned to 3D anchor points every frame, so the text stays crisp.
export function createJourneyScene(canvas, { labels = [] } = {}) {
  const mobile = matchMedia('(max-width: 900px)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex; scene.environmentIntensity = 0.6;
  scene.fog = new THREE.Fog(0xe9efee, 26, 60);
  const camera = new THREE.PerspectiveCamera(mobile ? 46 : 36, 1, 0.1, 200);

  const sun = new THREE.DirectionalLight(0xfff8ef, 2.6); sun.position.set(-10, 18, 12);
  sun.castShadow = true; sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048); sun.shadow.radius = 5; sun.shadow.bias = -0.0004;
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 14, bottom: -14, near: 1, far: 60 });
  scene.add(sun, new THREE.HemisphereLight(0xffffff, 0xdfe7e5, 0.9));

  // Materials: architectural clay + real metals + light
  const clay = new THREE.MeshStandardMaterial({ color: 0xf5f7f6, roughness: 0.88 });
  const clay2 = new THREE.MeshStandardMaterial({ color: 0xe8eeec, roughness: 0.9 });
  const sage = new THREE.MeshStandardMaterial({ color: 0xc9ddd2, roughness: 0.95 });
  const trunk = new THREE.MeshStandardMaterial({ color: 0xd3d9d7, roughness: 0.9 });
  const roadM = new THREE.MeshStandardMaterial({ color: 0xcfd8d6, roughness: 0.95, side: THREE.DoubleSide });
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xe4e9ec, metalness: 1, roughness: 0.18, clearcoat: 0.5 });
  const darkGlass = new THREE.MeshPhysicalMaterial({ color: 0x10262c, metalness: 0.2, roughness: 0.08, clearcoat: 1 });
  const tealGlow = new THREE.MeshBasicMaterial({ color: 0x14b8a6, side: THREE.DoubleSide });
  const accent = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.4, metalness: 0.2 });

  const add = (geo, m, x, y, z, { ry = 0, cast = true, recv = true } = {}) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = cast; o.receiveShadow = recv; scene.add(o); return o; };

  // Ground with a faint survey grid
  const gridTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#eef3f2'; x.fillRect(0, 0, 512, 512); x.strokeStyle = 'rgba(15,42,51,.06)'; x.lineWidth = 2; for (let i = 0; i <= 512; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 512); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(512, i); x.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(24, 12); t.anisotropy = 8; return t; })();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 60), new THREE.MeshStandardMaterial({ map: gridTex, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  // Route
  const curve = new THREE.CatmullRomCurve3([[-17, 0, 3], [-11, 0, 0], [-5, 0, 2.2], [1, 0, -0.6], [7, 0, 1.4], [16, 0, -0.4]].map(([x, y, z]) => new THREE.Vector3(x, y, z)), false, 'catmullrom', 0.4);
  const strip = (w, y, m) => {
    const N = 300, pos = [], idx = [];
    for (let i = 0; i <= N; i++) { const u = i / N; const p = curve.getPointAt(u); const tg = curve.getTangentAt(u); const n = new THREE.Vector3(-tg.z, 0, tg.x).normalize().multiplyScalar(w / 2); pos.push(p.x + n.x, y, p.z + n.z, p.x - n.x, y, p.z - n.z); if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const o = new THREE.Mesh(g, m); o.receiveShadow = true; scene.add(o); return o;
  };
  strip(1.7, 0.012, roadM);
  strip(0.08, 0.03, tealGlow);
  // Light pulses travelling the route (milk / data flowing)
  const PULSES = 18;
  const pulseGeo = new THREE.CapsuleGeometry(0.06, 0.34, 4, 12); pulseGeo.rotateZ(Math.PI / 2);
  const pulses = [...Array(PULSES)].map((_, i) => { const m = new THREE.Mesh(pulseGeo, new THREE.MeshBasicMaterial({ color: i % 3 ? 0x14b8a6 : 0xf59e0b })); scene.add(m); return { m, o: i / PULSES }; });

  // Abstract trees
  const tree = (x, z, s = 1) => { add(new THREE.CylinderGeometry(0.05 * s, 0.07 * s, 0.7 * s, 8), trunk, x, 0.35 * s, z); add(new THREE.SphereGeometry(0.42 * s, 24, 16), sage, x, 0.95 * s, z); };
  const house = (x, z, w = 1, d = 0.8, h = 0.7, ry = 0) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), clay); b.position.y = h / 2; b.castShadow = b.receiveShadow = true; g.add(b);
    const sh = new THREE.Shape(); sh.moveTo(-w / 2 - 0.06, 0); sh.lineTo(0, 0.42); sh.lineTo(w / 2 + 0.06, 0); sh.lineTo(-w / 2 - 0.06, 0);
    const r = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: d + 0.12, bevelEnabled: false }), clay2); r.position.set(0, h, -d / 2 - 0.06); r.castShadow = true; g.add(r);
    return g;
  };
  const plate = (x, z, w, d) => add(new THREE.BoxGeometry(w, 0.12, d), clay2, x, 0.06, z, { cast: false });

  // Station 1 — village dairy society
  const S1 = new THREE.Vector3(-14.5, 0, -2.6);
  plate(S1.x, S1.z, 7.5, 4.6);
  const soc = add(new THREE.BoxGeometry(2.2, 1.1, 1.5), clay, S1.x, 0.67, S1.z);
  add(new THREE.BoxGeometry(2.3, 0.08, 1.6), accent, S1.x, 1.26, S1.z);
  add(new THREE.CapsuleGeometry(0.28, 0.9, 8, 24), steel, S1.x + 1.6, 0.42, S1.z + 0.3, {}).rotation.z = Math.PI / 2;
  [[-2.6, 0.9], [-2.4, -1.2], [2.6, -1.3], [-0.9, -1.6], [1.0, 1.6]].forEach(([dx, dz], i) => house(S1.x + dx, S1.z + dz, 0.9 + (i % 2) * 0.2, 0.75, 0.6, i * 0.4));
  [[-3.4, 2], [3.4, 1.4], [3.2, -2.4], [-3.5, -2.3], [0.2, 2.3]].forEach(([dx, dz]) => tree(S1.x + dx, S1.z + dz, 0.9));
  // milk cans at the society
  [0, 0.35, 0.7].forEach((d) => { const c = add(new THREE.CylinderGeometry(0.13, 0.15, 0.4, 24), steel, S1.x - 0.4 + d, 0.32, S1.z + 1.05); c.castShadow = true; });

  // Station 2 — chilling centre (BMC)
  const S2 = new THREE.Vector3(-0.6, 0, -3.6);
  plate(S2.x, S2.z, 6, 3.8);
  add(new THREE.BoxGeometry(2.6, 1.2, 1.8), clay, S2.x - 0.8, 0.72, S2.z - 0.2);
  add(new THREE.BoxGeometry(2.7, 0.06, 1.9), accent, S2.x - 0.8, 1.35, S2.z - 0.2);
  const tankB = add(new THREE.CapsuleGeometry(0.55, 1.6, 10, 32), steel, S2.x + 1.5, 0.75, S2.z + 0.2); tankB.rotation.z = Math.PI / 2;
  [-0.6, 0.6].forEach((dx) => add(new THREE.BoxGeometry(0.12, 0.3, 0.9), clay2, S2.x + 1.5 + dx, 0.2, S2.z + 0.2));
  add(new THREE.CylinderGeometry(0.06, 0.06, 1.6, 12), steel, S2.x + 0.3, 1.1, S2.z + 0.2).rotation.z = Math.PI / 2;
  [[-3, 1.4], [2.8, -1.6], [-2.6, -1.6]].forEach(([dx, dz]) => tree(S2.x + dx, S2.z + dz, 1));

  // Station 3 — sangh plant
  const S3 = new THREE.Vector3(13.2, 0, -3.8);
  plate(S3.x, S3.z, 9, 6);
  add(new THREE.BoxGeometry(4.2, 1.6, 2.6), clay, S3.x - 1, 0.92, S3.z + 0.3);
  add(new THREE.BoxGeometry(2.2, 2.4, 1.8), clay, S3.x + 2, 1.32, S3.z - 0.4);
  add(new THREE.BoxGeometry(4.3, 0.08, 2.7), accent, S3.x - 1, 1.76, S3.z + 0.3);
  [-2.4, -1.2, 0].forEach((dx) => { add(new THREE.CylinderGeometry(0.55, 0.55, 3.6, 40), steel, S3.x + dx, 1.92, S3.z - 2.0); add(new THREE.SphereGeometry(0.55, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), steel, S3.x + dx, 3.72, S3.z - 2.0); });
  add(new THREE.CylinderGeometry(0.16, 0.2, 4.6, 20), clay2, S3.x + 3, 2.42, S3.z - 1.4);
  add(new THREE.BoxGeometry(1.6, 0.5, 0.6), clay2, S3.x - 1, 0.37, S3.z + 1.9);
  [[-4.2, 2.2], [4.2, 2.2], [4.3, -2.6], [-4.4, -1.4], [1.6, 2.6]].forEach(([dx, dz]) => tree(S3.x + dx, S3.z + dz, 1.1));

  // Scattered trees along the route
  for (let i = 0; i < 22; i++) { const u = (i + 0.5) / 22; const p = curve.getPointAt(u); const side = i % 2 ? 1 : -1; tree(p.x + ((i * 37) % 7) / 10, p.z + side * (2.6 + ((i * 13) % 5) / 3), 0.7 + ((i * 7) % 4) / 10); }

  // Light beams marking stations
  const beamMat = new THREE.MeshBasicMaterial({ color: 0x5eead4, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide });
  const beams = [S1, S2, S3].map((s) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.55, 9, 32, 1, true), beamMat.clone()); b.position.set(s.x, 4.5, s.z); scene.add(b); return b; });

  // Tanker: white cab, dark glazing, polished steel tank
  const truck = new THREE.Group(); scene.add(truck);
  const tPart = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; truck.add(o); return o; };
  tPart(new THREE.BoxGeometry(2.7, 0.16, 0.86), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 }), 0.1, 0.3, 0);
  tPart(new THREE.BoxGeometry(0.78, 0.74, 0.86), clay, 1.12, 0.72, 0);
  tPart(new THREE.BoxGeometry(0.06, 0.32, 0.74), darkGlass, 1.52, 0.86, 0);
  [-0.44, 0.44].forEach((z) => tPart(new THREE.BoxGeometry(0.4, 0.26, 0.02), darkGlass, 1.16, 0.86, z));
  tPart(new THREE.BoxGeometry(0.8, 0.06, 0.88), accent, 1.12, 1.1, 0);
  const tank = tPart(new THREE.CapsuleGeometry(0.43, 1.35, 10, 40), steel, -0.25, 0.82, 0); tank.rotation.z = Math.PI / 2;
  const wheels = [];
  [[1.1, 0.44], [1.1, -0.44], [-0.2, 0.44], [-0.2, -0.44], [-0.75, 0.44], [-0.75, -0.44]].forEach(([x, z]) => { const w = tPart(new THREE.CylinderGeometry(0.19, 0.19, 0.14, 24), new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 }), x, 0.19, z); w.rotation.x = Math.PI / 2; wheels.push(w); });

  // ---------- Camera choreography ----------
  let progress = 0, shown = 0;
  const onResize = () => fit(renderer, camera, canvas); onResize();
  const ro = new ResizeObserver(onResize); ro.observe(canvas);
  const ease = (x) => x * x * (3 - 2 * x);
  const lerpV = (a, b, k) => new THREE.Vector3().lerpVectors(a, b, k);
  const tp = new THREE.Vector3(), ahead = new THREE.Vector3(), v = new THREE.Vector3();
  const anchors = [S1.clone().setY(2.4), S2.clone().setY(2.4), S3.clone().setY(4.6)];

  const stop = runLoop(renderer, canvas, (t) => {
    shown += (progress - shown) * 0.07;
    const p = shown;
    const u = 0.09 + ease(Math.min(1, Math.max(0, (p - 0.06) / 0.88))) * 0.87;
    curve.getPointAt(u, tp); curve.getPointAt(Math.min(u + 0.004, 1), ahead);
    truck.position.copy(tp); truck.position.y = 0.012 + Math.sin(t * 14) * 0.006;
    truck.lookAt(ahead.x, truck.position.y, ahead.z); truck.rotateY(-Math.PI / 2);
    wheels.forEach((w) => { w.rotation.y = -u * 400; });

    pulses.forEach((q, i) => {
      const k = (q.o + t * 0.035) % 1; curve.getPointAt(k, v);
      q.m.position.set(v.x, 0.09, v.z); curve.getTangentAt(k, ahead); q.m.rotation.y = Math.atan2(-ahead.z, ahead.x);
      const near = Math.max(0, 1 - Math.abs(k - u) * 12); q.m.scale.set(1 + near * 0.8, 1, 1);
    });
    const active = p < 0.33 ? 0 : p < 0.66 ? 1 : 2;
    beams.forEach((b, i) => { b.material.opacity += ((i === active ? 0.22 : 0.05) - b.material.opacity) * 0.08; b.scale.x = b.scale.z = 1 + Math.sin(t * 2 + i) * 0.04; });

    // aerial (p=0) → follow (0.15..0.85) → rise over the plant (p=1)
    const followOff = mobile ? new THREE.Vector3(-3, 13, 17) : new THREE.Vector3(-8.5, 7.5, 14.5);
    const aerialPos = new THREE.Vector3(-6, 19, 22), aerialLook = new THREE.Vector3(-2, 0, -1);
    const endPos = new THREE.Vector3(S3.x - 9, 10, S3.z + 15), endLook = new THREE.Vector3(S3.x - 1, 1.2, S3.z);
    const followPos = tp.clone().add(followOff);
    const followLook = tp.clone().add(mobile ? new THREE.Vector3(1, 0, 1.3) : new THREE.Vector3(4.2, 0.4, -1.6));
    let pos, look;
    if (p < 0.15) { const k = ease(p / 0.15); pos = lerpV(aerialPos, followPos, k); look = lerpV(aerialLook, followLook, k); }
    else if (p < 0.85) { pos = followPos; look = followLook; }
    else { const k = ease((p - 0.85) / 0.15); pos = lerpV(followPos, endPos, k); look = lerpV(followLook, endLook, k); }
    camera.position.copy(pos); camera.position.x += Math.sin(t * 0.25) * 0.25; camera.position.y += Math.sin(t * 0.33) * 0.12;
    camera.lookAt(look);
    sun.position.set(tp.x - 10, 18, tp.z + 12); sun.target.position.copy(tp); sun.target.updateMatrixWorld();
    renderer.render(scene, camera);

    // Pin HTML labels to 3D anchors
    const w = canvas.clientWidth, h = canvas.clientHeight;
    labels.forEach((el, i) => {
      if (!el) return;
      v.copy(anchors[i]).project(camera);
      const vis = v.z < 1 && v.x > -1.1 && v.x < 1.1 && v.y > -1.1 && v.y < 1.1;
      const half = (el.offsetWidth || 120) / 2 + 8; const sx = Math.min(w - half, Math.max(half, (v.x * 0.5 + 0.5) * w));
      el.style.transform = `translate(-50%, -100%) translate(${sx}px, ${(-v.y * 0.5 + 0.5) * h}px)`;
      el.style.opacity = vis ? (i === active ? '1' : '0.55') : '0';
      el.classList.toggle('on', i === active);
    });
  });

  return {
    setProgress: (x) => { progress = Math.max(0, Math.min(1, x)); },
    dispose: () => { stop(); ro.disconnect(); disposeScene(scene); envTex.dispose(); pmrem.dispose(); renderer.dispose(); },
  };
}

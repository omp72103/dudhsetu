import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { runLoop, fit, disposeScene } from './kit.js';

// Studio product shot driven by scroll: the cap comes off, the bottle lifts and tilts, a milk stream
// pours into the glass (level rises, ripples + splash at the impact point), the camera orbits in close
// and finally rises over the set. Milk inside the bottle stays level in world space while it tilts
// (clipping plane + double-sided volume), so it reads as real liquid, not a solid.
export function createHeroScene(canvas, { compact = false } = {}) {
  const mobile = matchMedia('(max-width: 900px)').matches;
  const hq = !mobile && !compact;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.localClippingEnabled = true;
  if (hq) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;
  scene.environment = envTex; scene.environmentIntensity = 0.85;
  const camera = new THREE.PerspectiveCamera(compact ? 32 : 30, 1, 0.1, 100);

  const key = new THREE.DirectionalLight(0xfff6ea, 2.4); key.position.set(-5, 9, 6);
  if (hq) { key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 6; key.shadow.bias = -0.0004; Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 }); }
  const rim = new THREE.DirectionalLight(0x5eead4, 1.6); rim.position.set(4, 3, -6);
  const fill = new THREE.DirectionalLight(0xffe4c4, 0.55); fill.position.set(6, 1, 4);
  scene.add(key, rim, fill, new THREE.AmbientLight(0xffffff, 0.08));
  const world = new THREE.Group(); scene.add(world);

  // ---------- Materials ----------
  const glassMat = hq
    ? new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.04, transmission: 1, thickness: 0.35, ior: 1.5, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.2, side: THREE.DoubleSide })
    : new THREE.MeshPhysicalMaterial({ color: 0xe6f4f6, roughness: 0.05, transparent: true, opacity: 0.22, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide, depthWrite: false });
  const milkProps = { color: 0xfbf8f1, roughness: 0.3, sheen: 0.8, sheenColor: new THREE.Color(0xffffff), sheenRoughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.22 };
  const milkMat = new THREE.MeshPhysicalMaterial(milkProps);
  const bottlePlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1);
  const cupPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0.3);
  const bottleMilkMat = new THREE.MeshPhysicalMaterial({ ...milkProps, side: THREE.DoubleSide, clippingPlanes: [bottlePlane] });
  const cupMilkMat = new THREE.MeshPhysicalMaterial({ ...milkProps, clippingPlanes: [cupPlane] });
  const steelMat = new THREE.MeshPhysicalMaterial({ color: 0xdfe6ea, metalness: 1, roughness: 0.16, clearcoat: 0.4, clearcoatRoughness: 0.1 });
  const brushedMat = new THREE.MeshStandardMaterial({ color: 0xc9d2d8, metalness: 1, roughness: 0.32 });
  const podiumMat = new THREE.MeshPhysicalMaterial({ color: 0x0b3238, roughness: 0.3, metalness: 0.1, clearcoat: 0.6, clearcoatRoughness: 0.2, envMapIntensity: 0.35 });
  const V2 = (a) => a.map(([x, y]) => new THREE.Vector2(x, y));

  // ---------- Podium ----------
  const podium = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.62, 0.3, 96), podiumMat);
  podium.position.y = -0.16; podium.receiveShadow = true; world.add(podium);
  const edge = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.012, 8, 160), new THREE.MeshBasicMaterial({ color: 0x5eead4, transparent: true, opacity: 0.55 }));
  edge.rotation.x = Math.PI / 2; edge.position.y = 0.002; world.add(edge);
  const shadowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); })();
  const contact = (w, x, z, o = 1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: o })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.004, z); world.add(m); return m; };

  // ---------- Glass milk bottle (origin = base centre) ----------
  const REST = new THREE.Vector3(-0.95, 0, -0.15);
  const bottle = new THREE.Group(); bottle.position.copy(REST); world.add(bottle);
  const bottleGlass = new THREE.Mesh(new THREE.LatheGeometry(V2([[0, 0.002], [0.6, 0.002], [0.66, 0.05], [0.68, 0.14], [0.68, 1.5], [0.64, 1.72], [0.42, 2.02], [0.33, 2.28], [0.35, 2.34], [0.35, 2.44], [0.32, 2.47], [0.29, 2.47], [0.29, 2.3]]), 96), glassMat);
  bottleGlass.castShadow = hq; bottle.add(bottleGlass);
  const bottleMilk = new THREE.Mesh(new THREE.LatheGeometry(V2([[0, 0.06], [0.6, 0.06], [0.635, 0.1], [0.645, 0.2], [0.645, 1.5], [0.61, 1.7], [0.4, 1.99], [0.27, 2.27], [0.27, 2.44], [0, 2.44]]), 96), bottleMilkMat);
  bottle.add(bottleMilk);
  const cap = new THREE.Group(); cap.position.y = 2.42; bottle.add(cap);
  const capMat = new THREE.MeshPhysicalMaterial({ color: 0x14b8a6, metalness: 0.9, roughness: 0.28, clearcoat: 0.6, transparent: true });
  cap.add(new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.14, 64), capMat));
  const capTop = new THREE.Mesh(new THREE.CircleGeometry(0.37, 64), capMat); capTop.rotation.x = -Math.PI / 2; capTop.position.y = 0.071; cap.add(capTop);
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
  const bShadow = contact(2.4, REST.x, REST.z, 0.9);

  // ---------- Steel milk can ----------
  const can = new THREE.Group(); can.position.set(1.25, 0, -1.05); world.add(can);
  const canBody = new THREE.Mesh(new THREE.LatheGeometry(V2([[0, 0.002], [0.55, 0.002], [0.6, 0.05], [0.6, 1.12], [0.55, 1.26], [0.3, 1.44], [0.26, 1.52], [0.26, 1.6], [0.33, 1.62], [0.33, 1.7], [0, 1.7]]), 96), steelMat);
  canBody.castShadow = hq; can.add(canBody);
  [0.12, 0.6, 1.08].forEach((y) => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.605, 0.018, 12, 96), brushedMat); r.rotation.x = Math.PI / 2; r.position.y = y; can.add(r); });
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.028, 12, 40, Math.PI), brushedMat); handle.position.y = 1.7; can.add(handle);
  can.scale.setScalar(1.15); contact(2.6, 1.25, -1.05, 0.85);

  // ---------- Glass (origin = base centre; world y = local y) ----------
  const CUP = new THREE.Vector3(0.55, 0, 0.95);
  const cup = new THREE.Group(); cup.position.copy(CUP); world.add(cup);
  const cupGlass = new THREE.Mesh(new THREE.LatheGeometry(V2([[0, 0.002], [0.4, 0.002], [0.43, 0.04], [0.47, 1.0], [0.45, 1.0], [0.41, 0.07], [0, 0.07]]), 96), glassMat);
  cupGlass.castShadow = hq; cup.add(cupGlass);
  const cupMilk = new THREE.Mesh(new THREE.LatheGeometry(V2([[0, 0.075], [0.405, 0.075], [0.448, 0.985]]), 96), cupMilkMat); cup.add(cupMilk);
  const cupR = (y) => 0.405 + 0.043 * ((y - 0.075) / 0.91);
  const sGeo = new THREE.CircleGeometry(1, 80, 0, Math.PI * 2); sGeo.rotateX(-Math.PI / 2);
  const sBase = sGeo.attributes.position.array.slice();
  const surf = new THREE.Mesh(sGeo, milkMat); cup.add(surf);
  contact(1.6, CUP.x, CUP.z, 0.8);
  const rings = [0, 1, 2].map(() => { const r = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.07, 64), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.2, clearcoat: 1, transparent: true, opacity: 0, depthWrite: false })); r.rotation.x = -Math.PI / 2; cup.add(r); return r; });
  const SPL = 36; const splashGeo = new THREE.SphereGeometry(1, 12, 8);
  const splash = [...Array(SPL)].map(() => { const m = new THREE.Mesh(splashGeo, milkMat); m.visible = false; cup.add(m); return { m, life: 0, v: new THREE.Vector3() }; });
  const foam = [...Array(14)].map((_, i) => { const m = new THREE.Mesh(splashGeo, milkMat); m.scale.setScalar(0.014 + (i % 3) * 0.006); cup.add(m); return { m, a: (i / 14) * Math.PI * 2, r: 0.55 + ((i * 7) % 5) / 14, s: 0.2 + (i % 4) * 0.08 }; });

  // ---------- Milk stream (tube rebuilt every frame along a ballistic arc) ----------
  const SEG = 56, RAD = 12;
  const stPos = new Float32Array((SEG + 1) * (RAD + 1) * 3);
  const stIdx = [];
  for (let i = 0; i < SEG; i++) for (let j = 0; j < RAD; j++) { const a = i * (RAD + 1) + j, b = a + RAD + 1; stIdx.push(a, b, a + 1, b, b + 1, a + 1); }
  const stGeo = new THREE.BufferGeometry(); stGeo.setAttribute('position', new THREE.BufferAttribute(stPos, 3)); stGeo.setIndex(stIdx);
  const stream = new THREE.Mesh(stGeo, milkMat); stream.frustumCulled = false; stream.visible = false; world.add(stream);
  const headDrop = new THREE.Mesh(splashGeo, milkMat); headDrop.visible = false; world.add(headDrop);

  // ---------- Condensation: cold milk → tiny water beads on the glass and bottle ----------
  const dropMat = hq
    ? new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, transmission: 1, thickness: 0.03, ior: 1.33, clearcoat: 1 })
    : new THREE.MeshPhysicalMaterial({ color: 0xf0fbff, roughness: 0.04, transparent: true, opacity: 0.6, clearcoat: 1, depthWrite: false });
  const dropGeo = new THREE.SphereGeometry(1, 10, 8);
  let seedR = 11; const rr = () => { seedR = (seedR * 16807) % 2147483647; return seedR / 2147483647; };
  const beads = (group, n, radiusAt, y0, y1, skip) => {
    const m = new THREE.InstancedMesh(dropGeo, dropMat, n); const o = new THREE.Object3D(); let i = 0;
    while (i < n) {
      const y = y0 + rr() * (y1 - y0); if (skip && skip(y)) continue;
      const a = rr() * Math.PI * 2; const r = radiusAt(y) + 0.004; const sz = 0.005 + Math.pow(rr(), 3) * 0.02;
      o.position.set(Math.cos(a) * r, y, Math.sin(a) * r); o.rotation.set(0, -a, 0); o.scale.set(sz * 0.55, sz * 1.15, sz);
      o.updateMatrix(); m.setMatrixAt(i++, o.matrix);
    }
    group.add(m); return m;
  };
  beads(cup, hq ? 170 : 70, (y) => 0.43 + 0.04 * y, 0.08, 0.96);
  beads(bottle, hq ? 230 : 90, () => 0.68, 0.14, 1.5, (y) => y > 0.55 && y < 1.21);
  const drips = [0, 1, 2, 3].map((i) => { const d = new THREE.Mesh(dropGeo, dropMat); d.scale.set(0.012, 0.03, 0.014); cup.add(d); return { d, a: 0.6 + i * 0.9, sp: 0.05 + i * 0.018, off: i * 0.27 }; });

  // ---------- Soft light beam from above ----------
  const beamTex = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.35, 'rgba(200,255,245,.35)'); g.addColorStop(1, 'rgba(200,255,245,0)'); x.fillStyle = g; x.fillRect(0, 0, 4, 256); return new THREE.CanvasTexture(c); })();
  const beam = new THREE.Mesh(new THREE.ConeGeometry(2.6, 9, 64, 1, true), new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  beam.position.set(0, 4.6, 0); world.add(beam);

  // ---------- Bokeh ----------
  const bokehTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.45, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const BN = compact ? 24 : 46; const bPos = new Float32Array(BN * 3); const bSeed = [];
  for (let i = 0; i < BN; i++) { const r = 4 + Math.random() * 7; const a = Math.random() * Math.PI * 2; bPos.set([Math.cos(a) * r, Math.random() * 6 - 0.5, Math.sin(a) * r - 2], i * 3); bSeed.push(Math.random() * 10); }
  const bGeo = new THREE.BufferGeometry(); bGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
  scene.add(new THREE.Points(bGeo, new THREE.PointsMaterial({ map: bokehTex, size: 0.55, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending, color: 0x99f6e4 })));

  // ---------- Choreography helpers ----------
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const ss = (a, b, x) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const lerp = (a, b, k) => a + (b - a) * k;
  // camera keyframes: progress, azimuth, distance, height, target
  const KF = [
    [0.0, 0.0, 12.8, 2.7, [0.2, 1.15, 0.0]],
    [0.28, 0.42, 9.6, 3.2, [-0.4, 1.55, 0.55]],
    [0.52, 0.7, 8.1, 2.7, [0.05, 1.45, 0.8]],
    [0.76, 0.5, 8.2, 2.3, [0.35, 1.0, 0.6]],
    [1.0, -0.3, 13.5, 6.8, [0.2, 0.7, 0.0]],
  ];
  const camAt = (p) => {
    let i = 0; while (i < KF.length - 2 && p > KF[i + 1][0]) i++;
    const a = KF[i], b = KF[i + 1]; const k = ss(a[0], b[0], p);
    return { az: lerp(a[1], b[1], k), d: lerp(a[2], b[2], k), h: lerp(a[3], b[3], k), t: a[4].map((v, j) => lerp(v, b[4][j], k)) };
  };
  const THETA = THREE.MathUtils.degToRad(102);
  const MOUTH_L = 2.47;
  const pourMouth = new THREE.Vector3(CUP.x - 0.38, 2.1, CUP.z);
  const pourPos = new THREE.Vector3(pourMouth.x - Math.sin(THETA) * MOUTH_L, pourMouth.y - Math.cos(THETA) * MOUTH_L, pourMouth.z);
  const impV = new THREE.Vector3(), mouthW = new THREE.Vector3(), dirW = new THREE.Vector3(), tmp = new THREE.Vector3(), pts = [...Array(SEG + 1)].map(() => new THREE.Vector3());
  const G = 4.6, V0 = 0.5;

  // ---------- Interaction ----------
  let px = 0, py = 0, tx = 0, ty = 0, prog = 0, shown = 0, lastT = 0, sp = 0, autoClock = 0, prevAc = 0;
  const CYCLE = 13.5; // autoplay loop length (s) while the page sits at the top
  const onPointer = (e) => { tx = (e.clientX / window.innerWidth - 0.5) * 2; ty = (e.clientY / window.innerHeight - 0.5) * 2; };
  window.addEventListener('pointermove', onPointer, { passive: true });
  const onResize = () => fit(renderer, camera, canvas); onResize();
  const ro = new ResizeObserver(onResize); ro.observe(canvas);

  const stop = runLoop(renderer, canvas, (t) => {
    const dt = Math.min(0.05, Math.max(0, t - lastT)); lastT = t;
    px += (tx - px) * 0.04; py += (ty - py) * 0.04;
    // Autoplay: at the top of the page the pour plays by itself and loops with a short fade;
    // as soon as the visitor scrolls, the scroll position drives everything.
    const auto = prog < 0.02;
    let target = prog, fade = 0;
    if (auto) {
      autoClock += dt; const ac = autoClock % CYCLE;
      if (ac < prevAc) shown = 0; prevAc = ac;
      target = ac < 1.4 ? 0.0 : ac < 9.6 ? lerp(0.0, 0.88, (ac - 1.4) / 8.2) : 0.88;
      fade = ac > CYCLE - 0.7 ? ss(CYCLE - 0.7, CYCLE - 0.2, ac) : ac < 0.5 ? 1 - ss(0, 0.5, ac) : 0;
      if (autoClock < 0.5) fade = 0;
    } else { autoClock = 0; prevAc = 0; }
    canvas.style.opacity = String(1 - fade * 0.96);
    shown += (target - shown) * (1 - Math.exp(-dt * (auto ? 9 : 5.5))); if (Math.abs(target - shown) < 0.0005) shown = target;
    sp += (prog - sp) * (1 - Math.exp(-dt * 5.5));
    const p = shown;
    scene.environmentRotation.y = t * 0.05;
    beam.material.opacity = 0.18 + Math.sin(t * 0.7) * 0.04;
    drips.forEach((q) => { const k = ((t * q.sp + q.off) % 1); const y = 0.92 - k * 0.8; q.d.position.set(Math.cos(q.a) * (0.434 + 0.04 * y), y, Math.sin(q.a) * (0.434 + 0.04 * y)); q.d.visible = k < 0.96; });

    // Phases
    const capK = ss(0.08, 0.17, p);
    const tiltK = ss(0.14, 0.3, p) * (1 - ss(0.7, 0.84, p));
    const head = ss(0.27, 0.33, p), tail = ss(0.66, 0.71, p);
    const pourK = ss(0.3, 0.68, p);
    const level = lerp(0.3, 0.88, pourK);
    const fillB = 1 - 0.55 * pourK;

    // Cap lifts off, floats aside and fades
    cap.position.set(capK * 0.9, 2.42 + capK * 0.9, capK * 0.3); cap.rotation.z = -capK * 1.2; capMat.opacity = 1 - ss(0.12, 0.2, p); cap.visible = capMat.opacity > 0.01;

    // Bottle lifts on an arc and tilts over the glass
    bottle.position.lerpVectors(REST, pourPos, tiltK); bottle.position.y += Math.sin(tiltK * Math.PI) * 0.5;
    bottle.rotation.z = -THETA * tiltK; bottle.updateMatrixWorld();
    bShadow.material.opacity = 0.9 * (1 - ss(0.0, 0.4, tiltK));
    mouthW.set(0, MOUTH_L, 0).applyMatrix4(bottle.matrixWorld);
    dirW.set(0, 1, 0).applyQuaternion(bottle.quaternion).normalize();
    const baseW = tmp.set(0, 0, 0).applyMatrix4(bottle.matrixWorld).y;
    const upright = baseW + 0.06 + 1.44 * fillB;
    bottlePlane.constant = lerp(upright, mouthW.y + 0.06 + 0.5 * fillB, ss(0.25, 0.85, tiltK));

    // Cup level + surface (world == local y for the cup)
    cupPlane.constant = level;
    const r = cupR(level); surf.position.y = level; surf.scale.set(r, 1, r);

    // Stream along a ballistic arc from the mouth to the surface
    const pouring = head > tail && tiltK > 0.85;
    let impact = null;
    if (pouring) {
      const h = mouthW.y - level; const a = 0.5 * G, b = -dirW.y * V0;
      const T = (-b + Math.sqrt(b * b + 4 * a * h)) / (2 * a);
      const u0 = tail, u1 = head;
      for (let i = 0; i <= SEG; i++) {
        const u = lerp(u0, u1, i / SEG); const tt = u * T;
        pts[i].set(mouthW.x + dirW.x * V0 * tt, mouthW.y + dirW.y * V0 * tt - a * tt * tt, mouthW.z + dirW.z * V0 * tt);
      }
      const pa = stGeo.attributes.position.array;
      for (let i = 0; i <= SEG; i++) {
        const u = lerp(u0, u1, i / SEG);
        const tng = tmp.copy(pts[Math.min(SEG, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize();
        const n1 = new THREE.Vector3(0, 0, 1).cross(tng).normalize(); const n2 = tng.clone().cross(n1).normalize();
        const rad = 0.062 * (1 - 0.42 * u) * (1 + 0.1 * Math.sin(u * 26 - t * 22)) * (1 + 0.6 * Math.max(0, 0.06 - u) / 0.06);
        for (let j = 0; j <= RAD; j++) {
          const ang = (j / RAD) * Math.PI * 2; const c = Math.cos(ang) * rad, s = Math.sin(ang) * rad * (1 + 0.15 * Math.sin(u * 40 + t * 30));
          const o = (i * (RAD + 1) + j) * 3; pa[o] = pts[i].x + n1.x * c + n2.x * s; pa[o + 1] = pts[i].y + n1.y * c + n2.y * s; pa[o + 2] = pts[i].z + n1.z * c + n2.z * s;
        }
      }
      stGeo.attributes.position.needsUpdate = true; stGeo.computeVertexNormals(); stream.visible = true;
      if (head < 1) { headDrop.visible = true; headDrop.position.copy(pts[SEG]); headDrop.scale.set(0.05, 0.075, 0.05); } else headDrop.visible = false;
      if (head >= 0.999) impact = impV.copy(pts[SEG]).sub(CUP);
    } else { stream.visible = false; headDrop.visible = false; }

    // Splash droplets at the impact point
    if (impact) {
      let spawn = Math.round(dt * 160);
      for (const s of splash) { if (spawn <= 0) break; if (s.life <= 0) { const a = Math.random() * Math.PI * 2, sp = 0.35 + Math.random() * 0.55; s.life = 0.35 + Math.random() * 0.3; s.m.position.set(impact.x, level + 0.01, impact.z); s.v.set(Math.cos(a) * sp * 0.6, 0.9 + Math.random() * 0.9, Math.sin(a) * sp * 0.6); s.m.scale.setScalar(0.012 + Math.random() * 0.018); s.m.visible = true; spawn--; } }
    }
    splash.forEach((s) => { if (s.life > 0) { s.life -= dt; s.v.y -= 9 * dt; s.m.position.addScaledVector(s.v, dt); if (s.m.position.y < level || s.life <= 0) { s.life = 0; s.m.visible = false; } } });
    const ix = impact ? impact.x : 0, iz = impact ? impact.z : 0;
    rings.forEach((rg, i) => {
      const k = ((t * 1.6 + i / 3) % 1);
      rg.position.set(ix, level + 0.004, iz);
      if (impact) { rg.scale.setScalar(1 + k * 5); rg.material.opacity = (1 - k) * 0.7; } else rg.material.opacity *= 0.9;
    });
    // Surface: turbulence while pouring, settling wobble after
    const settle = Math.max(0, 1 - ss(0.71, 0.86, p));
    const amp = impact ? 0.02 : 0.003 + 0.012 * settle * (p > 0.68 ? 1 : 0);
    const spA = sGeo.attributes.position;
    for (let i = 0; i < spA.count; i++) {
      const x = sBase[i * 3] * r, z = sBase[i * 3 + 2] * r; const d = Math.hypot(x - ix, z - iz);
      spA.array[i * 3 + 1] = (Math.sin(d * 38 - t * 16) * amp * Math.exp(-d * 2.2) + Math.sin(x * 9 + t * 2) * 0.002) / 1;
    }
    spA.needsUpdate = true; sGeo.computeVertexNormals();
    foam.forEach((f) => { const a = f.a + t * f.s * (impact ? 1.6 : 0.4); f.m.position.set(Math.cos(a) * f.r * r * 0.9, level + 0.006, Math.sin(a) * f.r * r * 0.9); f.m.visible = pourK > 0.05; });

    for (let i = 0; i < BN; i++) bPos[i * 3 + 1] += Math.sin(t * 0.3 + bSeed[i]) * 0.0016;
    bGeo.attributes.position.needsUpdate = true;

    // Camera: intro sweep → scroll keyframes, plus idle drift and pointer parallax
    const camP = auto ? (p < 0.6 ? p : lerp(0.6, 0.04, ss(0.68, 0.88, p))) : p;
    const c = camAt(camP); const intro = 1 - ss(0, 2.4, t);
    const az = c.az + Math.sin(t * 0.12) * 0.1 * (1 - ss(0.05, 0.2, p)) + px * 0.12 + intro * 0.6;
    const asp = (canvas.clientWidth || 1) / (canvas.clientHeight || 1);
    const wideM = compact ? 1 : Math.min(2.3, Math.max(1, Math.pow(1.25 / asp, 0.72)));
    const close = ss(0.15, 0.3, camP) * (1 - ss(0.78, 0.92, camP));
    const d = (c.d + intro * 6) * lerp(wideM, 1 + (wideM - 1) * 0.3, close); const hgt = c.h + intro * 3 - py * 0.3;
    camera.position.set(c.t[0] + Math.sin(az) * d, hgt, c.t[2] + Math.cos(az) * d);
    camera.lookAt(c.t[0], c.t[1], c.t[2]);
    // Desktop: the set starts in the right column and glides to centre; phone: starts in the top half
    const W = canvas.clientWidth, H = canvas.clientHeight;
    if (!compact && W && H) {
      const k = 1 - ss(0.06, 0.26, sp);
      if (W > 900) camera.setViewOffset(W, H, -W * 0.24 * k, 0, W, H);
      else camera.setViewOffset(W, H, 0, H * 0.2 * k, W, H);
    }
    world.rotation.y = lerp(0, 0.5, ss(0.8, 1, sp));
    renderer.render(scene, camera);
  });

  return {
    setScroll: (v) => { prog = clamp01(v); },
    dispose: () => { stop(); ro.disconnect(); window.removeEventListener('pointermove', onPointer); disposeScene(scene); envTex.dispose(); pmrem.dispose(); renderer.dispose(); },
  };
}

import * as THREE from 'three';
import { makeRenderer, lights, makeTanker, makePlant, makeHut, makeCan, makeCow, makeTree, makeBarn, textSprite, mat, runLoop, fit, disposeScene } from './kit.js';

// Scroll-driven journey: village society → route tanker → chilling centre → sangh plant.
// setProgress(0..1) drives the tanker along the road and the camera follows it.
export function createJourneyScene(canvas, { lang = 'mr' } = {}) {
  const en = lang === 'en';
  const renderer = makeRenderer(canvas, { alpha: true, shadows: true });
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xe6f6f4, 18, 42);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
  lights(scene, { shadow: true });

  // Ground
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 40, 1, 1), mat.grass); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  // Road along a gentle curve
  const curve = new THREE.CatmullRomCurve3([[-16, 0, 2], [-10, 0, -1], [-4, 0, 1.5], [2, 0, -1.2], [8, 0, 1], [15, 0, -0.5]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const road = new THREE.Mesh(new THREE.TubeGeometry(curve, 200, 0.75, 6, false), mat.road);
  road.scale.y = 0.04; road.position.y = 0.02; road.receiveShadow = true; scene.add(road);
  const dash = new THREE.Mesh(new THREE.TubeGeometry(curve, 200, 0.06, 4, false), new THREE.MeshBasicMaterial({ color: 0xfef3c7 }));
  dash.scale.y = 0.05; dash.position.y = 0.06; scene.add(dash);

  const label = (txt, x, y, z, bg) => { const s = textSprite(txt, { bg }); s.position.set(x, y, z); s.scale.multiplyScalar(0.62); scene.add(s); return s; };

  // Station 1: village society
  const v = new THREE.Group(); v.position.set(-14, 0, -2.6); scene.add(v);
  const soc = makeBarn(1.1); soc.children[0].material = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true }); v.add(soc);
  [[-2, 0.6, 0xfde68a], [1.8, -0.4, 0xfecaca], [-1.2, -2.2, 0xbae6fd], [2.2, -2.4, 0xddd6fe]].forEach(([x, z, c]) => { const h = makeHut(c); h.position.set(x, 0, z); v.add(h); });
  [[0.4, 1.6], [-0.6, 1.9], [0.9, 2.1]].forEach(([x, z], i) => { const c = makeCan(0.5); c.position.set(x, 0, z); v.add(c); });
  [[-3.2, 1.8], [3.4, 1.4]].forEach(([x, z], i) => { const c = makeCow(0.8); c.position.set(x, 0, z); c.rotation.y = i ? -2 : 0.6; v.add(c); });
  label(en ? '1 · Village society' : '1 · गाव दूध संस्था', -14, 3.2, -2.6, '#0d9488');

  // Station 2: chilling centre (BMC)
  const bmc = new THREE.Group(); bmc.position.set(-1, 0, -3.4); scene.add(bmc);
  const shed = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1, 1.6), mat.white); shed.position.y = 0.5; shed.castShadow = true; bmc.add(shed);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 1.8), mat.teal); roof.position.y = 1.04; bmc.add(roof);
  const tank = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 1.2, 6, 20), mat.steel); tank.rotation.z = Math.PI / 2; tank.position.set(0, 0.5, 1.4); tank.castShadow = true; bmc.add(tank);
  label(en ? '2 · Route & chilling' : '2 · मार्ग व शीतकरण', -1, 2.8, -3.4, '#0ea5e9');

  // Station 3: sangh plant
  const plant = makePlant(); plant.position.set(13, 0, -3.2); plant.scale.setScalar(1.3); scene.add(plant);
  plant.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  label(en ? '3 · Sangh plant' : '3 · संघ प्लांट', 13, 4.6, -3.2, '#f59e0b');

  // Trees and cows along the road
  for (let i = 0; i < 26; i++) {
    const x = -18 + i * 1.45 + ((i * 7) % 5) * 0.2; const side = i % 2 ? 1 : -1;
    const t = makeTree(0.8 + ((i * 13) % 5) / 10); t.position.set(x, 0, side * (4.2 + ((i * 11) % 4))); t.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(t);
  }
  [[-7, 4.5], [5, 4.2], [9.5, 5.5]].forEach(([x, z], i) => { const c = makeCow(0.8); c.position.set(x, 0, z); c.rotation.y = i * 1.3; scene.add(c); });

  // The tanker
  const truck = makeTanker(); truck.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(truck);

  // Milk-drop particles that trail behind the tanker
  const pGeo = new THREE.BufferGeometry(); const PN = 60; const pPos = new Float32Array(PN * 3); pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.12, transparent: true, opacity: 0.85 })); scene.add(particles);

  let progress = 0, shown = 0;
  const onResize = () => fit(renderer, camera, canvas); onResize();
  const ro = new ResizeObserver(onResize); ro.observe(canvas);
  const tmp = new THREE.Vector3(), ahead = new THREE.Vector3();

  const stop = runLoop(renderer, canvas, (t) => {
    shown += (progress - shown) * 0.08;
    const u = 0.02 + shown * 0.96;
    curve.getPointAt(u, tmp); curve.getPointAt(Math.min(u + 0.01, 1), ahead);
    truck.position.copy(tmp); truck.position.y = 0.06 + Math.abs(Math.sin(t * 9)) * 0.015;
    truck.lookAt(ahead.x, truck.position.y, ahead.z); truck.rotateY(-Math.PI / 2);
    truck.userData.wheels.forEach((w) => { w.rotation.y = -t * 8; });
    for (let i = 0; i < PN; i++) {
      const k = ((t * 0.6 + i / PN) % 1);
      curve.getPointAt(Math.max(u - k * 0.08, 0), ahead);
      pPos[i * 3] = ahead.x + Math.sin(i * 12.9) * 0.4; pPos[i * 3 + 1] = 0.4 + k * 1.2 + Math.sin(t * 3 + i) * 0.1; pPos[i * 3 + 2] = ahead.z + Math.cos(i * 7.3) * 0.4;
    }
    pGeo.attributes.position.needsUpdate = true;
    // Keep the tanker in the right half of the screen on wide layouts (the step cards sit on the left).
    const wide = canvas.clientWidth > 760;
    const swing = Math.sin(shown * Math.PI) * 3;
    const off = wide ? -3.6 : 0;
    camera.position.set(tmp.x + off + 1.5 + swing * 0.3, (wide ? 7.4 : 8.2) - Math.sin(shown * Math.PI) * 1.2, tmp.z + (wide ? 13.5 : 13.5) - swing * 0.4);
    camera.lookAt(tmp.x + off, 0.4, tmp.z - (wide ? 1.6 : 2.6));
    renderer.render(scene, camera);
  });

  return {
    setProgress: (p) => { progress = Math.max(0, Math.min(1, p)); },
    dispose: () => { stop(); ro.disconnect(); disposeScene(scene); renderer.dispose(); },
  };
}

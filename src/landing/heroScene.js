import * as THREE from 'three';
import { makeRenderer, lights, makeBottle, makeCan, makeBarn, makeCow, makeTree, dropGeometry, mat, runLoop, fit, disposeScene } from './kit.js';

// Hero: a floating dairy-farm island with a glass DudhSetu milk bottle and orbiting milk drops.
// Moves with the pointer, and tilts/zooms as the page scrolls (setScroll 0..1).
export function createHeroScene(canvas, { compact = false } = {}) {
  const renderer = makeRenderer(canvas, { shadows: !compact });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(compact ? 38 : 34, 1, 0.1, 100);
  const baseZ = compact ? 12.5 : 14.2;
  camera.position.set(0, 3.4, baseZ);
  const sun = lights(scene, { shadow: !compact });

  const world = new THREE.Group(); scene.add(world);

  // Floating island: grass top, soil underside
  const island = new THREE.Group(); world.add(island);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.1, 0.45, 9, 1), mat.grass); top.receiveShadow = true; island.add(top);
  const under = new THREE.Mesh(new THREE.ConeGeometry(3.1, 2.6, 9, 1), mat.soil); under.rotation.x = Math.PI; under.position.y = -1.52; island.add(under);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(3.42, 3.42, 0.12, 9, 1), mat.grassD); rim.position.y = 0.17; island.add(rim);
  // little path
  const path = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 2.6), new THREE.MeshStandardMaterial({ color: 0xe7d3a8, roughness: 1 })); path.position.set(1.1, 0.24, 1.2); path.rotation.y = -0.5; island.add(path);

  const bottle = makeBottle({ label: 'DudhSetu' }); bottle.group.position.set(-0.4, 0.22, 0.3); bottle.group.scale.setScalar(1.15);
  bottle.group.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  island.add(bottle.group);

  const barn = makeBarn(1.05); barn.position.set(1.7, 0.22, -1.1); barn.rotation.y = -0.6; island.add(barn);
  const cow1 = makeCow(0.9); cow1.position.set(-2.0, 0.22, -0.9); cow1.rotation.y = 0.8; island.add(cow1);
  const cow2 = makeCow(0.75); cow2.position.set(2.3, 0.22, 1.0); cow2.rotation.y = -2.3; island.add(cow2);
  [[-2.6, -0.1, 1], [-1.3, -2.2, 1.2], [0.5, -2.5, 0.9], [2.7, -0.2, 0.8], [-2.4, 1.5, 0.9]].forEach(([x, z, h]) => { const t = makeTree(h); t.position.set(x, 0.22, z); island.add(t); });
  const cans = [];
  [[0.9, 1.6, 0.42], [1.35, 1.95, 0.36], [0.55, 2.05, 0.32]].forEach(([x, z, s]) => { const c = makeCan(s); c.position.set(x, 0.22, z); island.add(c); cans.push(c); });
  island.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  top.castShadow = false; top.receiveShadow = true;

  // Orbiting milk drops (instanced for speed)
  const N = compact ? 14 : 26;
  const drops = new THREE.InstancedMesh(dropGeometry(), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.12, clearcoat: 1, sheen: 0.4, emissive: 0xffffff, emissiveIntensity: 0.05 }), N);
  const seeds = [...Array(N)].map((_, i) => ({ r: 3.6 + (i % 5) * 0.45, a: (i / N) * Math.PI * 2, y: 0.6 + ((i * 37) % 30) / 10, s: 0.18 + ((i * 13) % 10) / 45, sp: 0.18 + ((i * 7) % 10) / 60 }));
  world.add(drops);
  const dummy = new THREE.Object3D();

  // Soft glow disc under the island
  const glow = new THREE.Mesh(new THREE.CircleGeometry(4.2, 48), new THREE.MeshBasicMaterial({ color: 0x5eead4, transparent: true, opacity: 0.16, depthWrite: false }));
  glow.rotation.x = -Math.PI / 2; glow.position.y = -3.6;

  let px = 0, py = 0, tx = 0, ty = 0, scroll = 0;
  const onPointer = (e) => { const r = canvas.getBoundingClientRect(); tx = ((e.clientX - r.left) / r.width - 0.5) * 2; ty = ((e.clientY - r.top) / r.height - 0.5) * 2; };
  window.addEventListener('pointermove', onPointer, { passive: true });
  const onResize = () => fit(renderer, camera, canvas); onResize();
  const ro = new ResizeObserver(onResize); ro.observe(canvas);

  const stop = runLoop(renderer, canvas, (t) => {
    px += (tx - px) * 0.05; py += (ty - py) * 0.05;
    island.rotation.y = t * 0.12 + px * 0.35 + scroll * 1.2;
    world.rotation.x = py * 0.06 + scroll * 0.35;
    world.position.y = Math.sin(t * 0.8) * 0.12 - scroll * 1.2;
    bottle.wave(t);
    cans.forEach((c, i) => { c.rotation.y = Math.sin(t + i) * 0.1; });
    cow1.rotation.y = 0.8 + Math.sin(t * 0.7) * 0.25; cow2.position.x = 2.3 + Math.sin(t * 0.35) * 0.25;
    seeds.forEach((d, i) => {
      const a = d.a + t * d.sp;
      dummy.position.set(Math.cos(a) * d.r, d.y + Math.sin(t * 1.3 + i) * 0.25, Math.sin(a) * d.r);
      dummy.rotation.set(Math.sin(t + i) * 0.3, a, Math.cos(t + i) * 0.3);
      dummy.scale.setScalar(d.s);
      dummy.updateMatrix(); drops.setMatrixAt(i, dummy.matrix);
    });
    drops.instanceMatrix.needsUpdate = true;
    camera.position.z = baseZ + scroll * 3;
    camera.lookAt(0, 0.6 - scroll, 0);
    sun.position.x = 6 + px;
    renderer.render(scene, camera);
  });

  return {
    setScroll: (p) => { scroll = Math.max(0, Math.min(1, p)); },
    dispose: () => { stop(); ro.disconnect(); window.removeEventListener('pointermove', onPointer); disposeScene(scene); renderer.dispose(); },
  };
}

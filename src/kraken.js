// The kraken: Deep State's octopus, loose in the dust belt. It circles the map on its own.
// In flight it can be angered, fought and won over (see flight.js). It moves in three ways:
// 'roam' along the belt, 'chase' a point without leaving the belt, and 'follow' a point anywhere.
const ARMS = 8, JOINTS = 15, REACH = 2.9;

// Mottled hide: dark blotches, thickest at the crown, over old bone.
function hide(THREE) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#a99c8c'; g.fillRect(0, 0, 512, 256);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 520; i++) {
    const x = rnd() * 512, y = Math.pow(rnd(), 1.5) * 256, r = 2 + rnd() * rnd() * 17;
    g.fillStyle = rnd() < 0.72 ? `rgba(74,38,52,${0.1 + rnd() * 0.24})` : `rgba(236,224,204,${0.1 + rnd() * 0.22})`;
    for (const at of [x, x - 512, x + 512]) { g.beginPath(); g.ellipse(at, y, r * 0.7, r, rnd() * 3, 0, 7); g.fill(); }
  }
  return new THREE.CanvasTexture(c);
}

export function createKraken(THREE, glowTexture, [inner, outer]) {
  const mid = (inner + outer) / 2;
  const group = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ map: hide(THREE), color: 0xd8cfc4, roughness: 0.62, metalness: 0.05, emissive: 0x6a2a2a, emissiveIntensity: 0.16 });

  // Head and mantle in one turned shape, leaning back a little.
  const outline = [[0, 1.95], [0.34, 1.86], [0.62, 1.6], [0.74, 1.22], [0.66, 0.84], [0.47, 0.52], [0.42, 0.3], [0.48, 0.06], [0.44, -0.18], [0.22, -0.36], [0, -0.4]];
  const curve = new THREE.CatmullRomCurve3(outline.map(([x, y]) => new THREE.Vector3(x, y, 0)));
  const head = new THREE.Mesh(new THREE.LatheGeometry(curve.getPoints(40).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)).reverse(), 32), skin);
  head.rotation.x = -0.28;
  group.add(head);

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2a3a });
  const glowMat = new THREE.SpriteMaterial({ map: glowTexture(THREE, [[0, 'rgba(255,255,255,1)'], [0.3, 'rgba(255,255,255,0.4)'], [1, 'rgba(255,255,255,0)']]), color: 0xff2a3a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 10), eyeMat);
    eye.scale.set(1.25, 0.6, 0.6);
    eye.position.set(0.23 * side, 0.2, 0.4);
    eye.rotation.z = 0.45 * side; // a scowl
    const glow = new THREE.Sprite(glowMat);
    glow.scale.set(0.62, 0.62, 1);
    glow.position.set(0.25 * side, 0.2, 0.52);
    group.add(eye, glow);
  }

  // Arms: short tapering links, placed end to end each frame.
  const links = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.86, 1, 1, 9), skin, ARMS * JOINTS);
  links.frustumCulled = false; // its links move well outside the shape it was made with
  group.add(links);
  // An unseen ball for clicking on.
  const pick = new THREE.Mesh(new THREE.SphereGeometry(1.25, 10, 8), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  pick.position.y = 0.6;
  group.add(pick);

  const pos = new THREE.Vector3(mid, 1.4, 0);
  let turn = 2.4, clock = 0, mode = 'roam', mood = 'calm', lash = 0, flash = 0;
  const goal = new THREE.Vector3(), step = new THREE.Vector3(), prey = new THREE.Vector3(), ahead = new THREE.Vector3(0, 0, 1), local = new THREE.Vector3(), facing = new THREE.Vector3(0, 0, 1);
  pos.set(mid * Math.cos(turn), 1.4, mid * Math.sin(turn));

  const a = new THREE.Vector3(), b = new THREE.Vector3(), dir = new THREE.Vector3(), rest = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), m = new THREE.Matrix4(), size = new THREE.Vector3();
  function armPoint(k, s, out) {
    const t = k / ARMS * Math.PI * 2 + Math.PI / ARMS;
    const wave = Math.sin(clock * 1.7 - s * 4.4 + k * 1.3) * 0.34 * s, curl = Math.sin(clock * 1.1 + k * 2.1) * 0.25;
    const spread = 0.3 + 1.15 * Math.sin(Math.min(1, s * 1.15) * 2.3) * (0.8 + curl * 0.5);
    out.set(Math.cos(t) * spread - Math.sin(t) * wave, -0.2 - REACH * 0.62 * s + Math.pow(s, 3) * (0.9 + curl), Math.sin(t) * spread + Math.cos(t) * wave - s * s * 0.85);
    // The two front arms do the grabbing.
    if (lash > 0 && (k === 1 || k === 2)) out.lerp(rest.set(Math.cos(t) * 0.3, -0.2, Math.sin(t) * 0.3).lerp(local, s), Math.min(1, lash * 1.15) * Math.min(1, s * 3));
    return out;
  }
  function pose() {
    let i = 0;
    for (let k = 0; k < ARMS; k++) {
      armPoint(k, 0, a);
      for (let j = 0; j < JOINTS; j++) {
        armPoint(k, (j + 1) / JOINTS, b);
        dir.copy(b).sub(a);
        const len = dir.length() || 0.001, thick = 0.2 * (1 - j / JOINTS) + 0.022;
        q.setFromUnitVectors(up, dir.multiplyScalar(1 / len));
        m.compose(a.clone().add(b).multiplyScalar(0.5), q, size.set(thick, len * 1.18, thick));
        links.setMatrixAt(i++, m);
        a.copy(b);
      }
    }
    links.instanceMatrix.needsUpdate = true;
  }

  // Moves toward `goal` at up to `speed`, and turns to face `look`.
  function swim(speed, dt, look) {
    step.copy(goal).sub(pos);
    const far = step.length();
    if (far > 0.02) pos.addScaledVector(step, Math.min(1, (Math.min(speed, far * 2.5) * dt) / far));
    dir.copy(look).sub(pos);
    if (dir.lengthSq() > 0.01) facing.lerp(dir.normalize(), 1 - Math.exp(-3 * dt)).normalize();
  }
  function update(dt, still) {
    if (!still) clock += dt * (mood === 'angry' ? 1.9 : 1);
    if (mode === 'roam') {
      if (!still) turn += 0.034 * dt;
      goal.set(mid * Math.cos(turn), 1.4 + Math.sin(clock * 0.4) * 0.5, mid * Math.sin(turn));
      swim(3, dt, step.set(mid * Math.cos(turn + 0.3), 1.4, mid * Math.sin(turn + 0.3)).clone());
    } else if (mode === 'chase') {
      // It never leaves the belt, so there is always a way out.
      const r = Math.hypot(prey.x, prey.z) || 1, keep = Math.min(outer + 0.4, Math.max(inner, r)) / r;
      goal.set(prey.x * keep, Math.min(4.2, Math.max(-0.6, prey.y - 0.5)), prey.z * keep);
      swim(2.1, dt, prey);
      turn = Math.atan2(pos.z, pos.x);
    } else {
      goal.copy(prey);
      swim(7.5, dt, step.copy(prey).sub(pos).length() > 0.8 ? prey : step.copy(pos).add(ahead).clone());
      turn = Math.atan2(pos.z, pos.x);
    }
    lash = Math.max(0, lash - dt * 1.5);
    flash = Math.max(0, flash - dt * 4);
    group.position.copy(pos);
    group.up.set(0, 1, 0);
    group.lookAt(dir.copy(pos).add(facing.clone().setY(facing.y * 0.4)));
    group.updateMatrixWorld();
    skin.emissiveIntensity = (mood === 'angry' ? 0.42 : 0.16) + flash * 0.45;
    glowMat.opacity = mood === 'angry' ? 0.8 + 0.2 * Math.sin(clock * 6) : 0.55;
    pose();
  }
  const COLOURS = { calm: 0xff2a3a, angry: 0xff1020, friend: 0x7fe0c8 };
  pose();
  return {
    group, pos, pick, update,
    mood: () => mood,
    front: () => Math.atan2(facing.z, facing.x), // the way it faces, for a camera that wants its face
    setMood(next) { mood = next; eyeMat.color.set(COLOURS[next]); glowMat.color.set(COLOURS[next]); skin.emissive.set(next === 'friend' ? 0x2a6a60 : 0x6a2a2a); },
    go(next, at, way) { mode = next; if (at) prey.copy(at); if (way) ahead.copy(way); },
    grab(at) { lash = 1; local.copy(at); group.worldToLocal(local); },
    hurt() { flash = 1; },
  };
}

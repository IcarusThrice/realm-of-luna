// Flight mode: an optional way to reach a planet. The map's real numbers set the scenery:
// lanes are pools and push harder the deeper they are, and a planet pulls harder the more
// money its coin has in pools. Nothing here touches a wallet or real money.
// The chart hands over the camera while a flight is on and takes it back on dispose().

const CRUISE = 2.6, BOOST = 5.4, TURN = 1.7, EDGE = 31;
const LANE_REACH = 0.55, SHIELD = 4;
const ROCKS = 90, SPARKS = 60, SHOTS = 14;

export function createFlight({ THREE, scene, camera, stage, canvas, glowTexture, still, belt, kraken, hypnos, hooks }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const root = new THREE.Group();
  scene.add(root);
  const own = []; // everything to free at the end
  const keep = (x) => { own.push(x); return x; };

  // --- The ship: a slim hull with swept wings, nose along +z ---------------------------------
  const ship = new THREE.Group();
  {
    const hull = keep(new THREE.MeshStandardMaterial({ color: 0x9a978f, roughness: 0.5, metalness: 0.3, emissive: 0x9a978f, emissiveIntensity: 0.08, flatShading: true }));
    const dark = keep(new THREE.MeshStandardMaterial({ color: 0x232b3d, roughness: 0.4, metalness: 0.5, flatShading: true }));
    const trim = keep(new THREE.MeshBasicMaterial({ color: 0xb3392f, side: THREE.DoubleSide }));
    const nose = new THREE.Mesh(keep(new THREE.ConeGeometry(0.055, 0.3, 6)), hull);
    nose.rotation.x = Math.PI / 2; nose.position.z = 0.12;
    const tail = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.055, 0.04, 0.16, 6)), hull);
    tail.rotation.x = Math.PI / 2; tail.position.z = -0.11;
    const glass = new THREE.Mesh(keep(new THREE.SphereGeometry(0.034, 10, 8)), dark);
    glass.scale.set(0.8, 0.8, 1.9); glass.position.set(0, 0.04, 0.05);
    ship.add(nose, tail, glass);
    for (const side of [-1, 1]) {
      const wing = keep(new THREE.BufferGeometry());
      const p = [[0.03, 0, 0.06], [0.24, -0.015, -0.16], [0.03, 0, -0.17], [0.03, 0.018, -0.05]].map(([x, y, z]) => [x * side, y, z]);
      wing.setAttribute('position', new THREE.Float32BufferAttribute([...p[0], ...p[1], ...p[3], ...p[3], ...p[1], ...p[2], ...p[0], ...p[2], ...p[1]], 3));
      wing.computeVertexNormals();
      const m = keep(hull.clone()); m.side = THREE.DoubleSide;
      const tip = new THREE.Mesh(keep(new THREE.BoxGeometry(0.012, 0.012, 0.15)), trim);
      tip.position.set(0.235 * side, -0.015, -0.13);
      ship.add(new THREE.Mesh(wing, m), tip);
    }
  }
  const glow = keep(glowTexture(THREE, [[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,255,255,0.55)'], [1, 'rgba(255,255,255,0)']]));
  const sprite = (color, size, opacity = 1) => {
    const s = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: glow, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending })));
    s.scale.set(size, size, 1);
    return s;
  };
  const flame = sprite(0xff8a5a, 0.22);
  flame.position.z = -0.23;
  ship.add(flame);
  const lamp = new THREE.PointLight(0xfff0d0, 0.5, 5);
  lamp.position.set(0, 0.5, -0.6);
  ship.add(lamp);
  root.add(ship);

  // --- Rocks in the dust belt, and stardust along the lanes ------------------------------------
  const rnd = (a, b) => a + Math.random() * (b - a);
  const rockGeo = keep(new THREE.DodecahedronGeometry(1, 0));
  const rockMat = keep(new THREE.MeshStandardMaterial({ color: 0x8d8478, roughness: 0.95, flatShading: true, emissive: 0x3a3630, emissiveIntensity: 0.5 }));
  const rocks = Array.from({ length: ROCKS }, () => {
    const mesh = new THREE.Mesh(rockGeo, rockMat);
    const r = { mesh, radius: 0.1, spin: V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)), back: 0 };
    root.add(mesh);
    placeRock(r);
    return r;
  });
  function placeRock(r) {
    const t = Math.random() * Math.PI * 2, d = rnd(belt[0], belt[1]);
    r.radius = rnd(0.09, 0.3);
    r.mesh.position.set(Math.cos(t) * d, rnd(-0.4, 3.6), Math.sin(t) * d);
    r.mesh.scale.set(r.radius * rnd(0.8, 1.2), r.radius * rnd(0.7, 1.1), r.radius * rnd(0.8, 1.2));
    r.mesh.visible = true;
    r.back = 0;
  }
  const sparkMat = keep(new THREE.SpriteMaterial({ map: glow, color: 0xffd98a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  const sparks = Array.from({ length: SPARKS }, () => {
    const s = new THREE.Sprite(sparkMat);
    s.scale.set(0.2, 0.2, 1);
    root.add(s);
    return s;
  });
  const placeSpark = (s) => {
    if (!lanes.length) { s.visible = false; return; }
    const pts = lanes[Math.floor(Math.random() * lanes.length)].points;
    s.position.copy(pts[Math.floor(rnd(8, pts.length - 8))]).add(V(rnd(-0.15, 0.15), rnd(-0.15, 0.15), rnd(-0.15, 0.15)));
    s.visible = !worlds.some((w) => w.pos.distanceTo(s.position) < w.radius + 0.5);
  };

  const shotGeo = keep(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 5));
  const shotMat = keep(new THREE.MeshBasicMaterial({ color: 0xff6a55 }));
  const shots = Array.from({ length: SHOTS }, () => {
    const mesh = new THREE.Mesh(shotGeo, shotMat);
    mesh.visible = false;
    root.add(mesh);
    return { mesh, dir: V(), left: 0 };
  });
  const booms = Array.from({ length: 6 }, () => { const s = sprite(0xffb36b, 0.1, 0); s.visible = false; root.add(s); return { s, t: 1 }; });

  // --- Signals: a green gem on a lane where a pool's price is out of line ------------------------
  const gemGeo = keep(new THREE.OctahedronGeometry(0.17, 0));
  const gemMat = keep(new THREE.MeshStandardMaterial({ color: 0x5ff0c0, emissive: 0x2fd09a, emissiveIntensity: 0.75, roughness: 0.2, flatShading: true }));
  let gems = [];
  const found = new Set(); // pools whose signal was picked up on this flight
  function setSignals(list) {
    for (const g of gems) root.remove(g.mesh);
    gems = [];
    for (const sig of list) {
      const l = lanes.find((x) => x.pools.includes(sig.pool));
      if (!l) continue;
      const mesh = new THREE.Mesh(gemGeo, gemMat);
      // The first spot, working out from the middle of the lane, that is clear of any planet.
      const order = [24, 20, 28, 16, 32, 12, 36], clear = (i) => !worlds.some((w) => !w.creature && w.pos.distanceTo(l.points[i]) < w.radius + 0.9);
      mesh.position.copy(l.points[order.find(clear) || 24]);
      mesh.position.y += 0.12;
      const halo = sprite(0x5ff0c0, 0.95, 0.5);
      mesh.add(halo);
      mesh.visible = !found.has(sig.pool);
      root.add(mesh);
      gems.push({ sig, mesh });
    }
  }

  // --- State ---------------------------------------------------------------------------------------
  let worlds = [], lanes = [], goal = null, landed = null, leaving = null;
  const pos = V(6, 5, 6), fwd = V(1, 0, 0), look = V();
  let inside = false, swept = 0; // in Hypnos or not, and a beat between pulsar beams
  let rage = 0, temper = 10, strike = 0, crush = 0, tough = 0; // the kraken: how long it stays angry, what it can take, its next blow, a beat between wounds
  let yaw = 0, pitch = 0, bank = 0, speed = CRUISE, shield = SHIELD, dust = 0, safe = 0, reload = 0, sound = true, auto = false, orbit = 0, lane = null, told = '';
  const keys = new Set();
  const stick = { id: null, x0: 0, y0: 0, x: 0, y: 0 };
  let holdBoost = false, holdFire = false;
  const heading = () => fwd.set(Math.cos(pitch) * Math.cos(yaw), Math.sin(pitch), Math.cos(pitch) * Math.sin(yaw));
  const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  // --- Sound: a few short tones, made on the spot ---------------------------------------------------
  let audio = null;
  const tone = (from, to, secs, type = 'sine', level = 0.06, wait = 0) => {
    if (!sound) return;
    if (inside) level *= 0.5; // hushed in the graveyard
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const t = audio.currentTime + wait, o = audio.createOscillator(), g = audio.createGain();
      o.type = type;
      o.frequency.setValueAtTime(from, t);
      o.frequency.exponentialRampToValueAtTime(to, t + secs);
      g.gain.setValueAtTime(level, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + secs);
      o.connect(g).connect(audio.destination);
      o.start(t); o.stop(t + secs);
    } catch (err) { sound = false; }
  };

  // --- The cockpit readout -----------------------------------------------------------------------------
  const $ = (id) => stage.querySelector('#' + id);
  const text = (id, t) => { const el = $(id); if (el.textContent !== t) el.textContent = t; };
  const say = (t) => { if (t !== told) { told = t; text('f-say', t); } };
  let sayUntil = 0, clock = 0;
  const flash = (t, secs = 2.6) => { say(t); sayUntil = clock + secs; };

  const setGoal = (id) => {
    goal = worlds.find((w) => w.id === id) || worlds.find((w) => !w.creature && w.id !== (landed && landed.id)) || null;
    if (goal) text('f-goal', goal.name);
  };
  const nextGoal = (step = 1) => {
    if (!worlds.length) return;
    const i = worlds.findIndex((w) => goal && w.id === goal.id);
    let j = i;
    do { j = (j + step + worlds.length) % worlds.length; } while (worlds[j].creature || (landed && worlds[j].id === landed.id));
    setGoal(worlds[j].id);
    hooks.onGoal && hooks.onGoal(goal.id);
  };

  // How near the ship comes before it stops: beside a grave it keeps a respectful distance.
  const dock = (w) => (w.grave ? 1.9 : w.radius + 0.42);
  function takeOff(from) {
    landed = null;
    leaving = from; // the planet just left does not pull or catch the ship until it is clear
    const out = goal && goal !== from ? goal.pos.clone().sub(from.pos) : from.pos.clone().setY(0).multiplyScalar(from.grave || from.id === 'place:hypnos' ? -1 : 1); // out of Hypnos is back toward the Moon
    out.y = clamp(out.y, -2, 2);
    if (out.lengthSq() < 0.01) out.set(1, 0, 0);
    out.normalize();
    yaw = Math.atan2(out.z, out.x); pitch = 0.62; bank = 0; // climb clear of the neighbours
    heading();
    pos.copy(from.pos).addScaledVector(fwd, dock(from) + 0.15);
    camera.position.copy(pos).addScaledVector(fwd, -1.1).add(V(0, 0.4, 0));
    look.copy(pos).addScaledVector(fwd, 2);
    speed = CRUISE; safe = 1.5;
    stage.classList.remove('landed');
    hooks.onTakeOff && hooks.onTakeOff();
    tone(110, 420, 0.7, 'sawtooth', 0.03);
  }
  function land(w) {
    landed = w; auto = false; syncAuto();
    if (rage > 0) calmDown();
    orbit = Math.atan2(pos.z - w.pos.z, pos.x - w.pos.x);
    shield = SHIELD;
    stage.classList.add('landed');
    text('f-landed', w.name);
    if (w.grave) [294, 220].forEach((f, i) => tone(f, f * 0.99, 1.6, 'sine', 0.12, i * 0.5));
    else [523, 659, 784].forEach((f, i) => tone(f, f, 0.28, 'triangle', 0.06, i * 0.1));
    const first = hooks.onLand(w.id);
    flash(w.grave ? w.until > Date.now() ? `Falling asleep: ${w.name}` : `Here sleeps ${w.name}` : first ? `New stamp: ${w.name}` : `Landed on ${w.name}`, 4);
    if (goal === w) nextGoal();
  }
  function hit(at, why) {
    if (safe > 0) return;
    shield--; safe = 1.4;
    tone(140, 50, 0.35, 'square', 0.06);
    const away = pos.clone().sub(at).normalize();
    pos.addScaledVector(away, 0.35);
    speed = CRUISE * 0.5;
    if (shield > 0) { flash(why); return; }
    const moon = worlds.find((w) => w.moon);
    flash('Shields gone. Towed back to LUNA for repairs', 4);
    dust = Math.floor(dust / 2);
    shield = SHIELD;
    calmDown();
    takeOff(moon);
  }
  // --- The kraken ----------------------------------------------------------------------------------------
  const friend = () => kraken.mood() === 'friend';
  const calmDown = () => { rage = 0; if (!friend()) { kraken.setMood('calm'); kraken.go('roam'); } };
  const beside = V();
  function meetKraken(dt) {
    const far = kraken.pos.distanceTo(pos);
    tough = Math.max(0, tough - dt);
    if (friend()) {
      // It swims alongside and clears rocks out of the way.
      beside.copy(pos).addScaledVector(fwd, 3.4).add(V(-Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(-2.5)).setY(pos.y + fwd.y * 3.4 - 0.4);
      kraken.go('follow', beside, fwd);
      crush = Math.max(0, crush - dt);
      if (crush <= 0) {
        const r = rocks.find((x) => x.mesh.visible && x.mesh.position.distanceTo(kraken.pos) < 3.6);
        if (r) { crush = 0.7; kraken.grab(r.mesh.position); r.mesh.visible = false; r.back = 14; dust += 5; boom(r.mesh.position, r.radius * 3); tone(120, 60, 0.2, 'square', 0.03); }
      }
      return;
    }
    if (hooks.tamed() && far < 7) {
      kraken.setMood('friend');
      flash('The kraken remembers you', 4);
      [330, 440, 660].forEach((f, i) => tone(f, f, 0.4, 'triangle', 0.05, i * 0.13));
      return;
    }
    if (rage <= 0) {
      // On autopilot it lets the ship pass, unless that is where the ship was sent.
      if (far < 5 && (!auto || (goal && goal.creature))) {
        rage = 9; strike = 1.6;
        if (auto) setAuto(false);
        kraken.setMood('angry');
        flash('The kraken has seen you. Shoot, or run for open space', 4);
        tone(90, 45, 1.1, 'sawtooth', 0.07);
      }
      return;
    }
    rage = far < 6 ? 9 : rage - dt;
    if (rage <= 0) { calmDown(); flash('It lost interest'); return; }
    kraken.go('chase', pos);
    strike -= dt;
    if (far < 3.3 && strike <= 0) {
      strike = 2.5;
      kraken.grab(pos);
      hit(kraken.pos, 'The kraken got a grip! Shields down a notch');
    }
  }
  function woundKraken(at) {
    kraken.hurt();
    boom(at, 0.22);
    tone(300, 120, 0.12, 'square', 0.04);
    if (friend() || tough > 0) return; // one wound at a time, so it gets to fight back
    tough = 0.55;
    if (rage <= 0) { rage = 9; strike = 1.2; kraken.setMood('angry'); }
    if (--temper > 0) { flash(temper === 5 ? 'It is tiring. Keep at it' : `Hit! ${temper} to go`, 1.2); return; }
    temper = 10; rage = 0; dust += 50;
    kraken.setMood('friend');
    [262, 330, 392, 523, 659].forEach((f, i) => tone(f, f, 0.5, 'triangle', 0.06, i * 0.12));
    flash('The kraken bows. It flies with you now', 6);
    hooks.onTame();
    if (goal && goal.creature) nextGoal();
  }

  // --- Hypnos, the graveyard ------------------------------------------------------------------------------
  const HOLE = 1.75;
  function haunt(dt) {
    const now = hypnos.near(pos);
    if (now !== inside) {
      inside = now;
      if (now) { flash('Hypnos. Here sleep the protocols', 5); tone(98, 96, 2.6, 'sine', 0.2); tone(147, 146, 2.2, 'sine', 0.1, 0.1); } else flash('Back among the living', 3);
    }
    ship.scale.set(1, 1, 1);
    if (!inside) return false;
    for (const w of worlds) {
      if (!w.grave) continue;
      pull.copy(w.pos).sub(pos);
      const d = pull.length();
      // The wormhole tugs at the ship. It is closing, so it cannot take it anywhere.
      if (w.grave === 'wormhole' && d < 4.5 && !auto) pos.addScaledVector(pull, (0.8 * (1 - d / 4.5) * dt) / d);
      if (w.grave !== 'hole' || d > 5.5) continue;
      if (d < HOLE) { swallow(w); return true; }
      if (!auto || goal === w) {
        pos.addScaledVector(pull, Math.min((7 / (d * d)) * dt, d) / d);
        if (!still) ship.scale.set(1 - 0.5 * (1 - d / 5.5), 1 - 0.5 * (1 - d / 5.5), 1 + 2.2 * (1 - d / 5.5) ** 2);
        if (d < 3.6) flash('Tartarus has hold of the ship. Boost to break away', 0.6);
      }
    }
    // A pulsar's beam shoves the ship as it sweeps past.
    swept = Math.max(0, swept - dt);
    if (swept <= 0 && !auto) for (const b of hypnos.beams) {
      pull.copy(pos).sub(b.pos);
      const along = pull.dot(b.dir);
      if (Math.abs(along) > b.reach || Math.abs(along) < 0.6) continue;
      if (pull.addScaledVector(b.dir, -along).length() > 0.45) continue;
      swept = 1.6;
      shove.copy(pos).sub(b.pos).normalize().multiplyScalar(3.2);
      tone(1400, 500, 0.3, 'sine', 0.06);
      flash('Swept by a pulsar beam', 1.6);
      break;
    }
    pos.addScaledVector(shove, dt); shove.multiplyScalar(Math.exp(-2.5 * dt));
    return false;
  }
  const shove = V();
  function swallow(w) {
    const moon = worlds.find((x) => x.moon);
    boom(pos, 2.4);
    tone(300, 28, 1.8, 'sawtooth', 0.09);
    setAuto(false);
    ship.scale.set(1, 1, 1); shove.set(0, 0, 0); inside = false;
    if (goal === w) setGoal('place:hypnos');
    takeOff(moon);
    flash('Tartarus swallowed the ship and spat it out at LUNA', 6);
  }

  const boom = (at, size) => { const b = booms.find((x) => x.t >= 1) || booms[0]; b.t = 0; b.size = size; b.s.position.copy(at); b.s.visible = true; };

  function fire() {
    if (reload > 0 || landed) return;
    const s = shots.find((x) => x.left <= 0);
    if (!s) return;
    reload = 0.17; s.left = 1.1;
    s.dir.copy(fwd);
    s.mesh.position.copy(pos).addScaledVector(fwd, 0.35);
    s.mesh.quaternion.setFromUnitVectors(V(0, 1, 0), fwd);
    s.mesh.visible = true;
    tone(900, 260, 0.12, 'square', 0.025);
  }

  // Autopilot: head for the goal, steering round any other planet in the way.
  const want = V(), gap = V();
  function steerAuto(dt) {
    want.copy(goal.pos).sub(pos);
    const far = want.length();
    want.normalize();
    for (const w of worlds) {
      if (w === goal) continue;
      gap.copy(w.pos).sub(pos);
      const ahead = gap.dot(fwd), room = w.grave ? dock(w) + (w.grave === 'hole' ? 3 : 0.6) : w.radius + 0.9;
      if (ahead < 0 || ahead > Math.min(far, 5)) continue;
      const side = gap.addScaledVector(fwd, -ahead); // from the flight path to the planet
      const miss = side.length();
      if (miss < room) want.addScaledVector(miss > 0.01 ? side.multiplyScalar(1 / miss) : side.set(0, -1, 0), -1.6 * (1 - miss / room));
    }
    want.normalize();
    const x = clamp(angle(Math.atan2(want.z, want.x) - yaw) * 2.2, -1, 1);
    const y = clamp((Math.asin(clamp(want.y, -1, 1)) - pitch) * 2.2, -1, 1);
    // Shoot what is dead ahead.
    for (const r of rocks) {
      if (!r.mesh.visible) continue;
      gap.copy(r.mesh.position).sub(pos);
      const ahead = gap.dot(fwd);
      if (ahead > 0 && ahead < 4 && gap.addScaledVector(fwd, -ahead).length() < r.radius + 0.18) fire();
    }
    return [x, y];
  }

  const arrow = V();
  function pointAtGoal() {
    const el = $('f-mark');
    if (!goal || landed) { el.hidden = true; return; }
    el.hidden = false;
    const W = stage.clientWidth, H = stage.clientHeight;
    arrow.copy(goal.pos).project(camera);
    let x = arrow.x, y = arrow.y;
    const behind = arrow.z > 1;
    if (behind) { x = -x; y = -y; }
    const off = behind || Math.abs(x) > 0.86 || Math.abs(y) > 0.8;
    if (off) { const m = Math.max(Math.abs(x) / 0.86, Math.abs(y) / 0.8, 0.001); x /= m; y /= m; }
    el.classList.toggle('off', off);
    el.style.transform = `translate(${((x * 0.5 + 0.5) * W).toFixed(1)}px,${((-y * 0.5 + 0.5) * H).toFixed(1)}px) translate(-50%,-50%) rotate(${off ? Math.atan2(-y * H, x * W).toFixed(3) : 0}rad)`;
  }

  const cam = V(), pull = V(), up = V(0, 1, 0);
  function update(dt) {
    clock += dt;
    for (const b of booms) if (b.t < 1) { b.t = Math.min(1, b.t + dt / 0.45); const k = b.size * (0.6 + 2.4 * b.t); b.s.scale.set(k, k, 1); b.s.material.opacity = 1 - b.t; b.s.visible = b.t < 1; }
    for (const r of rocks) {
      if (r.back > 0) { r.back -= dt; if (r.back <= 0) placeRock(r); continue; }
      if (!still) { r.mesh.rotation.x += r.spin.x * dt; r.mesh.rotation.y += r.spin.y * dt; }
    }
    for (const s of shots) {
      if (s.left <= 0) continue;
      s.left -= dt;
      s.mesh.position.addScaledVector(s.dir, 15 * dt);
      for (const r of rocks) {
        if (!r.mesh.visible || s.mesh.position.distanceTo(r.mesh.position) > r.radius + 0.16) continue;
        r.mesh.visible = false; r.back = 14; s.left = 0; dust += 5;
        boom(r.mesh.position, r.radius * 3);
        tone(220, 60, 0.25, 'sawtooth', 0.05);
        break;
      }
      if (s.left > 0 && !friend() && cam.copy(kraken.pos).setY(kraken.pos.y + 0.6).distanceTo(s.mesh.position) < 1.05) { s.left = 0; woundKraken(s.mesh.position); }
      if (s.left <= 0) s.mesh.visible = false;
    }
    for (const g of gems) if (!still) g.mesh.rotation.y += dt * 1.8;

    if (landed) {
      // Circle slowly while the panel is read.
      if (!still) orbit += dt * 0.16;
      if (landed.grave) {
        // In front of the headstone, swaying a little. The stone faces the Moon.
        const a = Math.atan2(-landed.pos.z, -landed.pos.x) + hypnos.side[landed.id.slice(6)] * (still ? 0.22 : 0.22 + Math.sin(clock * 0.25) * 0.16), g = 6.8 + 3 * Math.max(0, 1 - camera.aspect);
        cam.set(landed.pos.x + Math.cos(a) * g, landed.pos.y + 0.5, landed.pos.z + Math.sin(a) * g);
        camera.position.lerp(cam, 1 - Math.exp(-2.5 * dt));
        look.lerp(cam.copy(landed.pos).setY(landed.pos.y - 1.5), 1 - Math.exp(-4 * dt));
        camera.lookAt(look);
        ship.position.set(landed.pos.x + Math.cos(a + 0.62) * 2.6, landed.pos.y - 0.9, landed.pos.z + Math.sin(a + 0.62) * 2.6);
        ship.up.copy(up);
        ship.lookAt(landed.pos.x, landed.pos.y - 1.2, landed.pos.z);
        flame.visible = false;
        zoomTo(48, dt);
        readout();
        if (clock > sayUntil) say('Pay your respects, then take off');
        return;
      }
      const d = landed.radius * 3.1 + 0.9;
      cam.set(landed.pos.x + Math.cos(orbit) * d, landed.pos.y + landed.radius * 0.9 + 0.3, landed.pos.z + Math.sin(orbit) * d);
      camera.position.lerp(cam, 1 - Math.exp(-3 * dt));
      look.lerp(landed.pos, 1 - Math.exp(-5 * dt));
      camera.lookAt(look);
      // The ship rests on the side facing the camera.
      const a = orbit - 0.5, h = landed.radius + 0.1;
      ship.position.set(landed.pos.x + Math.cos(a) * h * 0.94, landed.pos.y + h * 0.34, landed.pos.z + Math.sin(a) * h * 0.94);
      ship.up.copy(ship.position).sub(landed.pos).normalize();
      ship.lookAt(ship.position.x - Math.sin(a), ship.position.y, ship.position.z + Math.cos(a));
      if (friend()) kraken.go('follow', beside.set(landed.pos.x - Math.cos(orbit) * (landed.radius + 2.6), landed.pos.y, landed.pos.z - Math.sin(orbit) * (landed.radius + 2.6)));
      flame.visible = false;
      zoomTo(48, dt);
      readout();
      if (clock > sayUntil) say('Read up in the panel, then take off');
      return;
    }

    // Steering: keys, a drag, or the autopilot.
    let x = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0) + stick.x;
    let y = (keys.has('up') ? 1 : 0) - (keys.has('down') ? 1 : 0) + stick.y;
    if (auto && (x || y)) { auto = false; syncAuto(); }
    if (auto && goal) [x, y] = steerAuto(dt);
    x = clamp(x, -1, 1); y = clamp(y, -1, 1);
    // Past the edge of the map, the ship is turned back toward the Moon.
    const out = Math.hypot(pos.x, pos.z);
    if ((out > EDGE && pos.distanceTo(hypnos.centre) > hypnos.reach + 1.5) || Math.abs(pos.y) > 14) {
      x = clamp(angle(Math.atan2(-pos.z, -pos.x) - yaw) * 2, -1, 1);
      y = clamp((clamp((2 - pos.y) / 12, -0.6, 0.6) - pitch) * 2, -1, 1);
      flash('Edge of the map. Turning you around', 1);
    }
    yaw += x * TURN * dt;
    pitch = clamp(pitch + y * TURN * 0.8 * dt, -1.15, 1.15);
    if (!y && !auto) pitch *= Math.exp(-0.5 * dt);
    bank += (x * 0.75 - bank) * (1 - Math.exp(-6 * dt));
    heading();

    // Lanes: pools push the ship along, harder the deeper they are.
    lane = null;
    let near = LANE_REACH;
    for (const l of lanes) for (const p of l.points) { const d = p.distanceTo(pos); if (d < near) { near = d; lane = l; } }
    const boosting = holdBoost || keys.has('boost');
    const top = (boosting ? BOOST : CRUISE) * (lane ? 1.35 + 0.85 * lane.depth : 1);
    speed += (top - speed) * (1 - Math.exp(-2.4 * dt));
    pos.addScaledVector(fwd, speed * dt);

    // Gravity: bigger planets pull harder, but only close by.
    if (leaving && pos.distanceTo(leaving.pos) > dock(leaving) + 0.88) leaving = null;
    for (const w of worlds) {
      if (w === leaving || w.creature) continue;
      pull.copy(w.pos).sub(pos);
      const d = pull.length(), reach = w.radius * 2.6 + 0.4;
      if (w.grave === 'hole') continue; // see haunt()
      if (d < dock(w)) {
        if (!auto || w === goal) { land(w); return; }
        pos.addScaledVector(pull, (d - dock(w)) / d); // on autopilot, skim past anywhere else
      } else if (!w.grave && d < reach && (!auto || w === goal)) pos.addScaledVector(pull, (0.9 * w.radius * (1 - d / reach) * dt) / d);
    }

    // Its body is solid: the ship glances off.
    pull.copy(pos).sub(cam.copy(kraken.pos).setY(kraken.pos.y + 0.7));
    if (pull.lengthSq() < 1.7 * 1.7 && !friend()) { if (pull.lengthSq() < 0.001) pull.set(1, 0, 0); pos.copy(cam).addScaledVector(pull.normalize(), 1.7); }
    if (haunt(dt)) return;
    meetKraken(dt);
    for (const g of gems) {
      if (!g.mesh.visible || g.mesh.position.distanceTo(pos) > 0.6) continue;
      g.mesh.visible = false;
      found.add(g.sig.pool);
      dust += 25;
      [880, 1175, 1568].forEach((f, i) => tone(f, f, 0.2, 'sine', 0.05, i * 0.07));
      flash(`Signal ${found.size} of ${gems.length}: ${g.sig.title}`, 5);
      hooks.onSignal(g.sig);
    }

    safe = Math.max(0, safe - dt); reload = Math.max(0, reload - dt);
    if (holdFire || keys.has('fire')) fire();
    for (const r of rocks) if (r.mesh.visible && r.mesh.position.distanceTo(pos) < r.radius + 0.13) { hit(r.mesh.position, 'Rock strike! Shields down a notch'); break; }
    if (landed) return;
    for (const s of sparks) {
      if (!s.visible || s.position.distanceTo(pos) > 0.42) continue;
      dust += 1;
      tone(1200, 1700, 0.09, 'sine', 0.035);
      placeSpark(s);
    }

    ship.up.copy(up);
    ship.position.copy(pos);
    ship.lookAt(cam.copy(pos).add(fwd));
    ship.rotateZ(bank);
    ship.visible = safe <= 0 || still || Math.floor(clock * 12) % 3 !== 0;
    flame.visible = true;
    const f = 0.16 + 0.05 * speed + (still ? 0 : Math.random() * 0.03);
    flame.scale.set(f, f, 1);

    cam.copy(pos).addScaledVector(fwd, -1.25);
    cam.y += 0.36;
    camera.position.lerp(cam, 1 - Math.exp(-7 * dt));
    look.lerp(cam.copy(pos).addScaledVector(fwd, 2.4), 1 - Math.exp(-9 * dt));
    camera.lookAt(look);
    zoomTo(still ? 58 : 54 + speed * 1.7, dt);
    readout();
    if (clock > sayUntil) say(lane ? `Riding the ${lane.name} pool` : auto ? 'Autopilot on. Steer to take over' : '');
  }
  function zoomTo(fov, dt) {
    camera.fov += (fov - camera.fov) * (1 - Math.exp(-3 * dt));
    camera.updateProjectionMatrix();
  }
  function readout() {
    camera.updateMatrixWorld();
    pointAtGoal();
    text('f-dist', goal && !landed ? `${Math.max(0, goal.pos.distanceTo(pos) - (goal.grave ? dock(goal) : goal.radius)).toFixed(1)} away` : '');
    text('f-speed', landed ? '0' : (speed * 100).toFixed(0));
    text('f-dust', String(dust));
    const s = $('f-shield');
    if (s.dataset.n !== String(shield)) { s.dataset.n = String(shield); s.textContent = '\u25a0'.repeat(shield) + '\u25a1'.repeat(SHIELD - shield); s.setAttribute('aria-label', `${shield} of ${SHIELD}`); }
  }

  // --- Controls -------------------------------------------------------------------------------------
  const MAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ShiftLeft: 'boost', ShiftRight: 'boost', Space: 'fire' };
  const syncAuto = () => $('f-auto').setAttribute('aria-pressed', auto ? 'true' : 'false');
  const setAuto = (on) => { auto = on; syncAuto(); };
  const typing = (e) => e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
  const onKey = (e) => {
    if (typing(e) || e.metaKey || e.ctrlKey || e.altKey) return;
    const act = MAP[e.code];
    if (act) {
      // Space on a focused button should press the button, not fire.
      if (act === 'fire' && e.target.closest && e.target.closest('button, a, summary')) return;
      e.preventDefault();
      if (landed && act === 'fire') { takeOff(landed); return; }
      if (!landed) keys.add(act);
    } else if (e.code === 'KeyP') setAuto(!auto);
    else if (e.code === 'KeyN') nextGoal();
    else if (e.code === 'KeyM') hooks.onSound(sound = !sound);
    else if (e.code === 'Escape') hooks.onExit();
  };
  const offKey = (e) => { const act = MAP[e.code]; if (act) keys.delete(act); };
  const calm = () => { keys.clear(); holdBoost = holdFire = false; stick.id = null; stick.x = stick.y = 0; };
  const down = (e) => {
    if (stick.id !== null || landed) return;
    stick.id = e.pointerId; stick.x0 = e.clientX; stick.y0 = e.clientY;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* older browsers */ }
  };
  const move = (e) => {
    if (e.pointerId !== stick.id) return;
    stick.x = clamp((e.clientX - stick.x0) / 70, -1, 1);
    stick.y = clamp((stick.y0 - e.clientY) / 70, -1, 1);
  };
  const lift = (e) => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; } };
  const hold = (el, set) => {
    const on = (e) => { e.preventDefault(); set(true); }, off = () => set(false);
    listen(el, 'pointerdown', on); listen(el, 'pointerup', off); listen(el, 'pointercancel', off); listen(el, 'pointerleave', off);
  };
  const heard = [];
  function listen(el, type, fn, opts) { el.addEventListener(type, fn, opts); heard.push(() => el.removeEventListener(type, fn, opts)); }
  listen(window, 'keydown', onKey); listen(window, 'keyup', offKey); listen(window, 'blur', calm);
  listen(canvas, 'pointerdown', down); listen(canvas, 'pointermove', move); listen(canvas, 'pointerup', lift); listen(canvas, 'pointercancel', lift);
  hold($('f-boost'), (on) => { holdBoost = on; });
  hold($('f-fire'), (on) => { holdFire = on; });
  listen($('f-auto'), 'click', () => setAuto(!auto));
  listen($('f-next'), 'click', () => nextGoal());
  listen($('f-off'), 'click', () => { if (landed) takeOff(landed); });
  // A mouse click on a button leaves Space free to fire; keyboard users keep their focus.
  listen($('cockpit'), 'click', (e) => { if (e.detail && document.activeElement) document.activeElement.blur(); });
  listen($('f-sound'), 'click', () => hooks.onSound(sound = !sound));

  return {
    setSignals,
    setWorlds(w, l) {
      worlds = w; lanes = l;
      const same = (x) => (x ? worlds.find((y) => y.id === x.id) || null : null);
      goal = same(goal); landed = same(landed); leaving = same(leaving);
      for (const s of sparks) placeSpark(s);
    },
    start(from, to) {
      sound = hooks.sound();
      setGoal(to);
      setAuto(false);
      takeOff(worlds.find((w) => w.id === from) || worlds.find((w) => w.moon));
      flash(goal ? (goal.creature ? 'Out to the dust belt. It is waiting' : `Next stop: ${goal.name}`) : '', 4);
    },
    setGoal(id) { if (landed && landed.id === id) return; setGoal(id); if (landed) takeOff(landed); },
    setAuto,
    update,
    state: () => ({ pos: pos.toArray(), goal: goal && goal.id, landed: landed && landed.id, speed, shield, dust, auto, lane: lane && lane.name, inside, kraken: kraken.mood(), temper, far: kraken.pos.distanceTo(pos), gems: gems.filter((g) => g.mesh.visible).length }),
    dispose() {
      calm();
      kraken.setMood('calm'); kraken.go('roam');
      for (const off of heard) off();
      scene.remove(root);
      for (const x of own) x.dispose && x.dispose();
      stage.classList.remove('landed');
      if (audio) audio.close().catch(() => {});
    },
  };
}

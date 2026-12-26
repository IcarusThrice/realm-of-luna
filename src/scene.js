// The 3D star chart. Uses the global THREE loaded by index.html.
// createChart() returns null when WebGL is unavailable, and the page falls back to the list.
import { PLATE_RADIUS } from './model.js';
import { PLACE_ORBIT } from './worlds.js';
import { createFlight } from './flight.js';
import { createKraken } from './kraken.js';
import { createHypnos } from './hypnos.js';
import { makeHeat } from './heat.js';
import { paintSky, makeStars, paintMoon, makeAtmosphere, glowTexture, makeBelt } from './space.js';

const BRASS = '#d0aa5c';
const LINE = '#3a4560';
const HOME = { az: 0.95, pol: 0.98 };
const OUTER_RING = PLACE_ORBIT;
const FIT_RADIUS = 25;          // wide screens: frame the whole chart, outer orbit included
const FIT_RADIUS_TALL = 17;     // tall screens: frame the plate; the outer orbit runs off the sides
const TALL_POL = 0.74;          // tall screens: look down more steeply, to use the height

const rad = (d) => d * Math.PI / 180;

// --- Logos on the planets ------------------------------------------------------------------
// A logo is flat and a planet is not, so wrapping the image around the sphere would pinch
// it toward the poles. Instead the logo is projected straight onto the surface, the way a
// slide projector would throw it, from three sides. Seen face-on it is undistorted.
// The three faces sit a third of a turn apart, tipped up toward the camera's usual height.
const TEX_W = 512, TEX_H = 256, FACES = 3;
const FACE_LAT = rad(30);        // how far above the equator each face is centred
const FACE_SIZE = 0.74;          // logo radius, as a fraction of the planet's; larger and the faces would overlap
const FACE_LON = Math.PI - HOME.az; // longitude that faces the camera's home position

const hexRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

// What colour should the rest of the planet be? Most logos are round badges with their
// own background; continue that background over the whole planet. A bare mark on a clear
// background keeps the token's chart colour, darkened or lightened to set the mark off.
function planetColour(px, n, fallback) {
  let r = 0, g = 0, b = 0, hit = 0, total = 0;
  for (let i = 0; i < 360; i += 2) {
    for (const f of [0.9, 0.95]) {
      const x = Math.round(n / 2 + Math.cos(rad(i)) * f * n / 2), y = Math.round(n / 2 + Math.sin(rad(i)) * f * n / 2);
      const o = (Math.min(n - 1, Math.max(0, y)) * n + Math.min(n - 1, Math.max(0, x))) * 4;
      total++;
      if (px[o + 3] > 200) { hit++; r += px[o]; g += px[o + 1]; b += px[o + 2]; }
    }
  }
  if (hit / total > 0.85) return [r / hit, g / hit, b / hit];
  // A bare mark: find its average colour and pick a ground that contrasts with it.
  let mr = 0, mg = 0, mb = 0, m = 0;
  for (let o = 0; o < px.length; o += 16) if (px[o + 3] > 200) { mr += px[o]; mg += px[o + 1]; mb += px[o + 2]; m++; }
  const lum = m ? (0.2126 * mr + 0.7152 * mg + 0.0722 * mb) / m / 255 : 0.5;
  const base = hexRgb(fallback);
  return lum > 0.5 ? base.map((c) => c * 0.22 + 8) : base.map((c) => c * 0.35 + 255 * 0.65);
}

// Build the planet's surface image: ground colour, with the logo projected on each face.
function planetCanvas(img, fallback) {
  const n = 256;
  const src = document.createElement('canvas');
  src.width = src.height = n;
  const sctx = src.getContext('2d');
  sctx.drawImage(img, 0, 0, n, n);
  const px = sctx.getImageData(0, 0, n, n).data;
  const ground = planetColour(px, n, fallback);
  // A near-black planet would vanish against space, so lift the whole surface a little
  // (a "screen" blend: black becomes deep slate, white and bright colours barely move).
  const dark = (0.2126 * ground[0] + 0.7152 * ground[1] + 0.0722 * ground[2]) / 255 < 0.1;
  const LIFT = [30, 34, 50];
  const lift = (c, k) => 255 - (255 - c) * (255 - k) / 255;

  const out = document.createElement('canvas');
  out.width = TEX_W; out.height = TEX_H;
  const octx = out.getContext('2d');
  const image = octx.createImageData(TEX_W, TEX_H);
  const d = image.data;
  // Each face: its centre direction, and the "right" and "up" directions across it.
  const faces = [];
  for (let k = 0; k < FACES; k++) {
    const lon = FACE_LON + k * 2 * Math.PI / FACES;
    const c = [-Math.cos(lon) * Math.cos(FACE_LAT), Math.sin(FACE_LAT), Math.sin(lon) * Math.cos(FACE_LAT)];
    const dot = c[1];
    let up = [-dot * c[0], 1 - dot * c[1], -dot * c[2]];
    const ul = Math.hypot(up[0], up[1], up[2]);
    up = up.map((v) => v / ul);
    const right = [up[1] * c[2] - up[2] * c[1], up[2] * c[0] - up[0] * c[2], up[0] * c[1] - up[1] * c[0]];
    faces.push({ c, up, right });
  }
  for (let y = 0; y < TEX_H; y++) {
    const theta = (y + 0.5) / TEX_H * Math.PI, st = Math.sin(theta), ct = Math.cos(theta);
    for (let x = 0; x < TEX_W; x++) {
      const phi = (x + 0.5) / TEX_W * 2 * Math.PI;
      // The direction this texel points, matching three.js's sphere mapping.
      const vx = -Math.cos(phi) * st, vy = ct, vz = Math.sin(phi) * st;
      let r = ground[0], g = ground[1], b = ground[2];
      for (const f of faces) {
        if (vx * f.c[0] + vy * f.c[1] + vz * f.c[2] <= 0) continue;
        const u = (vx * f.right[0] + vy * f.right[1] + vz * f.right[2]) / FACE_SIZE;
        const v = (vx * f.up[0] + vy * f.up[1] + vz * f.up[2]) / FACE_SIZE;
        const rr = Math.hypot(u, v);
        if (rr >= 1) continue;
        const sx = Math.min(n - 1, Math.max(0, Math.round((0.5 + u / 2) * n - 0.5)));
        const sy = Math.min(n - 1, Math.max(0, Math.round((0.5 - v / 2) * n - 0.5)));
        const o = (sy * n + sx) * 4;
        const a = (px[o + 3] / 255) * Math.min(1, (1 - rr) / 0.03); // soft edge
        r += (px[o] - r) * a; g += (px[o + 1] - g) * a; b += (px[o + 2] - b) * a;
        break;
      }
      if (dark) { r = lift(r, LIFT[0]); g = lift(g, LIFT[1]); b = lift(b, LIFT[2]); }
      const o = (y * TEX_W + x) * 4;
      d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255;
    }
  }
  octx.putImageData(image, 0, 0);
  return out;
}

export function createChart({ stage, canvas, tags, sectors, yard, onPick, flight: flightHooks }) {
  const THREE = window.THREE;
  if (!THREE) return null;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  } catch (err) {
    return null;
  }
  renderer.setClearColor(0x070a13, 1);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 1400);
  const target = new THREE.Vector3(0, 0.8, 0);
  const P = (r, deg, y = 0) => new THREE.Vector3(r * Math.cos(rad(deg)), y, -r * Math.sin(rad(deg)));
  const line = (pts, color, opacity = 1) => new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity }),
  );

  // Light: a low ambient so shadowed sides stay dark, a warm key light from one side, a
  // cool fill from the other, and the Moon itself shining outward from the centre.
  const ambient = new THREE.AmbientLight(0xbfc8e6, 0.34);
  scene.add(ambient);
  const sun = new THREE.DirectionalLight(0xfff4de, 0.8);
  sun.position.set(14, 16, 9);
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0x5d7fd6, 0.28);
  fill.position.set(-12, 5, -10);
  scene.add(fill);
  const moonLight = new THREE.PointLight(0xfff0c8, 0.62, 0);
  moonLight.position.set(0, 2.6, 0);
  scene.add(moonLight);

  // The deep sky. Stars are there at once; the painted backdrop (galactic band, gas
  // clouds) takes a moment to draw and fades in when ready.
  const pixelRatio = renderer.getPixelRatio();
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const stars = makeStars(THREE, small ? 2600 : 4200, pixelRatio);
  scene.add(stars);
  const skyMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.BackSide, depthWrite: false, transparent: true, opacity: 0 });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), skyMat);
  sky.renderOrder = -2;
  scene.add(sky);
  let skyFade = -1; // -1 until the backdrop is painted, then 0..1 as it fades in
  paintSky(small ? 1024 : 1536, small ? 512 : 768, (canvasSky) => {
    skyMat.map = new THREE.CanvasTexture(canvasSky);
    skyMat.needsUpdate = true;
    skyFade = 0;
  });
  const twinkling = [stars];

  // The plate: one wedge per gauge, range rings, rim ticks.
  const circle = (r, n = 128) => {
    const pts = [];
    for (let i = 0; i < n; i++) pts.push(P(r, i * 360 / n));
    return pts;
  };
  const ring = (r, color, opacity) => {
    scene.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(circle(r)), new THREE.LineBasicMaterial({ color, transparent: true, opacity })));
  };
  for (const s of Object.values(sectors)) {
    const wedge = new THREE.Mesh(
      new THREE.CircleGeometry(PLATE_RADIUS, 48, rad(s.from), rad(s.span)),
      new THREE.MeshBasicMaterial({ color: s.color, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false }),
    );
    wedge.rotation.x = -Math.PI / 2;
    wedge.position.y = -0.02;
    scene.add(wedge);
    scene.add(line([P(2.4, s.from), P(PLATE_RADIUS, s.from)], LINE));
  }
  ring(4.4, LINE, 0.9); ring(7.3, LINE, 0.6); ring(10.3, LINE, 0.9); ring(PLATE_RADIUS, BRASS, 0.9); ring(PLATE_RADIUS + 0.5, BRASS, 0.35);
  {
    const pts = [];
    for (let i = 0; i < 72; i++) pts.push(P(PLATE_RADIUS, i * 5), P(PLATE_RADIUS - (i % 6 === 0 ? 0.7 : 0.32), i * 5));
    scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: BRASS, transparent: true, opacity: 0.7 })));
  }
  // A belt of dust between the Alliance's plate and the outer orbit.
  const belt = makeBelt(THREE, PLATE_RADIUS + 1.1, OUTER_RING - 2.4, small ? 900 : 1600, pixelRatio);
  scene.add(belt);
  twinkling.push(belt);

  // The outer orbit: where pools outside the Alliance drift.
  {
    const far = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(circle(OUTER_RING, 180)), new THREE.LineDashedMaterial({ color: 0x6b7591, dashSize: 0.35, gapSize: 0.55, transparent: true, opacity: 0.55 }));
    far.computeLineDistances();
    scene.add(far);
  }

  // The Moon Court at the centre.
  // A real moon: seas, highlands and craters, lit from one side, with its own soft glow so
  // the night side never goes black. It turns slowly.
  const moonArt = paintMoon(small ? 768 : 1024, small ? 384 : 512);
  const moonMap = new THREE.CanvasTexture(moonArt.colour);
  moonMap.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(2.05, 64, 44),
    new THREE.MeshStandardMaterial({
      map: moonMap, bumpMap: new THREE.CanvasTexture(moonArt.relief), bumpScale: 0.05, roughness: 1, metalness: 0,
      emissive: 0xffe6b0, emissiveMap: moonMap, emissiveIntensity: 0.62,
    }),
  );
  moon.position.set(0, 2.6, 0);
  moon.rotation.set(0.2, 2.2, 0.08);
  scene.add(moon);
  // Moonlight in the air around it: a tight warm corona and a wide faint bloom.
  const addGlow = (stops, scale, opacity) => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(THREE, stops), transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
    sprite.scale.set(scale, scale, 1);
    sprite.position.copy(moon.position);
    scene.add(sprite);
    return sprite;
  };
  addGlow([[0, 'rgba(255,240,205,0.9)'], [0.3, 'rgba(255,232,180,0.42)'], [0.55, 'rgba(255,220,160,0.12)'], [1, 'rgba(255,220,160,0)']], 12, 0.85);
  addGlow([[0, 'rgba(190,205,255,0.32)'], [0.4, 'rgba(150,170,255,0.1)'], [1, 'rgba(150,170,255,0)']], 30, 0.6);
  // And a pool of moonlight on the plate beneath it.
  {
    const pool = new THREE.Mesh(
      new THREE.CircleGeometry(PLATE_RADIUS * 0.72, 64),
      new THREE.MeshBasicMaterial({ map: glowTexture(THREE, [[0, 'rgba(255,236,190,0.5)'], [0.35, 'rgba(255,226,170,0.16)'], [1, 'rgba(255,226,170,0)']]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 0.012;
    scene.add(pool);
  }
  const atmosphere = makeAtmosphere(THREE);
  scene.add(line([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.7, 0)], BRASS));

  // Fixed lettering, projected each frame: the name of each quarter, at the rim.
  const marks = [];
  for (const s of Object.values(sectors)) {
    const el = document.createElement('div');
    el.className = 'mark';
    el.textContent = s.name;
    el.style.color = s.color;
    tags.appendChild(el);
    marks.push({ el, v: P(PLATE_RADIUS + 1.7, s.from + s.span / 2), box: null });
  }

  const kraken = createKraken(THREE, glowTexture, [PLATE_RADIUS + 1.1, OUTER_RING - 2.4]);
  kraken.pick.userData.pick = 'kraken';
  scene.add(kraken.group);

  // Hypnos, the graveyard. Its graves can be picked and visited like planets.
  const hypnos = createHypnos(THREE, glowTexture, P(yard.place.r, yard.place.deg));
  hypnos.build(yard.graves, P(yard.place.r, yard.place.deg, yard.place.y + yard.place.size - 0.06));
  scene.add(hypnos.root);
  const graveBalls = yard.graves.map((g) => {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(1.5, 10, 8), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    ball.position.copy(hypnos.at[g.id]).setY(hypnos.at[g.id].y - 0.6);
    ball.userData.pick = 'grave:' + g.id;
    scene.add(ball);
    return ball;
  });

  const selRing = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 10, 72), new THREE.MeshBasicMaterial({ color: BRASS }));
  selRing.visible = false;
  scene.add(selRing);

  // worlds: everything that can be selected, entered or landed on, the Moon included.
  // Each is { id, name, note, pos, radius, place }.
  let group = null, lanesOn = true, selected = null;
  let worlds = [], lanes = [], bodies = [], pickable = [], tagEls = {}, signals = [];

  // One surface per logo and ground colour, kept for the life of the page. Each resolves
  // to a texture, or null if the logo cannot load.
  const surfaces = new Map();
  const surface = (url, fallback) => {
    const id = url + ' ' + fallback;
    if (!surfaces.has(id)) {
      surfaces.set(id, new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          try {
            const tex = new THREE.CanvasTexture(planetCanvas(img, fallback));
            tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
            resolve(tex);
          } catch (err) { resolve(null); }
        };
        img.onerror = () => resolve(null);
        img.src = url;
      }));
    }
    return surfaces.get(id);
  };

  // Heat: fire round the planets that trade most today, frost round the ones that do not.
  const flameFor = makeHeat(THREE);
  let heats = {}, heatOn = true, flames = [];
  function drawHeat() {
    for (const f of flames) { scene.remove(f); f.material.dispose(); }
    flames = [];
    for (const w of worlds) {
      if (w.place || w.creature || w.grave || w.ghost || heats[w.id] == null) continue;
      const f = flameFor(w.pos, w.radius, heats[w.id]);
      f.visible = heatOn;
      scene.add(f);
      flames.push(f);
    }
  }

  function clear() {
    if (group) {
      group.traverse((o) => {
        if (o.userData.shared) return; // glow shells share one geometry and material set
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
      scene.remove(group);
    }
    Object.values(tagEls).forEach((el) => el.remove());
    tagEls = {}; bodies = []; pickable = [kraken.pick, ...graveBalls]; lanes = [];
  }

  // planets: [{ id, name, note, deg, r, y, size, color, logo, ghost, place, zone }]
  // links:   [{ id, from, to, value, live }]
  function setWorlds(planets, links) {
    const turns = new Map(bodies.map((b) => [b.id, b.turn])); // keep each planet's spin across a refresh
    clear();
    group = new THREE.Group();
    scene.add(group);
    worlds = [{ id: 'luna', name: 'LUNA', note: "Terra's own coin", pos: moon.position.clone(), radius: 2.05, moon: true, box: null },
      { id: 'kraken', name: 'Kraken', note: '', pos: kraken.pos, radius: 1.5, creature: true, box: null }];
    planets.forEach((p, i) => {
      const pos = P(p.r, p.deg, p.y), base = P(p.r, p.deg, 0);
      worlds.push({ id: p.id, name: p.name, note: p.note || '', pos, radius: p.size, place: !!p.place, ghost: !!p.ghost, box: null });
      if (!p.place) {
        group.add(line([base, pos], 0x5b6680));
        const foot = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.45, 40), new THREE.MeshBasicMaterial({ color: sectors[p.zone].color, side: THREE.DoubleSide }));
        foot.rotation.x = -Math.PI / 2;
        foot.position.copy(base).setY(0.01);
        group.add(foot);
      }
      // A ghost is a coin the chart knows of but has not read yet: drawn hollow.
      const mat = p.ghost
        ? new THREE.MeshBasicMaterial({ color: p.color, wireframe: true, transparent: true, opacity: 0.45 })
        : new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.58, metalness: 0.05, emissive: p.color, emissiveIntensity: 0.18 });
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(p.size, p.ghost ? 14 : 48, p.ghost ? 10 : 32), mat);
      mesh.position.copy(pos);
      mesh.userData.pick = p.id;
      if (!p.ghost) atmosphere(mesh, p.size, p.color, 1);
      pickable.push(mesh);
      group.add(mesh);
      if (p.logo && !p.ghost) {
        surface(p.logo, p.color).then((tex) => {
          if (!tex || !mesh.parent || !mesh.parent.parent) return; // logo missing, or redrawn meanwhile
          mat.map = tex; mat.emissiveMap = tex;
          mat.color.set(0xffffff); mat.emissive.set(0xffffff);
          mat.emissiveIntensity = 0.22;
          mat.needsUpdate = true;
        });
      }
      bodies.push({ id: p.id, mesh, turn: turns.get(p.id) || 0, v: 0.14 + (i % 4) * 0.03 });
      if (p.place) {
        // Places wear a ring, so they read as somewhere to visit and not as a coin.
        const halo = new THREE.Mesh(new THREE.TorusGeometry(p.size * 1.55, 0.035, 8, 80), new THREE.MeshBasicMaterial({ color: p.color }));
        halo.position.copy(pos);
        halo.rotation.set(Math.PI / 2 - 0.35, 0.2, 0);
        group.add(halo);
      }
    });

    for (const g of yard.graves) worlds.push({ id: 'grave:' + g.id, name: g.name, note: '', pos: hypnos.at[g.id].clone(), radius: hypnos.radius[g.id], grave: g.kind, until: g.until || 0, box: null });

    // Lanes: one per pair of planets that trade with each other, thicker for deeper pools.
    const at = Object.fromEntries(worlds.map((w) => [w.id, w]));
    const top = Math.max(0, ...links.map((l) => l.value));
    for (const l of links) {
      const a = at[l.from], b = at[l.to];
      if (!a || !b || !l.live) continue;
      const mid = a.pos.clone().add(b.pos).multiplyScalar(0.5);
      mid.y += a.moon || b.moon ? 0.4 : 1.5;
      const curve = new THREE.QuadraticBezierCurve3(a.pos, mid, b.pos);
      const depth = top > 0 ? Math.pow(l.value / top, 0.4) : 0;
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.012 + 0.05 * depth, 6, false), new THREE.MeshBasicMaterial({ color: BRASS, transparent: true, opacity: 0.32, depthWrite: false }));
      mesh.visible = lanesOn;
      group.add(mesh);
      lanes.push({ id: l.id, from: l.from, to: l.to, name: `${a.name}\u2013${b.name}`, depth, mesh, pools: l.pools || [], points: curve.getPoints(48) });
    }

    for (const w of worlds) {
      if (w.grave) continue; // its name is on the headstone
      const tag = document.createElement('button');
      tag.type = 'button';
      tag.className = 'tag' + (w.place ? ' place' : '') + (w.ghost ? ' ghost' : '');
      const nm = document.createElement('b'); nm.textContent = w.name;
      tag.appendChild(nm);
      if (w.note) { const n = document.createElement('i'); n.textContent = w.note; tag.appendChild(n); }
      tag.addEventListener('click', () => onPick(w.id));
      tags.appendChild(tag);
      tagEls[w.id] = tag;
      w.anchor = w.pos.clone().setY(w.pos.y - w.radius - 0.25);
    }
    drawHeat();
    setSelected(selected);
    if (flying) { flying.setWorlds(worlds, lanes); flying.setSignals(signals); }
  }

  function setSelected(id) {
    selected = id;
    for (const [key, el] of Object.entries(tagEls)) el.setAttribute('aria-pressed', key === id ? 'true' : 'false');
    for (const w of worlds) w.box = null; // the selected label is larger, so measure again
    for (const l of lanes) l.mesh.material.opacity = !id ? 0.32 : l.from === id || l.to === id ? 0.85 : 0.1;
  }

  // Camera: drag to turn, wheel or pinch to zoom. `auto` holds until the viewer zooms,
  // `tilted` until they drag: until then the view keeps fitting itself to the stage.
  const HOME_AT = target.clone();
  const view = { az: HOME.az, pol: HOME.pol, dist: 60, x: HOME_AT.x, y: HOME_AT.y, z: HOME_AT.z, auto: true, tilted: false };
  let W = 1, H = 1, dockBoxes = [];
  // 0 on a wide stage, 1 on a tall one, blending between aspect ratios 1.25 and 0.85.
  const tall = () => Math.min(1, Math.max(0, (1.25 - W / H) / 0.4));
  const fitDist = () => {
    const radius = FIT_RADIUS + (FIT_RADIUS_TALL - FIT_RADIUS) * tall();
    return Math.min(150, Math.max(40, radius / (Math.tan(rad(19)) * (W / H))));
  };
  const homePol = () => HOME.pol + (TALL_POL - HOME.pol) * tall();
  const resize = () => {
    W = stage.clientWidth || 1; H = stage.clientHeight || 1;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    if (view.auto) view.dist = fitDist();
    if (!view.tilted) view.pol = homePol();
    // Where the controls sit, so labels can keep clear of them.
    const frame = stage.getBoundingClientRect();
    dockBoxes = Array.from(stage.querySelectorAll('.dock')).map((el) => el.getBoundingClientRect()).filter((r) => r.width > 0)
      .map((r) => ({ l: r.left - frame.left - 4, r: r.right - frame.left + 4, t: r.top - frame.top - 4, b: r.bottom - frame.top + 4 }));
  };
  if (window.ResizeObserver) new ResizeObserver(resize).observe(stage); else window.addEventListener('resize', resize);
  resize();

  const still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The camera glides between views; any drag or zoom takes over at once.
  let glide = null;
  const KEYS = ['az', 'pol', 'dist', 'x', 'y', 'z'];
  const glideTo = (to, then) => {
    const turn = Math.atan2(Math.sin(to.az - view.az), Math.cos(to.az - view.az)); // the short way round
    glide = { from: Object.fromEntries(KEYS.map((k) => [k, view[k]])), to: { ...to, az: view.az + turn }, t: still ? 1 : 0, then };
  };
  const zoom = (f) => { glide = null; view.auto = false; view.dist = Math.min(170, Math.max(2.4, view.dist * f)); };
  const home = () => (following = false, glideTo({ az: HOME.az, pol: homePol(), dist: fitDist(), x: HOME_AT.x, y: HOME_AT.y, z: HOME_AT.z }, () => { view.auto = true; view.tilted = false; view.dist = fitDist(); }));

  // Go into one planet: stop close by, on its far side, so the Moon hangs in the distance.
  let following = false; // the kraken moves, so a camera on it has to move too
  function enter(id) {
    const w = worlds.find((x) => x.id === id);
    if (!w) return;
    view.auto = false; view.tilted = true;
    following = !!w.creature;
    const out = Math.atan2(w.pos.z, w.pos.x);
    // Hypnos is seen from the Moon's side, through its gate; a grave from in front of its stone.
    if (id === 'place:hypnos') { glideTo({ az: out + Math.PI, pol: 1.36, dist: 23 + 14 * tall(), x: hypnos.centre.x, y: 2.4, z: hypnos.centre.z }); return; }
    if (w.grave) { glideTo({ az: out + Math.PI + 0.22 * hypnos.side[id.slice(6)], pol: 1.32, dist: 7.4 + 3.5 * tall(), x: w.pos.x, y: w.pos.y - 0.75, z: w.pos.z }); return; }
    glideTo({ az: w.moon ? view.az : w.creature ? kraken.front() + 0.5 : Math.atan2(w.pos.z, w.pos.x) + 0.42, pol: 1.22, dist: w.radius * (5.4 + 2.2 * tall()) + 0.6, x: w.pos.x, y: w.pos.y, z: w.pos.z });
  }

  const ptrs = {};
  let pinch = 0, flying = null;
  // Clicking a planet picks it. A press that moves is a drag, not a click.
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const planetAt = (e) => {
    const box = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - box.left) / box.width) * 2 - 1, -((e.clientY - box.top) / box.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects([moon, ...pickable], false)[0];
    return hit ? (hit.object === moon ? 'luna' : hit.object.userData.pick) : null;
  };
  let press = null, hoverDue = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (flying) return;
    press = { x: e.clientX, y: e.clientY, t: e.timeStamp, id: e.pointerId }; // the event's own time, so a slow frame cannot stretch a click
    ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* older browsers */ }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (flying) return;
    const p = ptrs[e.pointerId];
    if (!p) {
      // Not dragging: show a pointing hand over anything that can be picked.
      if (e.pointerType === 'mouse' && !hoverDue) {
        hoverDue = requestAnimationFrame(() => { hoverDue = null; canvas.style.cursor = !flying && planetAt(e) ? 'pointer' : ''; });
      }
      return;
    }
    const ids = Object.keys(ptrs);
    if (ids.length === 1) {
      if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > 0) glide = null;
      view.tilted = true;
      view.az -= (e.clientX - p.x) * 0.006;
      view.pol = Math.min(1.47, Math.max(0.3, view.pol - (e.clientY - p.y) * 0.005));
    }
    p.x = e.clientX; p.y = e.clientY;
    if (ids.length === 2) {
      const a = ptrs[ids[0]], b = ptrs[ids[1]];
      const dd = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch) zoom(pinch / dd);
      pinch = dd;
    }
  });
  const drop = (e) => { delete ptrs[e.pointerId]; pinch = 0; };
  canvas.addEventListener('pointerup', (e) => {
    const clicked = press && press.id === e.pointerId && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 6 && e.timeStamp - press.t < 600;
    press = null;
    drop(e);
    if (!clicked || flying) return;
    const hit = planetAt(e);
    if (hit) onPick(hit);
  });
  canvas.addEventListener('pointercancel', drop);
  canvas.addEventListener('wheel', (e) => { if (flying) return; e.preventDefault(); zoom(Math.exp(e.deltaY * 0.0012)); }, { passive: false });

  // Flight. While a flight is on, it owns the camera and the pointer.
  function launch(from, to) {
    if (flying) return;
    glide = null;
    canvas.style.cursor = '';
    flying = createFlight({ THREE, scene, camera, stage, canvas, glowTexture, still, kraken, hypnos, belt: [PLATE_RADIUS + 1.1, OUTER_RING - 2.4], hooks: flightHooks });
    stage.classList.add('flying');
    flying.setWorlds(worlds, lanes);
    flying.setSignals(signals);
    flying.start(from, to);
    resize();
  }
  function endFlight() {
    if (!flying) return;
    flying.dispose();
    flying = null;
    stage.classList.remove('flying');
    camera.fov = 38;
    camera.up.set(0, 1, 0);
    resize();
  }

  const v3 = new THREE.Vector3();
  let last = performance.now(), clock = 0, gloom = 0;
  const frame = (now) => {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
    if (!still) {
      clock += dt;
      for (const t of twinkling) t.material.uniforms.uTime.value = clock;
      moon.rotation.y += 0.02 * dt;
      belt.rotation.y += 0.004 * dt;
      for (const b of bodies) { b.turn += b.v * dt; b.mesh.rotation.y = b.turn; }
    }
    if (glide) {
      // By the clock, not by frames, so a slow device finishes the move in the same time.
      if (glide.t < 1) { glide.start = glide.start || now; glide.t = Math.min(1, (now - glide.start) / 1300); }
      const k = glide.t < 0.5 ? 4 * glide.t ** 3 : 1 - Math.pow(-2 * glide.t + 2, 3) / 2; // ease in and out
      for (const key of KEYS) view[key] = glide.from[key] + (glide.to[key] - glide.from[key]) * k;
      if (glide.t >= 1) { const then = glide.then; glide = null; if (then) then(); }
    }
    kraken.update(dt, still);
    hypnos.update(dt, still, camera, selected);
    if (heatOn) for (const f of flames) { f.quaternion.copy(camera.quaternion); f.material.uniforms.uTime.value = still ? 3 : clock; }
    // Near Hypnos the light turns cold and the sky dims.
    gloom += ((camera.position.distanceTo(hypnos.centre) < 17 ? 1 : 0) - gloom) * (1 - Math.exp(-1.2 * dt));
    sun.intensity = 0.8 - 0.62 * gloom; ambient.intensity = 0.34 - 0.1 * gloom;
    for (const t of twinkling) t.material.uniforms.uGloom.value = gloom;
    if (following && !flying) {
      if (glide) { glide.to.x = kraken.pos.x; glide.to.y = kraken.pos.y + 0.3; glide.to.z = kraken.pos.z; } else { view.x = kraken.pos.x; view.y = kraken.pos.y + 0.3; view.z = kraken.pos.z; }
    }
    if (skyFade >= 0 && skyFade < 1) { skyFade = Math.min(1, skyFade + dt / 1.4); }
    if (skyFade >= 0) skyMat.opacity = skyFade * (1 - 0.62 * gloom);
    if (flying) {
      flying.update(dt);
    } else {
      const sp = Math.sin(view.pol);
      target.set(view.x, view.y, view.z);
      camera.position.set(target.x + view.dist * sp * Math.cos(view.az), target.y + view.dist * Math.cos(view.pol), target.z + view.dist * sp * Math.sin(view.az));
      camera.lookAt(target);
    }
    camera.updateMatrixWorld();

    // The selection ring circles the chosen planet and always faces the viewer.
    const cur = worlds.find((w) => w.id === selected);
    // From close by the planet fills the view and needs no ring.
    selRing.visible = !!cur && !cur.creature && !cur.grave && cur.id !== 'place:hypnos' && !flying && camera.position.distanceTo(cur.pos) > cur.radius * 10;
    if (cur) {
      selRing.position.copy(cur.pos);
      selRing.scale.setScalar(cur.radius * 1.3 + 0.12);
      selRing.quaternion.copy(camera.quaternion);
    }

    // Labels: selected first, then places, then nearest. A label that would cover one already placed, sit
    // under a control, or run off the stage fades out; its planet stays in the list.
    const spots = [];
    for (const w of worlds) {
      const el = tagEls[w.id];
      if (!el) continue;
      if (!w.box) w.box = { w: el.offsetWidth, h: el.offsetHeight };
      if (w.creature) w.anchor.copy(w.pos).setY(w.pos.y - 1.9);
      v3.copy(w.anchor).project(camera);
      spots.push({ w, el, x: (v3.x * 0.5 + 0.5) * W, y: (-v3.y * 0.5 + 0.5) * H + 4, z: v3.z });
    }
    // Discs of the planets on screen, so a label is not drawn over a planet in front of it.
    const tanHalf = Math.tan(rad(camera.fov / 2));
    const discs = [];
    for (const w of worlds) {
      const far = camera.position.distanceTo(w.pos);
      const r = (w.radius / Math.max(0.01, far) / tanHalf) * (H / 2);
      v3.copy(w.pos).project(camera);
      if (v3.z < 1 && !w.creature) discs.push({ id: w.id, x: (v3.x * 0.5 + 0.5) * W, y: (-v3.y * 0.5 + 0.5) * H, r, far });
    }
    spots.sort((p, q) => (q.w.id === selected) - (p.w.id === selected) || !!q.w.place - !!p.w.place || p.z - q.z);
    const taken = dockBoxes.slice();
    for (const p of spots) {
      // A place near the edge keeps its label, nudged inward.
      if (p.w.place && p.z < 1 && p.x > 0 && p.x < W) p.x = Math.min(W - p.w.box.w / 2 - 6, Math.max(p.w.box.w / 2 + 6, p.x));
      const box = { l: p.x - p.w.box.w / 2 - 4, r: p.x + p.w.box.w / 2 + 4, t: p.y - 4, b: p.y + p.w.box.h + 4 };
      const cut = box.l < -2 || box.r > W + 2 || box.t < -2 || box.b > H + 2;
      const behind = discs.some((d) => d.r > 36 && d.id !== p.w.id && d.far < camera.position.distanceTo(p.w.pos) && Math.hypot(p.x - d.x, p.y + 12 - d.y) < d.r);
      const clash = p.z > 1 || (p.w.creature && flying && camera.position.distanceTo(p.w.pos) < 9) || cut || behind || taken.some((o) => box.l < o.r && box.r > o.l && box.t < o.b && box.b > o.t);
      p.el.classList.toggle('hid', clash);
      if (clash) continue;
      taken.push(box);
      p.el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,0)`;
    }
    // Quarter names give way to any planet label over them.
    for (const m of marks) {
      v3.copy(m.v).project(camera);
      const x = (v3.x * 0.5 + 0.5) * W, y = (-v3.y * 0.5 + 0.5) * H - 4;
      if (!m.box) m.box = { w: m.el.offsetWidth, h: m.el.offsetHeight };
      const box = { l: x - m.box.w / 2, r: x + m.box.w / 2, t: y - m.box.h, b: y };
      const cut = v3.z > 1 || box.l < 0 || box.r > W || box.t < 0 || box.b > H;
      m.el.classList.toggle('hid', !!flying || cut || discs.some((d) => d.x + d.r > box.l && d.x - d.r < box.r && d.y + d.r > box.t && d.y - d.r < box.b) || taken.some((o) => box.l < o.r && box.r > o.l && box.t < o.b && box.b > o.t));
      m.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
    }
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  return {
    setWorlds,
    setSelected,
    // { planet id: 0 to 1 }; a planet left out has no known volume and wears nothing.
    setHeat(next) { heats = next; drawHeat(); },
    showHeat(on) { heatOn = on; for (const f of flames) f.visible = on; },
    setLanes(on) { lanesOn = on; for (const l of lanes) l.mesh.visible = on; },
    zoom,
    home,
    enter,
    // Price gaps to scatter along the lanes in flight: [{ pool, title, text }]
    setSignals(list) { signals = list; if (flying) flying.setSignals(list); },
    launch,
    endFlight,
    flight: () => flying,
  };
}

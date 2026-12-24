// Hypnos, the graveyard: a cold patch beyond the dust belt where closed and closing protocols
// rest. Each grave has its own kind of dead star, set by what happened (GRAVES in worlds.js).
// The scenery is made here; the ship's rules about it are in flight.js.
const NOISE = `
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
    return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; } return v; }`;
// Flat glows sit a little further back than they look, so they never cut through a headstone.
const BACK = 'varying vec2 vUv; void main(){ vUv = uv; vec4 m = modelViewMatrix * vec4(position, 1.0), b = projectionMatrix * (m - vec4(0.0, 0.0, 2.2, 0.0)); gl_Position = projectionMatrix * m; gl_Position.z = b.z / b.w * gl_Position.w; }';
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';

// Where each grave stands: across (x) and further out (z), measured from the middle of the plot.
const SPOTS = { axelar: [-5.6, 1.7, -2.6], noble: [5.6, 1.7, -2.6], stride: [-6.4, 1.6, 4.2], phoenix: [-2.9, 1.4, 7.6], ura: [2.9, 1.4, 7.4], tartarus: [7.4, 2.3, 4.8] };
export const REACH = 13; // how far from the middle the ship may roam

export function createHypnos(THREE, glowTexture, centre) {
  const root = new THREE.Group();
  const out = Math.atan2(centre.x, centre.z); // the turn that points local +z away from the Moon
  const spot = (x, y, z) => new THREE.Vector3(centre.x + x * Math.cos(out) + z * Math.sin(out), y, centre.z - x * Math.sin(out) + z * Math.cos(out));
  const at = Object.fromEntries(Object.entries(SPOTS).map(([id, s]) => [id, spot(...s)]));
  const glow = glowTexture(THREE, [[0, 'rgba(255,255,255,1)'], [0.3, 'rgba(255,255,255,0.38)'], [1, 'rgba(255,255,255,0)']]);
  const sprite = (color, size, opacity, pos, parent = root) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.scale.set(size, size, 1);
    if (pos) s.position.copy(pos);
    parent.add(s);
    return s;
  };
  const clocks = [], faces = [], moving = []; // shader clocks, flat things that face the viewer, everything else that moves
  const flat = (size, fragment, pos, uniforms = {}, blending = THREE.AdditiveBlending) => {
    const mat = new THREE.ShaderMaterial({ uniforms: { uTime: { value: 0 }, ...uniforms }, vertexShader: BACK, fragmentShader: NOISE + fragment, transparent: true, depthWrite: false, blending });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
    mesh.position.copy(pos);
    root.add(mesh);
    clocks.push(mat.uniforms.uTime); faces.push(mesh);
    return mesh;
  };

  // --- Stonework -------------------------------------------------------------------------------
  const paint = (w, h, draw) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.fillStyle = '#5b6272'; g.fillRect(0, 0, w, h);
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 700; i++) { g.fillStyle = rnd() < 0.55 ? `rgba(20,24,36,${rnd() * 0.16})` : `rgba(180,196,214,${rnd() * 0.1})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 1 + rnd() * rnd() * 26, 1 + rnd() * rnd() * 12, rnd() * 3, 0, 7); g.fill(); }
    draw(g);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    return t;
  };
  const carve = (g, text, x, y, font, colour = '#f3ead2') => { g.font = font; g.textAlign = 'center'; g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillText(text, x + 2, y + 3); g.fillStyle = colour; g.fillText(text, x, y); };
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x565d6d, roughness: 0.95, emissive: 0x2a3040, emissiveIntensity: 0.5 });
  const slab = (w, h) => {
    const s = new THREE.Shape(), r = w * 0.3;
    s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h - r); s.quadraticCurveTo(-w / 2, h, -w / 2 + r, h); s.lineTo(w / 2 - r, h); s.quadraticCurveTo(w / 2, h, w / 2, h - r); s.lineTo(w / 2, 0); s.closePath();
    return s;
  };
  const W = 1.9, H = 1.75, DEEP = 0.24;
  const body = new THREE.ExtrudeGeometry(slab(W, H), { depth: DEEP, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 2 });
  const face = new THREE.ShapeGeometry(slab(W, H), 16);
  { const p = face.attributes.position, uv = face.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / W + 0.5, p.getY(i) / H); }
  const lit = {};
  function headstone(g, pos, i) {
    const stone = new THREE.Group();
    const map = paint(512, 472, (c) => {
      c.strokeStyle = 'rgba(243,234,210,0.35)'; c.lineWidth = 3; c.beginPath(); c.moveTo(120, 262); c.lineTo(392, 262); c.stroke();
      let size = 74;
      do { size -= 2; c.font = `600 ${size}px Marcellus, Georgia, serif`; } while (c.measureText(g.stone[0]).width > 420);
      carve(c, g.stone[0], 256, 222, c.font);
      carve(c, g.stone[1], 256, 326, '34px "Albert Sans", sans-serif', '#cfd6e2');
      if (g.stone[2]) carve(c, g.stone[2], 256, 378, '34px "Albert Sans", sans-serif', '#cfd6e2');
    });
    const mat = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.26, roughness: 0.95 });
    stone.add(new THREE.Mesh(body, stoneMat));
    for (const back of [0, 1]) { const f = new THREE.Mesh(face, mat); f.position.z = back ? -0.04 : DEEP + 0.04; f.rotation.y = back ? Math.PI : 0; stone.add(f); }
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(W * 1.25, 0.2, 0.7), stoneMat);
    plinth.position.set(0, -0.08, DEEP / 2);
    stone.add(plinth);
    stone.position.copy(pos);
    stone.rotation.set(0, out + Math.PI, (i % 2 ? 1 : -1) * 0.035);
    root.add(stone);
    lit[g.id] = { mat, near: 0 };
    moving.push((t) => { stone.position.y = pos.y + Math.sin(t * 0.5 + i * 1.7) * 0.06; });
  }

  // The gate.
  {
    const gate = new THREE.Group();
    for (const x of [-2.7, 2.7]) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 6.6, 8), stoneMat);
      pillar.position.set(x, 2.5, 0);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.22, 0.85), stoneMat);
      cap.position.set(x, 5.85, 0);
      const base = cap.clone(); base.position.y = -0.8;
      gate.add(pillar, cap, base);
      sprite(0x7fb8ff, 1.5, 0.55, new THREE.Vector3(x, 7.95, 0), gate);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.34, 7), new THREE.MeshBasicMaterial({ color: 0xbfe0ff }));
      flame.position.set(x, 7.75, 0);
      gate.add(flame);
    }
    const sign = paint(1024, 260, (c) => {
      carve(c, 'HYPNOS', 512, 118, '104px Marcellus, Georgia, serif');
      carve(c, 'Here sleep the protocols', 512, 200, '46px "Albert Sans", sans-serif', '#cfd6e2');
    });
    const plain = stoneMat, art = new THREE.MeshStandardMaterial({ map: sign, emissiveMap: sign, emissive: 0xffffff, emissiveIntensity: 0.5, roughness: 0.95 });
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.5, 0.45), [plain, plain, plain, plain, art, art]);
    lintel.position.y = 6.7;
    gate.add(lintel);
    gate.position.copy(spot(0, 0, -8.6));
    gate.rotation.y = out + Math.PI;
    root.add(gate);
  }

  // --- The dead -----------------------------------------------------------------------------------
  // How far along a closing is, 0 to 1, by the real calendar.
  const along = (g) => (g.until ? Math.min(1, Math.max(0, (Date.now() - g.since) / (g.until - g.since))) : 1);
  const MAKE = {
    // A bridge closing: a wormhole that shrinks each day and shuts on the deadline.
    wormhole(g, p) {
      const left = 1 - along(g), size = left > 0 ? 0.45 + 0.55 * left : 0.16;
      flat(5.4 * size, `uniform float uTime; varying vec2 vUv; void main(){
        vec2 p = (vUv - 0.5) * 2.0; float r = length(p), a = atan(p.y, p.x); if (r > 1.0) discard;
        float d = 1.0 / (r + 0.12);
        float s = sin(a * 3.0 + d * 5.0 - uTime * 2.2) * 0.5 + 0.5;
        float n = fbm(vec2(cos(a + d * 0.9 + uTime * 0.2), sin(a + d * 0.9 + uTime * 0.2)) * 1.9 + d * 0.8 - uTime * 0.35);
        float ring = smoothstep(1.0, 0.72, r), core = smoothstep(0.24, 0.0, r);
        vec3 c = mix(vec3(0.2, 0.08, 0.55), vec3(0.72, 0.5, 1.0), s * n * 1.7);
        c = mix(c, vec3(0.45, 0.8, 1.0), smoothstep(0.5, 0.15, r) * 0.6) * (0.35 + n * 1.2);
        c += vec3(0.95, 0.9, 1.0) * core * 1.0 + vec3(0.6, 0.4, 1.0) * smoothstep(0.08, 0.0, abs(r - 0.8)) * 0.7;
        gl_FragColor = vec4(c, ring * (0.45 + 0.55 * max(n, core))); }`, p);
      sprite(0x7a4ff0, 7 * size, 0.32, p);
      return 1.05 * size + 0.35;
    },
    // Money being paused: a planet icing over from its poles.
    ice(g, p) {
      const mat = new THREE.ShaderMaterial({ uniforms: { uIce: { value: along(g) }, uSun: { value: new THREE.Vector3(-p.x, 2, -p.z).normalize() } },
        vertexShader: 'varying vec3 vP, vN, vV; void main(){ vP = normalize(position); vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: NOISE + `uniform float uIce; uniform vec3 uSun; varying vec3 vP, vN, vV; void main(){
          vec2 q = vec2(atan(vP.z, vP.x) * 1.9, vP.y * 3.2);
          float n = fbm(q * 1.5) * 0.7 + fbm(q * 5.0) * 0.3, cold = abs(vP.y) + (n - 0.5) * 0.85;
          float ice = smoothstep(0.0, 0.05, cold - (1.08 - uIce * 1.35));
          float crack = smoothstep(0.035, 0.0, abs(fbm(q * 3.1 + 4.0) - 0.5)) * ice;
          vec3 sea = mix(vec3(0.02, 0.13, 0.34), vec3(0.12, 0.42, 0.82), n);
          vec3 c = mix(sea, vec3(0.8, 0.91, 0.98) * (0.72 + n * 0.45), ice); c = mix(c, vec3(0.25, 0.55, 0.8), crack * 0.8);
          float l = max(dot(vN, uSun), 0.0) * 0.95 + 0.2; float rim = pow(1.0 - max(dot(vN, vV), 0.0), 3.0);
          gl_FragColor = vec4(c * l + vec3(0.4, 0.7, 1.0) * rim * 0.55, 1.0); }` });
      const ball = new THREE.Mesh(new THREE.SphereGeometry(1.05, 48, 32), mat);
      ball.position.copy(p); ball.rotation.z = 0.3;
      root.add(ball);
      moving.push((t) => { ball.rotation.y = t * 0.1; });
      sprite(0x86c4ff, 4.4, 0.35, p);
      snow(p, 1.35, 1.9, 60, 0xe4f3ff);
      return 1.05;
    },
    // Closed in good order: a giant that puffed away and left a white dwarf.
    dwarf(g, p) {
      flat(5.6, `uniform float uTime; varying vec2 vUv; void main(){
        vec2 p = (vUv - 0.5) * 2.0; float r = length(p), a = atan(p.y, p.x);
        float n = fbm(vec2(cos(a), sin(a)) * 2.2 + r * 2.6 - uTime * 0.05), m = fbm(p * 5.0 + n);
        float shell = smoothstep(0.26, 0.0, abs(r - 0.6 - (n - 0.5) * 0.34)), inner = smoothstep(0.75, 0.0, r) * 0.32;
        vec3 c = mix(vec3(0.95, 0.25, 0.14), vec3(1.0, 0.68, 0.36), m) * shell * (0.45 + m) + vec3(0.2, 0.5, 0.75) * inner * (0.4 + m);
        float k = smoothstep(1.0, 0.8, r); gl_FragColor = vec4(c * k, k * (shell * 0.85 + inner)); }`, p);
      const star = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      star.position.copy(p);
      root.add(star);
      const halo = sprite(0xdce9ff, 1.7, 0.95, p);
      moving.push((t) => { const k = 1.7 + Math.sin(t * 1.7) * 0.08; halo.scale.set(k, k, 1); });
      return 0.55;
    },
    // Shut, but still holding pools: a neutron star, small, dense and spinning.
    pulsar(g, p) {
      const spin = new THREE.Group(), small = g.id === 'ura';
      spin.position.copy(p);
      spin.add(new THREE.Mesh(new THREE.SphereGeometry(small ? 0.22 : 0.29, 24, 16), new THREE.MeshBasicMaterial({ color: 0xeaf8ff })));
      const beamMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: VERT, fragmentShader: 'varying vec2 vUv; void main(){ gl_FragColor = vec4(0.5, 0.85, 1.0, pow(vUv.y, 2.2) * 0.42); }' });
      const lean = new THREE.Group();
      lean.rotation.z = 1.12;
      for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.ConeGeometry(0.42, 4.6, 28, 1, true), beamMat); b.position.y = 2.3 * s; b.rotation.z = s > 0 ? Math.PI : 0; lean.add(b); }
      const loop = new THREE.LineBasicMaterial({ color: 0x79aaff, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false });
      for (let i = 0; i < 8; i++) for (const size of [0.75, 1.2]) {
        const pts = [];
        for (let k = 0; k <= 40; k++) { const q = k / 40 * Math.PI, r = size * Math.sin(q) ** 2; pts.push(new THREE.Vector3(r * Math.sin(q), r * Math.cos(q), 0)); }
        const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), loop);
        l.rotation.y = i * Math.PI / 4;
        lean.add(l);
      }
      spin.add(lean);
      root.add(spin);
      sprite(0xa8dcff, small ? 1.5 : 1.9, 0.9, p);
      const rate = small ? 2.1 : 1.25;
      beams.push({ id: g.id, pos: p, dir: new THREE.Vector3(), reach: 4.6 });
      const own = beams[beams.length - 1];
      moving.push((t) => { spin.rotation.y = t * rate; own.dir.set(0, 1, 0).applyQuaternion(lean.quaternion).applyQuaternion(spin.quaternion); });
      return small ? 0.3 : 0.36;
    },
    // Kept for a confirmed hack: a black hole. Empty, and long may it stay so.
    hole(g, p) {
      const R = 0.95;
      const disc = new THREE.Mesh(new THREE.RingGeometry(R * 1.25, R * 3.1, 96, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: { value: 0 } },
        vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: NOISE + `uniform float uTime; varying vec2 vP; void main(){ float r = length(vP) / ${R.toFixed(2)}, a = atan(vP.y, vP.x), t = (r - 1.25) / 1.85;
          float w = a + 5.0 / r - uTime * 1.1 / sqrt(r), n = fbm(vec2(cos(w), sin(w)) * 2.4 + r * 3.4);
          float side = 0.7 + 0.45 * sin(a + 0.6); vec3 c = mix(vec3(1.0, 0.86, 0.62), vec3(0.95, 0.3, 0.08), smoothstep(0.0, 0.75, t));
          gl_FragColor = vec4(c * (0.5 + n * 1.5) * side, smoothstep(0.0, 0.05, t) * pow(1.0 - t, 1.6) * (0.35 + n)); }` }));
      disc.position.copy(p);
      disc.rotation.set(-Math.PI / 2 + 0.2, 0.16, 0);
      root.add(disc);
      clocks.push(disc.material.uniforms.uTime);
      const dark = new THREE.Mesh(new THREE.SphereGeometry(R, 40, 28), new THREE.MeshBasicMaterial({ color: 0x000000 }));
      dark.position.copy(p);
      root.add(dark);
      // The light from the far side of the disc, bent up and over.
      flat(R * 5, `uniform float uTime; varying vec2 vUv; void main(){ vec2 p = (vUv - 0.5) * 5.0; float r = length(p), a = atan(p.y, p.x);
        float n = fbm(vec2(cos(a + uTime * 0.25), sin(a + uTime * 0.25)) * 3.0 + r);
        float ring = smoothstep(0.05, 0.0, abs(r - 1.07)), bend = smoothstep(0.42, 0.0, abs(r - 1.24)) * (0.4 + n);
        float cut = smoothstep(0.98, 1.02, r); vec3 c = vec3(1.0, 0.9, 0.74) * ring * 1.3 + vec3(1.0, 0.46, 0.16) * bend * 0.75;
        gl_FragColor = vec4(c * cut, (ring + bend) * cut); }`, p);
      sprite(0xff7a30, 8.5, 0.2, p);
      return R;
    },
  };
  const beams = [];
  function snow(p, from, to, n, colour) {
    const v = [];
    for (let i = 0; i < n; i++) { const a = i * 2.399, y = (i / n - 0.5) * 1.6, r = from + ((i * 37) % 100) / 100 * (to - from); v.push(Math.cos(a) * r, y, Math.sin(a) * r); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: colour, size: 0.07, map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    pts.position.copy(p);
    root.add(pts);
    moving.push((t) => { pts.rotation.y = t * 0.18; });
  }

  // --- Mist and rubble underfoot -----------------------------------------------------------------------
  for (let i = 0; i < 16; i++) {
    const a = i * 2.399, r = 2 + Math.sqrt(i / 16) * 9.5, m = sprite(i % 3 ? 0x5f7196 : 0x4c4a7c, 9, 0.12, spot(Math.cos(a) * r, -0.9, Math.sin(a) * r * 0.9 + 1));
    m.scale.set(10, 3.4, 1);
    const x = m.position.x;
    moving.push((t) => { m.position.x = x + Math.sin(t * 0.12 + i) * 0.7; });
  }
  const rubble = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x4a5060, roughness: 1, flatShading: true, emissive: 0x1b2030, emissiveIntensity: 0.6 }), 90);
  {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3();
    for (let i = 0; i < 90; i++) {
      const a = i * 2.399, r = 1.5 + Math.sqrt(i / 90) * 11, k = 0.06 + ((i * 53) % 17) / 17 * 0.26;
      m.compose(spot(Math.cos(a) * r, -1.15 + ((i * 29) % 13) / 13 * 0.5, Math.sin(a) * r + 0.5), q.setFromEuler(e.set(i, i * 2, i * 3)), s.set(k * 1.5, k * 0.7, k));
      rubble.setMatrixAt(i, m);
    }
  }
  rubble.frustumCulled = false;
  root.add(rubble);

  // --- The night watchman: an octopus in a hooded cloak, with a lantern ------------------------------------
  const watch = new THREE.Group();
  {
    const cloth = new THREE.MeshStandardMaterial({ color: 0x232a3f, roughness: 1, side: THREE.DoubleSide, emissive: 0x161c30, emissiveIntensity: 0.9 });
    const skin = new THREE.MeshStandardMaterial({ color: 0x7d7163, roughness: 0.75, emissive: 0x30271f, emissiveIntensity: 0.4 });
    const lathe = (pts, from, len) => { const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0))); return new THREE.LatheGeometry(c.getPoints(28).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)), 40, from, len); };
    const cloak = lathe([[0.72, 0], [0.56, 0.3], [0.42, 0.7], [0.34, 1.02], [0.36, 1.16]], 0, Math.PI * 2);
    { const p = cloak.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), k = 1 + Math.sin(Math.atan2(z, x) * 11) * 0.07 * (1.16 - p.getY(i)); p.setX(i, x * k); p.setZ(i, z * k); } cloak.computeVertexNormals(); }
    watch.add(new THREE.Mesh(cloak, cloth));
    const head = new THREE.Mesh(lathe([[0.14, 1.0], [0.27, 1.2], [0.3, 1.42], [0.24, 1.66], [0, 1.78]], 0, Math.PI * 2), skin);
    watch.add(head);
    const hood = new THREE.Mesh(lathe([[0.4, 0.98], [0.42, 1.25], [0.41, 1.55], [0.28, 1.86], [0.04, 2.08]], 0.85, Math.PI * 2 - 1.7), cloth);
    watch.add(hood);
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffd58a }));
      eye.scale.set(1.3, 0.55, 0.6); // half asleep himself
      eye.position.set(0.11 * s, 1.36, 0.275);
      watch.add(eye);
      sprite(0xffb85a, 0.3, 0.7, new THREE.Vector3(0.11 * s, 1.36, 0.32), watch);
    }
    const arm = (pts, thick) => watch.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 24, thick, 8), skin));
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + 0.2, c = Math.cos(a), s = Math.sin(a), k = i % 2 ? 1 : -1; arm([[c * 0.4, 0.12, s * 0.4], [c * 0.78, 0.02, s * 0.78], [c * 1.02 - s * 0.2 * k, 0.05, s * 1.02 + c * 0.2 * k], [c * 0.98 - s * 0.42 * k, 0.22, s * 0.98 + c * 0.42 * k]], 0.065); }
    arm([[0.3, 0.8, 0.15], [0.62, 0.86, 0.36], [0.82, 1.16, 0.46], [0.8, 1.42, 0.5]], 0.06);
    const lamp = new THREE.Group();
    lamp.position.set(0.8, 1.38, 0.5);
    const iron = new THREE.MeshStandardMaterial({ color: 0x2c2620, roughness: 0.7, metalness: 0.4 });
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.24, 6), new THREE.MeshBasicMaterial({ color: 0xffdf9a }));
    glass.position.y = -0.32;
    const lid = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.13, 6), iron); lid.position.y = -0.14;
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.05, 6), iron); foot.position.y = -0.46;
    lamp.add(glass, lid, foot);
    const shine = sprite(0xffb347, 2.2, 0.75, new THREE.Vector3(0, -0.32, 0), lamp);
    const light = new THREE.PointLight(0xffb85a, 1.5, 13, 1.4);
    light.position.y = -0.3;
    lamp.add(light);
    watch.add(lamp);
    moving.push((t) => { lamp.rotation.z = Math.sin(t * 1.1) * 0.16; const f = 1 + Math.sin(t * 9) * 0.03 + Math.sin(t * 5.3) * 0.04; shine.scale.set(2.2 * f, 2.2 * f, 1); light.intensity = 1.5 * f; head.rotation.y = Math.sin(t * 0.35) * 0.25; watch.rotation.y = out + Math.PI + Math.sin(t * 0.17) * 0.5; });
  }
  root.add(watch);

  const radius = {};
  // graves: the list from worlds.js. ground: where the watchman stands.
  function build(graves, ground) {
    watch.position.copy(ground);
    graves.forEach((g, i) => {
      radius[g.id] = MAKE[g.kind](g, at[g.id]);
      headstone(g, at[g.id].clone().setY(at[g.id].y - Math.max(radius[g.id], 0.75) - 2.15), i);
    });
  }

  const inv = new THREE.Quaternion();
  let time = 3;
  return {
    root, centre, at, side: Object.fromEntries(Object.entries(SPOTS).map(([id, s]) => [id, Math.sign(s[0])])), radius, beams, build, reach: REACH,
    near: (pos) => pos.distanceTo(centre) < REACH,
    update(dt, still, camera, selected) {
      if (!still) time += dt;
      for (const c of clocks) c.value = time;
      for (const f of faces) f.quaternion.copy(inv.copy(camera.quaternion));
      for (const m of moving) m(time);
      // A headstone brightens as the viewer comes near.
      for (const [id, l] of Object.entries(lit)) {
        const want = selected === 'grave:' + id || camera.position.distanceTo(at[id]) < 6.5 ? 1 : 0;
        l.near += (want - l.near) * (1 - Math.exp(-3 * dt));
        l.mat.emissiveIntensity = 0.26 + 0.34 * l.near;
      }
    },
  };
}

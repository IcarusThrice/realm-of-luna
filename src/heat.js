// How hot a planet runs: the dollars its pools traded in the last 24 hours.
// The scale is fixed, so a planet's colour means the same thing on any day, and each step is
// ten times the one before: $10 or less is cold, $10,000 or more is as hot as it gets.
export const COLD = 10, PEAK = 10000;
export const heatOf = (usd) => (usd == null ? null : Math.min(1, Math.max(0, Math.log10(Math.max(usd, COLD) / COLD) / Math.log10(PEAK / COLD))));
export const heatWord = (usd) => (usd == null ? 'Not known' : usd < 10 ? 'Cold' : usd < 100 ? 'Cool' : usd < 1000 ? 'Warm' : usd < 10000 ? 'Hot' : 'Blazing');

// Dollars traded across a planet's pools. Only Astroport publishes this, so pools elsewhere add
// nothing, and a planet with no Astroport pool gets null: unknown, which is not the same as cold.
export function volumeOf(pools, volumes) {
  if (!volumes) return null;
  let sum = null;
  for (const pair of new Set(pools.map((s) => s.pair).filter(Boolean))) if (Object.hasOwn(volumes, pair)) sum = (sum || 0) + volumes[pair];
  return sum;
}

// The fire (or frost) around a planet: a flat quad facing the viewer, hidden behind the ball itself.
const SPAN = 2.1; // half the quad's width, in planet radii
export function makeHeat(THREE) {
  const geometry = new THREE.PlaneGeometry(2, 2);
  const vertexShader = 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  const fragmentShader = `
    uniform float uTime, uHeat, uSeed, uReach; varying vec2 vP;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
      return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
    float fbm(vec2 p){ return noise(p) * 0.55 + noise(p * 2.1 + 5.2) * 0.29 + noise(p * 4.3 + 1.7) * 0.16; }
    void main(){
      vec2 p = vP * ${SPAN.toFixed(1)}; float r = length(p); if (r < 0.9 || r > ${SPAN.toFixed(1)}) discard;
      vec2 d = p / r;
      float fire = smoothstep(0.16, 0.34, uHeat);
      // Flames: ragged tongues that stream outward, longer the hotter it is.
      float n = fbm(d * 4.2 + uSeed - d * uTime * (0.3 + uHeat * 0.45) + vec2(0.0, -uTime * 0.25));
      float lick = smoothstep(0.28, 0.78, n);
      float reach = (0.07 + uHeat * uHeat * 0.82 * (0.25 + lick)) * uReach;
      float t = clamp((r - 0.97) / reach, 0.0, 1.0);
      float body = 1.0 - smoothstep(0.35 + 0.5 * lick, 1.0, t);
      // Deep red at the tips, orange through the body, gold only where it touches the planet.
      vec3 tip = vec3(0.62, 0.05, 0.02), mid = mix(vec3(0.85, 0.16, 0.03), vec3(1.0, 0.38, 0.04), uHeat), root = mix(vec3(0.95, 0.3, 0.06), vec3(1.0, 0.76, 0.3), uHeat);
      vec3 hot = mix(root, mid, smoothstep(0.0, 0.3, t)); hot = mix(hot, tip, smoothstep(0.35, 1.0, t));
      float flame = body * (1.0 - t * 0.75) * (0.45 + 0.4 * uHeat) * (0.65 + 0.5 * n);
      // Frost: a thin, still, pale blue edge.
      float frost = pow(clamp(1.0 - (r - 0.97) / (0.17 * uReach), 0.0, 1.0), 2.0) * (0.35 + 0.5 * noise(d * 9.0 + uSeed));
      gl_FragColor = vec4(mix(vec3(0.42, 0.72, 1.0), hot, fire), mix(frost * 0.7, flame, fire));
    }`;
  let seed = 0;
  return (pos, radius, heat) => {
    const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ uniforms: { uTime: { value: 0 }, uHeat: { value: heat }, uReach: { value: Math.min(1, 1.65 / radius) }, uSeed: { value: (seed = (seed + 3.7) % 40) } }, vertexShader, fragmentShader, transparent: true, depthWrite: false }));
    mesh.scale.setScalar(radius * SPAN);
    mesh.position.copy(pos);
    return mesh;
  };
}

import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);

const $ = s => document.querySelector(s);
const root = document.documentElement, giant = $('#giant'), curve = $('#curve'), note = $('#note');
const buttons = [...document.querySelectorAll('.stages button')];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

const STAGES = [
  { at: 0,    word: 'GREEN',  note: 'Raw seed. Grassy, dense, not yet coffee.' },
  { at: .26,  word: 'YELLOW', note: 'Drying out. It smells like bread.' },
  { at: .52,  word: 'BROWN',  note: 'Sugars browning. Now it smells like coffee.' },
  { at: .78,  word: 'CRACK',  note: 'First crack. The bean pops and swells.' }
];
const ramp = (stops, p) => {
  let i = 0; while (i < stops.length - 2 && p > stops[i + 1][0]) i++;
  const [a, x] = stops[i], [b, y] = stops[i + 1];
  return new THREE.Color(x).lerp(new THREE.Color(y), clamp((p - a) / (b - a)));
};
const BEAN = [[0,'#8d9f62'],[.28,'#b7933f'],[.5,'#97511f'],[.72,'#5c2a10'],[1,'#35170a']];
const BG   = [[0,'#bdd08f'],[.28,'#ecd27c'],[.52,'#dd9d5c'],[.77,'#d28a4c']];
const WORD = [[0,'#e4efc4'],[.28,'#fbeeb4'],[.52,'#f5c48c'],[.77,'#eeb176']];

/* ---------- page state ---------- */
let p = 0, stage = -1;
function fit() {
  giant.style.transform = 'none';
  const k = (innerWidth * .95) / giant.offsetWidth;
  giant.style.transform = `scale(${Math.min(k, 1.5)}, ${Math.min(k, 1.12)})`;
}
function paint() {
  const s = STAGES.reduce((n, st, i) => p >= st.at - .001 ? i : n, 0);
  const cracked = s === 3;
  const css = c => '#' + c.getHexString();
  root.style.setProperty('--bg', cracked ? '#a8300f' : css(ramp(BG, p)));
  root.style.setProperty('--ink', cracked ? '#fff3e2' : '#1c1606');
  root.style.setProperty('--word', cracked ? '#d9531f' : css(ramp(WORD, p)));
  root.style.setProperty('--bean', css(ramp(BEAN, p)));
  curve.style.strokeDashoffset = .96 * (1 - p);
  if (s !== stage) {
    stage = s; giant.textContent = STAGES[s].word; note.textContent = STAGES[s].note; fit();
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', i === s));
  }
}

/* ---------- bean ---------- */
let render = () => {};
try { build(); } catch (e) { root.classList.add('no-webgl'); }

function build() {
  const canvas = $('#bean');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, .1, 100);
  cam.position.z = 12;
  const env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  scene.environment = env; scene.environmentIntensity = .55;
  const key = new THREE.DirectionalLight('#fff4e0', 2.6); key.position.set(-4, 5, 6); scene.add(key);
  const rim = new THREE.DirectionalLight('#ffffff', 1.4); rim.position.set(6, -1, -3); scene.add(rim);

  // value noise for skin texture and wrinkles
  const hash = (x, y, z) => { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); };
  const noise = (x, y, z) => {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
    const f = [x - i, y - j, z - k].map(t => t * t * (3 - 2 * t));
    const L = (a, b, t) => a + (b - a) * t, h = (a, b, c) => hash(i + a, j + b, k + c);
    return L(L(L(h(0,0,0), h(1,0,0), f[0]), L(h(0,1,0), h(1,1,0), f[0]), f[1]),
             L(L(h(0,0,1), h(1,0,1), f[0]), L(h(0,1,1), h(1,1,1), f[0]), f[1]), f[2]);
  };
  const creaseX = y => .13 * Math.sin(y * 2.5);

  const geo = new THREE.SphereGeometry(1, 260, 200);
  const pos = geo.attributes.position, colors = [], wrinkle = [];
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    let x = v.x * 1.02, y = v.y * 1.36, z = v.z * (v.z > 0 ? .52 : .86);
    const front = smooth(0, .25, v.z), ends = 1 - smooth(.74, .97, Math.abs(v.y));
    const d = x - creaseX(y);
    const groove = Math.exp(-((d / .075) ** 2)) * front * ends;
    const lips = Math.exp(-(((Math.abs(d) - .17) / .1) ** 2)) * front * ends;
    z += lips * .07 - groove * .36;
    const n = noise(v.x * 9, v.y * 9, v.z * 9), n2 = noise(v.x * 34, v.y * 34, v.z * 34);
    const bump = 1 + (noise(v.x * 2.2, v.y * 2.2, v.z * 2.2) - .5) * .05 + (n2 - .5) * .007;
    pos.setXYZ(i, x * bump, y * bump, z * bump);
    wrinkle.push(n - .5);
    const skin = Math.exp(-(((d - .012) / .026) ** 2)) * front * ends; // pale chaff in the crease
    const shade = .84 + n * .22 + n2 * .1;
    colors.push(shade * (1 + skin * .7), shade * (1 + skin * .65), shade * (1 + skin * .4));
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  // wrinkles that relax as the bean swells
  const relaxed = geo.attributes.position.array.slice();
  const tight = relaxed.slice(), nrm = geo.attributes.normal.array;
  for (let i = 0; i < pos.count; i++) for (let k = 0; k < 3; k++) tight[i * 3 + k] += nrm[i * 3 + k] * wrinkle[i] * .05;
  const g2 = geo.clone(); g2.attributes.position.array.set(tight); g2.computeVertexNormals();
  geo.morphAttributes.position = [g2.attributes.position];
  geo.morphAttributes.normal = [g2.attributes.normal];

  const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .62, clearcoat: 0, clearcoatRoughness: .35 });
  const bean = new THREE.Mesh(geo, mat);
  const rig = new THREE.Group(); rig.add(bean); scene.add(rig);

  // the crack: a jagged ember line along the crease
  const pts = [];
  for (let i = 0; i <= 26; i++) {
    const y = -.95 + i * (1.9 / 26), x = creaseX(y) + (hash(i, 1, 2) - .5) * .1;
    const zBase = .52 * Math.sqrt(Math.max(0, 1 - (x / 1.02) ** 2 - (y / 1.36) ** 2));
    pts.push(new THREE.Vector3(x, y, zBase - .24));
  }
  const crack = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, .015, 8), new THREE.MeshBasicMaterial({ color: '#ffb257' }));
  bean.add(crack);

  // chaff flakes thrown off at first crack
  const flakeGeo = new THREE.CircleGeometry(.09, 6);
  const flakeMat = new THREE.MeshStandardMaterial({ color: '#e8c58c', side: THREE.DoubleSide, roughness: .9, transparent: true });
  const flakes = Array.from({ length: 36 }, (_, i) => {
    const m = new THREE.Mesh(flakeGeo, flakeMat), a = hash(i, 3, 1) * Math.PI * 2;
    m.userData = { a, r: 1.6 + hash(i, 5, 2) * 1.9, z: hash(i, 7, 3) * 2 - .5, s: .35 + hash(i, 9, 4) };
    rig.add(m); return m;
  });

  let w = 0, h = 0, base = 1, burst = 0, last = performance.now(), px = 0, py = 0, tx = 0, ty = 0, visible = true;
  function size() {
    w = canvas.clientWidth; h = canvas.clientHeight;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    const vh = 2 * Math.tan(THREE.MathUtils.degToRad(14)) * 12, vw = vh * cam.aspect;
    const phone = w < 760, tall = !phone && cam.aspect < 1;
    base = tall ? vw * .27 : phone ? Math.min(vw * .31, vh * .115) : Math.min(vh * .31, vw * .17);
    rig.position.set(tall ? vw * .12 : phone ? vw * .08 : vw * .21, tall ? -vh * .04 : phone ? -vh * .055 : -vh * .07, 0);
  }
  size(); addEventListener('resize', size);
  if (!reduce) addEventListener('pointermove', e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; });
  new IntersectionObserver(([e]) => visible = e.isIntersecting).observe(canvas);

  render = now => {
    const dt = Math.min((now - last) / 1000, .05); last = now;
    if (!visible) return;
    const cracked = p >= STAGES[3].at - .001;
    burst = reduce ? (cracked ? 1 : 0) : clamp(burst + (cracked ? dt * 1.6 : -dt * 3));
    px += (tx - px) * .06; py += (ty - py) * .06;
    const idle = reduce ? 0 : now / 1000;
    const pop = Math.sin(Math.min(burst * 2.2, 1) * Math.PI) * .07;
    rig.scale.setScalar(base * (.9 + p * .12 + pop));
    bean.rotation.set(py * .35 + Math.sin(idle * .5) * .04, -.38 + p * .62 + px * .5 + Math.sin(idle * .35) * .08, -.42 + p * .18);
    mat.color.copy(ramp(BEAN, p));
    mat.roughness = .68 - smooth(.3, 1, p) * .36; mat.clearcoat = smooth(.6, 1, p) * .55;
    bean.morphTargetInfluences[0] = 1 - smooth(.3, .85, p);
    crack.visible = burst > .02; crack.scale.set(1, Math.min(1, burst * 1.8), 1);
    const out = 1 - (1 - burst) ** 3;
    flakeMat.opacity = reduce ? .9 : clamp(1.6 - burst * 1.15);
    const spread = w < 760 ? .55 : 1;
    flakes.forEach((f, i) => {
      const u = f.userData;
      f.visible = burst > .02;
      f.position.set(Math.cos(u.a) * u.r * out * spread, Math.sin(u.a) * u.r * out * spread - out * out * .25, u.z * out + .3);
      f.rotation.set(idle * .6 + i, idle * .4 + i * 2, i);
      f.scale.setScalar(u.s);
    });
    renderer.render(scene, cam);
  };
}

/* ---------- scroll ---------- */
const state = { p: 0 };
let st;
if (!reduce) {
  st = gsap.to(state, { p: 1, ease: 'none', onUpdate: () => { p = state.p; paint(); },
    scrollTrigger: { trigger: '.roast', start: 'top top', end: 'bottom bottom', scrub: .4 } }).scrollTrigger;
}
buttons.forEach((b, i) => b.addEventListener('click', () => {
  const to = i === 3 ? .92 : STAGES[i].at + (i ? .03 : 0);
  if (reduce) { p = to; paint(); return; }
  scrollTo({ top: st.start + (st.end - st.start) * to, behavior: 'smooth' });
}));
addEventListener('resize', fit);
document.fonts.ready.then(fit);
paint();
gsap.ticker.add(() => render(performance.now()));
if (location.hash === '#still') window.__roast = v => { p = v; paint(); };

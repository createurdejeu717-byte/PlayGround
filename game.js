import * as THREE from 'three';

const canvas = document.querySelector('#game-canvas');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x081317);
scene.fog = new THREE.FogExp2(0x081317, 0.024);
const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 120);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.14;

const COLORS = { cyan: 0x62f0d0, amber: 0xf2bd67, red: 0xff6674, blue: 0x72aef8 };
const mat = (color, roughness = 0.7, metalness = 0.15, emissive = 0x000000, intensity = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness, emissive, emissiveIntensity: intensity });
const materials = {
  floor: mat(0x172326, 0.9, 0.08), dark: mat(0x101b1e, 0.82, 0.28), trim: mat(0x34484a, 0.52, 0.48), cyan: mat(COLORS.cyan, 0.34, 0.45, COLORS.cyan, 1.8), amber: mat(COLORS.amber, 0.35, 0.45, COLORS.amber, 1.4), red: mat(COLORS.red, 0.4, 0.35, COLORS.red, 1.1), white: mat(0xdce9dd, 0.42, 0.35), rock: mat(0x263336, 0.94, 0.05), blue: mat(COLORS.blue, 0.45, 0.35, COLORS.blue, 1.2)
};
scene.add(new THREE.HemisphereLight(0xb9e8dc, 0x172026, 1.22));
const keyLight = new THREE.DirectionalLight(0xb5e0d0, 2.0);
keyLight.position.set(-11, 24, 8); keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024); keyLight.shadow.camera.left = -24; keyLight.shadow.camera.right = 24; keyLight.shadow.camera.top = 24; keyLight.shadow.camera.bottom = -24;
scene.add(keyLight);
const fillLight = new THREE.PointLight(0x61d9c2, 22, 38, 1.8); fillLight.position.set(1, 6, 0); scene.add(fillLight);

const floor = new THREE.Mesh(new THREE.PlaneGeometry(42, 34), materials.floor);
floor.rotation.x = -Math.PI / 2; floor.position.y = -0.13; floor.receiveShadow = true; scene.add(floor);
const grid = new THREE.GridHelper(40, 40, 0x42605a, 0x304341); grid.position.y = -0.115; grid.material.transparent = true; grid.material.opacity = 0.32; scene.add(grid);
const arenaEdge = new THREE.Mesh(new THREE.BoxGeometry(41, 0.45, 33), materials.dark); arenaEdge.position.set(0, -0.34, 0); arenaEdge.receiveShadow = true; scene.add(arenaEdge);
const groundRingMat = new THREE.MeshBasicMaterial({ color: 0x62f0d0, transparent: true, opacity: 0.12, side: THREE.DoubleSide });
for (let i = 0; i < 4; i++) {
  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.015, 32), new THREE.MeshBasicMaterial({ color: i % 2 ? 0x355f57 : 0x4c7770, transparent: true, opacity: 0.3 }));
  strip.position.set(-18 + i * 12, -0.105, 0); scene.add(strip);
}

const WORLD = { x: 18.5, z: 14.5 };
const obstacles = [];
function addRock(x, z, sx, sy, sz, rotation = 0) {
  const mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), materials.rock);
  mesh.position.set(x, sy * .42, z); mesh.scale.set(sx, sy, sz); mesh.rotation.y = rotation; mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh);
  const shard = new THREE.Mesh(new THREE.BoxGeometry(sx * 1.65, 0.08, sz * 1.65), materials.trim);
  shard.position.set(x, 0.04, z); shard.rotation.y = rotation + .26; scene.add(shard);
  obstacles.push({ x, z, r: Math.max(sx, sz) * .85 });
}
function addPillar(x, z, radius, height, color = 0x425252) {
  const group = new THREE.Group(); group.position.set(x, 0, z); scene.add(group);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.2, radius * 1.35, .22, 7), materials.dark); base.position.y = .11; group.add(base);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * .92, height, 7), mat(color, .6, .35)); body.position.y = height / 2 + .2; body.castShadow = true; group.add(body);
  const band = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.03, .06, 6, 12), materials.trim); band.rotation.x = Math.PI / 2; band.position.y = height * .7; group.add(band);
  obstacles.push({ x, z, r: radius + .6 });
}
addRock(-5.3, -1.7, 1.2, .8, .8, .4); addRock(5.1, 3.2, 1, .6, 1.4, .8); addRock(2.8, -8.3, 1.2, .7, .7, 1.3); addRock(-2.2, 7.3, .8, .8, 1.1, .2);
addPillar(-14.6, -8.7, .6, 1.8); addPillar(14.5, 6.7, .65, 2.1); addPillar(-13.8, 9.5, .7, 1.5); addPillar(14.2, -10.6, .65, 1.6);

const nodes = [];
const nodePositions = [{ x: -10, z: -6, name: 'NORTH RELAY' }, { x: 9.5, z: -3.4, name: 'ECHO RELAY' }, { x: -.5, z: 8.6, name: 'SOUTH RELAY' }];
function makeNode(data, index) {
  const group = new THREE.Group(); group.position.set(data.x, 0, data.z); scene.add(group);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.65, .34, 8), materials.dark); base.position.y = .17; base.receiveShadow = true; group.add(base);
  const bevel = new THREE.Mesh(new THREE.TorusGeometry(1.32, .055, 7, 32), materials.trim); bevel.rotation.x = Math.PI / 2; bevel.position.y = .36; group.add(bevel);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(.42, .65, 1.2, 6), materials.trim); core.position.y = .95; core.castShadow = true; group.add(core);
  const cap = new THREE.Mesh(new THREE.OctahedronGeometry(.42, 0), materials.amber); cap.position.y = 1.68; group.add(cap);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, .035, 8, 32), materials.amber); ring.rotation.x = Math.PI / 2; ring.position.y = .53; group.add(ring);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.45, .95, 4.7, 16, 1, true), new THREE.MeshBasicMaterial({ color: COLORS.amber, transparent: true, opacity: .045, side: THREE.DoubleSide, depthWrite: false })); beam.position.y = 2.7; group.add(beam);
  const marker = new THREE.Group(); marker.position.set(0, 3.15, 0); group.add(marker);
  const markerRing = new THREE.Mesh(new THREE.TorusGeometry(.23, .025, 5, 16), materials.amber); markerRing.rotation.x = Math.PI / 2; marker.add(markerRing);
  const node = { ...data, index, group, core, cap, ring, beam, marker, progress: 0, captured: false, radius: 2.6 };
  nodes.push(node); return node;
}
nodePositions.forEach(makeNode);

const gate = new THREE.Group(); gate.position.set(0, 0, -13.1); scene.add(gate);
const gateBase = new THREE.Mesh(new THREE.BoxGeometry(4.2, .35, 1.5), materials.dark); gateBase.position.y = .18; gate.add(gateBase);
for (const x of [-1.6, 1.6]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.23, 3.8, .28), materials.trim); p.position.set(x, 2, 0); gate.add(p); const lamp = new THREE.Mesh(new THREE.BoxGeometry(.08, 2.9, .06), materials.red); lamp.position.set(x, 2, -.17); gate.add(lamp); }
const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.5, .24, .34), materials.trim); lintel.position.y = 3.75; gate.add(lintel);
const gateBeam = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 3.3), new THREE.MeshBasicMaterial({ color: COLORS.red, transparent: true, opacity: .12, side: THREE.DoubleSide })); gateBeam.position.set(0, 1.9, -.06); gate.add(gateBeam);

function makeCraft(colorMaterial, isPlayer) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(.37, .52, .33, 7), colorMaterial); body.rotation.x = Math.PI / 2; body.position.y = .78; body.castShadow = true; g.add(body);
  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(.25, 12, 8), isPlayer ? materials.cyan : materials.red); cockpit.scale.set(1, .62, 1.15); cockpit.position.y = 1.0; g.add(cockpit);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(.24, .65, 5), colorMaterial); nose.rotation.x = Math.PI / 2; nose.position.set(0, .79, -.58); nose.castShadow = true; g.add(nose);
  for (const side of [-1, 1]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(.13, .12, .68), colorMaterial); fin.position.set(side * .48, .7, .08); fin.rotation.y = side * -.18; g.add(fin);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(.075, 8, 6), isPlayer ? materials.cyan : materials.red); lamp.position.set(side * .49, .77, .25); g.add(lamp);
  }
  const hover = new THREE.Mesh(new THREE.TorusGeometry(.45, .035, 5, 20), isPlayer ? materials.cyan : materials.red); hover.rotation.x = Math.PI / 2; hover.position.y = .34; g.add(hover);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(.58, 18), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .36 })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = .04; g.add(shadow);
  g.userData.hover = hover; return g;
}
const player = { group: makeCraft(materials.cyan, true), x: 0, z: 11, health: 100, maxHealth: 100, speed: 7.3, dash: 0, dashCooldown: 0, invuln: 0, fireTimer: 0, kills: 0 };
scene.add(player.group); player.group.position.set(player.x, 0, player.z);

const enemies = [], bullets = [], effects = [];
let warden = null;
function spawnEnemy(x, z, heavy = false) {
  const group = makeCraft(heavy ? materials.red : materials.red, false);
  group.scale.setScalar(heavy ? 1.75 : .86); group.position.set(x, 0, z); scene.add(group);
  const enemy = { group, x, z, health: heavy ? 115 : 28, maxHealth: heavy ? 115 : 28, speed: heavy ? 2.0 : 2.65, heavy, fireTimer: 1.2 + Math.random() * 1.7, orbit: Math.random() * Math.PI * 2, hitFlash: 0 };
  if (heavy) warden = enemy; else enemies.push(enemy);
  return enemy;
}
spawnEnemy(-8.1, 2.5); spawnEnemy(7.5, 7.8); spawnEnemy(12.2, 0.5); spawnEnemy(-4.2, -10.7);

const keys = new Set();
const pointer = new THREE.Vector2();
const raycaster = new THREE.Raycaster();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const aimPoint = new THREE.Vector3();
let mouseDown = false, started = false, paused = false, ended = false, won = false;
let gameTime = 0, spawnTimer = 8, tether = 0, tetherCooldown = 0, tetherTarget = null, charge = 0;
let toastTimer = 0, audioCtx = null, soundOn = true;
let touchMove = { x: 0, z: 0 }, touchFire = false, dashQueued = false;
let lastFrame = performance.now();

function setPointer(clientX, clientY) {
  const r = renderer.domElement.getBoundingClientRect();
  pointer.x = (clientX - r.left) / r.width * 2 - 1;
  pointer.y = -((clientY - r.top) / r.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera); raycaster.ray.intersectPlane(groundPlane, aimPoint);
  const reticle = document.querySelector('#reticle');
  if (innerWidth > 620) { reticle.style.display = 'block'; reticle.style.left = `${clientX}px`; reticle.style.top = `${clientY}px`; }
}
renderer.domElement.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') setPointer(e.clientX, e.clientY); });
renderer.domElement.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0) { mouseDown = true; setPointer(e.clientX, e.clientY); } });
window.addEventListener('pointerup', e => { if (e.pointerType === 'mouse') mouseDown = false; });
window.addEventListener('keydown', e => {
  const key = e.key.toLowerCase(); keys.add(key);
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) e.preventDefault();
  if (key === 'e' && !e.repeat) activateTether();
  if ((key === 'shift' || key === ' ') && !e.repeat) dashQueued = true;
  if (key === 'p' && started && !ended) { paused = !paused; document.querySelector('#pause-badge').classList.toggle('hidden', !paused); }
});
window.addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
window.addEventListener('blur', () => { keys.clear(); mouseDown = false; touchMove = { x: 0, z: 0 }; touchFire = false; });

function makeSound(freq = 460, duration = .07, type = 'sine', volume = .035) {
  if (!soundOn) return;
  try { audioCtx ||= new (window.AudioContext || window.webkitAudioContext)(); const o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.type = type; o.frequency.setValueAtTime(freq, audioCtx.currentTime); g.gain.setValueAtTime(volume, audioCtx.currentTime); g.gain.exponentialRampToValueAtTime(.001, audioCtx.currentTime + duration); o.connect(g); g.connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + duration); } catch {}
}
function toast(text, color) {
  const el = document.querySelector('#event-toast'); el.textContent = text; el.style.borderColor = color || ''; el.classList.add('show'); toastTimer = 2.3;
}
function activateTether() {
  if (!started || paused || ended) return;
  if (tetherCooldown > 0) { toast('GHOST LINK RECHARGING', '#f2bd67'); return; }
  let choices = nodes.filter(n => !n.captured);
  if (!choices.length) choices = nodes;
  choices.sort((a, b) => distance(player, a) - distance(player, b));
  const target = choices[0];
  if (distance(player, target) > 24) { toast('NO RELAY IN RANGE'); return; }
  tetherTarget = target; tether = 6.5; tetherCooldown = 13;
  makeSound(760, .14, 'triangle', .05); toast(`GHOST LINK ESTABLISHED // ${target.name}`, '#62f0d0');
  createBurst(player.x, .7, player.z, COLORS.cyan, 12);
}
function distance(a, b) { return Math.hypot(a.x - b.x, a.z - b.z); }
function createBurst(x, y, z, color, count = 8) {
  const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .9 });
  for (let i = 0; i < count; i++) {
    const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(.07 + Math.random() * .08), material.clone());
    mesh.position.set(x, y, z); scene.add(mesh);
    effects.push({ mesh, vx: (Math.random() - .5) * 5, vy: Math.random() * 3, vz: (Math.random() - .5) * 5, life: .45 + Math.random() * .45 });
  }
}
function fireShot(from, target, hostile = false, heavy = false) {
  const color = hostile ? COLORS.red : COLORS.cyan;
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(hostile ? .12 : .1, 8, 6), hostile ? materials.red : materials.cyan);
  mesh.position.set(from.x, from.y ?? .8, from.z); scene.add(mesh);
  const dx = target.x - from.x, dz = target.z - from.z, len = Math.hypot(dx, dz) || 1;
  bullets.push({ mesh, x: from.x, y: from.y ?? .8, z: from.z, vx: dx / len * (hostile ? 8.2 : 20), vz: dz / len * (hostile ? 8.2 : 20), life: hostile ? 3.6 : 1.6, hostile, damage: hostile ? (heavy ? 15 : 9) : 14, target: hostile ? 'player' : 'enemy' });
  if (!hostile) makeSound(560 + Math.random() * 80, .045, 'square', .018);
}
function playerFire() {
  if (player.fireTimer > 0 || !started || paused || ended) return;
  const dx = aimPoint.x - player.x, dz = aimPoint.z - player.z, len = Math.hypot(dx, dz);
  if (!len || len > 100) return;
  player.group.rotation.y = Math.atan2(-dx, -dz);
  fireShot({ x: player.x + dx / len * .62, y: .82, z: player.z + dz / len * .62 }, { x: player.x + dx / len * 30, z: player.z + dz / len * 30 });
  player.fireTimer = .21;
}

const tetherPoints = [new THREE.Vector3(), new THREE.Vector3()];
const tetherGeometry = new THREE.BufferGeometry().setFromPoints(tetherPoints);
const tetherLine = new THREE.Line(tetherGeometry, new THREE.LineBasicMaterial({ color: COLORS.cyan, transparent: true, opacity: .8 }));
tetherLine.visible = false; scene.add(tetherLine);
const linkOrb = new THREE.Mesh(new THREE.SphereGeometry(.16, 10, 8), materials.cyan); linkOrb.visible = false; scene.add(linkOrb);
const radarCanvas = document.querySelector('#radar-canvas'), radarCtx = radarCanvas.getContext('2d');

function setupTouch() {
  const stick = document.querySelector('#touch-stick'), knob = stick.firstElementChild;
  let stickPointer = null;
  const moveStick = e => {
    if (stickPointer !== e.pointerId) return;
    const r = stick.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const dx = e.clientX - cx, dy = e.clientY - cy, max = 31, len = Math.hypot(dx, dy), scale = len > max ? max / len : 1;
    knob.style.left = `calc(50% + ${dx * scale}px)`; knob.style.top = `calc(50% + ${dy * scale}px)`;
    touchMove = { x: dx * scale / max, z: dy * scale / max };
  };
  stick.addEventListener('pointerdown', e => { stickPointer = e.pointerId; stick.setPointerCapture(e.pointerId); moveStick(e); });
  stick.addEventListener('pointermove', moveStick);
  const releaseStick = e => { if (stickPointer !== e.pointerId) return; stickPointer = null; touchMove = { x: 0, z: 0 }; knob.style.left = '50%'; knob.style.top = '50%'; };
  stick.addEventListener('pointerup', releaseStick); stick.addEventListener('pointercancel', releaseStick);
  const fireButton = document.querySelector('#touch-fire');
  fireButton.addEventListener('pointerdown', e => { e.preventDefault(); touchFire = true; fireButton.setPointerCapture(e.pointerId); });
  fireButton.addEventListener('pointerup', () => touchFire = false); fireButton.addEventListener('pointercancel', () => touchFire = false);
  document.querySelector('#touch-link').addEventListener('pointerdown', e => { e.preventDefault(); activateTether(); });
  document.querySelector('#touch-dash').addEventListener('pointerdown', e => { e.preventDefault(); dashQueued = true; });
}
setupTouch();

document.querySelector('#start-button').addEventListener('click', () => {
  started = true; document.querySelector('#start-screen').classList.add('hidden');
  lastFrame = performance.now(); makeSound(580, .19, 'triangle', .05); toast('V-01 ONLINE // MERIDIAN IS HOSTILE');
});
document.querySelector('#restart-button').addEventListener('click', () => location.reload());
document.querySelector('#sound-toggle').addEventListener('click', e => { soundOn = !soundOn; e.currentTarget.innerHTML = `${soundOn ? '♪' : '×'} <span>${soundOn ? 'SOUND' : 'MUTED'}</span>`; if (soundOn) makeSound(600, .1, 'triangle'); });

function moveEntity(entity, dx, dz, radius = .55) {
  let nx = THREE.MathUtils.clamp(entity.x + dx, -WORLD.x, WORLD.x), nz = THREE.MathUtils.clamp(entity.z + dz, -WORLD.z, WORLD.z);
  for (const o of obstacles) {
    const ox = nx - o.x, oz = nz - o.z, d = Math.hypot(ox, oz), min = radius + o.r;
    if (d < min && d > .001) { nx = o.x + ox / d * min; nz = o.z + oz / d * min; }
  }
  entity.x = nx; entity.z = nz; entity.group.position.x = nx; entity.group.position.z = nz;
}
function eliminateEnemy(enemy, isBoss = false) {
  createBurst(enemy.x, 1, enemy.z, isBoss ? COLORS.amber : COLORS.red, isBoss ? 28 : 12);
  scene.remove(enemy.group); player.kills++;
  if (isBoss) {
    warden = null; toast('WARDEN DESTROYED // GATE IS OPEN', '#62f0d0'); makeSound(120, .6, 'sawtooth', .07);
    document.querySelector('#obj-warden').textContent = 'DOWN'; document.querySelector('#obj-warden').classList.add('done');
    document.querySelector('#obj-gate').textContent = 'OPEN'; document.querySelector('#obj-gate').classList.add('done');
    gate.traverse(o => { if (o.material === materials.red) o.material = materials.cyan; }); gateBeam.material.color.setHex(COLORS.cyan); gateBeam.material.opacity = .44;
  } else {
    const i = enemies.indexOf(enemy); if (i >= 0) enemies.splice(i, 1);
    makeSound(170, .11, 'triangle', .04);
  }
}
function completeMission(victory) {
  if (ended) return;
  ended = true; won = victory; mouseDown = false; touchFire = false;
  document.querySelector('#end-screen').classList.remove('hidden');
  document.querySelector('#end-stamp').textContent = victory ? 'OPERATION COMPLETE' : 'PILOT DOWN';
  document.querySelector('#end-title').innerHTML = victory ? 'SIGNAL<br><em>RESTORED.</em>' : 'SIGNAL<br><em>LOST.</em>';
  document.querySelector('#end-desc').textContent = victory ? 'The Meridian is yours again. The frontier heard you coming.' : 'The Warden reclaimed the belt. The signal is still out there.';
  document.querySelector('#result-time').textContent = formatTime(gameTime);
  document.querySelector('#result-kills').textContent = `${player.kills}`;
  makeSound(victory ? 700 : 130, .45, victory ? 'triangle' : 'sawtooth', .05);
}
function formatTime(seconds) { const m = Math.floor(seconds / 60).toString().padStart(2, '0'), s = Math.floor(seconds % 60).toString().padStart(2, '0'); return `${m}:${s}`; }

function update(dt) {
  gameTime += dt; player.fireTimer = Math.max(0, player.fireTimer - dt); player.dashCooldown = Math.max(0, player.dashCooldown - dt); player.invuln = Math.max(0, player.invuln - dt); tetherCooldown = Math.max(0, tetherCooldown - dt);
  if (tether > 0) { tether = Math.max(0, tether - dt); if (tether === 0) { tetherTarget = null; toast('GHOST LINK DISCONNECTED', '#f2bd67'); } }
  if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) document.querySelector('#event-toast').classList.remove('show'); }

  let ix = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0) + touchMove.x;
  let iz = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0) + touchMove.z;
  const inputLen = Math.hypot(ix, iz); if (inputLen > 1) { ix /= inputLen; iz /= inputLen; }
  if (dashQueued && inputLen > .1 && player.dashCooldown <= 0) { player.dash = .23; player.dashCooldown = 1.35; player.invuln = .34; createBurst(player.x, .6, player.z, COLORS.cyan, 9); makeSound(280, .12, 'sawtooth', .035); }
  dashQueued = false;
  const boost = player.dash > 0 ? 3.2 : 1; player.dash = Math.max(0, player.dash - dt);
  if (inputLen > .08) moveEntity(player, ix / Math.max(1, inputLen) * player.speed * boost * dt, iz / Math.max(1, inputLen) * player.speed * boost * dt);
  if (innerWidth <= 620 && (touchFire || touchMove.x || touchMove.z)) {
    const target = warden || enemies.slice().sort((a, b) => distance(player, a) - distance(player, b))[0];
    if (target) { aimPoint.set(target.x, 0, target.z); player.group.rotation.y = Math.atan2(-(target.x - player.x), -(target.z - player.z)); }
    else aimPoint.set(player.x, 0, player.z - 10);
  }
  if (mouseDown || touchFire) playerFire();
  if (inputLen > .1 && !mouseDown) player.group.rotation.y = Math.atan2(-ix, -iz);

  for (const node of nodes) {
    const near = distance(player, node) < node.radius;
    if (!node.captured && near) node.progress = Math.min(1, node.progress + dt / 5.2);
    if (!node.captured && tether > 0 && tetherTarget === node && distance(player, node) < 22) node.progress = Math.min(1, node.progress + dt / 18);
    if (node.progress >= 1 && !node.captured) {
      node.captured = true; node.progress = 1; charge += 34; makeSound(900, .35, 'sine', .07); createBurst(node.x, 1, node.z, COLORS.amber, 22); toast(`${node.name} CAPTURED // SIGNAL RESTORED`, '#f2bd67');
      const count = nodes.filter(n => n.captured).length;
      document.querySelector('#obj-relays').textContent = `${count} / 3`;
      if (count === 3 && !warden) {
        warden = spawnEnemy(0, -9.4, true); document.querySelector('#obj-warden').textContent = 'INBOUND'; document.querySelector('#objective-text').textContent = 'WARDEN INBOUND — BREAK ITS SHIELD';
        toast('WARDEN DETECTED // LINK A CAPTURED RELAY TO BREAK ITS SHIELD', '#ff6674'); makeSound(95, .7, 'sawtooth', .06);
      }
    }
    node.cap.material = node.captured ? materials.cyan : materials.amber;
    node.ring.material = node.captured ? materials.cyan : materials.amber;
    node.beam.material.opacity = node.captured ? .09 : .035;
    node.group.rotation.y += dt * (node.captured ? .23 : .52);
    node.cap.position.y = 1.68 + Math.sin(gameTime * 2.2 + node.index) * .1;
    node.marker.position.y = 3.15 + Math.sin(gameTime * 2 + node.index) * .18;
  }
  const nearNode = nodes.filter(n => !n.captured).sort((a, b) => distance(player, a) - distance(player, b))[0];
  const trackedNode = tether > 0 ? tetherTarget : nearNode;
  charge = Math.max(0, Math.min(100, charge - dt * .7));
  if (trackedNode) charge = Math.max(charge, trackedNode.progress * 100);

  if (tether > 0 && tetherTarget) {
    tetherLine.visible = true; linkOrb.visible = true;
    const pos = tetherGeometry.attributes.position; pos.setXYZ(0, player.x, 1.05, player.z); pos.setXYZ(1, tetherTarget.x, 1.1 + Math.sin(gameTime * 9) * .12, tetherTarget.z); pos.needsUpdate = true; tetherGeometry.computeBoundingSphere();
    linkOrb.position.set(tetherTarget.x, 1.55 + Math.sin(gameTime * 7) * .18, tetherTarget.z);
  } else { tetherLine.visible = false; linkOrb.visible = false; }

  spawnTimer -= dt;
  if (spawnTimer <= 0 && enemies.length < 7 && nodes.filter(n => !n.captured).length) {
    const angle = Math.random() * Math.PI * 2, radius = 12 + Math.random() * 3; spawnEnemy(THREE.MathUtils.clamp(player.x + Math.cos(angle) * radius, -16, 16), THREE.MathUtils.clamp(player.z + Math.sin(angle) * radius, -12, 12)); spawnTimer = 8.5 + Math.random() * 4;
  }
  for (const enemy of [...enemies, ...(warden ? [warden] : [])]) {
    const dx = player.x - enemy.x, dz = player.z - enemy.z, dist = Math.hypot(dx, dz) || 1;
    enemy.orbit += dt * (enemy.heavy ? .32 : .7);
    const preferred = enemy.heavy ? 6.2 : 5;
    if (dist > preferred) moveEntity(enemy, (dx / dist + Math.cos(enemy.orbit) * .24) * enemy.speed * dt, (dz / dist + Math.sin(enemy.orbit) * .24) * enemy.speed * dt, enemy.heavy ? .8 : .4);
    else if (dist < preferred * .62) moveEntity(enemy, -dx / dist * enemy.speed * .7 * dt, -dz / dist * enemy.speed * .7 * dt, enemy.heavy ? .8 : .4);
    enemy.group.rotation.y = Math.atan2(-dx, -dz);
    enemy.group.position.y = Math.sin(gameTime * 3 + enemy.orbit) * .06;
    enemy.fireTimer -= dt;
    if (enemy.fireTimer <= 0 && dist < 14) { fireShot({ x: enemy.x, y: 1, z: enemy.z }, { x: player.x, z: player.z }, true, enemy.heavy); enemy.fireTimer = enemy.heavy ? 1.05 : 1.75 + Math.random() * 1.3; }
    if (enemy.hitFlash > 0) enemy.hitFlash -= dt;
  }

  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i]; b.life -= dt; b.x += b.vx * dt; b.z += b.vz * dt; b.mesh.position.set(b.x, b.y, b.z);
    let hit = false;
    if (b.hostile) {
      if (Math.hypot(b.x - player.x, b.z - player.z) < .64 && player.invuln <= 0) {
        player.health = Math.max(0, player.health - b.damage); player.invuln = .22; createBurst(player.x, .8, player.z, COLORS.red, 6); makeSound(90, .13, 'sawtooth', .04); hit = true;
        if (player.health <= 0) completeMission(false);
      }
    } else {
      const targets = [...enemies, ...(warden ? [warden] : [])];
      for (const enemy of targets) {
        const vulnerable = !enemy.heavy || (tether > 0 && tetherTarget?.captured);
        if (vulnerable && Math.hypot(b.x - enemy.x, b.z - enemy.z) < (enemy.heavy ? 1.25 : .66)) {
          enemy.health -= b.damage; enemy.hitFlash = .12; createBurst(b.x, .8, b.z, enemy.heavy ? COLORS.amber : COLORS.red, 4); hit = true;
          if (enemy.health <= 0) eliminateEnemy(enemy, enemy.heavy);
          else if (enemy.heavy && enemy.group) enemy.group.scale.setScalar(1.75);
          break;
        }
      }
    }
    if (hit || b.life <= 0 || Math.abs(b.x) > 24 || Math.abs(b.z) > 21) { scene.remove(b.mesh); bullets.splice(i, 1); }
  }
  for (let i = effects.length - 1; i >= 0; i--) {
    const p = effects[i]; p.life -= dt; p.mesh.position.x += p.vx * dt; p.mesh.position.y += p.vy * dt; p.mesh.position.z += p.vz * dt; p.vy -= 5 * dt; p.mesh.material.opacity = Math.max(0, p.life); p.mesh.scale.multiplyScalar(1 - dt * .5);
    if (p.life <= 0) { scene.remove(p.mesh); p.mesh.material.dispose(); effects.splice(i, 1); }
  }

  if (warden) {
    const open = tether > 0 && tetherTarget?.captured;
    document.querySelector('#objective-text').textContent = open ? 'WARDEN EXPOSED — TAKE THE SHOT' : 'LINK A CAPTURED RELAY TO BREAK ITS SHIELD';
    if (open) { warden.group.traverse(o => { if (o.material?.emissive) o.material.emissive.setHex(COLORS.amber); }); }
    else { warden.group.traverse(o => { if (o.material?.emissive) o.material.emissive.setHex(COLORS.red); }); }
  }
  const captured = nodes.filter(n => n.captured).length;
  if (captured < 3) {
    const target = nodes.filter(n => !n.captured).sort((a, b) => distance(player, a) - distance(player, b))[0];
    document.querySelector('#objective-text').textContent = target && distance(player, target) < target.radius ? `CAPTURING ${target.name}` : `CAPTURE ${target?.name || 'RELAYS'}`;
    document.querySelector('#objective-distance').textContent = target ? `${Math.round(distance(player, target) * 5)} M` : '— M';
  } else if (warden) {
    document.querySelector('#objective-distance').textContent = tether > 0 ? `${tether.toFixed(1)} SEC` : `${Math.round(distance(player, warden) * 5)} M`;
  } else {
    document.querySelector('#objective-text').textContent = 'REACH THE EXTRACTION GATE';
    document.querySelector('#objective-distance').textContent = `${Math.round(distance(player, gate.position) * 5)} M`;
    if (distance(player, { x: 0, z: -13.1 }) < 2) completeMission(true);
  }

  const desired = new THREE.Vector3(player.x * .27, 24.5, player.z + 18.5);
  camera.position.lerp(desired, 1 - Math.exp(-dt * 2.1));
  camera.lookAt(player.x * .33, .3, player.z - 1.2);
  fillLight.position.set(player.x + 1, 6, player.z - 2);
  updateHUD(); drawRadar();
}

function updateHUD() {
  const health = Math.max(0, Math.round(player.health));
  document.querySelector('#health-value').textContent = health;
  document.querySelector('#health-meter').style.width = `${health}%`;

  const relayCharge = Math.round(charge);
  document.querySelector('#charge-value').textContent = `${relayCharge}%`;
  document.querySelector('#charge-meter').style.width = `${relayCharge}%`;

  const abilityReady = tetherCooldown <= 0;
  document.querySelector('#ability-state').textContent = abilityReady ? 'READY' : `${tetherCooldown.toFixed(1)}S`;
  document.querySelector('#ability-meter').style.width = `${abilityReady ? 100 : 100 * (1 - tetherCooldown / 13)}%`;
  document.querySelector('#tether-card').classList.toggle('charging', !abilityReady);
  document.querySelector('#link-status').textContent = tether > 0 ? 'CONNECTED' : (abilityReady ? 'STANDBY' : 'CHARGING');
  document.querySelector('#ability-note').textContent = tether > 0
    ? `LINK ACTIVE // ${tether.toFixed(1)} SEC`
    : (abilityReady ? 'LINK TO THE NEAREST RELAY' : 'GHOST LINK RECHARGING');
}

function drawRadar() {
  const w = radarCanvas.width, h = radarCanvas.height;
  const cx = w / 2, cy = h / 2;
  radarCtx.clearRect(0, 0, w, h);

  radarCtx.strokeStyle = 'rgba(98,240,208,.17)';
  radarCtx.lineWidth = 1;
  radarCtx.beginPath();
  radarCtx.arc(cx, cy, w * .42, 0, Math.PI * 2);
  radarCtx.stroke();
  radarCtx.beginPath();
  radarCtx.arc(cx, cy, w * .21, 0, Math.PI * 2);
  radarCtx.stroke();
  radarCtx.beginPath();
  radarCtx.moveTo(cx, 4); radarCtx.lineTo(cx, h - 4);
  radarCtx.moveTo(4, cy); radarCtx.lineTo(w - 4, cy);
  radarCtx.stroke();

  const scale = 3.9;
  for (const node of nodes) {
    const x = cx + (node.x - player.x) / scale;
    const y = cy + (node.z - player.z) / scale;
    if (x < 7 || x > w - 7 || y < 7 || y > h - 7) continue;
    radarCtx.fillStyle = node.captured ? '#62f0d0' : '#f2bd67';
    radarCtx.beginPath(); radarCtx.rect(x - 3, y - 3, 6, 6); radarCtx.fill();
  }

  for (const enemy of [...enemies, ...(warden ? [warden] : [])]) {
    const x = cx + (enemy.x - player.x) / scale;
    const y = cy + (enemy.z - player.z) / scale;
    if (x < 5 || x > w - 5 || y < 5 || y > h - 5) continue;
    radarCtx.fillStyle = enemy.heavy ? '#f2bd67' : '#ff6674';
    radarCtx.beginPath(); radarCtx.arc(x, y, enemy.heavy ? 4 : 2.5, 0, Math.PI * 2); radarCtx.fill();
  }

  radarCtx.save();
  radarCtx.translate(cx, cy);
  radarCtx.rotate(-player.group.rotation.y);
  radarCtx.fillStyle = '#62f0d0';
  radarCtx.beginPath(); radarCtx.moveTo(0, -6); radarCtx.lineTo(5, 5); radarCtx.lineTo(0, 3); radarCtx.lineTo(-5, 5); radarCtx.closePath(); radarCtx.fill();
  radarCtx.restore();
}

function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
  renderer.setSize(innerWidth, innerHeight);
}
window.addEventListener('resize', resize);

function animate(now) {
  const dt = Math.min(.033, Math.max(0, (now - lastFrame) / 1000));
  lastFrame = now;
  if (started && !paused && !ended) update(dt);
  else {
    updateHUD(); drawRadar();
    const desired = new THREE.Vector3(player.x * .27, 24.5, player.z + 18.5);
    camera.position.lerp(desired, 1 - Math.exp(-dt * 2));
    camera.lookAt(player.x * .33, .3, player.z - 1.2);
  }
  renderer.render(scene, camera);
}

renderer.setAnimationLoop(animate);

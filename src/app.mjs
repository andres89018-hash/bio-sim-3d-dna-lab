import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  BASE_COLORS,
  DEFAULT_CODING_SEQUENCE,
  applyPointMutation,
  buildDnaModel,
  translateMrna,
} from './genetics.mjs';

const canvas = document.getElementById('scene');
const stageWrap = document.getElementById('stage-wrap');
const statusLine = document.getElementById('status-line');
const hudTelemetry = document.getElementById('hud-telemetry');
const seqCodingEl = document.getElementById('seq-coding');
const seqTemplateEl = document.getElementById('seq-template');
const seqMrnaEl = document.getElementById('seq-mrna');
const activeCodonEl = document.getElementById('active-codon');
const activeAaEl = document.getElementById('active-aa');
const mutationTypeEl = document.getElementById('mutation-type');
const mutationReadoutEl = document.getElementById('mutation-readout');
const infoPanel = document.getElementById('info-panel');

const btnPlay = document.getElementById('btn-play');
const btnTranscribe = document.getElementById('btn-transcribe');
const btnMutate = document.getElementById('btn-mutate');
const btnReset = document.getElementById('btn-reset');
const btnReel = document.getElementById('btn-reel');
const btnPanel = document.getElementById('btn-panel');
const btnClosePanel = document.getElementById('btn-close-panel');
const speedSlider = document.getElementById('speed-slider');
const speedVal = document.getElementById('speed-val');

const state = {
  sequence: DEFAULT_CODING_SEQUENCE,
  playing: true,
  speed: 1.0,
  transcribing: false,
  transcriptionProgress: 0,
  mutatedIndex: -1,
  mutationCursor: 4,
  cameraFocusY: null,
  cameraTargetPos: null,
};

// Renderer & Scene
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x070a0f, 0.022);

const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 120);
camera.position.set(0, 0.8, 19.5);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.minDistance = 8.5;
controls.maxDistance = 36;
controls.addEventListener('start', () => {
  // Yield camera immediately when the user drags manually
  state.cameraFocusY = null;
  state.cameraTargetPos = null;
});

// 3-Point Studio Lighting
scene.add(new THREE.HemisphereLight(0xcbe5ff, 0x0b1220, 0.55));

const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.85);
keyLight.position.set(11, 16, 14);
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0x60a5fa, 0.72);
fillLight.position.set(-13, 4, 8);
scene.add(fillLight);

const rimLight = new THREE.DirectionalLight(0x22d3ee, 0.95);
rimLight.position.set(-8, -10, -14);
scene.add(rimLight);

// Subtle Microscopic Background Particles
function createMicroParticles() {
  const count = 220;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 34;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 28;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 26 - 4;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const texCanvas = document.createElement('canvas');
  texCanvas.width = 32;
  texCanvas.height = 32;
  const ctx = texCanvas.getContext('2d');
  const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(186, 230, 253, 0.7)');
  grad.addColorStop(1, 'rgba(186, 230, 253, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 32);

  const mat = new THREE.PointsMaterial({
    size: 0.24,
    map: new THREE.CanvasTexture(texCanvas),
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  return new THREE.Points(geo, mat);
}

const particles = createMicroParticles();
scene.add(particles);

// DNA Group & Geometries
const helixGroup = new THREE.Group();
scene.add(helixGroup);

const RADIUS = 2.35;
const STEP_Y = 0.74;
const TWIST_RAD = 0.56;

const baseCapsuleGeo = new THREE.CapsuleGeometry(0.115, RADIUS * 0.72, 10, 16);
baseCapsuleGeo.rotateZ(Math.PI / 2);
const phosphateGeo = new THREE.SphereGeometry(0.21, 18, 18);
const bondGeo = new THREE.SphereGeometry(0.052, 10, 10);
const mrnaNucGeo = new THREE.CapsuleGeometry(0.12, 0.55, 8, 14);
mrnaNucGeo.rotateZ(Math.PI / 2);

// Polymerase luminous ring
const polyGroup = new THREE.Group();
const polyRing = new THREE.Mesh(
  new THREE.TorusGeometry(RADIUS + 1.05, 0.055, 14, 64),
  new THREE.MeshStandardMaterial({
    color: 0xfb7185,
    emissive: 0xfb7185,
    emissiveIntensity: 1.4,
    roughness: 0.2,
    metalness: 0.3,
    transparent: true,
    opacity: 0.85,
  }),
);
polyRing.rotation.x = Math.PI / 2;
const polyLight = new THREE.PointLight(0xfb7185, 2.2, 8);
polyGroup.add(polyRing, polyLight);
polyGroup.visible = false;
helixGroup.add(polyGroup);

const backboneMatA = new THREE.MeshPhysicalMaterial({
  color: 0x94a3b8,
  roughness: 0.24,
  metalness: 0.18,
  clearcoat: 0.9,
  clearcoatRoughness: 0.15,
});

const backboneMatB = new THREE.MeshPhysicalMaterial({
  color: 0x64748b,
  roughness: 0.24,
  metalness: 0.18,
  clearcoat: 0.9,
  clearcoatRoughness: 0.15,
});

const bondMat = new THREE.MeshStandardMaterial({
  color: 0xe2e8f0,
  emissive: 0x38bdf8,
  emissiveIntensity: 0.4,
  roughness: 0.3,
});

function makeBaseMat(hex, isMut = false) {
  return new THREE.MeshPhysicalMaterial({
    color: hex,
    roughness: 0.26,
    metalness: 0.12,
    clearcoat: 0.7,
    clearcoatRoughness: 0.18,
    emissive: isMut ? BASE_COLORS.MUTATION : hex,
    emissiveIntensity: isMut ? 0.85 : 0.14,
  });
}

let pairNodes = [];
let tubeLeft = null;
let tubeRight = null;
let lastTubeBucket = -1;

function disposeMesh(mesh) {
  if (!mesh) return;
  helixGroup.remove(mesh);
  if (mesh.geometry) mesh.geometry.dispose();
}

function updateBackboneTubes() {
  if (pairNodes.length < 2) return;
  const ptsLeft = [];
  const ptsRight = [];
  for (const n of pairNodes) {
    const a = n.angle;
    const rLeft = RADIUS + n.currentSep;
    const rRight = RADIUS + n.currentSep;
    ptsLeft.push(new THREE.Vector3(-Math.cos(a) * rLeft, n.y, Math.sin(a) * rLeft));
    ptsRight.push(new THREE.Vector3(Math.cos(a) * rRight, n.y, -Math.sin(a) * rRight));
  }
  disposeMesh(tubeLeft);
  disposeMesh(tubeRight);

  const curveL = new THREE.CatmullRomCurve3(ptsLeft);
  const curveR = new THREE.CatmullRomCurve3(ptsRight);
  tubeLeft = new THREE.Mesh(new THREE.TubeGeometry(curveL, pairNodes.length * 5, 0.115, 12, false), backboneMatA);
  tubeRight = new THREE.Mesh(new THREE.TubeGeometry(curveR, pairNodes.length * 5, 0.115, 12, false), backboneMatB);
  helixGroup.add(tubeLeft, tubeRight);
}

function rebuildHelix() {
  for (const n of pairNodes) helixGroup.remove(n.row);
  pairNodes = [];
  disposeMesh(tubeLeft);
  disposeMesh(tubeRight);
  tubeLeft = null;
  tubeRight = null;

  const model = buildDnaModel(state.sequence);
  seqCodingEl.textContent = model.coding;
  seqTemplateEl.textContent = model.template;
  seqMrnaEl.textContent = model.mrna;

  const chain = translateMrna(model.mrna);
  if (state.mutatedIndex < 0 && chain.length > 0) {
    activeCodonEl.textContent = chain[0].codon;
    activeAaEl.textContent = chain[0].aa;
    mutationTypeEl.textContent = 'Sin mutación';
  }

  const halfHeight = ((model.pairs.length - 1) * STEP_Y) / 2;
  const mutatedCodonStart = state.mutatedIndex >= 0 ? Math.floor(state.mutatedIndex / 3) * 3 : -1;

  for (const pair of model.pairs) {
    const y = halfHeight - pair.index * STEP_Y;
    const angle = pair.index * TWIST_RAD;
    const isMut = pair.index === state.mutatedIndex;
    const inMutCodon = mutatedCodonStart >= 0 && pair.index >= mutatedCodonStart && pair.index < mutatedCodonStart + 3;

    const row = new THREE.Group();
    row.position.y = y;
    row.rotation.y = angle;

    const leftNode = new THREE.Group();
    const rightNode = new THREE.Group();
    const mrnaNode = new THREE.Group();

    const pLeft = new THREE.Mesh(phosphateGeo, backboneMatA);
    pLeft.position.x = -RADIUS;
    leftNode.add(pLeft);

    const pRight = new THREE.Mesh(phosphateGeo, backboneMatB);
    pRight.position.x = RADIUS;
    rightNode.add(pRight);

    const colorA = isMut ? BASE_COLORS.MUTATION : BASE_COLORS[pair.coding];
    const colorB = isMut ? BASE_COLORS.MUTATION : BASE_COLORS[pair.template];

    const matA = makeBaseMat(colorA, isMut);
    const matB = makeBaseMat(colorB, isMut);

    const capLeft = new THREE.Mesh(baseCapsuleGeo, matA);
    capLeft.position.x = -RADIUS * 0.54;
    leftNode.add(capLeft);

    const capRight = new THREE.Mesh(baseCapsuleGeo, matB);
    capRight.position.x = RADIUS * 0.54;
    rightNode.add(capRight);

    const bondsGroup = new THREE.Group();
    const bondOffsets = pair.hydrogenBonds === 3 ? [-0.14, 0, 0.14] : [-0.085, 0.085];
    for (const zOff of bondOffsets) {
      const dot = new THREE.Mesh(bondGeo, bondMat);
      dot.position.set(0, 0, zOff);
      bondsGroup.add(dot);
    }

    const mrnaColor = pair.mrna === 'U' ? BASE_COLORS.U : BASE_COLORS[pair.mrna];
    const mrnaMat = makeBaseMat(mrnaColor, false);
    mrnaMat.emissiveIntensity = pair.mrna === 'U' ? 0.72 : 0.35;
    const mrnaMesh = new THREE.Mesh(mrnaNucGeo, mrnaMat);
    mrnaNode.add(mrnaMesh);
    mrnaNode.visible = false;

    row.add(leftNode, rightNode, bondsGroup, mrnaNode);
    helixGroup.add(row);

    pairNodes.push({
      index: pair.index,
      y,
      angle,
      row,
      leftNode,
      rightNode,
      bondsGroup,
      mrnaNode,
      mrnaMat,
      matA,
      matB,
      isMut,
      inMutCodon,
      currentSep: 0,
      mrnaReveal: 0,
    });
  }

  updateBackboneTubes();
}

function resize() {
  const w = stageWrap.clientWidth;
  const h = stageWrap.clientHeight;
  camera.aspect = w / Math.max(1, h);
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
}

window.addEventListener('resize', resize);

// Controls
btnPlay.addEventListener('click', () => {
  state.playing = !state.playing;
  btnPlay.textContent = state.playing ? 'Pausar' : 'Reanudar';
});

speedSlider.addEventListener('input', () => {
  state.speed = Number(speedSlider.value);
  speedVal.textContent = `${state.speed.toFixed(1)}x`;
});

btnTranscribe.addEventListener('click', () => {
  state.transcribing = !state.transcribing;
  btnTranscribe.dataset.active = String(state.transcribing);
  if (state.transcribing) {
    state.transcriptionProgress = 0;
    btnTranscribe.textContent = 'Detener Transcripción';
    statusLine.textContent = 'ARN polimerasa activa: abriendo la hélice y sintetizando ARNm (T → U)...';
    hudTelemetry.textContent = 'Transcribiendo · ARNm 5\'→3\'';
  } else {
    btnTranscribe.textContent = 'Transcribir a ARNm';
    statusLine.textContent = 'Transcripción detenida. Doble hélice cerrada.';
    hudTelemetry.textContent = state.mutatedIndex >= 0 ? `Mutación pos ${state.mutatedIndex + 1}` : '21 nt · 7 codones · Intacto';
  }
});

btnMutate.addEventListener('click', () => {
  const idx = state.mutationCursor % (state.sequence.length - 3);
  state.mutationCursor = idx + 3;
  const res = applyPointMutation(state.sequence, idx);
  state.sequence = res.mutatedSequence;
  state.mutatedIndex = res.index;

  const impactLabels = {
    silent: 'Silenciosa',
    missense: 'Cambio de sentido',
    nonsense: 'Sin sentido (STOP)',
  };

  activeCodonEl.textContent = `${res.originalCodon} → ${res.mutatedCodon}`;
  activeAaEl.textContent = `${res.originalAa} → ${res.mutatedAa}`;
  mutationTypeEl.textContent = impactLabels[res.impactType] ?? res.impactType;
  mutationReadoutEl.textContent = res.explanationEs;
  mutationReadoutEl.classList.add('mutated');

  hudTelemetry.textContent = `Pos ${res.index + 1} · ${res.originalCodon}→${res.mutatedCodon} (${res.mutatedAa})`;
  statusLine.textContent = `Mutación puntual (${res.originalBase}→${res.newBase}): ${res.originalAa} → ${res.mutatedAa}.`;

  rebuildHelix();

  // Smooth camera pan toward mutated base pair
  const targetNode = pairNodes[res.index];
  if (targetNode) {
    state.cameraFocusY = targetNode.y;
    state.cameraTargetPos = new THREE.Vector3(0, targetNode.y + 0.6, 13.8);
  }
});

btnReset.addEventListener('click', () => {
  state.sequence = DEFAULT_CODING_SEQUENCE;
  state.mutatedIndex = -1;
  state.transcribing = false;
  state.transcriptionProgress = 0;
  state.cameraFocusY = 0;
  state.cameraTargetPos = new THREE.Vector3(0, 0.8, 19.5);
  btnTranscribe.textContent = 'Transcribir a ARNm';
  btnTranscribe.dataset.active = 'false';
  mutationReadoutEl.textContent = 'Secuencia original intacta. Introduce una mutación puntual para observar el impacto en el codón.';
  mutationReadoutEl.classList.remove('mutated');
  hudTelemetry.textContent = '21 nt · 7 codones · Intacto';
  statusLine.textContent = 'Doble hélice restaurada. Arrastra para orbitar o usa la rueda para acercar.';
  rebuildHelix();
});

btnReel.addEventListener('click', () => {
  const active = document.body.classList.toggle('reel-mode');
  btnReel.querySelector('span').textContent = active ? 'Salir 9:16' : 'Reel 9:16';
  setTimeout(resize, 60);
});

btnPanel.addEventListener('click', () => {
  const collapsed = infoPanel.classList.toggle('collapsed');
  btnPanel.setAttribute('aria-expanded', String(!collapsed));
  setTimeout(resize, 60);
});

btnClosePanel.addEventListener('click', () => {
  infoPanel.classList.add('collapsed');
  btnPanel.setAttribute('aria-expanded', 'false');
  setTimeout(resize, 60);
});

// Cubic ease-out helper
function easeOutCubic(x) {
  const c = Math.max(0, Math.min(1, x));
  return 1 - (1 - c) ** 3;
}

// Animation Loop
const clock = new THREE.Clock();
rebuildHelix();
resize();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  if (state.playing) {
    helixGroup.rotation.y += dt * 0.36 * state.speed;
  }
  particles.rotation.y += dt * 0.018;

  // Smooth camera pan when focusing a mutation or resetting
  if (state.cameraFocusY !== null && state.cameraTargetPos !== null) {
    const k = 1 - Math.exp(-dt * 4.5);
    controls.target.y = THREE.MathUtils.lerp(controls.target.y, state.cameraFocusY, k);
    camera.position.lerp(state.cameraTargetPos, k);
    if (camera.position.distanceTo(state.cameraTargetPos) < 0.08) {
      state.cameraFocusY = null;
      state.cameraTargetPos = null;
    }
  }

  // Transcription zipper progression
  if (state.transcribing) {
    state.transcriptionProgress = Math.min(pairNodes.length + 2.5, state.transcriptionProgress + dt * 2.8 * state.speed);
    if (state.transcriptionProgress >= pairNodes.length + 2.4) {
      statusLine.textContent = 'ARNm sintetizado (5\'→3\' con Uracilo U). Pulsa "Detener Transcripción" para cerrar.';
    }
  } else {
    state.transcriptionProgress = Math.max(0, state.transcriptionProgress - dt * 5.5);
  }

  // Polymerase halo position
  const showPoly = state.transcriptionProgress > 0.1 && state.transcriptionProgress < pairNodes.length + 1.5;
  polyGroup.visible = showPoly;
  if (showPoly && pairNodes.length > 0) {
    const idxFloat = Math.max(0, Math.min(pairNodes.length - 1, state.transcriptionProgress));
    const lo = Math.floor(idxFloat);
    const hi = Math.min(pairNodes.length - 1, lo + 1);
    const frac = idxFloat - lo;
    polyGroup.position.y = THREE.MathUtils.lerp(pairNodes[lo].y, pairNodes[hi].y, frac);
    polyRing.scale.setScalar(1 + Math.sin(t * 4.5) * 0.035);
  }

  // Update base separation, mRNA synthesis, and mutation pulse
  let anySepActive = false;
  for (const node of pairNodes) {
    const dist = state.transcriptionProgress - node.index;
    const targetBubble = state.transcribing
      ? Math.max(0, Math.min(1, 1 - Math.abs(dist - 1.2) / 4.2))
      : 0;
    const targetSep = easeOutCubic(targetBubble) * 1.48;
    node.currentSep = THREE.MathUtils.lerp(node.currentSep, targetSep, 1 - Math.exp(-dt * 7));
    if (node.currentSep > 0.02) anySepActive = true;

    node.leftNode.position.x = -node.currentSep;
    node.rightNode.position.x = node.currentSep;
    node.bondsGroup.visible = node.currentSep < 0.35;

    const synthActive = state.transcribing && dist > 0.15;
    node.mrnaReveal = THREE.MathUtils.lerp(node.mrnaReveal, synthActive ? 1 : 0, 1 - Math.exp(-dt * 6));
    node.mrnaNode.visible = node.mrnaReveal > 0.03;
    if (node.mrnaNode.visible) {
      const eased = easeOutCubic(node.mrnaReveal);
      const drift = Math.min(2.55, Math.max(0, dist) * 0.26) * eased;
      node.mrnaNode.position.set(drift, Math.sin(t * 2.2 + node.index * 0.45) * 0.07, 0.85 + drift * 0.32);
      node.mrnaNode.scale.setScalar(0.35 + eased * 0.65);
      node.mrnaMat.emissiveIntensity = 0.45 + Math.sin(t * 5 - node.index * 0.6) * 0.25;
    }

    if (node.isMut) {
      const pulse = 0.7 + (Math.sin(t * 5.2) * 0.5 + 0.5) * 0.65;
      node.matA.emissiveIntensity = pulse;
      node.matB.emissiveIntensity = pulse;
      node.row.scale.setScalar(1 + Math.sin(t * 5.2) * 0.045);
    } else if (node.inMutCodon) {
      const soft = 0.28 + (Math.sin(t * 3.5) * 0.5 + 0.5) * 0.18;
      node.matA.emissiveIntensity = soft;
      node.matB.emissiveIntensity = soft;
    }
  }

  // Refresh curved TubeGeometry backbones smoothly while zipper is moving
  const bucket = Math.round(state.transcriptionProgress * 4);
  if ((anySepActive || bucket !== lastTubeBucket) && pairNodes.length > 1) {
    lastTubeBucket = bucket;
    updateBackboneTubes();
  }

  controls.update();
  renderer.render(scene, camera);
}

animate();

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  BASE_COLORS,
  DEFAULT_CODING_SEQUENCE,
  applyPointMutation,
  buildDnaModel,
} from './genetics.mjs';

const canvas = document.getElementById('scene');
const stageWrap = document.getElementById('stage-wrap');
const statusBanner = document.getElementById('status-banner');
const seqCodingEl = document.getElementById('seq-coding');
const seqTemplateEl = document.getElementById('seq-template');
const seqMrnaEl = document.getElementById('seq-mrna');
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
};

// Scene & Camera
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x060b14);
scene.fog = new THREE.FogExp2(0x060b14, 0.028);

const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
camera.position.set(0, 1.5, 19);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 8;
controls.maxDistance = 36;

// Lights
scene.add(new THREE.AmbientLight(0xbcd4ff, 0.65));
const keyLight = new THREE.DirectionalLight(0xffffff, 1.3);
keyLight.position.set(10, 14, 12);
scene.add(keyLight);
const rimLight = new THREE.DirectionalLight(0x22d3ee, 0.65);
rimLight.position.set(-10, -8, -10);
scene.add(rimLight);

const helixGroup = new THREE.Group();
scene.add(helixGroup);

let pairNodes = [];
const RADIUS = 2.3;
const STEP_Y = 0.72;
const TWIST_RAD = 0.56;

const sphereGeo = new THREE.SphereGeometry(0.24, 18, 18);
const baseRodGeo = new THREE.CylinderGeometry(0.11, 0.11, 1.0, 14);
baseRodGeo.rotateZ(Math.PI / 2);
const bondGeo = new THREE.SphereGeometry(0.055, 10, 10);
const mrnaSphereGeo = new THREE.SphereGeometry(0.2, 16, 16);

function makeMat(hex, emissiveHex = 0x000000, emissiveIntensity = 0.2) {
  return new THREE.MeshStandardMaterial({
    color: hex,
    roughness: 0.35,
    metalness: 0.15,
    emissive: emissiveHex,
    emissiveIntensity,
  });
}

function clearGroup(group) {
  while (group.children.length > 0) {
    const child = group.children[0];
    group.remove(child);
  }
}

function rebuildHelix() {
  clearGroup(helixGroup);
  pairNodes = [];

  const model = buildDnaModel(state.sequence);
  seqCodingEl.textContent = model.coding;
  seqTemplateEl.textContent = model.template;
  seqMrnaEl.textContent = model.mrna;

  const halfHeight = ((model.pairs.length - 1) * STEP_Y) / 2;
  const backboneMatA = makeMat(0x64748b, 0x0f172a, 0.25);
  const backboneMatB = makeMat(0x94a3b8, 0x0f172a, 0.25);
  const bondMat = makeMat(0xe2e8f0, 0x38bdf8, 0.35);

  for (const pair of model.pairs) {
    const y = halfHeight - pair.index * STEP_Y;
    const angle = pair.index * TWIST_RAD;
    const isMut = pair.index === state.mutatedIndex;

    const row = new THREE.Group();
    row.position.y = y;
    row.rotation.y = angle;

    const leftNode = new THREE.Group();
    const rightNode = new THREE.Group();
    const mrnaNode = new THREE.Group();

    const bbLeft = new THREE.Mesh(sphereGeo, backboneMatA);
    bbLeft.position.x = -RADIUS;
    leftNode.add(bbLeft);

    const bbRight = new THREE.Mesh(sphereGeo, backboneMatB);
    bbRight.position.x = RADIUS;
    rightNode.add(bbRight);

    const colorA = isMut ? BASE_COLORS.MUTATION : BASE_COLORS[pair.coding];
    const colorB = isMut ? BASE_COLORS.MUTATION : BASE_COLORS[pair.template];

    const rodLeft = new THREE.Mesh(
      baseRodGeo,
      makeMat(colorA, isMut ? BASE_COLORS.MUTATION : colorA, isMut ? 0.75 : 0.18),
    );
    rodLeft.scale.set(RADIUS * 0.86, 1, 1);
    rodLeft.position.x = -RADIUS * 0.52;
    leftNode.add(rodLeft);

    const rodRight = new THREE.Mesh(
      baseRodGeo,
      makeMat(colorB, isMut ? BASE_COLORS.MUTATION : colorB, isMut ? 0.75 : 0.18),
    );
    rodRight.scale.set(RADIUS * 0.86, 1, 1);
    rodRight.position.x = RADIUS * 0.52;
    rightNode.add(rodRight);

    const bondsGroup = new THREE.Group();
    const bondOffsets = pair.hydrogenBonds === 3 ? [-0.14, 0, 0.14] : [-0.09, 0.09];
    for (const zOff of bondOffsets) {
      const dot = new THREE.Mesh(bondGeo, bondMat);
      dot.position.set(0, 0, zOff);
      bondsGroup.add(dot);
    }

    // mRNA nucleotide (hidden until transcribed)
    const mrnaColor = pair.mrna === 'U' ? BASE_COLORS.U : BASE_COLORS[pair.mrna];
    const mrnaMesh = new THREE.Mesh(mrnaSphereGeo, makeMat(mrnaColor, mrnaColor, 0.55));
    mrnaMesh.position.set(0.45, 0, 0.55);
    mrnaNode.add(mrnaMesh);
    mrnaNode.visible = false;

    row.add(leftNode, rightNode, bondsGroup, mrnaNode);
    helixGroup.add(row);

    pairNodes.push({
      index: pair.index,
      row,
      leftNode,
      rightNode,
      bondsGroup,
      mrnaNode,
      isMut,
    });
  }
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
  if (state.transcribing) {
    state.transcriptionProgress = 0;
    btnTranscribe.textContent = 'Detener Transcripción';
    statusBanner.textContent = 'Transcripción activa: separando hebras y sintetizando ARNm (T → U)...';
  } else {
    btnTranscribe.textContent = 'Transcribir a ARNm';
    statusBanner.textContent = 'Transcripción detenida · Doble hélice restaurada.';
  }
});

btnMutate.addEventListener('click', () => {
  const idx = state.mutationCursor % (state.sequence.length - 3);
  state.mutationCursor = idx + 3;
  const res = applyPointMutation(state.sequence, idx);
  state.sequence = res.mutatedSequence;
  state.mutatedIndex = res.index;
  mutationReadoutEl.textContent = res.explanationEs;
  statusBanner.textContent = `Mutación en pos ${res.index + 1} (${res.originalBase}→${res.newBase}): ${res.originalCodon} → ${res.mutatedCodon}`;
  rebuildHelix();
});

btnReset.addEventListener('click', () => {
  state.sequence = DEFAULT_CODING_SEQUENCE;
  state.mutatedIndex = -1;
  state.transcribing = false;
  state.transcriptionProgress = 0;
  btnTranscribe.textContent = 'Transcribir a ARNm';
  mutationReadoutEl.textContent = 'Sin mutaciones activas. Secuencia original intacta.';
  statusBanner.textContent = 'Doble hélice restaurada · Arrastra para rotar, rueda para zoom.';
  rebuildHelix();
});

btnReel.addEventListener('click', () => {
  const active = document.body.classList.toggle('reel-mode');
  btnReel.textContent = active ? 'Salir Modo Reel' : 'Modo Reel 9:16';
  setTimeout(resize, 50);
});

btnPanel.addEventListener('click', () => {
  infoPanel.classList.toggle('collapsed');
  setTimeout(resize, 50);
});

btnClosePanel.addEventListener('click', () => {
  infoPanel.classList.add('collapsed');
  setTimeout(resize, 50);
});

// Animation Loop
const clock = new THREE.Clock();
rebuildHelix();
resize();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  if (state.playing) {
    helixGroup.rotation.y += dt * 0.45 * state.speed;
  }

  if (state.transcribing) {
    state.transcriptionProgress = Math.min(pairNodes.length + 2, state.transcriptionProgress + dt * 3.2 * state.speed);
    if (state.transcriptionProgress >= pairNodes.length + 2) {
      statusBanner.textContent = 'ARNm sintetizado (5\'→3\' con Uracilo U). Pulsa "Detener Transcripción" para cerrar.';
    }
  } else {
    state.transcriptionProgress = Math.max(0, state.transcriptionProgress - dt * 6);
  }

  const t = clock.elapsedTime;
  for (const node of pairNodes) {
    const dist = state.transcriptionProgress - node.index;
    const bubble = state.transcribing ? Math.max(0, Math.min(1, 1 - Math.abs(dist - 1.5) / 4.5)) : 0;
    const sep = bubble * 1.45;
    node.leftNode.position.x = -sep;
    node.rightNode.position.x = sep;
    node.bondsGroup.visible = bubble < 0.25;

    const synthesized = state.transcribing && dist > 0.2;
    node.mrnaNode.visible = synthesized;
    if (synthesized) {
      const drift = Math.min(2.6, dist * 0.28);
      node.mrnaNode.position.set(drift, Math.sin(t * 2 + node.index * 0.5) * 0.08, 0.8 + drift * 0.35);
    }

    if (node.isMut) {
      const pulse = 1 + Math.sin(t * 5) * 0.09;
      node.row.scale.set(pulse, 1, pulse);
    }
  }

  controls.update();
  renderer.render(scene, camera);
}

animate();

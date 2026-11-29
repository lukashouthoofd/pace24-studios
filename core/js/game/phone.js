import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const tabs = ['Today', 'Coach', 'Calendar'];
const navy = '#101B2D', paper = '#F5F7F9', volt = '#C8F53B', teal = '#006666';
const cards = [
  [['TODAY’S WORKOUT', 'Easy run', '35 min · Zone 2'], ['RECOVERY', 'Ready to train', 'Sleep · 8 h 12 min']],
  [['YOU', 'Class until 16:00.', 'Can I move my run?'], ['PACE24 COACH', 'Yes. Run at 17:00.', 'Keep it easy today.']],
  [['09:00 · UGENT', 'Exercise physiology'], ['14:00 · UGENT', 'Statistics seminar'], ['17:00 · TRAINING', '35-min easy run']],
];

export function createPhone() {
  const root = new THREE.Group();
  const canvas = Object.assign(document.createElement('canvas'), { width: 480, height: 960 });
  const ctx = canvas.getContext('2d');
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const logo = new Image();
  let tab = 0;

  function label(value, x, y, size, color, weight = 700) {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px Arial, sans-serif`;
    ctx.fillText(value, x, y);
  }

  function panel(x, y, w, h, radius, color) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function draw() {
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, 480, 960);
    ctx.fillStyle = navy;
    ctx.fillRect(0, 0, 480, 250);
    panel(196, 17, 88, 21, 11, '#090b10');
    if (logo.naturalWidth) ctx.drawImage(logo, 32, 61, 152, 24);
    else label('pace24', 32, 85, 33, paper);
    label(tabs[tab], 30, 163, 70, paper);
    label(['Monday, 12 October', 'Training around class', 'Monday · Ghent'][tab], 32, 216, 31, volt);

    cards[tab].forEach(([eyebrow, title, detail], i) => {
      const y = 272 + i * (tab === 2 ? 169 : 243);
      const accent = tab === 0 ? i === 0 : i === cards[tab].length - 1;
      const x = tab === 1 && !accent ? 61 : 25;
      panel(x, y, tab === 1 ? 394 : 430, tab === 2 ? 150 : 220, 24, accent ? navy : '#E4ECEF');
      label(eyebrow, x + 23, y + 49, 26, accent ? volt : teal);
      label(title, x + 23, y + 110, 37, accent ? paper : navy);
      if (detail) label(detail, x + 23, y + 162, 31, accent ? paper : navy, 500);
    });

    panel(25 + tab * 145, 826, 140, 67, 16, volt);
    tabs.forEach((name, i) => label(name, [50, 193, 326][i], 870, 28, navy));
    panel(179, 928, 122, 7, 4, navy);
    map.needsUpdate = true;
  }

  const body = new THREE.Mesh(
    new RoundedBoxGeometry(1, 1.98, 0.10, 2, 0.045),
    new THREE.MeshBasicMaterial({ color: '#080a0e' }),
  );
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.93, 1.86),
    new THREE.MeshBasicMaterial({ map, toneMapped: false }),
  );
  screen.position.z = 0.051;
  root.add(body, screen);
  logo.onload = draw;
  logo.src = new URL('../../../assets/img/pace24-wordmark.svg', import.meta.url);
  draw();
  return { root, showScreen(index) { tab = index; draw(); } };
}

let presentation, raised = false, lift = 0;

export function phoneKey(code) {
  const tab = ['Digit1', 'Digit2', 'Digit3'].indexOf(code);
  if (code !== 'KeyH' && tab < 0) return false;
  if (!presentation) {
    const phone = createPhone();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 10);
    const hand = new THREE.Mesh(
      new THREE.SphereGeometry(1, 12, 8),
      new THREE.MeshBasicMaterial({ color: '#BD856B' }),
    );
    hand.scale.set(0.28, 0.42, 0.15);
    hand.position.set(0.40, -0.68, -0.11);
    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.24, 1.35, 12),
      new THREE.MeshBasicMaterial({ color: teal }),
    );
    sleeve.position.set(0.68, -1.46, -0.15);
    sleeve.rotation.z = 0.30;
    phone.root.add(hand, sleeve);
    scene.add(phone.root);
    presentation = { ...phone, scene, camera };
  }
  raised = tab >= 0 || !raised;
  if (tab >= 0) presentation.showScreen(tab);
  return true;
}

export function renderPhone(renderer, aspect, dt, active) {
  if (!active) {
    raised = false;
    lift = 0;
    return;
  }
  lift = THREE.MathUtils.clamp(lift + (raised ? 1 : -1) * dt / 0.28, 0, 1);
  if (!lift) return;
  const { root, scene, camera } = presentation;
  const ease = lift * lift * (3 - 2 * lift);
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  const width = Math.min(aspect, 1);
  // Leave room above the phone for the minimap and prompts in portrait.
  const distance = aspect < 1 ? 5.75 / Math.min(1, aspect / 0.60) : 4.9;
  root.position.set(-0.24 * width, -3.1 + 3.16 * ease, -distance);
  root.rotation.set(0.50 * (1 - ease), -0.22 * (1 - ease), -0.18 * (1 - ease));
  const autoClear = renderer.autoClear;
  renderer.autoClear = false;
  renderer.clearDepth();
  renderer.render(scene, camera);
  renderer.autoClear = autoClear;
}

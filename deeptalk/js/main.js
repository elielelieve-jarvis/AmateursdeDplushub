/**
 * DeepTalk · Le Refuge — Point d'Entrée Modulaire (Chef d'Orchestre)
 * Assemble la scène Three.js, le ciel, le monde, le chalet, les chevalets coopératifs,
 * le Studio Audio Nature, le multijoueur Firebase, la caméra YXZ et la boucle 60 FPS.
 */

import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CHALET_FLOOR_Y, getWalkableHeight, resolveCollisions, lerp } from './terrain.js';
import { createSkySystem } from './sky.js';
import { createWorld, QUALITY } from './world.js';
import { createChaletAndLandmarks } from './chalet.js';
import { createEaselSystem } from './easels.js';
import { createAudioStudio } from './audio.js';
import {
  createMultiplayerSystem,
  createAlpineAvatar,
  animateAlpineAvatar
} from './multiplayer.js';

// =========================================================================
// 1. MOTEUR WEBGL, CAMÉRA VERROUILLÉE YXZ & TOAST UTILITAIRE
// =========================================================================
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.12, 1100);
camera.rotation.order = 'YXZ'; // Verrouillage horizontal absolu (zéro roulis/retournement)

// Reflets d'environnement procéduraux PMREM (subliment le laiton, les vitres et le bois à 0 FPS)
try {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const envGeo = new THREE.SphereGeometry(20, 20, 12);
  const envMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec3 vD; void main(){
      float h = clamp(vD.y * 0.5 + 0.5, 0.0, 1.0);
      vec3 gnd = vec3(0.24, 0.30, 0.18);
      vec3 hor = vec3(0.82, 0.88, 0.96);
      vec3 zen = vec3(0.28, 0.55, 0.92);
      vec3 c = mix(gnd, hor, smoothstep(0.35, 0.52, h));
      c = mix(c, zen, smoothstep(0.52, 0.92, h));
      gl_FragColor = vec4(c, 1.0);
    }`
  });
  envScene.add(new THREE.Mesh(envGeo, envMat));
  scene.environment = pmrem.fromScene(envScene, 0.04).texture;
  envGeo.dispose();
  envMat.dispose();
  pmrem.dispose();
} catch {}

// Pipeline Post-Processing Cinéma (HalfFloat HDR + MSAA + UnrealBloom + OutputPass ACES)
let composer = null;
let bloomPass = null;
let usePostProcessing = true;

try {
  const rt = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, {
    type: THREE.HalfFloatType,
    samples: 4
  });
  composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(window.innerWidth, window.innerHeight);
  composer.addPass(new RenderPass(scene, camera));

  bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.26, // force
    0.58, // rayon
    0.88  // seuil HDR
  );
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());
} catch {
  composer = null;
  usePostProcessing = false;
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toast');
  document.getElementById('toast-text').textContent = msg;
  el.style.opacity = '1';
  el.style.transform = 'translate(-50%, 0)';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translate(-50%, -8px)';
  }, 2600);
}

// =========================================================================
// 2. ASSEMBLAGE DES MODULES DU REFUGE
// =========================================================================
const interactables = [];
const sky = createSkySystem(scene);
const world = createWorld(scene, sky.skyUniforms);
const chalet = createChaletAndLandmarks(scene, interactables, world.rockMat);
const audio = createAudioStudio({
  getNightFactor: sky.getNightFactor,
  getWindStrength: world.getWind,
  onLightning: sky.triggerLightning,
  showToast
});

// État global caméra & modes
let currentMode = 'cinematic'; // 'cinematic' | 'walk' | 'sit' | 'telescope' | 'edit' | 'compass' | 'inventory'
let previousMode = 'cinematic';
let cinematicType = 'belvedere';
let viewPerson = 'first'; // 'first' | 'third'
let isPointerLocked = false;
let isDraggingLook = false;
let mouseSens = 1.0;
let lastMouseX = null;
let lastMouseY = null;

// État mobile (détecté automatiquement sur écran tactile + option forcée dans Réglages)
const isCoarseTouch =
  window.matchMedia?.('(pointer: coarse)').matches ||
  'ontouchstart' in window ||
  navigator.maxTouchPoints > 0;
let showMobileHUD = isCoarseTouch;
const joyState = { active: false, pointerId: null, x: 0, y: 0 };
let lookTouchPointerId = null;
let lookTouchLastX = 0;
let lookTouchLastY = 0;

const playerPos = new THREE.Vector3(-0.6, CHALET_FLOOR_Y + 1.68, -4.6);
let playerFootY = CHALET_FLOOR_Y;
let playerYaw = 0.08;
let playerPitch = -0.04;
let isMovingLocal = false;
const seatPos = new THREE.Vector3();
let seatFootY = CHALET_FLOOR_Y;
let teleYaw = 0.12;
let telePitch = 0.04;

// Avatar 3D du joueur local (visible en 3ème personne pour exister dans le monde avec ses amis)
const localAvatar = createAlpineAvatar({
  name: 'Toi',
  color: '#f5b942',
  avatarUrl: '',
  showBadge: true
});
localAvatar.group.visible = false;
scene.add(localAvatar.group);

// Étiquettes 3D sommets & constellations (mode Longue-vue aligné avec les sommets V7)
const SKY_LABELS = [
  { name: '🏔️ Pic du D+ · 3 420 m', pos: new THREE.Vector3(-74, 92, -238), isNightOnly: false },
  { name: '🏔️ Aiguille des Crêtes · 3 185 m', pos: new THREE.Vector3(58, 86, -246), isNightOnly: false },
  { name: '🏔️ Col du Printemps · 2 410 m', pos: new THREE.Vector3(-5, 48, -215), isNightOnly: false },
  ...sky.constLabelPoints
];
const skyLabelsContainer = document.getElementById('sky-labels-container');
const skyLabelEls = SKY_LABELS.map((item) => {
  const el = document.createElement('div');
  el.className =
    'absolute glass text-white text-xs font-medium px-2.5 py-1 rounded-full -translate-x-1/2 -translate-y-1/2 whitespace-nowrap';
  el.textContent = item.name;
  skyLabelsContainer.appendChild(el);
  return { el, ...item };
});

// Référence mutuelle propre entre easels & multiplayer
let mp = null;
const easels = createEaselSystem({
  scene,
  camera,
  renderer,
  interactables,
  matBeam: chalet.matBeam,
  getPlayerPose: () => ({ playerPos, playerYaw }),
  getIdentity: () => (mp ? mp.getIdentity() : { myId: 'local', myPseudo: 'Toi', roomCode: 'DPLUS' }),
  getMultiplayer: () => mp,
  onRequestWalkMode: () => {
    if (currentMode === 'inventory') closeInventory();
    if (currentMode === 'edit') easels.exitEditMode();
    if (currentMode === 'cinematic') switchToWalkMode();
  },
  onEnterEditMode: () => {
    if (currentMode === 'inventory') closeInventory();
    if (isPointerLocked) document.exitPointerLock?.();
    currentMode = 'edit';
    document.getElementById('crosshair').classList.remove('visible');
    mp?.pushPresence(true);
  },
  onExitEditMode: () => {
    if (currentMode === 'edit') currentMode = 'walk';
    mp?.pushPresence(true);
  },
  onTeleportToEasel: (ea) => {
    switchToWalkMode();
    const fwd = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), ea.targetYaw);
    const tx = ea.targetPos.x + fwd.x * 3.4;
    const tz = ea.targetPos.z + fwd.z * 3.4;
    playerFootY = getWalkableHeight(tx, tz);
    playerPos.set(tx, playerFootY + 1.68, tz);
    playerYaw = ea.targetYaw;
    playerPitch = -0.02;
    mp?.pushPresence(true);
    showToast(`📍 Téléporté devant « ${ea.title} »`);
  },
  showToast
});

mp = createMultiplayerSystem({
  scene,
  getLocalPlayerState: () => ({
    playerPos,
    footY: currentMode === 'sit' ? seatFootY : playerFootY,
    playerYaw,
    playerPitch,
    currentMode,
    activeEaselId: easels.getActiveEaselId()
  }),
  easelSystem: easels,
  onLocalIdentityChange: (id) => {
    const st = currentMode === 'edit' ? '🎨' : currentMode === 'sit' ? '🪑' : '';
    localAvatar.updateAppearance(id.myPseudo, id.myColor, id.myAvatar, st);
  },
  onRemoteWorldPatch: (w) => {
    if (typeof w.hour === 'number') {
      sky.setTargetHour(w.hour);
      document.getElementById('slider-time').value = w.hour.toFixed(2);
    }
    if (typeof w.wind === 'number') {
      world.setWind(w.wind);
      document.getElementById('slider-wind').value = Math.round(w.wind * 100);
      document.getElementById('wind-label').textContent =
        w.wind < 0.32 ? 'Calme' : w.wind < 0.68 ? 'Brise douce' : 'Grand vent alpin';
      audio.applyAllTrackGains(0.2);
    }
    if (typeof w.isDoorOpen === 'boolean') chalet.setDoorOpen(w.isDoorOpen);
    if (typeof w.isFireOn === 'boolean') chalet.setFireOn(w.isFireOn);
    if (typeof w.isHearthOn === 'boolean') chalet.setHearthOn(w.isHearthOn);
    if (typeof w.areLightsOn === 'boolean') chalet.setLightsOn(w.areLightsOn);
  },
  onTeleportToFriend: (rp) => {
    switchToWalkMode();
    const tx = rp.targetPos.x + 1.8;
    const tz = rp.targetPos.z + 1.8;
    playerFootY = getWalkableHeight(tx, tz);
    playerPos.set(tx, playerFootY + 1.68, tz);
    mp.pushPresence(true);
    showToast(`📍 Vous avez rejoint ${rp.data.name || 'votre ami'}`);
  },
  showToast
});

// =========================================================================
// 3. GESTION DES MODES, VUE 1P/3P, S'ASSEOIR PARTOUT & HUD MOBILE
// =========================================================================
function refreshActionButtonsUI() {
  const isSit = currentMode === 'sit';
  const sitBtn = document.getElementById('btn-sit-anywhere');
  const sitLbl = document.getElementById('sit-btn-label');
  const mobSit = document.getElementById('mob-btn-sit');
  if (sitBtn) sitBtn.classList.toggle('active', isSit);
  if (sitLbl) sitLbl.textContent = isSit ? 'Se lever' : "S'asseoir";
  if (mobSit) mobSit.classList.toggle('active', isSit);

  const isThird = viewPerson === 'third';
  const vpBtn = document.getElementById('btn-toggle-viewperson');
  const vpLbl = document.getElementById('viewperson-label');
  const mobVp = document.getElementById('mob-btn-view');
  if (vpBtn) vpBtn.classList.toggle('active', isThird);
  if (vpLbl) vpLbl.textContent = isThird ? '3ème P.' : '1ère P.';
  if (mobVp) mobVp.classList.toggle('active', isThird);

  const mobWrap = document.getElementById('mobile-controls');
  if (mobWrap) {
    const shouldShow =
      showMobileHUD &&
      (currentMode === 'walk' || currentMode === 'sit' || currentMode === 'cinematic');
    mobWrap.classList.toggle('hidden', !shouldShow);
  }

  const id = mp.getIdentity();
  const st = currentMode === 'edit' ? '🎨' : currentMode === 'sit' ? '🪑' : '';
  localAvatar.updateAppearance(id.myPseudo, id.myColor, id.myAvatar, st);
}

function toggleViewPerson() {
  if (currentMode === 'cinematic') switchToWalkMode();
  viewPerson = viewPerson === 'first' ? 'third' : 'first';
  refreshActionButtonsUI();
  showToast(viewPerson === 'third' ? '📷 Vue 3ème personne · Tu peux voir ton avatar !' : '📷 Vue 1ère personne');
}

/**
 * Permet de s'asseoir n'importe où (herbe, rocher, falaise, terrasse, chalet) ou de se lever.
 */
function toggleSitAnywhere() {
  if (currentMode === 'inventory') closeInventory();
  if (currentMode === 'edit' || currentMode === 'telescope' || currentMode === 'compass') return;

  if (currentMode === 'sit') {
    switchToWalkMode('Vous vous êtes levé');
    return;
  }
  if (currentMode === 'cinematic') switchToWalkMode();

  const groundY = getWalkableHeight(playerPos.x, playerPos.z);
  seatFootY = groundY;
  seatPos.set(playerPos.x, groundY + 1.05, playerPos.z);
  playerPos.copy(seatPos);
  currentMode = 'sit';
  refreshActionButtonsUI();
  mp.pushPresence(true);
  showToast('🪑 Assis ici · Appuyez sur C, Espace ou marchez pour vous lever');
}

function switchInventoryTab(tabName) {
  document.querySelectorAll('.inv-tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === tabName));
  document.querySelectorAll('.inv-panel').forEach((p) => p.classList.toggle('hidden', p.id !== `tab-${tabName}`));
  if (tabName === 'easel') easels.renderInventoryEaselsList();
  if (tabName === 'settings') mp.renderFriendsUI();
}

function openInventory(tabName = null) {
  if (currentMode === 'edit') easels.exitEditMode();
  if (currentMode === 'telescope') exitTelescope();
  if (currentMode === 'compass') exitCompassMode();
  if (isPointerLocked) document.exitPointerLock?.();
  if (currentMode !== 'inventory') previousMode = currentMode;
  currentMode = 'inventory';
  easels.renderInventoryEaselsList();
  mp.renderFriendsUI();
  document.getElementById('inventory-modal').classList.remove('hidden');
  document.getElementById('inventory-modal').classList.add('flex');
  document.getElementById('crosshair').classList.remove('visible');
  refreshActionButtonsUI();
  if (tabName) switchInventoryTab(tabName);
}

function closeInventory() {
  document.getElementById('inventory-modal').classList.add('hidden');
  document.getElementById('inventory-modal').classList.remove('flex');
  currentMode = previousMode === 'inventory' ? 'walk' : previousMode;
  lastMouseX = null;
  lastMouseY = null;
  document.getElementById('crosshair').classList.toggle('visible', currentMode === 'walk');
  refreshActionButtonsUI();
}

function switchToWalkMode(msg) {
  if (currentMode === 'inventory') closeInventory();
  if (currentMode === 'telescope') exitTelescope();
  if (currentMode === 'compass') exitCompassMode();
  if (currentMode === 'edit') easels.exitEditMode();

  if (currentMode === 'cinematic') {
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    playerYaw = Math.atan2(-dir.x, -dir.z);
    playerPitch = Math.max(-1.0, Math.min(1.0, Math.asin(Math.max(-0.98, Math.min(0.98, dir.y)))));
    playerFootY = getWalkableHeight(camera.position.x, camera.position.z);
    playerPos.set(camera.position.x, playerFootY + 1.68, camera.position.z);
  }
  currentMode = 'walk';
  lastMouseX = null;
  lastMouseY = null;
  document.querySelectorAll('.view-btn').forEach((b) => b.classList.toggle('active', b.dataset.view === 'balade'));
  document.getElementById('mode-subtitle').textContent =
    'Mode Balade · ZQSD · V Vue 3P · C S\'asseoir · E Inventaire';
  document.getElementById('crosshair').classList.add('visible');
  refreshActionButtonsUI();
  mp.pushPresence(true);
  if (msg) showToast(msg);
}

function startCinematic(type) {
  if (currentMode === 'inventory') closeInventory();
  if (isPointerLocked) document.exitPointerLock?.();
  currentMode = 'cinematic';
  cinematicType = type;
  document.querySelectorAll('.view-btn').forEach((b) => b.classList.toggle('active', b.dataset.view === type));
  document.getElementById('crosshair').classList.remove('visible');
  document.getElementById('mode-subtitle').textContent = `Vue ${type} · ZQSD marcher · E Inventaire`;
  refreshActionButtonsUI();
}

function enterCompassMode() {
  if (isPointerLocked) document.exitPointerLock?.();
  currentMode = 'compass';
  document.getElementById('compass-banner').classList.remove('hidden');
  document.getElementById('crosshair').classList.remove('visible');
  refreshActionButtonsUI();
}

function exitCompassMode() {
  currentMode = 'walk';
  document.getElementById('compass-banner').classList.add('hidden');
  document.getElementById('crosshair').classList.add('visible');
  refreshActionButtonsUI();
}

function enterTelescope() {
  currentMode = 'telescope';
  teleYaw = 0.12;
  telePitch = 0.08;
  document.getElementById('telescope-overlay').classList.add('active');
  document.getElementById('hud-root').classList.add('hud-hidden');
  document.getElementById('crosshair').classList.remove('visible');
  refreshActionButtonsUI();
  mp.pushPresence(true);
}

function exitTelescope() {
  currentMode = 'walk';
  camera.fov = 56;
  camera.updateProjectionMatrix();
  document.getElementById('telescope-overlay').classList.remove('active');
  document.getElementById('hud-root').classList.remove('hud-hidden');
  refreshActionButtonsUI();
  mp.pushPresence(true);
}

// =========================================================================
// 4. INTERACTIONS 3D, POINTEUR, JOYSTICK MOBILE, MOLETTE & CLAVIER
// =========================================================================
const raycaster = new THREE.Raycaster();
const mouseNDC = new THREE.Vector2();
let hoveredObj = null;

function updateHoveredInteractable(ndcX = 0, ndcY = 0) {
  if (currentMode !== 'walk' && currentMode !== 'sit' && currentMode !== 'cinematic') {
    hoveredObj = null;
    document.getElementById('interact-prompt').style.opacity = '0';
    document.getElementById('crosshair').classList.remove('interact');
    document.getElementById('mob-btn-interact')?.classList.add('hidden');
    return;
  }

  mouseNDC.set(ndcX, ndcY);
  raycaster.setFromCamera(mouseNDC, camera);
  const hits = raycaster.intersectObjects(interactables, false);
  const maxDist = viewPerson === 'third' ? 19.5 : 16;

  if (hits.length > 0 && hits[0].distance < maxDist) {
    hoveredObj = hits[0].object.userData;
    document.getElementById('interact-text').textContent = hoveredObj.label;
    document.getElementById('interact-prompt').style.opacity = showMobileHUD ? '0' : '1';
    document.getElementById('crosshair').classList.add('interact');
    const mobBtn = document.getElementById('mob-btn-interact');
    const mobLbl = document.getElementById('mob-interact-label');
    if (mobBtn && mobLbl) {
      mobLbl.textContent = hoveredObj.label.replace(/\s*\[.*?\]/g, '');
      mobBtn.classList.remove('hidden');
    }
  } else {
    hoveredObj = null;
    document.getElementById('interact-prompt').style.opacity = '0';
    document.getElementById('crosshair').classList.remove('interact');
    document.getElementById('mob-btn-interact')?.classList.add('hidden');
  }
}

function triggerInteract(d) {
  if (!d) return;
  if (d.interactType === 'easel') easels.enterEditMode(d.easelId);
  else if (d.interactType === 'compass') enterCompassMode();
  else if (d.interactType === 'door') {
    chalet.setDoorOpen(!chalet.state.isDoorOpen);
    mp.syncWorld({ isDoorOpen: chalet.state.isDoorOpen });
    showToast(chalet.state.isDoorOpen ? '🚪 Porte ouverte' : '🚪 Porte fermée');
  } else if (d.interactType === 'fire') {
    chalet.setFireOn(!chalet.state.isFireOn);
    mp.syncWorld({ isFireOn: chalet.state.isFireOn });
    showToast(chalet.state.isFireOn ? '🔥 Feu de camp allumé' : 'Feu de camp éteint');
  } else if (d.interactType === 'hearth') {
    chalet.setHearthOn(!chalet.state.isHearthOn);
    mp.syncWorld({ isHearthOn: chalet.state.isHearthOn });
    showToast(chalet.state.isHearthOn ? '🔥 Cheminée ravivée' : 'Cheminée éteinte');
  } else if (d.interactType === 'lights') {
    chalet.setLightsOn(!chalet.state.areLightsOn);
    mp.syncWorld({ areLightsOn: chalet.state.areLightsOn });
    showToast(chalet.state.areLightsOn ? '💡 Guirlande allumée' : 'Guirlande éteinte');
  } else if (d.interactType === 'coffee') {
    showToast('☕ Pause café chaud face aux sommets');
  } else if (d.interactType === 'sit') {
    currentMode = 'sit';
    seatPos.copy(d.seatPos);
    seatFootY = d.seatPos.y - 1.15;
    playerPos.copy(d.seatPos);
    playerYaw = d.seatYaw;
    playerPitch = -0.02;
    refreshActionButtonsUI();
    mp.pushPresence(true);
    showToast(`🪑 ${d.seatMsg}`);
  } else if (d.interactType === 'telescope') {
    enterTelescope();
  }
}

// Empêche le menu contextuel sur le canvas (permet le clic droit pour déplacer le tableau zoomé !)
renderer.domElement.addEventListener('contextmenu', (e) => {
  if (currentMode === 'edit') e.preventDefault();
});

renderer.domElement.addEventListener('pointerdown', (e) => {
  if (currentMode === 'inventory') return;
  if (currentMode === 'telescope') {
    exitTelescope();
    return;
  }
  if (currentMode === 'compass') {
    isDraggingLook = true;
    lastMouseX = e.clientX;
    return;
  }
  if (currentMode === 'edit') {
    easels.handlePointerDown(e);
    return;
  }

  // Sur écran tactile : glisser sur le canvas tourne la caméra (sans bloquer le joystick gauche)
  if (e.pointerType === 'touch') {
    if (currentMode === 'cinematic') switchToWalkMode();
    // Tap direct sur un objet interactif (ou on laisse aussi le bouton 🖐️ Interagir)
    if (lookTouchPointerId === null) {
      lookTouchPointerId = e.pointerId;
      lookTouchLastX = e.clientX;
      lookTouchLastY = e.clientY;
    }
    return;
  }

  if (e.button !== 0) return;
  if (hoveredObj) {
    triggerInteract(hoveredObj);
    return;
  }
  if (currentMode === 'cinematic') switchToWalkMode();
  if (!isPointerLocked) {
    try {
      renderer.domElement.requestPointerLock?.();
    } catch {}
  }
  isDraggingLook = true;
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
});

renderer.domElement.addEventListener('dblclick', (e) => {
  if (currentMode === 'edit') easels.handleDblClick(e);
});

window.addEventListener(
  'wheel',
  (e) => {
    if (currentMode === 'edit') {
      easels.handleWheel(e);
      return;
    }
    if (currentMode === 'compass' || (hoveredObj && hoveredObj.interactType === 'compass')) {
      const nextH = (sky.getTargetHour() + Math.sign(e.deltaY) * 0.45 + 24) % 24;
      sky.setTargetHour(nextH);
      document.getElementById('slider-time').value = nextH.toFixed(2);
      mp.syncHourThrottled(nextH);
    }
  },
  { passive: true }
);

window.addEventListener('pointermove', (e) => {
  if (currentMode === 'inventory') return;

  if (currentMode === 'compass' && isDraggingLook && lastMouseX !== null) {
    const dx = e.clientX - lastMouseX;
    lastMouseX = e.clientX;
    const nextH = (sky.getTargetHour() + dx * 0.025 + 24) % 24;
    sky.setTargetHour(nextH);
    document.getElementById('slider-time').value = nextH.toFixed(2);
    mp.syncHourThrottled(nextH);
    return;
  }

  if (currentMode === 'edit') {
    easels.handlePointerMove(e);
    return;
  }

  // Rotation tactile de la caméra sur téléphone (multi-touch indépendant du joystick)
  if (e.pointerType === 'touch' && e.pointerId === lookTouchPointerId) {
    const dx = (e.clientX - lookTouchLastX) * mouseSens;
    const dy = (e.clientY - lookTouchLastY) * mouseSens;
    lookTouchLastX = e.clientX;
    lookTouchLastY = e.clientY;
    playerYaw -= dx * 0.0052;
    playerPitch = Math.max(-1.15, Math.min(1.15, playerPitch - dy * 0.0046));
    return;
  }

  if (isPointerLocked) {
    const dx = e.movementX * mouseSens;
    const dy = e.movementY * mouseSens;
    if (Math.abs(dx) < 160 && Math.abs(dy) < 160) {
      if (currentMode === 'telescope') {
        teleYaw = Math.max(-1.1, Math.min(1.1, teleYaw - dx * 0.0012));
        telePitch = Math.max(-0.2, Math.min(0.85, telePitch - dy * 0.0012));
      } else {
        playerYaw -= dx * 0.0022;
        playerPitch = Math.max(-1.18, Math.min(1.18, playerPitch - dy * 0.0022));
      }
    }
  } else if (
    e.pointerType !== 'touch' &&
    ((e.target === renderer.domElement &&
      (currentMode === 'walk' || currentMode === 'sit' || currentMode === 'telescope')) ||
      isDraggingLook)
  ) {
    if (lastMouseX !== null) {
      const dx = (e.clientX - lastMouseX) * mouseSens;
      const dy = (e.clientY - lastMouseY) * mouseSens;
      if (Math.abs(dx) < 90 && Math.abs(dy) < 90) {
        if (currentMode === 'telescope') {
          teleYaw = Math.max(-1.1, Math.min(1.1, teleYaw - dx * 0.0018));
          telePitch = Math.max(-0.2, Math.min(0.85, telePitch - dy * 0.0018));
        } else {
          playerYaw -= dx * 0.0032;
          playerPitch = Math.max(-1.18, Math.min(1.18, playerPitch - dy * 0.0032));
        }
      }
    }
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
  }

  if (e.pointerType !== 'touch' && (currentMode === 'walk' || currentMode === 'sit' || currentMode === 'cinematic')) {
    const ndcX = isPointerLocked || currentMode === 'walk' ? 0 : (e.clientX / window.innerWidth) * 2 - 1;
    const ndcY = isPointerLocked || currentMode === 'walk' ? 0 : -(e.clientY / window.innerHeight) * 2 + 1;
    updateHoveredInteractable(ndcX, ndcY);
  }
});

const handleGlobalPointerUp = (e) => {
  if (e.pointerId === lookTouchPointerId) lookTouchPointerId = null;
  if (currentMode === 'edit') easels.handlePointerUp(e);
  isDraggingLook = false;
};
window.addEventListener('pointerup', handleGlobalPointerUp);
window.addEventListener('pointercancel', handleGlobalPointerUp);

document.addEventListener('pointerlockchange', () => {
  isPointerLocked = document.pointerLockElement === renderer.domElement;
});

// --- JOYSTICK VIRTUEL TACTILE GAUCHE ---
const joyZone = document.getElementById('joy-zone');
const joyBase = document.getElementById('joy-base');
const joyKnob = document.getElementById('joy-knob');

function updateJoystickFromPoint(clientX, clientY) {
  const rect = joyBase.getBoundingClientRect();
  const cx = rect.left + rect.width * 0.5;
  const cy = rect.top + rect.height * 0.5;
  const maxR = rect.width * 0.42;
  let dx = clientX - cx;
  let dy = clientY - cy;
  const dist = Math.hypot(dx, dy);
  if (dist > maxR) {
    dx = (dx / dist) * maxR;
    dy = (dy / dist) * maxR;
  }
  joyState.x = dx / maxR;
  joyState.y = -dy / maxR; // Haut = avancer (+1)
  joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
}

joyZone.addEventListener('pointerdown', (e) => {
  e.stopPropagation();
  joyZone.setPointerCapture?.(e.pointerId);
  joyState.active = true;
  joyState.pointerId = e.pointerId;
  if (currentMode === 'cinematic' || currentMode === 'sit') switchToWalkMode();
  updateJoystickFromPoint(e.clientX, e.clientY);
});

joyZone.addEventListener('pointermove', (e) => {
  if (!joyState.active || e.pointerId !== joyState.pointerId) return;
  e.stopPropagation();
  updateJoystickFromPoint(e.clientX, e.clientY);
});

const resetJoystick = (e) => {
  if (!joyState.active || (e && e.pointerId !== joyState.pointerId)) return;
  joyState.active = false;
  joyState.pointerId = null;
  joyState.x = 0;
  joyState.y = 0;
  joyKnob.style.transform = 'translate(0px, 0px)';
};
joyZone.addEventListener('pointerup', resetJoystick);
joyZone.addEventListener('pointercancel', resetJoystick);

// Boutons tactiles Mobile & HUD
document.getElementById('mob-btn-interact').addEventListener('click', () => {
  if (hoveredObj) triggerInteract(hoveredObj);
});
document.getElementById('mob-btn-sit').addEventListener('click', toggleSitAnywhere);
document.getElementById('mob-btn-view').addEventListener('click', toggleViewPerson);
document.getElementById('mob-btn-easel').addEventListener('click', () => easels.createNewEaselInFront(false));

document.getElementById('btn-toggle-viewperson').addEventListener('click', toggleViewPerson);
document.getElementById('btn-sit-anywhere').addEventListener('click', toggleSitAnywhere);

const chkForceMobile = document.getElementById('chk-force-mobile');
chkForceMobile.checked = showMobileHUD;
chkForceMobile.addEventListener('change', (e) => {
  showMobileHUD = e.target.checked;
  refreshActionButtonsUI();
});

// Boutons HUD & Onglets Inventaire
document.getElementById('btn-open-inventory').addEventListener('click', () => {
  currentMode === 'inventory' ? closeInventory() : openInventory();
});
document.getElementById('hud-players-pill').addEventListener('click', () => openInventory('settings'));
document.getElementById('btn-open-audio').addEventListener('click', () => {
  audio.init();
  openInventory('audio');
});
document.getElementById('btn-close-inventory').addEventListener('click', closeInventory);
document.getElementById('btn-exit-compass').addEventListener('click', exitCompassMode);
document.getElementById('btn-quick-easel').addEventListener('click', () => easels.createNewEaselInFront(false));
document.querySelectorAll('.inv-tab').forEach((b) => {
  b.addEventListener('click', () => switchInventoryTab(b.dataset.tab));
});

// Vues, Qualité, Temps, Vent & Sensibilité
document.querySelectorAll('.view-btn').forEach((b) => {
  b.addEventListener('click', () => {
    b.dataset.view === 'balade' ? switchToWalkMode() : startCinematic(b.dataset.view);
  });
});

document.querySelectorAll('.quality-btn').forEach((b) => {
  b.addEventListener('click', () => {
    const q = QUALITY[b.dataset.quality];
    document.querySelectorAll('.quality-btn').forEach((x) => x.classList.remove('active'));
    b.classList.add('active');
    document.getElementById('grass-count-label').textContent = q.label;
    const pr = Math.min(window.devicePixelRatio, q.pr);
    renderer.setPixelRatio(pr);
    usePostProcessing = b.dataset.quality !== 'eco' && Boolean(composer);
    if (composer) {
      composer.setPixelRatio(pr);
      composer.setSize(window.innerWidth, window.innerHeight);
    }
    world.buildGrass(q.count);
  });
});

document.getElementById('slider-time').addEventListener('input', (e) => {
  const h = parseFloat(e.target.value);
  sky.setTargetHour(h);
  mp.syncHourThrottled(h);
});

document.querySelectorAll('.hour-btn').forEach((b) => {
  b.addEventListener('click', () => {
    const h = parseFloat(b.dataset.hour);
    sky.setTargetHour(h);
    document.getElementById('slider-time').value = h;
    document.querySelectorAll('.hour-btn').forEach((x) => x.classList.remove('active'));
    b.classList.add('active');
    mp.syncWorld({ hour: h });
  });
});

document.getElementById('slider-wind').addEventListener('input', (e) => {
  const v = parseFloat(e.target.value) / 100;
  world.setWind(v);
  document.getElementById('wind-label').textContent =
    v < 0.32 ? 'Calme' : v < 0.68 ? 'Brise douce' : 'Grand vent alpin';
  audio.applyAllTrackGains(0.2);
  mp.syncWorld({ wind: Number(v.toFixed(2)) });
});

document.getElementById('chk-constellations').addEventListener('change', (e) => {
  sky.setShowConstellations(e.target.checked);
});

document.getElementById('slider-sens').addEventListener('input', (e) => {
  mouseSens = parseInt(e.target.value, 10) / 100;
  document.getElementById('val-sens').textContent = `${mouseSens.toFixed(1)}x`;
});

// Clavier
const keys = {};
window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') {
    if (e.code === 'Escape') {
      document.getElementById('postit-modal').classList.add('hidden');
      document.activeElement.blur();
    }
    return;
  }

  if (e.code === 'KeyE') {
    currentMode === 'inventory' ? closeInventory() : openInventory();
  } else if (e.code === 'KeyV' && currentMode !== 'edit' && currentMode !== 'inventory') {
    toggleViewPerson();
  } else if (e.code === 'KeyC' && currentMode !== 'edit' && currentMode !== 'inventory') {
    toggleSitAnywhere();
  } else if (e.code === 'Escape') {
    if (currentMode === 'inventory') closeInventory();
    else if (currentMode === 'telescope') exitTelescope();
    else if (currentMode === 'compass') exitCompassMode();
    else if (currentMode === 'edit') easels.exitEditMode();
  } else if (e.code === 'KeyT' && currentMode !== 'edit') {
    easels.createNewEaselInFront(false);
  } else if (e.code === 'KeyF' && hoveredObj && currentMode !== 'inventory') {
    triggerInteract(hoveredObj);
  } else if (e.code === 'Space' && currentMode === 'sit') {
    switchToWalkMode('Vous vous êtes levé');
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  if (composer) {
    composer.setSize(window.innerWidth, window.innerHeight);
  }
});

// =========================================================================
// 5. BOUCLE D'ANIMATION PRINCIPALE (60 FPS)
// =========================================================================
const clock = new THREE.Clock();
const tmpProj = new THREE.Vector3();
const compassCamTarget = new THREE.Vector3(4.1, CHALET_FLOOR_Y + 1.55, -2.5);
const thirdPersonTarget = new THREE.Vector3();
const thirdPersonLook = new THREE.Vector3();
let fpsFrames = 0;
let fpsLast = performance.now();
let mobileRaycastTimer = 0;
const fpsEl = document.getElementById('fps-counter');

function positionThirdPersonCamera(anchorX, anchorFootY, anchorZ, dt) {
  const dist = 3.35;
  const shoulderX = Math.cos(playerYaw) * 0.38;
  const shoulderZ = -Math.sin(playerYaw) * 0.38;
  const headH = currentMode === 'sit' ? 1.05 : 1.56;

  thirdPersonLook.set(anchorX + shoulderX * 0.4, anchorFootY + headH, anchorZ + shoulderZ * 0.4);

  const cosP = Math.cos(playerPitch);
  const camX = anchorX + shoulderX + Math.sin(playerYaw) * cosP * dist;
  const camZ = anchorZ + shoulderZ + Math.cos(playerYaw) * cosP * dist;
  const rawCamY = anchorFootY + headH - Math.sin(playerPitch) * dist + 0.22;
  const minCamY = getWalkableHeight(camX, camZ) + 0.42;

  thirdPersonTarget.set(camX, Math.max(minCamY, rawCamY), camZ);
  camera.position.lerp(thirdPersonTarget, Math.min(1, dt * 14));
  camera.rotation.set(playerPitch, playerYaw, 0, 'YXZ');
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;
  const wind = world.getWind();

  // 1. Ciel, Soleil, Nuit & Constellations
  const { nightFactor, goldenFactor, sunAngle } = sky.update(dt, elapsed);

  // Calibrage dynamique du Bloom cinéma & de l'exposition selon l'heure
  if (bloomPass) {
    const targetStrength = lerp(lerp(0.24, 0.36, goldenFactor), 0.46, nightFactor);
    const targetThreshold = lerp(lerp(0.90, 0.80, goldenFactor), 0.68, nightFactor);
    const targetRadius = lerp(lerp(0.55, 0.68, goldenFactor), 0.72, nightFactor);
    bloomPass.strength = lerp(bloomPass.strength, targetStrength, Math.min(1, dt * 4));
    bloomPass.threshold = lerp(bloomPass.threshold, targetThreshold, Math.min(1, dt * 4));
    bloomPass.radius = lerp(bloomPass.radius, targetRadius, Math.min(1, dt * 4));
  }
  renderer.toneMappingExposure = lerp(lerp(1.05, 1.12, goldenFactor), 1.08, nightFactor);

  // 2. Monde, Lac, Herbe, Particules & Pluie 3D
  world.update(dt, elapsed, playerPos, audio.getRainVolume(), nightFactor);

  // 3. Chalet, Boussole, Feux & Fumées
  chalet.update(dt, elapsed, wind, nightFactor, sunAngle);

  // 4. Chevalets 3D & Multijoueur Firebase
  easels.update(dt);
  mp.update(dt);

  // 5. Synchro douce Audio jour/nuit
  audio.update(dt);

  // 6. Contrôleur Caméra, Déplacement ZQSD + Joystick Mobile & Avatar Local
  const kbFwd = (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) - (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0);
  const kbRgt = (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) - (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0);
  const fwd = Math.max(-1, Math.min(1, kbFwd + (joyState.active ? joyState.y : 0)));
  const rgt = Math.max(-1, Math.min(1, kbRgt + (joyState.active ? joyState.x : 0)));

  if ((Math.abs(fwd) > 0.12 || Math.abs(rgt) > 0.12) && (currentMode === 'cinematic' || currentMode === 'sit')) {
    switchToWalkMode();
  }

  // Pan au clavier en mode édition zoomé
  if (currentMode === 'edit') {
    if (kbRgt !== 0 || kbFwd !== 0) easels.panByKeys(kbRgt * dt * 1.6, kbFwd * dt * 1.6);
    const { editCamPos, editLookAt } = easels.getEditCameraTargets();
    camera.position.lerp(editCamPos, Math.min(1, dt * 7));
    camera.lookAt(editLookAt);
    localAvatar.group.visible = false;
  } else if (currentMode === 'compass') {
    camera.position.lerp(compassCamTarget, Math.min(1, dt * 6));
    camera.lookAt(4.1, CHALET_FLOOR_Y + 1.18, -4.2);
    localAvatar.group.visible = false;
  } else if (currentMode === 'telescope') {
    localAvatar.group.visible = false;
    camera.fov = lerp(camera.fov, 18, Math.min(1, dt * 7));
    camera.updateProjectionMatrix();
    camera.position.set(chalet.telePos.x, chalet.telePos.y + 1.44, chalet.telePos.z);
    camera.rotation.set(telePitch, teleYaw, 0, 'YXZ');

    skyLabelEls.forEach((item) => {
      if (item.isNightOnly && nightFactor < 0.35) {
        item.el.style.display = 'none';
        return;
      }
      tmpProj.copy(item.pos).project(camera);
      const vis = tmpProj.z < 1 && Math.abs(tmpProj.x) < 0.78 && Math.abs(tmpProj.y) < 0.78;
      item.el.style.display = vis ? 'block' : 'none';
      if (vis) {
        item.el.style.left = `${(tmpProj.x * 0.5 + 0.5) * window.innerWidth}px`;
        item.el.style.top = `${(-tmpProj.y * 0.5 + 0.5) * window.innerHeight}px`;
      }
    });
  } else if (currentMode === 'cinematic') {
    localAvatar.group.visible = false;
    if (cinematicType === 'belvedere') {
      const a = elapsed * 0.08;
      camera.position.set(
        -15 + Math.sin(a) * 6.5,
        16.8 + Math.sin(a * 0.7) * 1.1,
        -18.5 + Math.cos(a) * 4.5
      );
      camera.lookAt(1.5, 14.0, -3.0);
    } else if (cinematicType === 'terrasse') {
      camera.position.set(-1.5 + Math.sin(elapsed * 0.14) * 1.4, CHALET_FLOOR_Y + 1.85, -4.4);
      camera.lookAt(0, 12.5, -42);
    } else if (cinematicType === 'feu') {
      camera.position.set(chalet.firePos.x + 3.2, chalet.firePos.y + 1.7, chalet.firePos.z + 3.4);
      camera.lookAt(chalet.firePos.x - 1.5, chalet.firePos.y + 0.8, chalet.firePos.z - 6);
    } else if (cinematicType === 'interieur') {
      camera.position.set(-2.4, CHALET_FLOOR_Y + 1.7, 0.8);
      camera.lookAt(0.2, CHALET_FLOOR_Y + 1.3, 5.5);
    } else if (cinematicType === 'crete') {
      camera.position.set(-18, 17.5, -26);
      camera.lookAt(0, 11, -90);
    }
  } else if (currentMode === 'sit') {
    isMovingLocal = false;
    localAvatar.group.position.set(seatPos.x, seatFootY, seatPos.z);
    localAvatar.group.rotation.y = playerYaw;
    localAvatar.group.visible = viewPerson === 'third';
    animateAlpineAvatar(localAvatar, dt, false, 'sit', playerPitch);

    if (viewPerson === 'third') {
      positionThirdPersonCamera(seatPos.x, seatFootY, seatPos.z, dt);
    } else {
      camera.position.lerp(seatPos, Math.min(1, dt * 7));
      camera.rotation.set(playerPitch, playerYaw, 0, 'YXZ');
    }
  } else if (currentMode === 'walk') {
    const joyMag = joyState.active ? Math.hypot(joyState.x, joyState.y) : 0;
    const isSprinting = keys['ShiftLeft'] || keys['ShiftRight'] || joyMag > 0.88;
    const spd = isSprinting ? 8.6 : 4.4;
    const dx = -Math.sin(playerYaw) * fwd + Math.cos(playerYaw) * rgt;
    const dz = -Math.cos(playerYaw) * fwd - Math.sin(playerYaw) * rgt;
    const len = Math.hypot(dx, dz);
    isMovingLocal = len > 0.06;

    if (isMovingLocal) {
      const stepFactor = Math.min(1, len);
      const res = resolveCollisions(
        playerPos.x + (dx / len) * spd * stepFactor * dt,
        playerPos.z + (dz / len) * spd * stepFactor * dt,
        playerPos,
        chalet.state.isDoorOpen
      );
      playerPos.x = res.x;
      playerPos.z = res.z;
    }

    const targetFoot = getWalkableHeight(playerPos.x, playerPos.z);
    playerFootY = lerp(playerFootY, targetFoot, Math.min(1, dt * 12));
    playerPos.y = playerFootY + 1.68;

    localAvatar.group.position.set(playerPos.x, playerFootY, playerPos.z);
    localAvatar.group.rotation.y = playerYaw;
    localAvatar.group.visible = viewPerson === 'third';
    animateAlpineAvatar(localAvatar, dt, isMovingLocal, 'walk', playerPitch);

    if (viewPerson === 'third') {
      positionThirdPersonCamera(playerPos.x, playerFootY, playerPos.z, dt);
    } else {
      camera.position.copy(playerPos);
      camera.rotation.set(playerPitch, playerYaw, 0, 'YXZ');
    }
  }

  // Détection automatique d'objet interactif au centre de l'écran (crucial sur téléphone & 3ème personne)
  mobileRaycastTimer += dt;
  if (mobileRaycastTimer >= 0.12) {
    mobileRaycastTimer = 0;
    if (showMobileHUD || isPointerLocked || currentMode === 'walk') {
      updateHoveredInteractable(0, 0);
    }
  }

  // Rendu Post-Processing Bloom Cinéma (ou direct en mode Éco)
  if (usePostProcessing && composer) {
    composer.render();
  } else {
    renderer.render(scene, camera);
  }

  fpsFrames++;
  const now = performance.now();
  if (now - fpsLast >= 600) {
    fpsEl.textContent = `${Math.round((fpsFrames * 1000) / (now - fpsLast))} FPS`;
    fpsFrames = 0;
    fpsLast = now;
  }
}

// Démarrage propre
mp.connect();
refreshActionButtonsUI();
animate();
const loaderEl = document.getElementById('loader');
if (loaderEl) {
  loaderEl.style.opacity = '0';
  setTimeout(() => loaderEl.remove(), 700);
}

// Three.js Cel-Shaded 3D Skeletal Warrior Renderer for Evolution War
// Combines real sculpted KayKit 3D models + full skeletal animations + crisp toon OutlineEffect!
import {
  AnimationMixer, Box3, BoxGeometry, CanvasTexture, Color, CylinderGeometry, DataTexture,
  DirectionalLight, Group, HemisphereLight, IcosahedronGeometry, LoopOnce, Mesh, MeshToonMaterial,
  NearestFilter, OrthographicCamera, RedFormat, Scene, SphereGeometry, SRGBColorSpace, Vector3, WebGLRenderer,
} from 'three';
import { OutlineEffect } from 'three/addons/effects/OutlineEffect.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneRig } from 'three/addons/utils/SkeletonUtils.js';

import barbarian from '../assets/models/Barbarian.glb';
import knight from '../assets/models/Knight.glb';
import ranger from '../assets/models/Ranger.glb';
import rogue from '../assets/models/Rogue.glb';
import hooded from '../assets/models/Rogue_Hooded.glb';
import medium from '../assets/models/Rig_Medium.glb';
import axe from '../assets/models/axe_1handed.glb';
import greatAxe from '../assets/models/axe_2handed.glb';
import bow from '../assets/models/bow.glb';
import arrow from '../assets/models/arrow_bow.glb';
import crossbow from '../assets/models/crossbow_2handed.glb';
import dagger from '../assets/models/dagger.glb';
import woodShield from '../assets/models/shield_round_barbarian.glb';
import roundShield from '../assets/models/shield_round.glb';
import squareShield from '../assets/models/shield_square.glb';
import sword from '../assets/models/sword_1handed.glb';

const { FIELD } = globalThis.EVO_DATA;

// Map every player & enemy unit to a sculpted 3D model, weapon, shield & vibrant faction theme!
const ACTORS = {
  // Player (Teal & Gold across Stone -> Bronze -> Gunpowder)
  'player:clubman':   { body: 'barbarian', theme: 'tealStone',  weapon: 'club',     shield: 'woodShield', bare: true },
  'player:slinger':   { body: 'rogue',     theme: 'tealStone',  weapon: 'sling',    hideCape: true },
  'player:brute':     { body: 'barbarian', theme: 'tealStone',  weapon: 'maul' },
  'player:shieldman': { body: 'knight',    theme: 'tealBronze', weapon: 'sword',    shield: 'roundShield', hideVisor: true },
  'player:archer':    { body: 'ranger',    theme: 'tealBronze', weapon: 'bow' },
  'player:axeman':    { body: 'knight',    theme: 'tealBronze', weapon: 'greatAxe', bare: true },
  'player:pikeman':   { body: 'knight',    theme: 'tealSteel',  weapon: 'spear',    shield: 'squareShield' },
  'player:musketeer': { body: 'hooded',    theme: 'tealSteel',  weapon: 'matchlock' },
  'player:grenadier': { body: 'rogue',     theme: 'tealSteel',  weapon: 'bomb' },

  // Enemy (Vibrant Crimson & Charcoal across Stone -> Bronze -> Gunpowder)
  'enemy:clubman':    { body: 'barbarian', theme: 'crimsonStone',  weapon: 'axe',      shield: 'woodShield' },
  'enemy:slinger':    { body: 'rogue',     theme: 'crimsonStone',  weapon: 'sling',    hideCape: true },
  'enemy:brute':      { body: 'barbarian', theme: 'crimsonStone',  weapon: 'maul' },
  'enemy:shieldman':  { body: 'knight',    theme: 'crimsonBronze', weapon: 'sword',    shield: 'squareShield', hideVisor: true },
  'enemy:archer':     { body: 'ranger',    theme: 'crimsonBronze', weapon: 'bow' },
  'enemy:axeman':     { body: 'knight',    theme: 'crimsonBronze', weapon: 'greatAxe', bare: true },
  'enemy:pikeman':    { body: 'knight',    theme: 'crimsonSteel',  weapon: 'spear',    shield: 'squareShield' },
  'enemy:musketeer':  { body: 'hooded',    theme: 'crimsonSteel',  weapon: 'matchlock' },
  'enemy:grenadier':  { body: 'rogue',     theme: 'crimsonSteel',  weapon: 'bomb' },
};

// Authentic 3D combat clip mappings + exact contact phase marker!
const STRIKES = {
  club:      ['Melee_1H_Attack_Chop', 0.47],
  axe:       ['Melee_1H_Attack_Chop', 0.47],
  sword:     ['Melee_1H_Attack_Slice_Horizontal', 0.43],
  spear:     ['Melee_1H_Attack_Stab', 0.54],
  maul:      ['Melee_2H_Attack_Chop', 0.51],
  greatAxe:  ['Melee_2H_Attack_Chop', 0.51],
  sling:     ['Throw', 0.52],
  bomb:      ['Throw', 0.52],
  matchlock: ['Ranged_2H_Shoot', 0.40],
};

// High-contrast vibrant faction color palettes that pop cleanly off the warm sunlit ochre road!
const PALETTES = {
  tealStone:     [36, 174, 152],
  tealBronze:    [30, 182, 162],
  tealSteel:     [34, 154, 184],
  crimsonStone:  [208, 46, 58],
  crimsonBronze: [198, 38, 54],
  crimsonSteel:  [184, 34, 58],
};

const LAUNCHERS = new Set(['matchlock', 'crossbow']);
const CAM_ANGLE = 0.34;
const HEAD_SCALE = 0.84; // Heroic stylized proportion (chunkier & readier at 2.5D scale!)
const DEPTH_SCALE = Math.sin(CAM_ANGLE);

const camera = new OrthographicCamera(-FIELD.width / 2, FIELD.width / 2, FIELD.height / 2, -FIELD.height / 2, 1, 4500);
const scene = new Scene();
const formation = new Group();
const instances = new Map();
const portraits = new Map();
const templates = new Map();
const textures = new Map();
const point = new Vector3();
const loader = new GLTFLoader();

let renderer = null;
let outline = null;
let assets = null;
let clips = null;
let currentBattle = null;
let lastRenderTime = 0;

camera.position.set(0, 2100 * Math.sin(CAM_ANGLE), 2100 * Math.cos(CAM_ANGLE));
camera.lookAt(0, 0, 0);

// Warm twilight-sunlit 3-point toon lighting matching stage_bg.jpg!
scene.add(formation, new HemisphereLight(0xfff1d6, 0x3b4d6b, 1.55));
const sun = new DirectionalLight(0xffe0a8, 2.05);
sun.position.set(-340, 560, 440);
scene.add(sun);
const rim = new DirectionalLight(0x7cc8e8, 0.72);
rim.position.set(360, 280, -320);
scene.add(rim);

// Crisp 4-band storybook toon ramp for rich cel-shading!
const gradient = new DataTexture(new Uint8Array([58, 128, 198, 255]), 4, 1, RedFormat);
gradient.minFilter = NearestFilter;
gradient.magFilter = NearestFilter;
gradient.needsUpdate = true;

const ENTRIES = {
  barbarian, knight, ranger, rogue, hooded, medium, axe, greatAxe,
  bow, arrow, crossbow, dagger, woodShield, roundShield, squareShield, sword,
};

const readyCallbacks = [];
let isReady = false;

const ready = (async () => {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, preserveDrawingBuffer: true });
  if (!context) return false;
  renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(FIELD.width, FIELD.height, false);
  renderer.setClearColor(0x000000, 0);
  // Crisp storybook dark-plum ink outline matching our hand-painted castles!
  outline = new OutlineEffect(renderer, { defaultThickness: 0.0044, defaultColor: [0.11, 0.08, 0.13] });
  const loaded = await Promise.all(Object.entries(ENTRIES).map(async ([name, bytes]) => [name, await loader.parseAsync(bytes.buffer, '')]));
  assets = Object.fromEntries(loaded);
  clips = new Map(assets.medium.animations.map(clip => [clip.name, clip]));
  isReady = true;
  readyCallbacks.splice(0).forEach(fn => fn());
  return true;
})().catch(err => {
  console.warn('3D models failed to initialize:', err);
  renderer?.dispose();
  renderer = null;
  return false;
});

function onReady(fn) {
  if (isReady) fn();
  else readyCallbacks.push(fn);
}

function recolor(map, theme, isKnight) {
  const id = `${map.uuid}/${theme}/${isKnight}`;
  if (textures.has(id)) return textures.get(id);
  const canvas = document.createElement('canvas');
  canvas.width = map.image.width;
  canvas.height = map.image.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(map.image, 0, 0);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const tint = PALETTES[theme];
  const isBronze = theme.includes('Bronze');
  const isCrimson = theme.startsWith('crimson');

  for (let i = 0; i < pixels.data.length; i += 4) {
    const r = pixels.data[i];
    const g = pixels.data[i + 1];
    const b = pixels.data[i + 2];
    const textile = (r > 85 && r < 200 && r > g * 1.32 && g > b * 1.12) ||
      (r > 135 && g < r * 0.7 && b < r * 0.7) || (b > r * 1.24 && g > r * 1.14 && g > 85);
    if (textile) {
      const value = 0.52 + (r + g + b) / 360;
      for (let ch = 0; ch < 3; ch++) pixels.data[i + ch] = Math.min(255, tint[ch] * value);
    } else if (isKnight && b >= g && g >= r && r > 58) {
      if (isBronze && !isCrimson) {
        // Gleaming golden-bronze armor!
        pixels.data[i] = Math.min(255, r * 1.22 + 28);
        pixels.data[i + 1] = Math.min(255, g * 0.98 + 12);
        pixels.data[i + 2] = Math.min(255, b * 0.52);
      } else if (isCrimson) {
        // Dark gunmetal-charcoal enemy armor!
        pixels.data[i] = r * 0.65 + 10;
        pixels.data[i + 1] = g * 0.60 + 8;
        pixels.data[i + 2] = b * 0.68 + 12;
      }
    }
  }
  ctx.putImageData(pixels, 0, 0);
  const tex = new CanvasTexture(canvas);
  tex.flipY = map.flipY;
  tex.colorSpace = SRGBColorSpace;
  textures.set(id, tex);
  return tex;
}

function toonMat(color) {
  return new MeshToonMaterial({ color, gradientMap: gradient });
}

function addPart(group, geo, mat, x, y, z) {
  const m = new Mesh(geo, mat);
  m.position.set(x, y, z);
  group.add(m);
  return m;
}

function buildCustomWeapon(name, theme) {
  const group = new Group();
  const wood = toonMat(0x7c4a2d);
  const wrap = toonMat(0xc49552);
  const stone = toonMat(theme.includes('Bronze') ? 0xd9a84e : 0x8996a6);

  if (name === 'club') {
    addPart(group, new CylinderGeometry(0.11, 0.045, 1.05, 7), wood, 0, 0.36, 0);
    addPart(group, new CylinderGeometry(0.06, 0.06, 0.18, 6), wrap, 0, -0.02, 0);
    addPart(group, new IcosahedronGeometry(0.14, 0), wood, 0, 0.82, 0);
  } else if (name === 'spear' || name === 'maul') {
    const isSpear = name === 'spear';
    addPart(group, new CylinderGeometry(0.036, 0.05, isSpear ? 2.05 : 1.28, 6), wood, 0, 0.25, 0);
    addPart(group, new CylinderGeometry(0.06, 0.06, 0.22, 6), wrap, 0, isSpear ? 1.12 : 0.76, 0);
    const head = addPart(group, new IcosahedronGeometry(1, 0), isSpear ? toonMat(0xdce6f2) : stone, 0, isSpear ? 1.38 : 0.92, 0);
    head.scale.set(isSpear ? 0.11 : 0.35, isSpear ? 0.36 : 0.26, isSpear ? 0.05 : 0.22);
  } else if (name === 'sling') {
    addPart(group, new CylinderGeometry(0.028, 0.028, 0.34, 6), wrap, 0.06, 0.14, 0.02).rotation.z = -0.4;
    addPart(group, new IcosahedronGeometry(0.14, 0), stone, 0.12, 0.32, 0.02);
  } else if (name === 'bomb') {
    // Sculpted 3D Black-Powder Bomb with glowing orange spark fuse!
    addPart(group, new SphereGeometry(0.24, 10, 8), toonMat(0x282636), 0, 0.22, 0);
    addPart(group, new CylinderGeometry(0.06, 0.07, 0.09, 6), toonMat(0xd9a84e), 0, 0.45, 0);
    const spark = addPart(group, new IcosahedronGeometry(0.11, 0), toonMat(0xffbe0b), 0.05, 0.56, 0);
    spark.material.emissive = new Color(0xff7b00);
    spark.material.emissiveIntensity = 0.85;
  } else {
    // 3D Flintlock Matchlock Rifle!
    addPart(group, new BoxGeometry(0.12, 0.15, 1.55), wood, 0, -0.04, 0.46);
    addPart(group, new BoxGeometry(0.16, 0.22, 0.50), wood, 0, -0.08, -0.29).rotation.x = -0.2;
    addPart(group, new CylinderGeometry(0.048, 0.048, 1.44, 8), toonMat(0x464e61), 0, 0.07, 0.64).rotation.x = Math.PI / 2;
    addPart(group, new BoxGeometry(0.14, 0.14, 0.11), wrap, 0, 0.02, 0.98);
  }
  return group;
}

function getWeaponMesh(name, theme) {
  return assets[name]?.scene.clone(true) || buildCustomWeapon(name, theme);
}

function makeTemplate(key) {
  const spec = ACTORS[key];
  const model = cloneRig(assets[spec.body].scene);
  if (spec.bare) {
    for (const pieceName of ['Knight_Helmet', 'Knight_HelmetVisor', 'Barbarian_BearHat']) {
      const piece = model.getObjectByName(pieceName);
      if (piece) piece.visible = false;
    }
  }
  if (spec.hideVisor) {
    const v = model.getObjectByName('Knight_HelmetVisor');
    if (v) v.visible = false;
  }
  if (spec.hideCape) {
    const c = model.getObjectByName('Rogue_Cape');
    if (c) c.visible = false;
  }
  model.getObjectByName('head').scale.setScalar(HEAD_SCALE);
  const bounds = new Box3().setFromObject(model, true);

  const main = getWeaponMesh(spec.weapon, spec.theme);
  main.name = 'HeldWeapon';
  const left = model.getObjectByName('handslotl');
  const right = model.getObjectByName('handslotr');

  if (spec.weapon === 'bow') {
    left.add(main);
    main.rotation.y = Math.PI;
    main.scale.setScalar(0.76);
  } else {
    right.add(main);
    main.rotation.y = LAUNCHERS.has(spec.weapon) ? Math.PI / 2 : Math.PI;
    main.position.x = LAUNCHERS.has(spec.weapon) ? -0.105 : 0;
  }
  if (spec.shield) {
    const shield = getWeaponMesh(spec.shield, spec.theme);
    shield.position.set(0, 0.017, 0.156);
    left.add(shield);
  }
  if (spec.weapon === 'bow') {
    const bolt = getWeaponMesh('arrow', spec.theme);
    bolt.name = 'HeldArrow';
    model.add(bolt);
  }

  const materials = new Map();
  model.traverse(obj => {
    if (!obj.isMesh) return;
    obj.frustumCulled = false;
    const orig = obj.material;
    if (!materials.has(orig)) {
      const mat = new MeshToonMaterial({
        color: orig.color,
        gradientMap: gradient,
        map: orig.map ? recolor(orig.map, spec.theme, spec.body === 'knight') : null,
        side: orig.side,
      });
      materials.set(orig, mat);
    }
    obj.material = materials.get(orig);
  });
  return { model, floor: bounds.min.y, height: bounds.max.y - bounds.min.y };
}

function makeActor(key) {
  if (!templates.has(key)) templates.set(key, makeTemplate(key));
  const tpl = templates.get(key);
  const model = cloneRig(tpl.model);
  const root = new Group();
  model.position.y = -tpl.floor;
  root.add(model);

  const materials = new Map();
  model.traverse(obj => {
    if (!obj.isMesh) return;
    if (!materials.has(obj.material)) materials.set(obj.material, obj.material.clone());
    obj.material = materials.get(obj.material);
  });

  const grip = model.getObjectByName('HeldWeapon');
  const load = model.getObjectByName('HeldArrow');
  const hand = model.getObjectByName('handslotr');
  const string = [];
  if (ACTORS[key].weapon === 'bow') {
    const mat = toonMat(0xffe8a3);
    const geo = new CylinderGeometry(0.014, 0.014, 1, 5);
    string.push(new Mesh(geo, mat), new Mesh(geo, mat));
    root.add(...string);
  }
  return {
    root, model, grip, load, hand,
    head: model.getObjectByName('head'),
    string, height: tpl.height,
    materials: [...materials.values()],
    mixer: new AnimationMixer(model),
    last: null, action: null,
  };
}

function setClip(actor, name, timed, phase) {
  if (!clips.has(name)) name = 'Idle_A';
  if (name !== actor.last) {
    const next = actor.mixer.clipAction(clips.get(name));
    next.reset();
    next.clampWhenFinished = timed != null;
    next.paused = timed != null;
    if (timed != null) next.setLoop(LoopOnce, 1);
    if (actor.action) actor.action.fadeOut(0.08);
    next.time = phase || 0;
    next.play();
    if (actor.action) next.fadeIn(0.08);
    actor.action = next;
    actor.last = name;
  }
  if (timed != null) {
    actor.action.time = clips.get(name).duration * Math.min(0.999, Math.max(0, timed));
  }
}

function chooseClip(u, spec) {
  if (u.dead) {
    const progress = 1 - Math.max(0, u.deadTimer / 0.65);
    return ['Death_A', progress];
  }
  // Active Windup or Strike follow-through!
  if (u.windup > 0) {
    const w = 1 - u.windup / Math.max(0.05, u.windupMax);
    if (spec.weapon === 'bow') return ['Ranged_Bow_Draw', w];
    const [clipName, contact] = STRIKES[spec.weapon] || ['Melee_1H_Attack_Chop', 0.48];
    return [clipName, w * contact];
  }
  if (u.attackAnim > 0) {
    const s = 1 - u.attackAnim / Math.max(0.05, u.attackAnimMax);
    if (spec.weapon === 'bow') return ['Ranged_Bow_Release', s];
    const [clipName, contact] = STRIKES[spec.weapon] || ['Melee_1H_Attack_Chop', 0.48];
    return [clipName, contact + s * (1 - contact)];
  }
  if (u.hitFlash > 0) return ['Hit_A', 1 - u.hitFlash / 0.14];
  if (u.isMoving) {
    if (spec.weapon === 'bow') return ['Running_HoldingBow', null, 0.95];
    if (LAUNCHERS.has(spec.weapon)) return ['Running_HoldingRifle', null, 0.92];
    return u.def.speed >= 85 ? ['Running_A', null, 1.05] : ['Walking_A', null, 1.25];
  }
  if (spec.weapon === 'bow') return ['Ranged_Bow_Idle'];
  if (LAUNCHERS.has(spec.weapon)) return ['Ranged_2H_Aiming'];
  return ['Idle_A'];
}

const up = new Vector3(0, 1, 0);
const forward = new Vector3(0, 0, 1);
const bowTip = new Vector3();
const nock = new Vector3();
const muzzle = new Vector3();
const axis = new Vector3();

function updateBowAndWeapon(actor, u, spec) {
  if (u.dead) {
    if (actor.load) actor.load.visible = false;
    for (const cord of actor.string) cord.visible = false;
    return;
  }
  actor.root.updateMatrixWorld(true);
  if (spec.weapon === 'sling' || spec.weapon === 'bomb') {
    if (actor.grip) actor.grip.visible = u.attackAnim <= 0;
  }
  if (spec.weapon !== 'bow') return;

  const pulling = u.windup > 0;
  const tension = pulling ? 1 - u.windup / Math.max(0.05, u.windupMax) : 0;
  actor.grip.localToWorld(muzzle.set(0.04, 0, 0));
  actor.grip.localToWorld(nock.set(-0.256, 0, 0));
  if (pulling) {
    actor.hand.getWorldPosition(point);
    nock.lerp(point, tension);
  }
  for (let i = 0; i < actor.string.length; i++) {
    const cord = actor.string[i];
    cord.visible = true;
    actor.grip.localToWorld(bowTip.set(-0.256, 0, i ? 0.949 : -0.949));
    actor.root.worldToLocal(bowTip);
    actor.root.worldToLocal(point.copy(nock));
    axis.subVectors(bowTip, point);
    cord.position.copy(bowTip).add(point).multiplyScalar(0.5);
    cord.scale.y = axis.length();
    cord.quaternion.setFromUnitVectors(up, axis.normalize());
  }
  if (actor.load) {
    actor.load.visible = pulling;
    if (pulling) {
      actor.model.worldToLocal(point.copy(nock));
      actor.model.worldToLocal(bowTip.copy(muzzle));
      axis.subVectors(bowTip, point);
      actor.load.scale.z = Math.max(0.35, axis.length() / 1.24 + 0.14);
      axis.normalize();
      actor.load.position.copy(point).addScaledVector(axis, 0.62 * actor.load.scale.z);
      actor.load.quaternion.setFromUnitVectors(forward, axis);
    }
  }
}

function removeActor(actor) {
  actor.root.removeFromParent();
  actor.mixer.stopAllAction().uncacheRoot(actor.model);
  for (const mat of actor.materials) mat.dispose();
  if (actor.string.length) {
    actor.string[0].geometry.dispose();
    actor.string[0].material.dispose();
  }
}

const WHITE = new Color(0xffffff);
const BOSS_GLOW = new Color(0x552200);
const BLACK = new Color(0x000000);

function drawUnits(ctx, state) {
  if (!isReady || !renderer || renderer.getContext().isContextLost()) return false;
  if (currentBattle !== state) {
    for (const actor of instances.values()) removeActor(actor);
    instances.clear();
    currentBattle = state;
    lastRenderTime = performance.now() * 0.001;
  }

  const now = performance.now() * 0.001;
  const delta = Math.max(0, Math.min(0.1, now - lastRenderTime));
  lastRenderTime = now;

  const active = new Set();
  for (const u of state.units) {
    const key = `${u.side}:${u.id}`;
    const spec = ACTORS[key];
    if (!spec) continue;
    active.add(u.uid);

    if (!instances.has(u.uid)) {
      const actor = makeActor(key);
      instances.set(u.uid, actor);
      formation.add(actor.root);
    }
    const actor = instances.get(u.uid);

    // Map 2.5D battlefield coordinates (x, y, z) directly into Three.js orthographic 3D space!
    const worldX = u.x - FIELD.width / 2;
    const worldY = u.z / Math.cos(CAM_ANGLE); // Exact pixel match for 3D airborne knockback & hops!
    const worldZ = (u.y - FIELD.height / 2) / DEPTH_SCALE;
    actor.root.position.set(worldX, worldY, worldZ);
    actor.root.rotation.y = u.dir * 1.18;
    actor.root.rotation.z = u.dead ? u.tumbleAngle * 0.25 : 0;

    // Crisp heroic scale matching our hand-painted castles!
    const displayHeight = 84 * u.def.scale;
    const shrink = u.dead && u.deadTimer < 0.16 ? Math.max(0.05, u.deadTimer / 0.16) : 1;
    actor.root.scale.setScalar((displayHeight * 1.18 * shrink) / actor.height);

    const [clipName, timed, speed = 1] = chooseClip(u, spec);
    setClip(actor, clipName, timed, (u.uid * 0.137) % 0.7);
    if (actor.action) actor.action.timeScale = speed;
    actor.mixer.update(delta);
    actor.head.scale.setScalar(HEAD_SCALE);

    // Crisp emissive arcade hit-flash + subtle Boss Warlord aura glow!
    const flashOn = u.hitFlash > 0;
    for (const mat of actor.materials) {
      if (flashOn) {
        mat.emissive.copy(WHITE);
        mat.emissiveIntensity = 0.75;
      } else if (u.isBoss && !u.dead) {
        mat.emissive.copy(BOSS_GLOW);
        mat.emissiveIntensity = 0.45;
      } else {
        mat.emissive.copy(BLACK);
        mat.emissiveIntensity = 0;
      }
    }
    updateBowAndWeapon(actor, u, spec);
  }

  for (const [uid, actor] of instances) {
    if (active.has(uid)) continue;
    removeActor(actor);
    instances.delete(uid);
  }

  renderer.render(scene, camera);
  outline.renderOutline(scene, camera);
  ctx.drawImage(renderer.domElement, 0, 0);
  return true;
}

function drawPortrait(canvas, unitId, side = 'player') {
  const key = `${side}:${unitId}`;
  if (!isReady || !renderer || !ACTORS[key] || renderer.getContext().isContextLost()) return false;
  if (!portraits.has(key)) {
    const actor = makeActor(key);
    const dummy = { id: unitId, side, dead: false, windup: 0, attackAnim: 0, hitFlash: 0, isMoving: false, def: { speed: 80 }, uid: 0 };
    actor.root.rotation.y = 0.45;
    actor.root.position.y = -0.36;
    const [clipName] = chooseClip(dummy, ACTORS[key]);
    setClip(actor, clipName, null, 0.2);
    actor.mixer.update(0);
    actor.head.scale.setScalar(HEAD_SCALE);
    scene.add(actor.root);
    updateBowAndWeapon(actor, dummy, ACTORS[key]);

    formation.visible = false;
    const closeup = new OrthographicCamera(-1.12, 1.12, 1.08, -1.08, 0.1, 20);
    closeup.position.set(0, 1.62, 5);
    closeup.lookAt(0, 0.72, 0);
    renderer.render(scene, closeup);
    outline.renderOutline(scene, closeup);

    const img = document.createElement('canvas');
    img.width = 136;
    img.height = 130;
    img.getContext('2d').drawImage(renderer.domElement, 0, 0, FIELD.width, FIELD.height, 0, 0, 136, 130);
    portraits.set(key, img);
    formation.visible = true;
    removeActor(actor);
  }
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const size = Math.min(canvas.width, canvas.height);
  ctx.drawImage(portraits.get(key), (canvas.width - size) / 2, canvas.height - size + 2, size, size);
  return true;
}

globalThis.EVO_MODELS3D = { ready, onReady, drawUnits, drawPortrait, isReady: () => isReady };

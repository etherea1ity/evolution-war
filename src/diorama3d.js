// Upgraded Stylized 3D Diorama Renderer (Wide Road + Sculpted Terrain + Detailed 3D Fortresses + Real Sculpted KayKit 3D Skeletal Warriors!)
import * as THREE from 'three';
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

const { FIELD, ERAS } = globalThis.EVO_DATA;

// Wide 2.5D Diorama coordinate mapping:
// Road spans nearly half the vertical viewport height so battles feel grand, spacious & readable!
const SCALE = 1 / 21;
const ROAD_CENTER_X = FIELD.width / 2;
const ROAD_CENTER_Y = (FIELD.roadTop + FIELD.roadBottom) / 2;

const toWorldX = (ex) => (ex - ROAD_CENTER_X) * SCALE;
const toWorldZ = (ey) => (ey - ROAD_CENTER_Y) * SCALE * 2.15; // Nearly 2x wider road depth!
const toWorldY = (ez) => ez * SCALE * 0.95;

// Rich, sunlit matte-craft palettes for castles, props & environments
const PAL = {
  player: {
    cloth: 0x1ea896, clothDark: 0x11665e, gold: 0xf4c552, steel: 0xcbd8e6,
    stone: 0xe6dac4, stoneMid: 0xcabaa0, stoneDark: 0x9c8b72,
    wood: 0x8f5b36, woodDark: 0x5c381f, banner: 0x1fb8a4,
  },
  enemy: {
    cloth: 0xd63646, clothDark: 0x871c2a, gold: 0xe8943c, steel: 0x62697a,
    stone: 0x676b7d, stoneMid: 0x505466, stoneDark: 0x393c4a,
    wood: 0x63402e, woodDark: 0x3e261b, banner: 0xd93848,
  },
};

// Vibrant high-contrast Chapter Moods (warm golden firelight illuminates even Night mode!)
const CHAPTER_MOODS = [
  { // Ch.1: Crisp Sunlit Valley Dawn
    skyTop: 0x4b93cc, skyMid: 0x9ad1ed, skyBot: 0xf7e6c4, fog: 0xd6e6ec, fogDensity: 0.0068,
    sunColor: 0xffe4b3, sunInt: 2.55, sunPos: [-24, 34, 24],
    hemiSky: 0xdcf0ff, hemiGround: 0x5f7d58, hemiInt: 1.15,
    water: 0x2f94ab, grass: 0x63ad64, grassDark: 0x458750, road: 0xe6cba0,
    brazierInt: 4.5,
  },
  { // Ch.2: Golden-Hour Amber Sunset Siege
    skyTop: 0x362b54, skyMid: 0xb55962, skyBot: 0xffc078, fog: 0xe39e74, fogDensity: 0.0078,
    sunColor: 0xffb668, sunInt: 2.75, sunPos: [-32, 20, 18],
    hemiSky: 0xffd2a6, hemiGround: 0x524059, hemiInt: 1.05,
    water: 0x2b6982, grass: 0x73944c, grassDark: 0x4d6b34, road: 0xe3bc84,
    brazierInt: 8.5,
  },
  { // Ch.3: Dramatic Sapphire Moonlit Night with Warm Glowing Braziers!
    skyTop: 0x0e1936, skyMid: 0x1d3561, skyBot: 0x3d5c8c, fog: 0x23385e, fogDensity: 0.0085,
    sunColor: 0x9ecaff, sunInt: 1.85, sunPos: [20, 34, 24],
    hemiSky: 0x759fd9, hemiGround: 0x26324d, hemiInt: 1.05,
    water: 0x1b4c73, grass: 0x3a6e63, grassDark: 0x254d4a, road: 0xc2b9a5,
    brazierInt: 16.0, // Warm golden torch pools pop dramatically against the sapphire night!
  },
];

// Material cache
const matCache = new Map();
function mat(hex, roughness = 0.84, metalness = 0.06, emissive = 0x000000, emissiveIntensity = 0) {
  const key = `${hex}_${roughness}_${metalness}_${emissive}_${emissiveIntensity}`;
  if (!matCache.has(key)) {
    matCache.set(key, new THREE.MeshStandardMaterial({
      color: hex, roughness, metalness, emissive, emissiveIntensity, flatShading: true,
    }));
  }
  return matCache.get(key);
}

function makeMesh(geo, material, shadow = true) {
  const m = new THREE.Mesh(geo, material);
  m.castShadow = shadow;
  m.receiveShadow = shadow;
  return m;
}

const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  sphere: new THREE.IcosahedronGeometry(0.5, 1),
  octa: new THREE.OctahedronGeometry(0.5, 0),
  ring: new THREE.RingGeometry(0.76, 1.0, 28),
};

// Simple deterministic organic noise for sculpted terrain & mountain ridges (no primitive cones!)
function hash2(x, z) {
  return Math.sin(x * 12.9898 + z * 78.233) * 43758.5453 % 1;
}
function smoothNoise(x, z) {
  return Math.sin(x * 0.14) * Math.cos(z * 0.17) * 0.55
    + Math.sin(x * 0.31 + z * 0.23) * 0.3
    + Math.cos(x * 0.07 - z * 0.11) * 0.45;
}

// =========================================================================
// 1. ORGANIC SCULPTED 3D TERRAIN, WIDE COBBLED ROAD, BRAZIERS & MOUNTAIN RIDGE
// =========================================================================
function buildOrganicTerrain(scene) {
  const env = new THREE.Group();
  const dynamic = { trees: [], water: null, brazierLights: [], flames: [], clouds: [] };

  // Shimmering Stylized 3D River below cliff walls
  const waterGeo = new THREE.PlaneGeometry(240, 140, 30, 18);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x2f94ab, roughness: 0.22, metalness: 0.18, flatShading: true });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.set(0, -3.4, 0);
  water.receiveShadow = true;
  env.add(water);
  dynamic.water = water;
  dynamic.waterBaseY = new Float32Array(waterGeo.attributes.position.count);
  for (let i = 0; i < dynamic.waterBaseY.length; i++) dynamic.waterBaseY[i] = waterGeo.attributes.position.getY(i);

  const grassMat = new THREE.MeshStandardMaterial({ color: 0x63ad64, roughness: 0.88, flatShading: true });
  const grassDarkMat = new THREE.MeshStandardMaterial({ color: 0x458750, roughness: 0.9, flatShading: true });
  const roadMat = new THREE.MeshStandardMaterial({ color: 0xe6cba0, roughness: 0.86, flatShading: true });
  const cliffMat = mat(0x747e8c, 0.92);
  dynamic.grassMat = grassMat;
  dynamic.grassDarkMat = grassDarkMat;
  dynamic.roadMat = roadMat;

  // Sculpted Island Valley Ground Plane (wide 84 x 28 causeway with organic rolling grass embankments!)
  const terrainGeo = new THREE.PlaneGeometry(86, 28, 44, 16);
  terrainGeo.rotateX(-Math.PI / 2);
  const pos = terrainGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    let y = 0;
    const absZ = Math.abs(z);
    if (absZ > 7.8) {
      // Raised organic grassy hillside on back edge, gentle cliff drop on front edge!
      if (z < -7.8) {
        const rise = Math.min(1, (absZ - 7.8) / 5.5);
        y = rise * (2.6 + Math.abs(smoothNoise(x * 0.9, z)) * 1.9);
      } else {
        const drop = Math.min(1, (absZ - 7.8) / 4.2);
        y = -drop * 3.8 + smoothNoise(x, z) * 0.25;
      }
    } else if (absZ > 6.8) {
      // Soft grassy shoulder beside wide road
      y = 0.25 + smoothNoise(x * 1.4, z) * 0.18;
    } else {
      y = -0.05; // Flat road bed underneath the stone pavement
    }
    pos.setY(i, y);
  }
  terrainGeo.computeVertexNormals();
  const terrainMesh = makeMesh(terrainGeo, grassMat, true);
  terrainMesh.castShadow = false;
  env.add(terrainMesh);

  // Sculpted Craggy Cliff Wall skirts along front edge dipping into water
  for (let x = -38; x <= 38; x += 5.2) {
    const crag = makeMesh(new THREE.DodecahedronGeometry(2.6, 0), cliffMat, true);
    crag.position.set(x + Math.sin(x) * 0.9, -2.5, 11.4 + Math.cos(x * 0.7) * 0.8);
    crag.scale.set(1.5, 1.15, 0.9);
    crag.rotation.set(0.2, x * 0.5, 0.15);
    env.add(crag);
  }

  // WIDE, ORGANIC STONE-BORDERED BATTLEFIELD ROAD (13.6 units wide — nearly 2x wider!)
  const roadGeo = new THREE.PlaneGeometry(66, 13.6, 36, 8);
  roadGeo.rotateX(-Math.PI / 2);
  const rPos = roadGeo.attributes.position;
  for (let i = 0; i < rPos.count; i++) {
    const x = rPos.getX(i);
    const z = rPos.getZ(i);
    // Subtle organic curving road edges & gentle crown!
    const edgeWiggle = Math.sin(x * 0.18) * 0.55 + Math.cos(x * 0.37) * 0.25;
    if (Math.abs(z) > 6.0) rPos.setZ(i, z + edgeWiggle);
    rPos.setY(i, 0.08 + (1 - Math.abs(z) / 7.2) * 0.14);
  }
  roadGeo.computeVertexNormals();
  const roadMesh = makeMesh(roadGeo, roadMat, true);
  roadMesh.castShadow = false;
  env.add(roadMesh);

  // Organic Cobblestone clusters, wheel ruts & low stone dwarf-walls along the road shoulders!
  const cobbleLight = mat(0xf3e2c3, 0.88);
  const cobbleDark = mat(0xc7ad85, 0.9);
  const wallMat = mat(0x9a9ea8, 0.88);
  for (let i = 0; i < 64; i++) {
    const cx = ((i * 7.31) % 52) - 26;
    const cz = ((i * 4.17) % 11.2) - 5.6;
    const stone = makeMesh(new THREE.CylinderGeometry(0.45 + (i % 3) * 0.22, 0.52 + (i % 3) * 0.22, 0.12, 6), i % 2 === 0 ? cobbleLight : cobbleDark, false);
    stone.receiveShadow = true;
    stone.position.set(cx, 0.16, cz);
    stone.scale.set(1.4, 1, 0.85);
    stone.rotation.y = i * 0.9;
    env.add(stone);
  }

  // Low weathered stone border walls + Wooden crates + Banner standards along far road shoulder!
  for (let x = -17; x <= 17; x += 6.8) {
    const seg = makeMesh(new THREE.BoxGeometry(3.4, 0.72, 0.65), wallMat, true);
    seg.position.set(x, 0.48, -7.4 + Math.sin(x * 0.18) * 0.45);
    seg.rotation.y = Math.sin(x) * 0.08;
    env.add(seg);
    const cap = makeMesh(new THREE.BoxGeometry(3.6, 0.18, 0.8), mat(0xb5b9c2, 0.85), true);
    cap.position.set(x, 0.9, -7.4 + Math.sin(x * 0.18) * 0.45);
    cap.rotation.y = seg.rotation.y;
    env.add(cap);
  }

  // Warm Glowing Roadside Fire Braziers (gives epic warm light pools on the road, especially at night!)
  const brazierXs = [-16, -5.5, 5.5, 16];
  for (const bx of brazierXs) {
    const bz = -7.3 + Math.sin(bx * 0.18) * 0.4;
    const stand = makeMesh(new THREE.CylinderGeometry(0.28, 0.42, 1.35, 6), mat(0x524c5c, 0.8), true);
    stand.position.set(bx, 0.75, bz); env.add(stand);
    const bowl = makeMesh(new THREE.CylinderGeometry(0.62, 0.34, 0.45, 7), mat(0x3a3642, 0.65, 0.35), true);
    bowl.position.set(bx, 1.55, bz); env.add(bowl);
    const flame = makeMesh(new THREE.OctahedronGeometry(0.42, 0), mat(0xffbe0b, 0.2, 0, 0xff6b00, 1.6), false);
    flame.position.set(bx, 1.98, bz);
    flame.userData = { baseY: 1.98, phase: bx * 0.7 };
    env.add(flame);
    dynamic.flames.push(flame);

    const light = new THREE.PointLight(0xff9b38, 6, 17, 1.6);
    light.position.set(bx, 2.8, bz + 1.2);
    env.add(light);
    dynamic.brazierLights.push(light);
  }

  // Sculpted Organic 3D Mountain Range Backdrop (real continuous vertex-displaced alpine ridge — ZERO primitive cones!)
  const buildRidge = (zPos, heightScale, colorHex, snowColorHex) => {
    const rGeo = new THREE.PlaneGeometry(150, 22, 48, 8);
    rGeo.rotateX(-Math.PI / 2);
    const rp = rGeo.attributes.position;
    const colors = new Float32Array(rp.count * 3);
    const baseC = new THREE.Color(colorHex);
    const snowC = new THREE.Color(snowColorHex);
    const tmpC = new THREE.Color();

    for (let i = 0; i < rp.count; i++) {
      const x = rp.getX(i);
      const z = rp.getZ(i);
      const ridgeEnv = Math.max(0, 1 - Math.abs(z) / 11);
      const h = (Math.abs(Math.sin(x * 0.065 + zPos)) * 0.55 + Math.abs(Math.cos(x * 0.14 - z * 0.1)) * 0.35 + Math.abs(smoothNoise(x * 0.6, z * 0.6)) * 0.4) * heightScale * ridgeEnv;
      rp.setY(i, h - 2.5);
      const snowMix = Math.max(0, Math.min(1, (h - heightScale * 0.58) / (heightScale * 0.22)));
      tmpC.copy(baseC).lerp(snowC, snowMix);
      colors[i * 3] = tmpC.r; colors[i * 3 + 1] = tmpC.g; colors[i * 3 + 2] = tmpC.b;
    }
    rGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    rGeo.computeVertexNormals();
    const rMesh = new THREE.Mesh(rGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: true }));
    rMesh.position.set(0, 0, zPos);
    env.add(rMesh);
  };
  buildRidge(-20, 11, 0x456e62, 0x739c7e);
  buildRidge(-34, 21, 0x516c8a, 0xe8f1f8);

  // Soft sculpted floating 3D low-poly clouds drifting slowly across the sky
  const cloudMat = mat(0xffffff, 0.95);
  for (const [cx, cy, cz, cs] of [[-24, 15, -26, 1.3], [6, 17, -29, 1.5], [28, 14, -24, 1.15]]) {
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    for (const [ox, oy, oz, r] of [[0, 0, 0, 2.2], [-2.1, -0.3, 0.2, 1.6], [2.2, -0.2, -0.1, 1.7], [0.6, 0.7, 0.2, 1.5]]) {
      const puff = makeMesh(new THREE.IcosahedronGeometry(r, 1), cloudMat, false);
      puff.position.set(ox, oy, oz); cg.add(puff);
    }
    cg.scale.setScalar(cs);
    env.add(cg);
    dynamic.clouds.push(cg);
  }

  // Lush Organic Clustered 3D Trees + Grass Bushes framing the valley!
  const makeTree = (x, z, scale, kind) => {
    const g = new THREE.Group();
    const baseY = z < -8 ? 0.65 + (Math.abs(z) - 8) * 0.3 : 0.05;
    g.position.set(x, baseY, z);
    const trunk = makeMesh(new THREE.CylinderGeometry(0.18, 0.3, 1.4, 6), mat(0x6b4226, 0.92));
    trunk.position.y = 0.7; g.add(trunk);

    if (kind === 'autumn') {
      for (const [ox, oy, oz, r, col] of [[-0.5, 2.1, 0.2, 1.15, 0xe08d28], [0.55, 2.3, -0.15, 1.05, 0xf2b441], [0, 3.05, 0.1, 1.1, 0xffd25e]]) {
        const p = makeMesh(new THREE.IcosahedronGeometry(r, 1), mat(col, 0.85));
        p.position.set(ox, oy, oz); g.add(p);
      }
    } else {
      for (const [ty, rad, h, col] of [[1.85, 1.45, 2.1, 0x2e7556], [2.95, 1.12, 1.9, 0x3b8f68], [3.95, 0.75, 1.6, 0x4ea87b]]) {
        const tier = makeMesh(new THREE.ConeGeometry(rad, h, 7), mat(col, 0.86));
        tier.position.y = ty; tier.rotation.y = ty; g.add(tier);
      }
    }
    g.scale.setScalar(scale);
    g.userData = { phase: x * 0.4 + z * 0.3 };
    env.add(g);
    dynamic.trees.push(g);
  };

  const trees = [
    [-33, -9.2, 1.2, 'pine'], [-29, -11.5, 1.0, 'autumn'], [-21, -9.6, 1.05, 'pine'],
    [-13, -10.4, 0.95, 'autumn'], [-8, -11.8, 1.1, 'pine'], [2, -10.8, 0.92, 'pine'],
    [10, -10.2, 1.0, 'autumn'], [19, -9.5, 1.15, 'pine'], [28, -11.2, 1.05, 'autumn'], [33, -9.0, 1.2, 'pine'],
    [-31, 8.2, 0.95, 'autumn'], [-20, 8.6, 0.82, 'pine'], [20, 8.5, 0.85, 'pine'], [31, 8.1, 0.95, 'autumn'],
  ];
  for (const [tx, tz, ts, tk] of trees) makeTree(tx, tz, ts, tk);

  // Clusters of low greenery bushes & rocks
  for (let i = 0; i < 16; i++) {
    const bx = ((i * 9.3) % 58) - 29;
    const bz = i % 2 === 0 ? -8.2 - (i % 3) * 0.5 : 7.8 + (i % 2) * 0.4;
    const bush = makeMesh(new THREE.IcosahedronGeometry(0.65 + (i % 3) * 0.18, 1), i % 3 === 0 ? mat(0x8a94a3, 0.9) : grassDarkMat, true);
    bush.position.set(bx, 0.38, bz);
    bush.scale.set(1.25, 0.72, 1.0);
    env.add(bush);
  }

  scene.add(env);
  return dynamic;
}

// =========================================================================
// 2. ARCHITECTURALLY DETAILED 3D EVOLVING FORTRESSES (ZERO SHOEBOXES!)
// =========================================================================
function build3DTurret(era, side, level) {
  const p = PAL[side];
  const g = new THREE.Group();
  const s = level >= 2 ? 1.16 : 1.0;
  g.scale.setScalar(s);
  if (side === 'enemy') g.rotation.y = Math.PI;

  const moving = new THREE.Group();
  g.add(moving);

  if (era === 0) {
    // Detailed 3D Wood Catapult with spoked wheels, A-frame braces & swinging arm
    const base = makeMesh(new THREE.BoxGeometry(2.8, 0.38, 1.8), mat(p.wood)); base.position.y = 0.45; g.add(base);
    for (const wx of [-0.95, 0.95]) {
      for (const wz of [-1.0, 1.0]) {
        const wheel = makeMesh(new THREE.CylinderGeometry(0.42, 0.42, 0.22, 9), mat(p.woodDark));
        wheel.rotation.x = Math.PI / 2; wheel.position.set(wx, 0.42, wz); g.add(wheel);
      }
    }
    for (const wz of [-0.7, 0.7]) {
      const post = makeMesh(new THREE.BoxGeometry(0.26, 1.65, 0.26), mat(p.wood));
      post.position.set(0.3, 1.3, wz); g.add(post);
      const brace = makeMesh(new THREE.BoxGeometry(0.2, 1.75, 0.2), mat(p.woodDark));
      brace.position.set(-0.4, 1.15, wz); brace.rotation.z = -0.52; g.add(brace);
    }
    const bar = makeMesh(new THREE.BoxGeometry(0.3, 0.28, 1.75), mat(p.woodDark));
    bar.position.set(0.3, 2.05, 0); g.add(bar);

    moving.position.set(0.2, 0.75, 0);
    const arm = makeMesh(new THREE.BoxGeometry(0.24, 2.45, 0.24), mat(p.woodDark));
    arm.position.y = 1.15; moving.add(arm);
    const cup = makeMesh(new THREE.CylinderGeometry(0.48, 0.3, 0.3, 8), mat(p.wood));
    cup.position.y = 2.42; moving.add(cup);
    const boulder = makeMesh(new THREE.DodecahedronGeometry(0.44, 0), mat(0x9ca8b8, 0.88));
    boulder.position.y = 2.7; boulder.name = 'LoadedAmmo'; moving.add(boulder);

  } else if (era === 1) {
    // Detailed 3D Bronze Ballista with golden bow arms & glowing bolt
    const ped = makeMesh(new THREE.CylinderGeometry(0.45, 0.82, 1.25, 8), mat(p.woodDark));
    ped.position.y = 0.62; g.add(ped);
    moving.position.set(0, 1.4, 0);
    const rail = makeMesh(new THREE.BoxGeometry(2.8, 0.34, 0.46), mat(p.gold, 0.38, 0.6));
    moving.add(rail);
    for (const sz of [-1, 1]) {
      const limb = makeMesh(new THREE.BoxGeometry(0.28, 0.26, 1.65), mat(p.gold, 0.35, 0.65));
      limb.position.set(0.65, 0, sz * 0.9); limb.rotation.y = sz * -0.42; moving.add(limb);
    }
    const bolt = makeMesh(new THREE.CylinderGeometry(0.07, 0.07, 2.6, 6), mat(0xffe97f, 0.3, 0.4, 0xffaa00, 0.6));
    bolt.rotation.z = Math.PI / 2; bolt.position.set(0.5, 0.24, 0); bolt.name = 'LoadedAmmo'; moving.add(bolt);

  } else {
    // Detailed 3D Black-Powder Cannon with brass hoops, carriage & sparkling fuse
    const carriage = makeMesh(new THREE.BoxGeometry(2.5, 0.6, 1.45), mat(p.wood));
    carriage.position.y = 0.68; g.add(carriage);
    for (const wz of [-0.84, 0.84]) {
      const wheel = makeMesh(new THREE.CylinderGeometry(0.62, 0.62, 0.22, 10), mat(p.woodDark));
      wheel.rotation.x = Math.PI / 2; wheel.position.set(-0.2, 0.62, wz); g.add(wheel);
      const hub = makeMesh(new THREE.CylinderGeometry(0.22, 0.22, 0.26, 7), mat(p.gold, 0.35, 0.6));
      hub.rotation.x = Math.PI / 2; hub.position.set(-0.2, 0.62, wz); g.add(hub);
    }
    moving.position.set(0.1, 1.3, 0);
    const barrel = makeMesh(new THREE.CylinderGeometry(0.36, 0.52, 2.9, 10), mat(0x2f3545, 0.4, 0.7));
    barrel.rotation.z = Math.PI / 2 - 0.14; moving.add(barrel);
    for (const rx of [-0.55, 0.45, 1.35]) {
      const band = makeMesh(new THREE.CylinderGeometry(0.5 - rx * 0.07, 0.5 - rx * 0.07, 0.2, 10), mat(p.gold, 0.32, 0.7));
      band.rotation.z = Math.PI / 2 - 0.14; band.position.set(rx, rx * 0.14, 0); moving.add(band);
    }
    const spark = makeMesh(new THREE.OctahedronGeometry(0.24, 0), mat(0xffd166, 0.2, 0, 0xff7b00, 1.4), false);
    spark.position.set(-1.52, 0.36, 0); spark.name = 'FuseSpark'; moving.add(spark);
  }
  g.userData = { moving, era };
  return g;
}

function build3DCastle(era, side) {
  const p = PAL[side];
  const dir = side === 'player' ? 1 : -1;
  const g = new THREE.Group();
  let roofY = 5.4;

  // Raised sculpted stone foundation terrace
  const terrace = makeMesh(new THREE.CylinderGeometry(6.2, 6.8, 0.9, 8), mat(p.stoneDark), true);
  terrace.position.y = 0.45; terrace.rotation.y = Math.PI / 8; g.add(terrace);

  if (era === 0) {
    // ERA 0: SCULPTED TRIBAL CLIFF-GATE & PALISADE CITADEL (NOT a grey shoebox!)
    roofY = 5.5;
    // Layered organic standing megalith cliff pillars forming a dramatic cave arch!
    const crags = [
      [-1.5, 2.5, -2.8, 2.4, 4.6, 2.5], [-1.5, 2.5, 2.8, 2.4, 4.6, 2.5],
      [-2.8, 3.0, 0, 2.6, 5.4, 4.8], [0.8, 2.2, -3.2, 2.2, 4.2, 2.2], [0.8, 2.2, 3.2, 2.2, 4.2, 2.2],
    ];
    for (const [cx, cy, cz, sx, sy, sz] of crags) {
      const rock = makeMesh(new THREE.DodecahedronGeometry(1.0, 0), mat(p.stone), true);
      rock.position.set(dir * cx, cy, cz);
      rock.scale.set(sx * 0.72, sy * 0.56, sz * 0.68);
      rock.rotation.set(0.1, cz * 0.3, 0.08);
      g.add(rock);
    }
    // Overhanging carved megalith capstone + timber watch-platform for turret!
    const capstone = makeMesh(new THREE.CylinderGeometry(4.0, 4.5, 1.0, 7), mat(p.stoneDark), true);
    capstone.position.set(-dir * 0.5, 4.9, 0); g.add(capstone);
    const woodDeck = makeMesh(new THREE.BoxGeometry(4.6, 0.35, 4.8), mat(p.wood), true);
    woodDeck.position.set(-dir * 0.4, 5.45, 0); g.add(woodDeck);

    // Pointed timber palisade stakes flanking the gate!
    for (let i = -3; i <= 3; i++) {
      if (Math.abs(i) <= 1) continue;
      const stake = makeMesh(new THREE.CylinderGeometry(0.18, 0.24, 3.6, 6), mat(p.wood), true);
      stake.position.set(dir * 3.1, 2.2, i * 1.15); g.add(stake);
      const tip = makeMesh(new THREE.ConeGeometry(0.2, 0.65, 6), mat(p.woodDark), true);
      tip.position.set(dir * 3.1, 4.3, i * 1.15); g.add(tip);
    }

    // Timber gate frame & dark arched cave entrance
    for (const gz of [-1.75, 1.75]) {
      const pillar = makeMesh(new THREE.CylinderGeometry(0.28, 0.32, 3.6, 7), mat(p.woodDark), true);
      pillar.position.set(dir * 2.9, 2.2, gz); g.add(pillar);
    }
    const lintel = makeMesh(new THREE.CylinderGeometry(0.32, 0.32, 4.8, 7), mat(p.wood), true);
    lintel.rotation.x = Math.PI / 2; lintel.position.set(dir * 2.9, 3.9, 0); g.add(lintel);
    const opening = makeMesh(new THREE.BoxGeometry(1.4, 3.1, 3.0), mat(0x16111f, 0.95), false);
    opening.position.set(dir * 2.1, 2.0, 0); g.add(opening);

    // Warm blazing gate torches + bright PointLight!
    for (const tz of [-2.2, 2.2]) {
      const bowl = makeMesh(new THREE.CylinderGeometry(0.45, 0.24, 0.5, 6), mat(p.woodDark), true);
      bowl.position.set(dir * 3.6, 2.1, tz); g.add(bowl);
      const fl = makeMesh(new THREE.OctahedronGeometry(0.42, 0), mat(0xffbe0b, 0.2, 0, 0xff6b00, 1.6), false);
      fl.position.set(dir * 3.6, 2.65, tz); g.add(fl);
    }
    const tLight = new THREE.PointLight(0xff9f38, 12, 22);
    tLight.position.set(dir * 4.5, 3.4, 0); g.add(tLight);

  } else if (era === 1) {
    // ERA 1: GRAND STEPPED BRONZE SUN ZIGGURAT FORTRESS!
    roofY = 6.9;
    const tier1 = makeMesh(new THREE.BoxGeometry(8.2, 2.8, 9.2), mat(p.stone), true);
    tier1.position.y = 2.2; g.add(tier1);
    const frieze1 = makeMesh(new THREE.BoxGeometry(8.5, 0.45, 9.5), mat(p.gold, 0.35, 0.65), true);
    frieze1.position.y = 3.7; g.add(frieze1);
    const tier2 = makeMesh(new THREE.BoxGeometry(6.4, 2.0, 7.2), mat(p.stoneMid), true);
    tier2.position.y = 4.9; g.add(tier2);
    const tier3 = makeMesh(new THREE.BoxGeometry(4.8, 1.0, 5.4), mat(p.stone), true);
    tier3.position.y = 6.3; g.add(tier3);
    const goldRim = makeMesh(new THREE.BoxGeometry(5.1, 0.32, 5.7), mat(p.gold, 0.35, 0.65), true);
    goldRim.position.y = 6.85; g.add(goldRim);

    // Sculpted Corner Pillars & Golden Sun Obelisks!
    for (const [ox, oz] of [[-3.9, -4.4], [3.9, -4.4], [-3.9, 4.4], [3.9, 4.4]]) {
      const col = makeMesh(new THREE.CylinderGeometry(0.45, 0.55, 3.4, 8), mat(p.stoneDark), true);
      col.position.set(ox, 2.5, oz); g.add(col);
      const ob = makeMesh(new THREE.ConeGeometry(0.58, 1.6, 4), mat(p.gold, 0.35, 0.65), true);
      ob.position.set(ox, 4.9, oz); g.add(ob);
    }
    // Engraved Bronze Double Gate + Torch Braziers
    const door = makeMesh(new THREE.BoxGeometry(0.6, 3.0, 3.0), mat(p.woodDark), true);
    door.position.set(dir * 4.0, 2.2, 0); g.add(door);
    const arch = makeMesh(new THREE.BoxGeometry(0.85, 0.5, 3.6), mat(p.gold, 0.35, 0.65), true);
    arch.position.set(dir * 4.05, 3.85, 0); g.add(arch);
    const bLight = new THREE.PointLight(0xffb648, 12, 22);
    bLight.position.set(dir * 5.0, 3.6, 0); g.add(bLight);

  } else {
    // ERA 2: CRENELLATED 4-TOWER GUNPOWDER CITADEL!
    roofY = 6.1;
    const keep = makeMesh(new THREE.BoxGeometry(7.2, 5.2, 8.2), mat(p.stone), true);
    keep.position.y = 3.4; g.add(keep);

    // Crenellations (merlons) along top curtain wall
    for (let mz = -3.2; mz <= 3.2; mz += 1.6) {
      const merlon = makeMesh(new THREE.BoxGeometry(0.7, 0.85, 0.9), mat(p.stoneMid), true);
      merlon.position.set(dir * 3.4, 6.4, mz); g.add(merlon);
    }
    // 4 Tall Octagonal Corner Watchtowers with Pointed Colored Roofs & Gold Finials!
    for (const [tx, tz] of [[-3.4, -3.9], [3.4, -3.9], [-3.4, 3.9], [3.4, 3.9]]) {
      const twr = makeMesh(new THREE.CylinderGeometry(1.45, 1.65, 7.6, 8), mat(p.stoneMid), true);
      twr.position.set(tx, 4.5, tz); g.add(twr);
      const ring = makeMesh(new THREE.CylinderGeometry(1.65, 1.55, 0.5, 8), mat(p.stoneDark), true);
      ring.position.set(tx, 8.2, tz); g.add(ring);
      const roof = makeMesh(new THREE.ConeGeometry(1.85, 2.7, 8), mat(p.cloth), true);
      roof.position.set(tx, 9.8, tz); g.add(roof);
      const finial = makeMesh(new THREE.OctahedronGeometry(0.32, 0), mat(p.gold, 0.3, 0.7), false);
      finial.position.set(tx, 11.25, tz); g.add(finial);
    }
    // Iron-barred Portcullis Gatehouse
    const gate = makeMesh(new THREE.BoxGeometry(0.6, 3.4, 3.2), mat(0x161924), false);
    gate.position.set(dir * 3.55, 2.4, 0); g.add(gate);
    for (let gz = -1.1; gz <= 1.1; gz += 0.55) {
      const bar = makeMesh(new THREE.CylinderGeometry(0.07, 0.07, 3.3, 5), mat(p.steel, 0.35, 0.7), true);
      bar.position.set(dir * 3.85, 2.4, gz); g.add(bar);
    }
    const gLight = new THREE.PointLight(0xffaa44, 11, 22);
    gLight.position.set(dir * 4.8, 3.6, 0); g.add(gLight);
  }

  // Tall Fluttering Faction Banner Pole + Front Hanging Tapestries!
  const pole = makeMesh(new THREE.CylinderGeometry(0.11, 0.13, 4.6, 6), mat(p.woodDark), true);
  pole.position.set(-dir * 2.6, roofY + 2.0, -3.1); g.add(pole);
  const flag = makeMesh(new THREE.BoxGeometry(2.8, 1.35, 0.12), mat(p.banner), true);
  flag.position.set(-dir * 1.25, roofY + 3.6, -3.1); g.add(flag);

  for (const bz of [-2.8, 2.8]) {
    const tap = makeMesh(new THREE.BoxGeometry(0.18, 2.8, 1.05), mat(p.banner), true);
    tap.position.set(dir * 3.85, 2.9, bz); g.add(tap);
  }

  g.userData = { roofY, flag };
  return g;
}

// =========================================================================
// 3. REAL SCULPTED KAYKIT 3D WARRIORS + FULL 3D SKELETAL ANIMATIONS + CAST SHADOWS!
// =========================================================================
const ACTORS = {
  'player:clubman':   { body: 'barbarian', theme: 'tealStone',  weapon: 'club',     shield: 'woodShield', bare: true },
  'player:slinger':   { body: 'rogue',     theme: 'tealStone',  weapon: 'sling',    hideCape: true },
  'player:brute':     { body: 'barbarian', theme: 'tealStone',  weapon: 'maul' },
  'player:shieldman': { body: 'knight',    theme: 'tealBronze', weapon: 'sword',    shield: 'roundShield', hideVisor: true },
  'player:archer':    { body: 'ranger',    theme: 'tealBronze', weapon: 'bow' },
  'player:axeman':    { body: 'knight',    theme: 'tealBronze', weapon: 'greatAxe', bare: true },
  'player:pikeman':   { body: 'knight',    theme: 'tealSteel',  weapon: 'spear',    shield: 'squareShield' },
  'player:musketeer': { body: 'hooded',    theme: 'tealSteel',  weapon: 'matchlock' },
  'player:grenadier': { body: 'rogue',     theme: 'tealSteel',  weapon: 'bomb' },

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

const STRIKES = {
  club: ['Melee_1H_Attack_Chop', 0.47], axe: ['Melee_1H_Attack_Chop', 0.47],
  sword: ['Melee_1H_Attack_Slice_Horizontal', 0.43], spear: ['Melee_1H_Attack_Stab', 0.54],
  maul: ['Melee_2H_Attack_Chop', 0.51], greatAxe: ['Melee_2H_Attack_Chop', 0.51],
  sling: ['Throw', 0.52], bomb: ['Throw', 0.52], matchlock: ['Ranged_2H_Shoot', 0.40],
};

const UNIT_TINTS = {
  tealStone: [32, 182, 158], tealBronze: [28, 192, 170], tealSteel: [32, 162, 196],
  crimsonStone: [218, 48, 62], crimsonBronze: [208, 40, 58], crimsonSteel: [194, 34, 60],
};

const LAUNCHERS = new Set(['matchlock', 'crossbow']);
const GLB_ENTRIES = {
  barbarian, knight, ranger, rogue, hooded, medium, axe, greatAxe,
  bow, arrow, crossbow, dagger, woodShield, roundShield, squareShield, sword,
};

const gltfLoader = new GLTFLoader();
const templates = new Map();
const texCache = new Map();
const unitActors = new Map();
const portraitCache = new Map();
const readyCallbacks = [];
let glbAssets = null;
let animClips = null;
let modelsReady = false;

(async () => {
  const loaded = await Promise.all(Object.entries(GLB_ENTRIES).map(async ([k, bytes]) => [k, await gltfLoader.parseAsync(bytes.buffer, '')]));
  glbAssets = Object.fromEntries(loaded);
  animClips = new Map(glbAssets.medium.animations.map(c => [c.name, c]));
  modelsReady = true;
  readyCallbacks.splice(0).forEach(fn => fn());
})().catch(e => console.error('GLB parse failed:', e));

function recolorTexture(map, theme, isKnight) {
  const id = `${map.uuid}/${theme}/${isKnight}`;
  if (texCache.has(id)) return texCache.get(id);
  const c = document.createElement('canvas');
  c.width = map.image.width; c.height = map.image.height;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(map.image, 0, 0);
  const px = g.getImageData(0, 0, c.width, c.height);
  const tint = UNIT_TINTS[theme];
  const isBronze = theme.includes('Bronze');
  const isCrimson = theme.startsWith('crimson');
  for (let i = 0; i < px.data.length; i += 4) {
    const r = px.data[i], gr = px.data[i + 1], b = px.data[i + 2];
    const textile = (r > 85 && r < 200 && r > gr * 1.32 && gr > b * 1.12) ||
      (r > 135 && gr < r * 0.7 && b < r * 0.7) || (b > r * 1.24 && gr > r * 1.14 && gr > 85);
    if (textile) {
      const v = 0.56 + (r + gr + b) / 345;
      px.data[i] = Math.min(255, tint[0] * v);
      px.data[i + 1] = Math.min(255, tint[1] * v);
      px.data[i + 2] = Math.min(255, tint[2] * v);
    } else if (isKnight && b >= gr && gr >= r && r > 58) {
      if (isBronze && !isCrimson) {
        px.data[i] = Math.min(255, r * 1.25 + 32);
        px.data[i + 1] = Math.min(255, gr * 1.0 + 16);
        px.data[i + 2] = Math.min(255, b * 0.5);
      } else if (isCrimson) {
        px.data[i] = r * 0.65 + 14; px.data[i + 1] = gr * 0.6 + 10; px.data[i + 2] = b * 0.7 + 14;
      }
    }
  }
  g.putImageData(px, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.flipY = map.flipY; tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(id, tex);
  return tex;
}

function customProp(name, theme) {
  const g = new THREE.Group();
  const wood = mat(0x824e2e, 0.85), wrap = mat(0xcfa05a, 0.8), metal = mat(theme.includes('Bronze') ? 0xe0ae4f : 0x9aa8b8, 0.45, 0.5);
  if (name === 'club') {
    const s = makeMesh(new THREE.CylinderGeometry(0.12, 0.05, 1.1, 7), wood); s.position.y = 0.4; g.add(s);
    const k = makeMesh(new THREE.IcosahedronGeometry(0.16, 0), wood); k.position.y = 0.88; g.add(k);
  } else if (name === 'spear' || name === 'maul') {
    const isSpear = name === 'spear';
    const shaft = makeMesh(new THREE.CylinderGeometry(0.038, 0.052, isSpear ? 2.1 : 1.3, 6), wood); shaft.position.y = 0.25; g.add(shaft);
    const head = makeMesh(new THREE.IcosahedronGeometry(1, 0), isSpear ? mat(0xdce6f2, 0.35, 0.65) : metal);
    head.position.y = isSpear ? 1.42 : 0.94; head.scale.set(isSpear ? 0.12 : 0.36, isSpear ? 0.38 : 0.28, isSpear ? 0.05 : 0.24); g.add(head);
  } else if (name === 'sling') {
    const c = makeMesh(new THREE.CylinderGeometry(0.03, 0.03, 0.36, 6), wrap); c.position.set(0.06, 0.15, 0.02); c.rotation.z = -0.4; g.add(c);
    const st = makeMesh(new THREE.IcosahedronGeometry(0.15, 0), metal); st.position.set(0.12, 0.34, 0.02); g.add(st);
  } else if (name === 'bomb') {
    const b = makeMesh(new THREE.IcosahedronGeometry(0.26, 1), mat(0x282636, 0.45, 0.35)); b.position.y = 0.24; g.add(b);
    const sp = makeMesh(new THREE.OctahedronGeometry(0.13, 0), mat(0xffbe0b, 0.2, 0, 0xff6b00, 1.4), false); sp.position.set(0.05, 0.56, 0); g.add(sp);
  } else {
    const st = makeMesh(new THREE.BoxGeometry(0.13, 0.16, 1.55), wood); st.position.set(0, -0.04, 0.46); g.add(st);
    const br = makeMesh(new THREE.CylinderGeometry(0.05, 0.05, 1.48, 8), mat(0x464e61, 0.4, 0.65)); br.rotation.x = Math.PI / 2; br.position.set(0, 0.07, 0.64); g.add(br);
  }
  return g;
}

function getTemplate(key) {
  if (templates.has(key)) return templates.get(key);
  const spec = ACTORS[key];
  const model = cloneRig(glbAssets[spec.body].scene);
  if (spec.bare) {
    for (const n of ['Knight_Helmet', 'Knight_HelmetVisor', 'Barbarian_BearHat']) {
      const o = model.getObjectByName(n); if (o) o.visible = false;
    }
  }
  if (spec.hideVisor) { const v = model.getObjectByName('Knight_HelmetVisor'); if (v) v.visible = false; }
  if (spec.hideCape) { const c = model.getObjectByName('Rogue_Cape'); if (c) c.visible = false; }
  model.getObjectByName('head').scale.setScalar(0.84);

  const bounds = new THREE.Box3().setFromObject(model, true);
  const main = glbAssets[spec.weapon]?.scene.clone(true) || customProp(spec.weapon, spec.theme);
  main.name = 'HeldWeapon';
  const left = model.getObjectByName('handslotl');
  const right = model.getObjectByName('handslotr');
  if (spec.weapon === 'bow') {
    left.add(main); main.rotation.y = Math.PI; main.scale.setScalar(0.76);
  } else {
    right.add(main); main.rotation.y = LAUNCHERS.has(spec.weapon) ? Math.PI / 2 : Math.PI;
    main.position.x = LAUNCHERS.has(spec.weapon) ? -0.105 : 0;
  }
  if (spec.shield) {
    const sh = glbAssets[spec.shield]?.scene.clone(true);
    if (sh) { sh.position.set(0, 0.017, 0.156); left.add(sh); }
  }
  if (spec.weapon === 'bow') {
    const bolt = glbAssets.arrow.scene.clone(true);
    bolt.name = 'HeldArrow'; model.add(bolt);
  }

  // Convert to unified matte MeshStandardMaterial with real 3D cast shadows matching the diorama!
  const matMap = new Map();
  model.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
    const orig = o.material;
    if (!matMap.has(orig)) {
      matMap.set(orig, new THREE.MeshStandardMaterial({
        color: orig.color, roughness: 0.78, metalness: spec.body === 'knight' ? 0.25 : 0.06,
        map: orig.map ? recolorTexture(orig.map, spec.theme, spec.body === 'knight') : null,
        side: orig.side,
      }));
    }
    o.material = matMap.get(orig);
  });
  const tpl = { model, floor: bounds.min.y, height: bounds.max.y - bounds.min.y };
  templates.set(key, tpl);
  return tpl;
}

function spawnActor(key, isBoss = false) {
  const tpl = getTemplate(key);
  const model = cloneRig(tpl.model);
  const root = new THREE.Group();
  model.position.y = -tpl.floor;
  root.add(model);

  const mats = new Map();
  model.traverse(o => {
    if (!o.isMesh) return;
    if (!mats.has(o.material)) mats.set(o.material, o.material.clone());
    o.material = mats.get(o.material);
  });

  if (isBoss) {
    const aura = new THREE.Mesh(GEO.ring, new THREE.MeshBasicMaterial({ color: 0xffbe0b, side: THREE.DoubleSide }));
    aura.rotation.x = -Math.PI / 2; aura.position.y = 0.06; aura.scale.setScalar(1.35);
    root.add(aura);
  }

  return {
    root, model, height: tpl.height,
    head: model.getObjectByName('head'),
    grip: model.getObjectByName('HeldWeapon'),
    load: model.getObjectByName('HeldArrow'),
    materials: [...mats.values()],
    mixer: new THREE.AnimationMixer(model),
    last: null, action: null,
  };
}

function setClip(actor, name, timed, phase) {
  if (!animClips.has(name)) name = 'Idle_A';
  if (name !== actor.last) {
    const next = actor.mixer.clipAction(animClips.get(name));
    next.reset();
    next.clampWhenFinished = timed != null;
    next.paused = timed != null;
    if (timed != null) next.setLoop(THREE.LoopOnce, 1);
    if (actor.action) actor.action.fadeOut(0.08);
    next.time = phase || 0;
    next.play();
    if (actor.action) next.fadeIn(0.08);
    actor.action = next; actor.last = name;
  }
  if (timed != null) actor.action.time = animClips.get(name).duration * Math.min(0.999, Math.max(0, timed));
}

function chooseClip(u, spec) {
  if (u.dead) return ['Death_A', 1 - Math.max(0, u.deadTimer / 0.65)];
  if (u.windup > 0) {
    const w = 1 - u.windup / Math.max(0.05, u.windupMax);
    if (spec.weapon === 'bow') return ['Ranged_Bow_Draw', w];
    const [cn, ct] = STRIKES[spec.weapon] || ['Melee_1H_Attack_Chop', 0.48];
    return [cn, w * ct];
  }
  if (u.attackAnim > 0) {
    const s = 1 - u.attackAnim / Math.max(0.05, u.attackAnimMax);
    if (spec.weapon === 'bow') return ['Ranged_Bow_Release', s];
    const [cn, ct] = STRIKES[spec.weapon] || ['Melee_1H_Attack_Chop', 0.48];
    return [cn, ct + s * (1 - ct)];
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

function disposeActor(actor) {
  actor.root.removeFromParent();
  actor.mixer.stopAllAction().uncacheRoot(actor.model);
  for (const m of actor.materials) m.dispose();
}

// =========================================================================
// 4. MAIN THREE.JS SCENE + WIDE DIORAMA CAMERA + LIGHTING
// =========================================================================
const scene = new THREE.Scene();
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
renderer.setSize(FIELD.width, FIELD.height, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

// Closer, richer 2.5D Diorama camera: frames both castles cleanly while wide road fills ~46% of screen!
const camera = new THREE.PerspectiveCamera(36, FIELD.width / FIELD.height, 1, 240);
camera.position.set(0, 24.5, 43.0);
camera.lookAt(0, 1.2, -0.4);

const hemiLight = new THREE.HemisphereLight(0xdcf0ff, 0x5f7d58, 1.15);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xffe4b3, 2.55);
sunLight.position.set(-24, 34, 24);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.left = -40; sunLight.shadow.camera.right = 40;
sunLight.shadow.camera.top = 22; sunLight.shadow.camera.bottom = -18;
sunLight.shadow.camera.near = 8; sunLight.shadow.camera.far = 100;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight(0x88c5eb, 0.65);
fillLight.position.set(28, 18, -20);
scene.add(fillLight);

let lastMoodIdx = -1;
const envDynamic = buildOrganicTerrain(scene);

const entitiesGroup = new THREE.Group();
scene.add(entitiesGroup);
const castleSlots = {
  player: { group: new THREE.Group(), era: -1, turretEra: -1, turretLv: -1, mesh: null, turret: null },
  enemy:  { group: new THREE.Group(), era: -1, turretEra: -1, turretLv: -1, mesh: null, turret: null },
};
entitiesGroup.add(castleSlots.player.group, castleSlots.enemy.group);

const rangeArcMesh = new THREE.Mesh(
  new THREE.CircleGeometry(1, 32, -Math.PI * 0.5, Math.PI),
  new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
);
rangeArcMesh.rotation.x = -Math.PI / 2;
rangeArcMesh.position.set(toWorldX(FIELD.leftCastleX), 0.25, 0);
rangeArcMesh.visible = false;
scene.add(rangeArcMesh);

const fxGroup = new THREE.Group();
scene.add(fxGroup);

function applyChapterMood(chapterIdx) {
  const idx = Math.max(0, Math.min(CHAPTER_MOODS.length - 1, chapterIdx || 0));
  if (idx === lastMoodIdx) return;
  lastMoodIdx = idx;
  const m = CHAPTER_MOODS[idx];

  const sc = document.createElement('canvas'); sc.width = 4; sc.height = 256;
  const sg = sc.getContext('2d');
  const grad = sg.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#' + m.skyTop.toString(16).padStart(6, '0'));
  grad.addColorStop(0.52, '#' + m.skyMid.toString(16).padStart(6, '0'));
  grad.addColorStop(0.86, '#' + m.skyBot.toString(16).padStart(6, '0'));
  grad.addColorStop(1, '#' + m.fog.toString(16).padStart(6, '0'));
  sg.fillStyle = grad; sg.fillRect(0, 0, 4, 256);
  const bgTex = new THREE.CanvasTexture(sc); bgTex.colorSpace = THREE.SRGBColorSpace;
  scene.background = bgTex;

  scene.fog = new THREE.FogExp2(m.fog, m.fogDensity);
  sunLight.color.setHex(m.sunColor); sunLight.intensity = m.sunInt; sunLight.position.set(...m.sunPos);
  hemiLight.color.setHex(m.hemiSky); hemiLight.groundColor.setHex(m.hemiGround); hemiLight.intensity = m.hemiInt;
  envDynamic.water.material.color.setHex(m.water);
  envDynamic.grassMat.color.setHex(m.grass);
  envDynamic.grassDarkMat.color.setHex(m.grassDark);
  envDynamic.roadMat.color.setHex(m.road);
  for (const bl of envDynamic.brazierLights) bl.intensity = m.brazierInt;
}

function syncCastle(state, side) {
  const slot = castleSlots[side];
  const camp = state[side];
  const isPlayer = side === 'player';
  slot.group.position.set(toWorldX(isPlayer ? FIELD.leftCastleX : FIELD.rightCastleX), 0.0, -0.3);

  if (slot.era !== camp.era) {
    if (slot.mesh) slot.group.remove(slot.mesh);
    slot.mesh = build3DCastle(camp.era, side);
    slot.group.add(slot.mesh);
    slot.era = camp.era;
    slot.turretEra = -99;
  }
  if (slot.turretEra !== camp.turretEra || slot.turretLv !== camp.turretLevel) {
    if (slot.turret) slot.group.remove(slot.turret);
    slot.turret = null;
    if (camp.turretEra >= 0) {
      slot.turret = build3DTurret(camp.turretEra, side, camp.turretLevel);
      slot.turret.position.set(0, slot.mesh.userData.roofY, 0);
      slot.group.add(slot.turret);
    }
    slot.turretEra = camp.turretEra; slot.turretLv = camp.turretLevel;
  }

  const pop = camp.castlePop;
  const sy = 1 + Math.sin(pop * Math.PI * 2.5) * pop * 0.30;
  const sxz = 1 - Math.sin(pop * Math.PI * 2.5) * pop * 0.14;
  slot.group.scale.set(sxz, sy, sxz);

  if (slot.mesh?.userData.flag) {
    slot.mesh.userData.flag.rotation.y = Math.sin(state.time * 6 + (isPlayer ? 0 : 2)) * 0.24;
  }
  if (slot.turret) {
    const { moving, era } = slot.turret.userData;
    const rec = camp.turretRecoil;
    if (era === 0) {
      moving.rotation.z = 0.65 - rec * 1.48;
      const ammo = moving.getObjectByName('LoadedAmmo'); if (ammo) ammo.visible = rec < 0.25;
    } else if (era === 1) {
      moving.position.x = -rec * 0.6;
      const ammo = moving.getObjectByName('LoadedAmmo'); if (ammo) ammo.visible = rec < 0.35;
    } else {
      moving.position.x = 0.1 - rec * 0.9;
      const sp = moving.getObjectByName('FuseSpark');
      if (sp) sp.scale.setScalar(0.8 + Math.sin(state.time * 30) * 0.4);
    }
  }
}

const WHITE = new THREE.Color(0xffffff);
const BOSS_EMISSIVE = new THREE.Color(0x552200);
const BLACK = new THREE.Color(0x000000);
let lastTick = performance.now() * 0.001;

function syncUnits(state) {
  if (!modelsReady) return;
  const now = performance.now() * 0.001;
  const dt = Math.max(0, Math.min(0.1, now - lastTick));
  lastTick = now;

  const seen = new Set();
  for (const u of state.units) {
    const key = `${u.side}:${u.id}`;
    const spec = ACTORS[key];
    if (!spec) continue;
    seen.add(u.uid);

    if (!unitActors.has(u.uid)) {
      const actor = spawnActor(key, u.isBoss);
      entitiesGroup.add(actor.root);
      unitActors.set(u.uid, actor);
    }
    const actor = unitActors.get(u.uid);
    const wx = toWorldX(u.x);
    const wz = toWorldZ(u.y);
    const wy = 0.18 + toWorldY(u.z);
    actor.root.position.set(wx, wy, wz);
    actor.root.rotation.y = u.dir > 0 ? Math.PI * 0.45 : -Math.PI * 0.45;
    actor.root.rotation.z = u.dead ? -u.tumbleAngle * 0.3 : 0;

    const shrink = u.dead && u.deadTimer < 0.16 ? Math.max(0.05, u.deadTimer / 0.16) : 1;
    // Bold heroic scale on the wide 3D road!
    const worldHeight = 3.25 * u.def.scale * shrink;
    actor.root.scale.setScalar(worldHeight / actor.height);

    const [clipName, timed, speed = 1] = chooseClip(u, spec);
    setClip(actor, clipName, timed, (u.uid * 0.137) % 0.7);
    if (actor.action) actor.action.timeScale = speed;
    actor.mixer.update(dt);
    actor.head.scale.setScalar(0.84);
    if (actor.load) actor.load.visible = !u.dead && u.windup > 0;
    if (actor.grip && (spec.weapon === 'sling' || spec.weapon === 'bomb')) {
      actor.grip.visible = u.attackAnim <= 0;
    }

    const flash = u.hitFlash > 0;
    for (const m of actor.materials) {
      if (flash) { m.emissive.copy(WHITE); m.emissiveIntensity = 0.85; }
      else if (u.isBoss && !u.dead) { m.emissive.copy(BOSS_EMISSIVE); m.emissiveIntensity = 0.5; }
      else { m.emissive.copy(BLACK); m.emissiveIntensity = 0; }
    }
  }

  for (const [uid, actor] of unitActors) {
    if (!seen.has(uid)) {
      disposeActor(actor);
      unitActors.delete(uid);
    }
  }
}

function draw3DFx(state) {
  while (fxGroup.children.length > 0) fxGroup.remove(fxGroup.children[0]);
  for (const pr of state.projectiles) {
    const x = toWorldX(pr.x ?? pr.startX), z = toWorldZ(pr.y ?? pr.startY), y = 0.35 + toWorldY(pr.z ?? pr.startZ);
    let m;
    if (pr.weapon === 'cannon' || pr.weapon === 'bomb') {
      m = new THREE.Mesh(GEO.sphere, mat(0x282636, 0.4, 0.4, 0xff5500, pr.weapon === 'cannon' ? 0.9 : 0.4));
      m.scale.setScalar(pr.weapon === 'cannon' ? 0.98 : 0.68);
    } else if (pr.weapon === 'catapult' || pr.weapon === 'sling') {
      m = new THREE.Mesh(GEO.octa, mat(0x9eaab8, 0.9));
      m.scale.setScalar(pr.weapon === 'catapult' ? 0.92 : 0.45);
      m.rotation.set(state.time * 8, state.time * 6, 0);
    } else {
      m = new THREE.Mesh(GEO.box, mat(0xffe066, 0.3, 0.3, 0xffaa00, 0.9));
      m.scale.set(pr.weapon === 'ballista' ? 2.2 : 1.4, 0.15, 0.15);
    }
    m.position.set(x, y, z); fxGroup.add(m);
  }

  for (const s of state.skyStrikes) {
    if (s.delay > 0) continue;
    const m = new THREE.Mesh(
      s.kind === 'arrows' ? GEO.box : GEO.sphere,
      mat(s.kind === 'barrage' ? 0xff6b35 : s.kind === 'arrows' ? 0xffe066 : 0x8e99a8, 0.5, 0.2, s.kind === 'barrage' ? 0xff4400 : 0, 0.9)
    );
    m.position.set(toWorldX(s.x), 0.35 + toWorldY(s.z), toWorldZ(s.y));
    if (s.kind === 'arrows') { m.scale.set(1.9, 0.16, 0.16); m.rotation.z = -1.1; }
    else m.scale.setScalar(s.kind === 'barrage' ? 1.1 : 0.98);
    fxGroup.add(m);
  }

  for (const v of state.vfx) {
    const t = v.age / v.life;
    const x = toWorldX(v.x), z = toWorldZ(v.y);
    if (v.kind === 'explosion') {
      const r = (v.radius * SCALE) * (0.5 + Math.sin(t * Math.PI * 0.7) * 0.9);
      const ball = new THREE.Mesh(GEO.sphere, new THREE.MeshBasicMaterial({ color: t < 0.35 ? 0xfff099 : 0xff6b35, transparent: true, opacity: Math.max(0, 1 - t) }));
      ball.position.set(x, 1.5, z); ball.scale.setScalar(r); fxGroup.add(ball);
    } else if (v.kind === 'evoBurst') {
      const r = 3.5 + t * 22;
      const ring = new THREE.Mesh(GEO.ring, new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: Math.max(0, 1 - t), side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.4, 0); ring.scale.setScalar(r); fxGroup.add(ring);
    }
  }

  for (const pt of state.particles) {
    const alpha = Math.max(0, pt.life / pt.maxLife);
    const m = new THREE.Mesh(GEO.sphere, new THREE.MeshBasicMaterial({ color: pt.color, transparent: true, opacity: alpha * 0.85 }));
    m.position.set(toWorldX(pt.x), 0.75 + (1 - alpha) * 1.5, toWorldZ(pt.y));
    m.scale.setScalar((pt.size * 0.055) * (pt.kind === 'smoke' ? 1.5 - alpha * 0.4 : alpha));
    fxGroup.add(m);
  }
}

// =========================================================================
// 5. REAL 3D KAYKIT PORTRAIT RENDERER FOR HUD CARDS
// =========================================================================
const pScene = new THREE.Scene();
pScene.add(new THREE.HemisphereLight(0xfff4e0, 0x4b6480, 1.55));
const pSun = new THREE.DirectionalLight(0xffe0ad, 2.35);
pSun.position.set(-4, 7, 6); pScene.add(pSun);
const pCam = new THREE.PerspectiveCamera(30, 1, 0.5, 30);
pCam.position.set(0.5, 1.8, 5.2); pCam.lookAt(0, 1.05, 0);

const pRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
pRenderer.setSize(128, 128, false);
pRenderer.setClearColor(0x000000, 0);

function drawPortrait(canvas, unitId, side = 'player') {
  if (!modelsReady) return false;
  const key = `${side}:${unitId}`;
  if (!portraitCache.has(key)) {
    const actor = spawnActor(key, false);
    actor.root.rotation.y = 0.42;
    setClip(actor, 'Idle_A', null, 0.15);
    actor.mixer.update(0);
    actor.head.scale.setScalar(0.84);
    actor.root.scale.setScalar(2.05 / actor.height);
    pScene.add(actor.root);
    pRenderer.render(pScene, pCam);
    const snap = document.createElement('canvas'); snap.width = 128; snap.height = 128;
    snap.getContext('2d').drawImage(pRenderer.domElement, 0, 0);
    disposeActor(actor);
    portraitCache.set(key, snap);
  }
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const sz = Math.min(canvas.width, canvas.height);
  ctx.drawImage(portraitCache.get(key), (canvas.width - sz) / 2, (canvas.height - sz) / 2, sz, sz);
  return true;
}

// =========================================================================
// 6. MAIN RENDER ENTRYPOINT
// =========================================================================
const projVec = new THREE.Vector3();
function projectToScreen(wx, wy, wz) {
  projVec.set(wx, wy, wz).project(camera);
  return { x: (projVec.x * 0.5 + 0.5) * FIELD.width, y: (-projVec.y * 0.5 + 0.5) * FIELD.height };
}
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

function render(ctx, state) {
  applyChapterMood(state.chapterIndex);

  const t = performance.now() * 0.001;
  for (const tree of envDynamic.trees) tree.rotation.z = Math.sin(t * 1.4 + tree.userData.phase) * 0.035;
  for (const fl of envDynamic.flames) {
    fl.scale.setScalar(0.85 + Math.sin(t * 16 + fl.userData.phase) * 0.25);
    fl.position.y = fl.userData.baseY + Math.sin(t * 12 + fl.userData.phase) * 0.08;
  }
  for (const cl of envDynamic.clouds) {
    cl.position.x += 0.012;
    if (cl.position.x > 46) cl.position.x = -46;
  }
  const wPos = envDynamic.water.geometry.attributes.position;
  for (let i = 0; i < wPos.count; i++) {
    const x = wPos.getX(i), z = wPos.getZ(i);
    wPos.setY(i, envDynamic.waterBaseY[i] + Math.sin(t * 1.8 + x * 0.14 + z * 0.18) * 0.24);
  }
  wPos.needsUpdate = true;
  envDynamic.water.geometry.computeVertexNormals();

  if (state.hoverTurretRange && state.phase === 'playing') {
    const rw = ERAS[state.player.era].turret.range * SCALE;
    rangeArcMesh.visible = true;
    rangeArcMesh.scale.set(rw, rw * 0.52, 1);
  } else {
    rangeArcMesh.visible = false;
  }

  const sx = state.shake > 0.2 ? (Math.random() - 0.5) * state.shake * 0.07 : 0;
  const sy = state.shake > 0.2 ? (Math.random() - 0.5) * state.shake * 0.07 : 0;
  camera.position.set(sx, 24.5 + sy, 43.0);
  camera.lookAt(sx * 0.3, 1.2, -0.4);

  syncCastle(state, 'player');
  syncCastle(state, 'enemy');
  syncUnits(state);
  draw3DFx(state);

  renderer.render(scene, camera);
  ctx.drawImage(renderer.domElement, 0, 0, FIELD.width, FIELD.height);

  // Floating Castle HP Bars
  for (const side of ['player', 'enemy']) {
    const camp = state[side], isPlayer = side === 'player';
    const pt = projectToScreen(toWorldX(isPlayer ? FIELD.leftCastleX : FIELD.rightCastleX), 11.4, -0.3);
    const ratio = Math.max(0, camp.hp / camp.maxHp);
    ctx.save(); ctx.translate(pt.x, pt.y);
    ctx.fillStyle = 'rgba(15, 22, 34, 0.84)';
    rr(ctx, -64, -9, 128, 16, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = isPlayer ? '#2ec4b6' : '#e63946';
    rr(ctx, -60, -5, Math.max(0, 120 * ratio), 8, 4); ctx.fill();
    ctx.fillStyle = '#f8f4e8'; ctx.font = '800 12px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 4;
    ctx.fillText(`${Math.ceil(camp.hp)} / ${camp.maxHp}`, 0, -15);
    if (camp.turretLevel >= 2) {
      ctx.fillStyle = '#ffe066'; ctx.font = '900 11px system-ui, sans-serif'; ctx.fillText('★★ LV.2', 0, 22);
    }
    ctx.restore();
  }

  // Unit HP bars & Boss Crowns
  for (const u of state.units) {
    if (u.dead || (!u.isBoss && u.hp >= u.maxHp)) continue;
    const pt = projectToScreen(toWorldX(u.x), 3.6 * u.def.scale + toWorldY(u.z), toWorldZ(u.y));
    const w = u.isBoss ? 68 : 36, h = u.isBoss ? 6 : 4;
    ctx.save();
    if (u.isBoss) {
      ctx.font = '900 13px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe066'; ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 5;
      ctx.fillText('👑 BOSS', pt.x, pt.y - 8);
    }
    ctx.fillStyle = 'rgba(15, 20, 30, 0.85)'; ctx.fillRect(pt.x - w / 2 - 1, pt.y - 1, w + 2, h + 2);
    ctx.fillStyle = u.isBoss ? '#ff9f1c' : u.side === 'player' ? '#38d9a9' : '#ff595e';
    ctx.fillRect(pt.x - w / 2, pt.y, w * Math.max(0, u.hp / u.maxHp), h);
    ctx.restore();
  }

  // Combat Callouts
  for (const pop of state.popups) {
    const pt = projectToScreen(toWorldX(pop.x), 3.8, toWorldZ(Math.max(FIELD.roadTop, Math.min(FIELD.roadBottom, pop.y))));
    const lift = (1 - pop.life / pop.maxLife) * 44;
    ctx.save(); ctx.globalAlpha = Math.min(1, (pop.life / pop.maxLife) * 1.4);
    ctx.font = `900 ${pop.size}px system-ui, sans-serif`; ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(10, 14, 24, 0.85)'; ctx.shadowBlur = 6;
    ctx.fillStyle = pop.color; ctx.fillText(pop.text, pt.x, pt.y - lift); ctx.restore();
  }

  if (state.confetti && state.confetti.length > 0) {
    for (const cf of state.confetti) {
      ctx.save(); ctx.translate(cf.x, cf.y); ctx.rotate(cf.rot);
      ctx.fillStyle = cf.color; ctx.fillRect(-cf.size / 2, -cf.size * 0.35, cf.size, cf.size * 0.7); ctx.restore();
    }
  }

  if (state.banner) {
    const b = state.banner;
    const enter = Math.min(1, (b.duration - b.timer) * 6);
    const exit = Math.min(1, b.timer * 3);
    ctx.save(); ctx.globalAlpha = Math.min(enter, exit);
    ctx.translate(FIELD.width / 2, 92 - (1 - enter) * 16);
    ctx.font = '900 22px system-ui, sans-serif';
    const w = Math.max(300, ctx.measureText(b.text).width + 56);
    ctx.fillStyle = 'rgba(15, 22, 34, 0.88)'; ctx.strokeStyle = 'rgba(255, 224, 102, 0.65)'; ctx.lineWidth = 2;
    rr(ctx, -w / 2, -24, w, 48, 24); ctx.fill(); ctx.stroke();
    ctx.fillStyle = b.color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(b.text, 0, 1); ctx.restore();
  }
}

globalThis.EVO_RENDER = {
  render,
  drawPortrait,
  onReady: (fn) => { if (modelsReady) fn(); else readyCallbacks.push(fn); },
};

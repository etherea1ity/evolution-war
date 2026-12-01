// Pure Stylized 3D Miniature Diorama Renderer (Thronefall x Bad North Aesthetic)
// 100% unified 3D world: real cast shadows, warm sunlight + cool shadows, atmospheric fog,
// sculpted 3D terrain & shimmering water, evolving 3D castles, moving 3D turrets & articulated 3D warriors!
import * as THREE from 'three';

const { FIELD, ERAS } = globalThis.EVO_DATA;

// World coordinate mapping: 2D engine [x: 0..1280, y: 472..610, z: 0..300] -> 3D Diorama space!
// Road center in engine is x=640, y=541. Scale 1 world unit = 20 engine pixels.
const SCALE = 1 / 20;
const ROAD_CENTER_X = FIELD.width / 2;
const ROAD_CENTER_Y = (FIELD.roadTop + FIELD.roadBottom) / 2;

const toWorldX = (ex) => (ex - ROAD_CENTER_X) * SCALE;
const toWorldZ = (ey) => (ey - ROAD_CENTER_Y) * SCALE * 1.15;
const toWorldY = (ez) => ez * SCALE * 0.9;

// Luxury matte-clay miniature color palettes (inspired by Bad North & Thronefall)
const PAL = {
  player: {
    cloth: 0x1ea896,
    clothDark: 0x126b62,
    gold: 0xf4c552,
    steel: 0xcbd8e6,
    stone: 0xe6dcc8,
    stoneDark: 0xb5a68e,
    wood: 0x8f5d38,
    woodDark: 0x5c3920,
    skin: 0xf5caa2,
    banner: 0x22b5a2,
  },
  enemy: {
    cloth: 0xd63646,
    clothDark: 0x8a1c2a,
    gold: 0xe89643,
    steel: 0x5a6170,
    stone: 0x5a5e6e,
    stoneDark: 0x3b3e4c,
    wood: 0x61412f,
    woodDark: 0x3d271c,
    skin: 0xe6b58e,
    banner: 0xd93848,
  },
};

// Chapter 3D Lighting & Atmospheric Moods (Dawn / Sunset / Moonlit Night!)
const CHAPTER_MOODS = [
  { // Ch.1: Crisp Golden Dawn (Thronefall Daylight)
    skyTop: 0x6daed6, skyBot: 0xdfeff5, fog: 0xcde3ed, fogDensity: 0.0082,
    sunColor: 0xffe4b5, sunInt: 2.35, sunPos: [-28, 38, 22],
    hemiSky: 0xd8ecff, hemiGround: 0x5d7a5c, hemiInt: 1.05,
    water: 0x3a9cb0, grass: 0x6db56e, grassDark: 0x4f9459, road: 0xeed8b1,
  },
  { // Ch.2: Golden-Hour Amber Sunset Siege
    skyTop: 0x42355c, skyBot: 0xf2a66d, fog: 0xe09f74, fogDensity: 0.009,
    sunColor: 0xffb36b, sunInt: 2.6, sunPos: [-36, 22, 16],
    hemiSky: 0xffcfa3, hemiGround: 0x4f4159, hemiInt: 0.95,
    water: 0x2e6f87, grass: 0x7a9954, grassDark: 0x56733b, road: 0xe8c18b,
  },
  { // Ch.3: Dramatic Moonlit Night Blitz (Thronefall Night!)
    skyTop: 0x0f1a33, skyBot: 0x263f66, fog: 0x1d3152, fogDensity: 0.0105,
    sunColor: 0x9ecaff, sunInt: 1.65, sunPos: [22, 36, 20],
    hemiSky: 0x6c93c7, hemiGround: 0x1c2538, hemiInt: 0.85,
    water: 0x1a4666, grass: 0x345e58, grassDark: 0x234242, road: 0x9fa3ad,
  },
];

// Material cache (clean matte-clay sculpted look, high roughness, crisp shading!)
const matCache = new Map();
function mat(hex, roughness = 0.82, metalness = 0.06, emissive = 0x000000, emissiveIntensity = 0) {
  const key = `${hex}_${roughness}_${metalness}_${emissive}_${emissiveIntensity}`;
  if (!matCache.has(key)) {
    matCache.set(key, new THREE.MeshStandardMaterial({
      color: hex,
      roughness,
      metalness,
      emissive,
      emissiveIntensity,
      flatShading: true,
    }));
  }
  return matCache.get(key);
}

// Reusable geometry helpers
function makeMesh(geo, material, shadow = true) {
  const m = new THREE.Mesh(geo, material);
  m.castShadow = shadow;
  m.receiveShadow = shadow;
  return m;
}

// Shared primitive geometries for blazing 60fps performance
const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
  cone: new THREE.ConeGeometry(0.5, 1, 7),
  sphere: new THREE.IcosahedronGeometry(0.5, 1),
  octa: new THREE.OctahedronGeometry(0.5, 0),
  ring: new THREE.RingGeometry(0.75, 1.0, 24),
};

// =========================================================================
// 1. SCULPTED 3D DIORAMA TERRAIN, RIVER, MOUNTAINS & SWAYING TREES
// =========================================================================
function buildDioramaEnvironment(scene) {
  const envGroup = new THREE.Group();
  const dynamic = { trees: [], water: null, grassMeshes: [], grassDarkMeshes: [], roadMeshes: [] };

  // Shimmering Stylized 3D River Plane spanning the valley!
  const waterGeo = new THREE.PlaneGeometry(240, 140, 28, 16);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x3a9cb0, roughness: 0.25, metalness: 0.15, flatShading: true,
  });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.set(0, -2.2, 0);
  water.receiveShadow = true;
  envGroup.add(water);
  dynamic.water = water;
  dynamic.waterBaseY = new Float32Array(waterGeo.attributes.position.count);
  for (let i = 0; i < dynamic.waterBaseY.length; i++) {
    dynamic.waterBaseY[i] = waterGeo.attributes.position.getY(i);
  }

  // Sculpted Elevated Valley Island / Causeway (Warm Sandstone Road + Emerald Grass Banks + Cliff Walls)
  const cliffMat = mat(0x7c8694, 0.9);
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x6db56e, roughness: 0.88, flatShading: true });
  const grassDarkMat = new THREE.MeshStandardMaterial({ color: 0x4f9459, roughness: 0.9, flatShading: true });
  const roadMat = new THREE.MeshStandardMaterial({ color: 0xeed8b1, roughness: 0.85, flatShading: true });
  dynamic.grassMat = grassMat;
  dynamic.grassDarkMat = grassDarkMat;
  dynamic.roadMat = roadMat;

  // Main rocky foundation block rising out of the river
  const baseCliff = makeMesh(new THREE.BoxGeometry(74, 3.2, 16.5), cliffMat, true);
  baseCliff.position.set(0, -1.85, 0);
  envGroup.add(baseCliff);

  // Sculpted emerald grass plateau on top of cliff
  const grassDeck = makeMesh(new THREE.BoxGeometry(74.8, 0.55, 17.2), grassMat, true);
  grassDeck.position.set(0, -0.22, 0);
  envGroup.add(grassDeck);

  // Elevated Castle Plinths on Left & Right ends
  for (const sx of [toWorldX(FIELD.leftCastleX), toWorldX(FIELD.rightCastleX)]) {
    const plinth = makeMesh(new THREE.BoxGeometry(10.8, 0.8, 12.2), mat(0x9ea5b0, 0.86), true);
    plinth.position.set(sx, 0.15, -0.4);
    envGroup.add(plinth);
  }

  // Crisp Raised Warm Sandstone Roadway (y = 0.08 so unit feet plant cleanly with sharp cast shadows!)
  const roadSlab = makeMesh(new THREE.BoxGeometry(58, 0.18, 8.6), roadMat, true);
  roadSlab.position.set(0, 0.04, 0);
  roadSlab.castShadow = false;
  envGroup.add(roadSlab);

  // Subtle decorative sandstone curb stones & paving accents along the road edges
  const curbMat = mat(0xd4be98, 0.88);
  for (let x = -27; x <= 27; x += 3.6) {
    for (const z of [-4.45, 4.45]) {
      const curb = makeMesh(new THREE.BoxGeometry(3.2, 0.28, 0.45), curbMat, true);
      curb.position.set(x, 0.12, z);
      envGroup.add(curb);
    }
  }
  for (let i = 0; i < 24; i++) {
    const tile = makeMesh(new THREE.BoxGeometry(1.4 + (i % 3) * 0.6, 0.06, 0.7 + (i % 2) * 0.3), mat(0xf6e6c8, 0.9), false);
    tile.receiveShadow = true;
    tile.position.set(((i * 9.7) % 44) - 22, 0.14, ((i * 3.1) % 6.8) - 3.4);
    envGroup.add(tile);
  }

  // Sculpted background hills & rocky bluffs framing the causeway!
  const hillConfigs = [
    [-34, -14, 15, 7, 10], [-18, -16, 18, 9, 11], [0, -18, 22, 11, 12],
    [19, -15, 17, 8.5, 10], [35, -14, 16, 7.5, 10],
    [-44, -26, 24, 18, 16], [-16, -30, 28, 22, 18], [16, -29, 26, 20, 17], [44, -25, 24, 17, 15],
  ];
  for (let i = 0; i < hillConfigs.length; i++) {
    const [hx, hz, rw, rh, rd] = hillConfigs[i];
    const isFar = hz < -22;
    const hGeo = new THREE.ConeGeometry(rw * 0.55, rh, 6);
    const hMesh = makeMesh(hGeo, isFar ? mat(0x6f8fa6, 0.92) : grassDarkMat, !isFar);
    hMesh.position.set(hx, rh * 0.42 - 2.2, hz);
    hMesh.scale.set(1.15, 1, rd / rw);
    hMesh.rotation.y = i * 0.7;
    envGroup.add(hMesh);
    // Snow / sunlit cap on tall distant peaks!
    if (isFar) {
      const cap = makeMesh(new THREE.ConeGeometry(rw * 0.22, rh * 0.38, 6), mat(0xeef5fa, 0.85), false);
      cap.position.set(hx, rh * 0.76 - 2.2, hz);
      cap.rotation.y = i * 0.7;
      envGroup.add(cap);
    }
  }

  // Stylized Multi-Tiered 3D Pine & Golden-Autumn Trees (Bad North / Thronefall iconic trees!)
  const makeTree = (x, z, scale, warm) => {
    const g = new THREE.Group();
    g.position.set(x, 0.05, z);
    const trunk = makeMesh(new THREE.CylinderGeometry(0.18, 0.28, 1.3, 6), mat(0x70482b, 0.9));
    trunk.position.y = 0.65;
    g.add(trunk);

    const col1 = warm ? 0xe89b32 : 0x3b8c66;
    const col2 = warm ? 0xf5be49 : 0x4ca878;
    const col3 = warm ? 0xffd66b : 0x60bf8a;

    if (warm) {
      // Rounded faceted autumn foliage clusters
      const c1 = makeMesh(new THREE.IcosahedronGeometry(1.15, 1), mat(col1, 0.85)); c1.position.set(-0.4, 2.0, 0.1); g.add(c1);
      const c2 = makeMesh(new THREE.IcosahedronGeometry(1.05, 1), mat(col2, 0.85)); c2.position.set(0.45, 2.2, -0.15); g.add(c2);
      const c3 = makeMesh(new THREE.IcosahedronGeometry(1.0, 1), mat(col3, 0.85));  c3.position.set(0, 2.9, 0); g.add(c3);
    } else {
      // Crisp stacked 3-tier sculpted conifer pine
      const t1 = makeMesh(new THREE.ConeGeometry(1.35, 2.0, 7), mat(col1, 0.85)); t1.position.y = 1.9; g.add(t1);
      const t2 = makeMesh(new THREE.ConeGeometry(1.05, 1.8, 7), mat(col2, 0.85)); t2.position.y = 2.95; g.add(t2);
      const t3 = makeMesh(new THREE.ConeGeometry(0.72, 1.5, 7), mat(col3, 0.85)); t3.position.y = 3.85; g.add(t3);
    }
    g.scale.setScalar(scale);
    g.userData = { phase: x * 0.4 + z * 0.3 };
    envGroup.add(g);
    dynamic.trees.push(g);
  };

  const treeSpots = [
    [-33, -6.4, 1.05, false], [-29, -6.9, 0.85, true], [-18, -6.5, 0.92, false],
    [-11, -7.2, 0.78, true], [-3, -7.0, 0.82, false], [7, -6.8, 0.85, true],
    [15, -6.6, 0.95, false], [28, -6.8, 0.88, true], [33, -6.3, 1.08, false],
    [-32, 6.6, 1.0, true], [-22, 7.1, 0.82, false], [22, 7.0, 0.85, false], [32, 6.5, 1.02, true],
  ];
  for (const [tx, tz, ts, tw] of treeSpots) makeTree(tx, tz, ts, tw);

  // Decorative faceted 3D boulders
  for (const [rx, rz, rs] of [[-15, -5.8, 0.9], [11, -5.9, 0.85], [-13, 6.2, 0.75], [14, 6.1, 0.8]]) {
    const rock = makeMesh(new THREE.DodecahedronGeometry(0.95, 0), mat(0x8a95a3, 0.9));
    rock.position.set(rx, 0.25, rz);
    rock.scale.set(rs * 1.2, rs * 0.75, rs);
    rock.rotation.set(0.3, rx, 0.2);
    envGroup.add(rock);
  }

  scene.add(envGroup);
  return dynamic;
}

// =========================================================================
// 2. REAL SCULPTED 3D EVOLVING CASTLES + MOVING 3D MECHANICAL TURRETS!
// =========================================================================
function build3DTurret(era, side, level) {
  const p = PAL[side];
  const g = new THREE.Group();
  const s = level >= 2 ? 1.15 : 1.0;
  g.scale.setScalar(s);
  const dir = side === 'player' ? 1 : -1;
  if (dir < 0) g.rotation.y = Math.PI;

  const moving = new THREE.Group();
  g.add(moving);

  if (era === 0) {
    // 3D Wood Catapult with physically swinging throwing arm!
    const base = makeMesh(new THREE.BoxGeometry(2.4, 0.35, 1.6), mat(p.wood)); base.position.y = 0.4; g.add(base);
    for (const wx of [-0.85, 0.85]) {
      for (const wz of [-0.88, 0.88]) {
        const wheel = makeMesh(new THREE.CylinderGeometry(0.36, 0.36, 0.18, 8), mat(p.woodDark));
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(wx, 0.36, wz);
        g.add(wheel);
      }
    }
    for (const wz of [-0.62, 0.62]) {
      const post = makeMesh(new THREE.BoxGeometry(0.24, 1.45, 0.24), mat(p.wood));
      post.position.set(0.25, 1.15, wz);
      g.add(post);
    }
    const cross = makeMesh(new THREE.BoxGeometry(0.26, 0.24, 1.55), mat(p.woodDark));
    cross.position.set(0.25, 1.82, 0);
    g.add(cross);

    // Swinging arm pivots around Z axis!
    moving.position.set(0.15, 0.65, 0);
    const arm = makeMesh(new THREE.BoxGeometry(0.22, 2.2, 0.22), mat(p.woodDark));
    arm.position.set(0, 1.05, 0);
    moving.add(arm);
    const cup = makeMesh(new THREE.CylinderGeometry(0.42, 0.28, 0.26, 7), mat(p.wood));
    cup.position.set(0, 2.18, 0);
    moving.add(cup);
    const boulder = makeMesh(new THREE.DodecahedronGeometry(0.38, 0), mat(0x98a4b3, 0.88));
    boulder.position.set(0, 2.42, 0);
    boulder.name = 'LoadedAmmo';
    moving.add(boulder);

  } else if (era === 1) {
    // 3D Bronze Ballista with gleaming golden bow limbs & loaded bolt!
    const ped = makeMesh(new THREE.CylinderGeometry(0.4, 0.72, 1.1, 7), mat(p.woodDark));
    ped.position.y = 0.55; g.add(ped);
    moving.position.set(0, 1.25, 0);
    const rail = makeMesh(new THREE.BoxGeometry(2.5, 0.3, 0.42), mat(p.gold, 0.45, 0.55));
    moving.add(rail);
    for (const sz of [-1, 1]) {
      const limb = makeMesh(new THREE.BoxGeometry(0.26, 0.22, 1.45), mat(p.gold, 0.4, 0.6));
      limb.position.set(0.6, 0, sz * 0.8);
      limb.rotation.y = sz * -0.42;
      moving.add(limb);
    }
    const bolt = makeMesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 6), mat(0xffe97f, 0.3, 0.4, 0xffaa00, 0.5));
    bolt.rotation.z = Math.PI / 2;
    bolt.position.set(0.45, 0.22, 0);
    bolt.name = 'LoadedAmmo';
    moving.add(bolt);

  } else {
    // 3D Black-Powder Cannon with recoiling iron barrel + brass rings + spoked wheels!
    const carriage = makeMesh(new THREE.BoxGeometry(2.2, 0.55, 1.3), mat(p.wood));
    carriage.position.y = 0.62; g.add(carriage);
    for (const wz of [-0.75, 0.75]) {
      const wheel = makeMesh(new THREE.CylinderGeometry(0.55, 0.55, 0.2, 10), mat(p.woodDark));
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(-0.2, 0.55, wz);
      g.add(wheel);
      const hub = makeMesh(new THREE.CylinderGeometry(0.18, 0.18, 0.24, 6), mat(p.gold, 0.4, 0.5));
      hub.rotation.x = Math.PI / 2;
      hub.position.set(-0.2, 0.55, wz);
      g.add(hub);
    }
    moving.position.set(0.1, 1.15, 0);
    const barrel = makeMesh(new THREE.CylinderGeometry(0.32, 0.46, 2.6, 10), mat(0x323747, 0.42, 0.65));
    barrel.rotation.z = Math.PI / 2 - 0.14;
    moving.add(barrel);
    for (const rx of [-0.45, 0.45, 1.22]) {
      const band = makeMesh(new THREE.CylinderGeometry(0.44 - rx * 0.07, 0.44 - rx * 0.07, 0.18, 10), mat(p.gold, 0.35, 0.65));
      band.rotation.z = Math.PI / 2 - 0.14;
      band.position.set(rx, rx * 0.14, 0);
      moving.add(band);
    }
    const spark = makeMesh(new THREE.OctahedronGeometry(0.2, 0), mat(0xffd166, 0.3, 0, 0xff7b00, 1.2));
    spark.position.set(-1.35, 0.32, 0);
    spark.name = 'FuseSpark';
    moving.add(spark);
  }

  g.userData = { moving, era };
  return g;
}

function build3DCastle(era, side) {
  const p = PAL[side];
  const dir = side === 'player' ? 1 : -1;
  const g = new THREE.Group();
  let roofY = 5.4;

  if (era === 0) {
    // Era 0: Sculpted Stone Age Megalith Fortress + Glowing Torch Lights!
    roofY = 5.0;
    const body = makeMesh(new THREE.BoxGeometry(6.8, 4.4, 7.6), mat(p.stone));
    body.position.y = 2.2; g.add(body);
    const slab = makeMesh(new THREE.BoxGeometry(7.6, 0.9, 8.2), mat(p.stoneDark));
    slab.position.y = 4.65; g.add(slab);
    // Corner sculpted megalith boulders
    for (const [bx, bz] of [[-3.3, -3.5], [3.3, -3.5], [-3.3, 3.5], [3.3, 3.5]]) {
      const rock = makeMesh(new THREE.DodecahedronGeometry(1.35, 0), mat(p.stoneDark));
      rock.position.set(bx, 1.1, bz); g.add(rock);
    }
    // Timber gate frame & dark cave doorway facing road
    const gate = makeMesh(new THREE.BoxGeometry(0.5, 2.7, 2.8), mat(0x1b1524, 0.95), false);
    gate.position.set(dir * 3.35, 1.35, 0); g.add(gate);
    const lintel = makeMesh(new THREE.BoxGeometry(0.9, 0.55, 4.2), mat(p.wood));
    lintel.position.set(dir * 3.45, 2.95, 0); g.add(lintel);

    // Warm glowing torches flanking doorway!
    for (const tz of [-1.85, 1.85]) {
      const post = makeMesh(new THREE.CylinderGeometry(0.12, 0.14, 1.8, 6), mat(p.woodDark));
      post.position.set(dir * 3.7, 1.4, tz); g.add(post);
      const flame = makeMesh(new THREE.OctahedronGeometry(0.32, 0), mat(0xffbe0b, 0.2, 0, 0xff6b00, 1.3), false);
      flame.position.set(dir * 3.7, 2.55, tz); g.add(flame);
    }
    const torchLight = new THREE.PointLight(0xff9f38, 8, 16);
    torchLight.position.set(dir * 4.4, 3.0, 0);
    g.add(torchLight);

  } else if (era === 1) {
    // Era 1: Stepped Bronze Sun Temple Fortress with Golden Trim!
    roofY = 6.2;
    const base = makeMesh(new THREE.BoxGeometry(7.6, 3.8, 8.4), mat(p.stone));
    base.position.y = 1.9; g.add(base);
    const band = makeMesh(new THREE.BoxGeometry(7.9, 0.52, 8.7), mat(p.gold, 0.4, 0.55));
    band.position.y = 3.85; g.add(band);
    const upper = makeMesh(new THREE.BoxGeometry(5.6, 2.2, 6.4), mat(p.stone));
    upper.position.y = 5.05; g.add(upper);
    const rim = makeMesh(new THREE.BoxGeometry(5.9, 0.35, 6.7), mat(p.gold, 0.4, 0.55));
    rim.position.y = 6.12; g.add(rim);
    // Corner golden pyramid spires
    for (const [sx, sz] of [[-3.6, -3.9], [3.6, -3.9], [-3.6, 3.9], [3.6, 3.9]]) {
      const spire = makeMesh(new THREE.ConeGeometry(0.6, 1.4, 4), mat(p.gold, 0.4, 0.55));
      spire.position.set(sx, 4.7, sz); g.add(spire);
    }
    const gate = makeMesh(new THREE.BoxGeometry(0.55, 2.9, 2.8), mat(p.woodDark));
    gate.position.set(dir * 3.75, 1.45, 0); g.add(gate);

  } else {
    // Era 2: Gunpowder Twin-Tower Stone & Iron Bastion!
    roofY = 5.5;
    const keep = makeMesh(new THREE.BoxGeometry(6.8, 5.4, 7.6), mat(p.stone));
    keep.position.y = 2.7; g.add(keep);
    for (const [tx, tz] of [[-3.1, -3.5], [3.1, -3.5], [-3.1, 3.5], [3.1, 3.5]]) {
      const tower = makeMesh(new THREE.CylinderGeometry(1.35, 1.48, 7.2, 8), mat(p.stoneDark));
      tower.position.set(tx, 3.6, tz); g.add(tower);
      const roof = makeMesh(new THREE.ConeGeometry(1.55, 2.1, 8), mat(p.cloth));
      roof.position.set(tx, 8.2, tz); g.add(roof);
    }
    // Iron portcullis gate
    const gate = makeMesh(new THREE.BoxGeometry(0.5, 3.1, 2.9), mat(0x181b24));
    gate.position.set(dir * 3.35, 1.55, 0); g.add(gate);
    for (let gz = -1.0; gz <= 1.0; gz += 0.5) {
      const bar = makeMesh(new THREE.CylinderGeometry(0.06, 0.06, 3.0, 5), mat(p.steel, 0.4, 0.6));
      bar.position.set(dir * 3.62, 1.55, gz); g.add(bar);
    }
  }

  // Tall fluttering 3D faction flag!
  const pole = makeMesh(new THREE.CylinderGeometry(0.1, 0.1, 4.2, 6), mat(p.woodDark));
  pole.position.set(-dir * 2.5, roofY + 1.8, -2.6); g.add(pole);
  const flag = makeMesh(new THREE.BoxGeometry(2.2, 1.15, 0.1), mat(p.banner));
  flag.position.set(-dir * 1.4, roofY + 3.2, -2.6);
  flag.name = 'CastleFlag';
  g.add(flag);

  // Hanging front banners
  for (const bz of [-2.4, 2.4]) {
    const b = makeMesh(new THREE.BoxGeometry(0.16, 2.4, 1.0), mat(p.banner));
    b.position.set(dir * 3.65, 2.3, bz); g.add(b);
  }

  g.userData = { roofY, flag };
  return g;
}

// =========================================================================
// 3. CHARMING SCULPTED 3D MINIATURE WARRIORS (BAD NORTH / THRONEFALL STYLE!)
// =========================================================================
function build3DWarrior(id, side, isBoss = false) {
  const p = PAL[side];
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const isHeavy = id === 'brute' || id === 'axeman';
  const torsoCol = (id === 'shieldman' || id === 'archer') ? p.gold : (id === 'pikeman' ? p.steel : p.cloth);
  const torsoRough = (id === 'shieldman' || id === 'pikeman') ? 0.45 : 0.82;
  const torsoMetal = (id === 'shieldman' || id === 'pikeman') ? 0.45 : 0.05;

  // Articulated Legs (Left & Right pivoting at hip!)
  const legL = new THREE.Group(); legL.position.set(0, 0.72, -0.24);
  const legR = new THREE.Group(); legR.position.set(0, 0.72, 0.24);
  const legGeo = new THREE.CylinderGeometry(0.16, 0.14, 0.72, 6);
  const bootM = mat(p.woodDark, 0.88);
  const meshL = makeMesh(legGeo, bootM); meshL.position.y = -0.36; legL.add(meshL);
  const meshR = makeMesh(legGeo, bootM); meshR.position.y = -0.36; legR.add(meshR);
  body.add(legL, legR);

  // Sculpted Torso / Cloak Cone (iconic Bad North clean silhouette!)
  const torso = new THREE.Group();
  torso.position.y = 0.72;
  body.add(torso);

  const tGeo = new THREE.CylinderGeometry(isHeavy ? 0.46 : 0.36, isHeavy ? 0.62 : 0.48, isHeavy ? 1.25 : 1.08, 8);
  const tMesh = makeMesh(tGeo, mat(torsoCol, torsoRough, torsoMetal));
  tMesh.position.y = isHeavy ? 0.62 : 0.54;
  torso.add(tMesh);

  // Clean metallic belt trim
  const belt = makeMesh(new THREE.CylinderGeometry(isHeavy ? 0.56 : 0.44, isHeavy ? 0.58 : 0.46, 0.2, 8), mat(p.gold, 0.45, 0.5));
  belt.position.y = 0.25;
  torso.add(belt);

  // Flowing miniature cape on back
  if (id === 'brute' || id === 'archer' || id === 'axeman' || id === 'musketeer' || isBoss) {
    const cape = makeMesh(new THREE.BoxGeometry(0.16, 1.05, 0.76), mat(p.clothDark));
    cape.position.set(-0.42, 0.55, 0);
    cape.rotation.z = -0.22;
    torso.add(cape);
  }

  // Smooth Minimalist Miniature Head + Distinctive Era Headgear (NO ugly painted eyes!)
  const head = new THREE.Group();
  head.position.y = isHeavy ? 1.48 : 1.32;
  torso.add(head);

  const headMesh = makeMesh(new THREE.IcosahedronGeometry(isHeavy ? 0.42 : 0.38, 2), mat(p.skin, 0.84));
  head.add(headMesh);

  if (id === 'clubman' || id === 'slinger' || id === 'brute') {
    // Wild sculpted fur cap / headband
    const hair = makeMesh(new THREE.IcosahedronGeometry(isHeavy ? 0.46 : 0.41, 1), mat(side === 'player' ? 0x5c3c28 : 0x261d26));
    hair.position.set(-0.08, 0.12, 0);
    hair.scale.set(1.0, 0.82, 1.02);
    head.add(hair);
    if (id === 'slinger') {
      const band = makeMesh(new THREE.CylinderGeometry(0.41, 0.41, 0.14, 8), mat(p.cloth));
      band.position.y = 0.12; head.add(band);
    }
  } else if (id === 'shieldman' || id === 'archer' || id === 'axeman') {
    // Gleaming Bronze Corinthian Helmet + Plume Crest / Horns!
    const helm = makeMesh(new THREE.CylinderGeometry(0.41, 0.43, 0.52, 8), mat(p.gold, 0.4, 0.6));
    helm.position.y = 0.12; head.add(helm);
    if (id === 'axeman' || isBoss) {
      for (const sz of [-1, 1]) {
        const horn = makeMesh(new THREE.ConeGeometry(0.13, 0.62, 6), mat(0xf5ebd6, 0.7));
        horn.position.set(0, 0.38, sz * 0.44);
        horn.rotation.x = sz * 0.65;
        head.add(horn);
      }
    } else {
      const crest = makeMesh(new THREE.BoxGeometry(0.68, 0.36, 0.16), mat(p.cloth));
      crest.position.set(-0.06, 0.46, 0); head.add(crest);
    }
  } else if (id === 'pikeman') {
    // Steel Morion Helmet with ridge!
    const helm = makeMesh(new THREE.SphereGeometry(0.43, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.65), mat(p.steel, 0.38, 0.65));
    helm.position.y = 0.08; head.add(helm);
    const brim = makeMesh(new THREE.CylinderGeometry(0.56, 0.56, 0.08, 8), mat(p.steel, 0.38, 0.65));
    brim.position.y = 0.06; head.add(brim);
  } else if (id === 'musketeer') {
    // Iconic Tricorne Hat + Bright Gold Feather!
    const hat = makeMesh(new THREE.ConeGeometry(0.58, 0.44, 3), mat(0x252030));
    hat.position.y = 0.36; hat.rotation.y = Math.PI / 6; head.add(hat);
    const feather = makeMesh(new THREE.BoxGeometry(0.48, 0.22, 0.08), mat(p.gold, 0.5, 0.2));
    feather.position.set(-0.28, 0.56, 0.16); feather.rotation.z = 0.45; head.add(feather);
  } else if (id === 'grenadier') {
    // Tall Grenadier Mitre Cap!
    const cap = makeMesh(new THREE.CylinderGeometry(0.32, 0.40, 0.72, 8), mat(0x252030));
    cap.position.y = 0.46; head.add(cap);
    const plate = makeMesh(new THREE.BoxGeometry(0.1, 0.38, 0.36), mat(p.gold, 0.35, 0.6));
    plate.position.set(0.36, 0.42, 0); head.add(plate);
  }

  // Boss Golden Crown!
  if (isBoss) {
    const crown = makeMesh(new THREE.CylinderGeometry(0.46, 0.38, 0.32, 6), mat(0xffd166, 0.3, 0.7, 0xffaa00, 0.4));
    crown.position.y = 0.62;
    head.add(crown);
  }

  // Articulated Front Weapon Arm (pivots at shoulder!)
  const armR = new THREE.Group();
  armR.position.set(0.1, isHeavy ? 1.05 : 0.92, 0.48);
  torso.add(armR);
  const armRMesh = makeMesh(new THREE.CylinderGeometry(0.14, 0.12, 0.65, 6), mat(p.skin));
  armRMesh.position.y = -0.3;
  armR.add(armRMesh);

  // Articulated Off-Hand Arm (+ Shield / Bow!)
  const armL = new THREE.Group();
  armL.position.set(0.1, isHeavy ? 1.05 : 0.92, -0.48);
  torso.add(armL);
  const armLMesh = makeMesh(new THREE.CylinderGeometry(0.14, 0.12, 0.65, 6), mat(p.skin));
  armLMesh.position.y = -0.3;
  armL.add(armLMesh);

  // Distinct Oversized Sculpted 3D Weapons!
  const weap = new THREE.Group();
  weap.position.set(0.1, -0.52, 0);
  armR.add(weap);

  if (id === 'clubman') {
    const club = makeMesh(new THREE.CylinderGeometry(0.16, 0.07, 1.35, 7), mat(p.wood));
    club.position.set(0.4, 0.35, 0); club.rotation.z = -0.7; weap.add(club);
  } else if (id === 'slinger') {
    const cord = makeMesh(new THREE.CylinderGeometry(0.04, 0.04, 0.75, 5), mat(p.gold));
    cord.position.set(0.25, 0.25, 0); cord.rotation.z = -0.6; weap.add(cord);
    const stone = makeMesh(new THREE.DodecahedronGeometry(0.18, 0), mat(0x98a4b3));
    stone.position.set(0.55, 0.52, 0); weap.add(stone);
  } else if (id === 'brute') {
    const shaft = makeMesh(new THREE.CylinderGeometry(0.08, 0.08, 1.85, 6), mat(p.woodDark));
    shaft.position.set(0.55, 0.45, 0); shaft.rotation.z = -0.65; weap.add(shaft);
    const block = makeMesh(new THREE.BoxGeometry(0.68, 0.62, 0.92), mat(0x8894a6, 0.85));
    block.position.set(1.12, 1.05, 0); block.rotation.z = -0.65; weap.add(block);
  } else if (id === 'shieldman') {
    // Gleaming Bronze Sword + Big Round Sun Shield on off-hand!
    const blade = makeMesh(new THREE.BoxGeometry(0.12, 1.25, 0.22), mat(p.gold, 0.35, 0.65));
    blade.position.set(0.45, 0.38, 0); blade.rotation.z = -0.75; weap.add(blade);
    const shield = makeMesh(new THREE.CylinderGeometry(0.68, 0.68, 0.14, 12), mat(p.gold, 0.4, 0.6));
    shield.rotation.z = Math.PI / 2;
    shield.position.set(0.32, -0.15, -0.05);
    armL.add(shield);
    const boss = makeMesh(new THREE.CylinderGeometry(0.32, 0.32, 0.18, 10), mat(p.cloth));
    boss.rotation.z = Math.PI / 2;
    boss.position.set(0.36, -0.15, -0.05);
    armL.add(boss);
  } else if (id === 'archer') {
    // Curved 3D Bow held in off-hand!
    const bowA = makeMesh(new THREE.BoxGeometry(0.12, 0.9, 0.12), mat(p.wood));
    bowA.position.set(0.48, 0.15, 0); bowA.rotation.z = -0.3; armL.add(bowA);
    const bowB = makeMesh(new THREE.BoxGeometry(0.12, 0.9, 0.12), mat(p.wood));
    bowB.position.set(0.48, -0.55, 0); bowB.rotation.z = 0.3; armL.add(bowB);
    const arr = makeMesh(new THREE.CylinderGeometry(0.04, 0.04, 1.3, 5), mat(0xffe066, 0.3, 0.4, 0xffaa00, 0.4));
    arr.rotation.z = Math.PI / 2; arr.position.set(0.48, -0.18, 0); armL.add(arr);
  } else if (id === 'axeman') {
    const shaft = makeMesh(new THREE.CylinderGeometry(0.08, 0.08, 2.05, 6), mat(p.woodDark));
    shaft.position.set(0.55, 0.55, 0); shaft.rotation.z = -0.6; weap.add(shaft);
    const blade = makeMesh(new THREE.BoxGeometry(0.95, 0.68, 0.14), mat(p.gold, 0.35, 0.65));
    blade.position.set(1.15, 1.25, 0); blade.rotation.z = -0.6; weap.add(blade);
  } else if (id === 'pikeman') {
    const pole = makeMesh(new THREE.CylinderGeometry(0.06, 0.06, 2.8, 6), mat(p.wood));
    pole.rotation.z = Math.PI / 2 - 0.15; pole.position.set(0.85, 0.15, 0); weap.add(pole);
    const tip = makeMesh(new THREE.ConeGeometry(0.18, 0.65, 4), mat(p.steel, 0.3, 0.75));
    tip.rotation.z = -Math.PI / 2 - 0.15; tip.position.set(2.3, 0.35, 0); weap.add(tip);
    const sqShield = makeMesh(new THREE.BoxGeometry(0.14, 1.1, 0.85), mat(p.steel, 0.4, 0.6));
    sqShield.position.set(0.32, -0.15, -0.05); armL.add(sqShield);
  } else if (id === 'musketeer') {
    const stock = makeMesh(new THREE.BoxGeometry(1.15, 0.22, 0.16), mat(p.wood));
    stock.position.set(0.55, 0.08, 0); weap.add(stock);
    const pipe = makeMesh(new THREE.CylinderGeometry(0.07, 0.08, 1.45, 7), mat(0x363d4d, 0.4, 0.7));
    pipe.rotation.z = Math.PI / 2; pipe.position.set(1.2, 0.18, 0); weap.add(pipe);
  } else if (id === 'grenadier') {
    const bomb = makeMesh(new THREE.IcosahedronGeometry(0.36, 1), mat(0x282636, 0.5, 0.3));
    bomb.position.set(0.38, 0.28, 0); weap.add(bomb);
    const spark = makeMesh(new THREE.OctahedronGeometry(0.16, 0), mat(0xffd166, 0.2, 0, 0xff7b00, 1.3), false);
    spark.position.set(0.42, 0.68, 0); weap.add(spark);
  }

  // Clone materials per-unit only for hit-flash capability? Even faster: share mats and swap to WHITE_FLASH_MAT on hit!
  const meshes = [];
  root.traverse(o => { if (o.isMesh) meshes.push({ mesh: o, origMat: o.material }); });

  root.userData = { body, torso, head, legL, legR, armL, armR, meshes };
  return root;
}

const WHITE_FLASH_MAT = new THREE.MeshBasicMaterial({ color: 0xffffff });

// =========================================================================
// 4. MAIN THREE.JS SCENE CONTROLLER + 2D HUD OVERLAY COMPOSITOR
// =========================================================================
const scene = new THREE.Scene();
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
renderer.setSize(FIELD.width, FIELD.height, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

// Ideal Thronefall/Bad North tilted 2.5D diorama camera: full breathing room for both castles + river under HUD!
const camera = new THREE.PerspectiveCamera(34, FIELD.width / FIELD.height, 1, 240);
camera.position.set(0, 29, 51);
camera.lookAt(0, 0.5, -1.0);

// Lights
const hemiLight = new THREE.HemisphereLight(0xd8ecff, 0x5d7a5c, 1.05);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xffe4b5, 2.35);
sunLight.position.set(-28, 38, 22);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.left = -46;
sunLight.shadow.camera.right = 46;
sunLight.shadow.camera.top = 24;
sunLight.shadow.camera.bottom = -20;
sunLight.shadow.camera.near = 10;
sunLight.shadow.camera.far = 110;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight(0x8bc7e8, 0.55);
fillLight.position.set(30, 18, -22);
scene.add(fillLight);

// Sky dome gradient background
let lastMoodIdx = -1;
const envDynamic = buildDioramaEnvironment(scene);

// Active 3D entities synced with engine state
const entitiesGroup = new THREE.Group();
scene.add(entitiesGroup);
const unitMeshes = new Map();
const projMeshes = new Map();
const castleSlots = {
  player: { group: new THREE.Group(), era: -1, turretEra: -1, turretLv: -1, mesh: null, turret: null },
  enemy:  { group: new THREE.Group(), era: -1, turretEra: -1, turretLv: -1, mesh: null, turret: null },
};
entitiesGroup.add(castleSlots.player.group, castleSlots.enemy.group);

// Range preview ring on 3D road!
const rangeArcMat = new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.22, side: THREE.DoubleSide });
const rangeArcMesh = new THREE.Mesh(new THREE.CircleGeometry(1, 32, -Math.PI * 0.5, Math.PI), rangeArcMat);
rangeArcMesh.rotation.x = -Math.PI / 2;
rangeArcMesh.position.set(toWorldX(FIELD.leftCastleX), 0.22, 0);
rangeArcMesh.visible = false;
scene.add(rangeArcMesh);

// Reusable 3D FX pool (explosions, evo rings, projectiles)
const fxGroup = new THREE.Group();
scene.add(fxGroup);

function applyChapterMood(chapterIdx) {
  const idx = Math.max(0, Math.min(CHAPTER_MOODS.length - 1, chapterIdx || 0));
  if (idx === lastMoodIdx) return;
  lastMoodIdx = idx;
  const m = CHAPTER_MOODS[idx];

  // Paint crisp sky gradient texture
  const sc = document.createElement('canvas'); sc.width = 4; sc.height = 256;
  const sg = sc.getContext('2d');
  const grad = sg.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#' + m.skyTop.toString(16).padStart(6, '0'));
  grad.addColorStop(0.68, '#' + m.skyBot.toString(16).padStart(6, '0'));
  grad.addColorStop(1, '#' + m.fog.toString(16).padStart(6, '0'));
  sg.fillStyle = grad; sg.fillRect(0, 0, 4, 256);
  const bgTex = new THREE.CanvasTexture(sc);
  bgTex.colorSpace = THREE.SRGBColorSpace;
  scene.background = bgTex;

  scene.fog = new THREE.FogExp2(m.fog, m.fogDensity);
  sunLight.color.setHex(m.sunColor);
  sunLight.intensity = m.sunInt;
  sunLight.position.set(...m.sunPos);
  hemiLight.color.setHex(m.hemiSky);
  hemiLight.groundColor.setHex(m.hemiGround);
  hemiLight.intensity = m.hemiInt;
  envDynamic.water.material.color.setHex(m.water);
  envDynamic.grassMat.color.setHex(m.grass);
  envDynamic.grassDarkMat.color.setHex(m.grassDark);
  envDynamic.roadMat.color.setHex(m.road);
}

function syncCastle(state, side) {
  const slot = castleSlots[side];
  const camp = state[side];
  const isPlayer = side === 'player';
  const wx = toWorldX(isPlayer ? FIELD.leftCastleX : FIELD.rightCastleX);
  slot.group.position.set(wx, 0.2, -0.4);

  if (slot.era !== camp.era) {
    if (slot.mesh) slot.group.remove(slot.mesh);
    slot.mesh = build3DCastle(camp.era, side);
    slot.group.add(slot.mesh);
    slot.era = camp.era;
    // Re-seat turret onto new castle rooftop height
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
    slot.turretEra = camp.turretEra;
    slot.turretLv = camp.turretLevel;
  }

  // Pop-up spring bounce when evolving!
  const pop = camp.castlePop;
  const sy = 1 + Math.sin(pop * Math.PI * 2.5) * pop * 0.30;
  const sxz = 1 - Math.sin(pop * Math.PI * 2.5) * pop * 0.14;
  slot.group.scale.set(sxz, sy, sxz);

  // Fluttering 3D castle flag + moving mechanical turret animation!
  if (slot.mesh?.userData.flag) {
    slot.mesh.userData.flag.rotation.y = Math.sin(state.time * 6 + (isPlayer ? 0 : 2)) * 0.22;
  }
  if (slot.turret) {
    const { moving, era } = slot.turret.userData;
    const rec = camp.turretRecoil;
    if (era === 0) {
      // Catapult wooden arm physically whips forward on launch!
      moving.rotation.z = 0.65 - rec * 1.45;
      const ammo = moving.getObjectByName('LoadedAmmo');
      if (ammo) ammo.visible = rec < 0.25;
    } else if (era === 1) {
      moving.position.x = -rec * 0.55;
      const ammo = moving.getObjectByName('LoadedAmmo');
      if (ammo) ammo.visible = rec < 0.35;
    } else {
      // Cannon barrel kicks back cleanly on its carriage!
      moving.position.x = 0.1 - rec * 0.85;
      const sp = moving.getObjectByName('FuseSpark');
      if (sp) sp.scale.setScalar(0.8 + Math.sin(state.time * 30) * 0.4);
    }
  }
}

function syncUnits(state) {
  const seen = new Set();
  for (const u of state.units) {
    seen.add(u.uid);
    if (!unitMeshes.has(u.uid)) {
      const m = build3DWarrior(u.id, u.side, u.isBoss);
      entitiesGroup.add(m);
      unitMeshes.set(u.uid, m);
    }
    const mesh = unitMeshes.get(u.uid);
    const { body, torso, head, legL, legR, armL, armR, meshes } = mesh.userData;

    const wx = toWorldX(u.x);
    const wz = toWorldZ(u.y);
    const wy = 0.12 + toWorldY(u.z);
    mesh.position.set(wx, wy, wz);
    mesh.rotation.y = u.dir > 0 ? 0 : Math.PI;
    const shrink = u.dead && u.deadTimer < 0.16 ? Math.max(0.05, u.deadTimer / 0.16) : 1;
    mesh.scale.setScalar(u.def.scale * 1.28 * shrink);

    // Real 3D articulated limb & weapon motion!
    const w = u.windup > 0 ? 1 - u.windup / Math.max(0.05, u.windupMax) : 0;
    const s = u.attackAnim > 0 ? u.attackAnim / Math.max(0.05, u.attackAnimMax) : 0;
    const stride = u.isMoving && !u.dead ? Math.sin(u.walkPhase) : 0;
    const hop = u.isMoving && !u.dead ? Math.abs(Math.sin(u.walkPhase)) * 0.22 : 0;

    if (u.dead) {
      body.rotation.z = -u.tumbleAngle * 0.65;
      body.position.y = 0.5;
    } else {
      body.rotation.z = 0;
      body.position.y = hop;
      legL.rotation.z = stride * 0.72;
      legR.rotation.z = -stride * 0.72;
      torso.rotation.z = (u.isMoving ? -0.1 : 0) + w * 0.34 - s * 0.38;
      head.rotation.z = -torso.rotation.z * 0.5;

      // Weapon arm swings through real 3D arcs!
      if (u.id === 'archer' || u.id === 'musketeer') {
        armL.rotation.z = 1.25;
        armR.rotation.z = 1.15 - w * 0.35 + s * 0.45;
      } else if (u.id === 'pikeman') {
        armR.rotation.z = 0.25 + s * 0.35;
        armR.position.x = 0.1 - w * 0.35 + s * 0.75;
      } else {
        armR.rotation.z = 0.35 + w * 1.85 - s * 1.75;
        armL.rotation.z = u.id === 'shieldman' ? 0.55 - s * 0.25 : -stride * 0.45;
      }
    }

    // Crisp solid-white hit flash!
    const flash = u.hitFlash > 0;
    for (const pair of meshes) {
      pair.mesh.material = flash ? WHITE_FLASH_MAT : pair.origMat;
    }
  }

  for (const [uid, mesh] of unitMeshes) {
    if (!seen.has(uid)) {
      entitiesGroup.remove(mesh);
      unitMeshes.delete(uid);
    }
  }
}

// Project 3D world position to 2D canvas pixel coordinates for crisp floating UI/HP bars!
const projVec = new THREE.Vector3();
function projectToScreen(wx, wy, wz) {
  projVec.set(wx, wy, wz).project(camera);
  return {
    x: (projVec.x * 0.5 + 0.5) * FIELD.width,
    y: (-projVec.y * 0.5 + 0.5) * FIELD.height,
  };
}

function draw3DProjectilesAndFx(state) {
  // Rebuild lightweight dynamic 3D projectiles, explosions & shockwave rings cleanly each frame
  while (fxGroup.children.length > 0) fxGroup.remove(fxGroup.children[0]);

  for (const pr of state.projectiles) {
    const x = toWorldX(pr.x ?? pr.startX);
    const z = toWorldZ(pr.y ?? pr.startY);
    const y = 0.3 + toWorldY(pr.z ?? pr.startZ);
    let m;
    if (pr.weapon === 'cannon' || pr.weapon === 'bomb') {
      m = new THREE.Mesh(GEO.sphere, mat(0x282636, 0.4, 0.4, 0xff5500, pr.weapon === 'cannon' ? 0.7 : 0.35));
      m.scale.setScalar(pr.weapon === 'cannon' ? 0.92 : 0.65);
    } else if (pr.weapon === 'catapult' || pr.weapon === 'sling') {
      m = new THREE.Mesh(GEO.octa, mat(0x98a4b3, 0.9));
      m.scale.setScalar(pr.weapon === 'catapult' ? 0.85 : 0.42);
      m.rotation.set(state.time * 8, state.time * 6, 0);
    } else {
      m = new THREE.Mesh(GEO.box, mat(0xffe066, 0.3, 0.3, 0xffaa00, 0.8));
      m.scale.set(pr.weapon === 'ballista' ? 2.1 : 1.3, 0.14, 0.14);
    }
    m.position.set(x, y, z);
    fxGroup.add(m);
  }

  for (const s of state.skyStrikes) {
    if (s.delay > 0) continue;
    const m = new THREE.Mesh(
      s.kind === 'arrows' ? GEO.box : GEO.sphere,
      mat(s.kind === 'barrage' ? 0xff6b35 : s.kind === 'arrows' ? 0xffe066 : 0x8e99a8, 0.5, 0.2, s.kind === 'barrage' ? 0xff4400 : 0x000000, 0.8)
    );
    m.position.set(toWorldX(s.x), 0.3 + toWorldY(s.z), toWorldZ(s.y));
    if (s.kind === 'arrows') { m.scale.set(1.8, 0.16, 0.16); m.rotation.z = -1.1; }
    else m.scale.setScalar(s.kind === 'barrage' ? 1.05 : 0.95);
    fxGroup.add(m);
  }

  for (const v of state.vfx) {
    const t = v.age / v.life;
    const x = toWorldX(v.x), z = toWorldZ(v.y);
    if (v.kind === 'explosion') {
      const r = (v.radius * SCALE) * (0.45 + Math.sin(t * Math.PI * 0.7) * 0.85);
      const ball = new THREE.Mesh(GEO.sphere, new THREE.MeshBasicMaterial({ color: t < 0.35 ? 0xfff099 : 0xff6b35, transparent: true, opacity: Math.max(0, 1 - t) }));
      ball.position.set(x, 1.4, z);
      ball.scale.setScalar(r);
      fxGroup.add(ball);
    } else if (v.kind === 'evoBurst') {
      const r = 3.5 + t * 20;
      const ring = new THREE.Mesh(GEO.ring, new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: Math.max(0, 1 - t), side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(x, 0.35, 0);
      ring.scale.setScalar(r);
      fxGroup.add(ring);
    }
  }

  for (const pt of state.particles) {
    const alpha = Math.max(0, pt.life / pt.maxLife);
    const m = new THREE.Mesh(GEO.sphere, new THREE.MeshBasicMaterial({ color: pt.color, transparent: true, opacity: alpha * 0.85 }));
    m.position.set(toWorldX(pt.x), 0.7 + (1 - alpha) * 1.4, toWorldZ(pt.y));
    m.scale.setScalar((pt.size * 0.055) * (pt.kind === 'smoke' ? 1.5 - alpha * 0.4 : alpha));
    fxGroup.add(m);
  }
}

// =========================================================================
// 5. CRISP 3D UNIT PORTRAIT GENERATOR FOR BOTTOM HUD CARDS
// =========================================================================
const portraitCache = new Map();
const portraitScene = new THREE.Scene();
portraitScene.add(new THREE.HemisphereLight(0xfff4e0, 0x4b6480, 1.45));
const pSun = new THREE.DirectionalLight(0xffe0ad, 2.2);
pSun.position.set(-4, 7, 6);
portraitScene.add(pSun);
const pCam = new THREE.PerspectiveCamera(32, 1, 0.5, 30);
pCam.position.set(2.2, 2.4, 5.2);
pCam.lookAt(0.1, 1.35, 0);

const portraitRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
portraitRenderer.setSize(128, 128, false);
portraitRenderer.setClearColor(0x000000, 0);

function drawPortrait(canvas, unitId, side = 'player') {
  const key = `${side}:${unitId}`;
  if (!portraitCache.has(key)) {
    const model = build3DWarrior(unitId, side, false);
    model.rotation.y = -0.35;
    portraitScene.add(model);
    portraitRenderer.render(portraitScene, pCam);
    const snap = document.createElement('canvas');
    snap.width = 128; snap.height = 128;
    snap.getContext('2d').drawImage(portraitRenderer.domElement, 0, 0);
    portraitScene.remove(model);
    portraitCache.set(key, snap);
  }
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const sz = Math.min(canvas.width, canvas.height);
  ctx.drawImage(portraitCache.get(key), (canvas.width - sz) / 2, (canvas.height - sz) / 2, sz, sz);
  return true;
}

// =========================================================================
// 6. MAIN RENDER ENTRYPOINT (3D DIORAMA + CRISP FLOATING HP & CALLOUTS!)
// =========================================================================
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

function render(ctx, state) {
  applyChapterMood(state.chapterIndex);

  // Gently animate 3D swaying trees & rippling river water!
  const t = performance.now() * 0.001;
  for (const tree of envDynamic.trees) {
    tree.rotation.z = Math.sin(t * 1.4 + tree.userData.phase) * 0.035;
  }
  const wPos = envDynamic.water.geometry.attributes.position;
  for (let i = 0; i < wPos.count; i++) {
    const x = wPos.getX(i), z = wPos.getZ(i);
    wPos.setY(i, envDynamic.waterBaseY[i] + Math.sin(t * 1.8 + x * 0.14 + z * 0.18) * 0.22);
  }
  wPos.needsUpdate = true;
  envDynamic.water.geometry.computeVertexNormals();

  // Turret range preview arc on 3D road!
  if (state.hoverTurretRange && state.phase === 'playing') {
    const rangeWorld = ERAS[state.player.era].turret.range * SCALE;
    rangeArcMesh.visible = true;
    rangeArcMesh.scale.set(rangeWorld, rangeWorld * 0.45, 1);
  } else {
    rangeArcMesh.visible = false;
  }

  // Subtle juicy 3D camera shake!
  const sx = state.shake > 0.2 ? (Math.random() - 0.5) * state.shake * 0.07 : 0;
  const sy = state.shake > 0.2 ? (Math.random() - 0.5) * state.shake * 0.07 : 0;
  camera.position.set(sx, 29 + sy, 51);
  camera.lookAt(sx * 0.3, 0.5, -1.0);

  syncCastle(state, 'player');
  syncCastle(state, 'enemy');
  syncUnits(state);
  draw3DProjectilesAndFx(state);

  // Render pure unified 3D world!
  renderer.render(scene, camera);
  ctx.drawImage(renderer.domElement, 0, 0, FIELD.width, FIELD.height);

  // Clean, sleek Thronefall-style 2D overlay (HP bars, Boss crown, popups, banner, confetti)
  for (const side of ['player', 'enemy']) {
    const camp = state[side];
    const isPlayer = side === 'player';
    const wx = toWorldX(isPlayer ? FIELD.leftCastleX : FIELD.rightCastleX);
    const pt = projectToScreen(wx, 10.2, -0.4);
    const ratio = Math.max(0, camp.hp / camp.maxHp);

    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.fillStyle = 'rgba(15, 22, 34, 0.82)';
    rr(ctx, -64, -9, 128, 16, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = isPlayer ? '#2ec4b6' : '#e63946';
    rr(ctx, -60, -5, Math.max(0, 120 * ratio), 8, 4); ctx.fill();

    ctx.fillStyle = '#f8f4e8';
    ctx.font = '800 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.65)'; ctx.shadowBlur = 4;
    ctx.fillText(`${Math.ceil(camp.hp)} / ${camp.maxHp}`, 0, -15);

    if (camp.turretLevel >= 2) {
      ctx.fillStyle = '#ffe066';
      ctx.font = '900 11px system-ui, sans-serif';
      ctx.fillText('★★ LV.2', 0, 22);
    }
    ctx.restore();
  }

  // Unit damaged HP bars & Boss crowns projected cleanly above each 3D miniature!
  for (const u of state.units) {
    if (u.dead || (!u.isBoss && u.hp >= u.maxHp)) continue;
    const pt = projectToScreen(toWorldX(u.x), 3.4 * u.def.scale + toWorldY(u.z), toWorldZ(u.y));
    const w = u.isBoss ? 68 : 34;
    const h = u.isBoss ? 6 : 4;
    ctx.save();
    if (u.isBoss) {
      ctx.font = '900 13px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe066'; ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 5;
      ctx.fillText('👑 BOSS', pt.x, pt.y - 8);
    }
    ctx.fillStyle = 'rgba(15, 20, 30, 0.85)';
    ctx.fillRect(pt.x - w / 2 - 1, pt.y - 1, w + 2, h + 2);
    ctx.fillStyle = u.isBoss ? '#ff9f1c' : u.side === 'player' ? '#38d9a9' : '#ff595e';
    ctx.fillRect(pt.x - w / 2, pt.y, w * Math.max(0, u.hp / u.maxHp), h);
    ctx.restore();
  }

  // Floating combat callouts projected cleanly!
  for (const pop of state.popups) {
    const pt = projectToScreen(toWorldX(pop.x), 3.5, toWorldZ(Math.max(FIELD.roadTop, Math.min(FIELD.roadBottom, pop.y))));
    const lift = (1 - pop.life / pop.maxLife) * 44;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (pop.life / pop.maxLife) * 1.4);
    ctx.font = `900 ${pop.size}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(10, 14, 24, 0.85)'; ctx.shadowBlur = 6;
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pt.x, pt.y - lift);
    ctx.restore();
  }

  // Victory confetti
  if (state.confetti && state.confetti.length > 0) {
    for (const cf of state.confetti) {
      ctx.save(); ctx.translate(cf.x, cf.y); ctx.rotate(cf.rot);
      ctx.fillStyle = cf.color; ctx.fillRect(-cf.size / 2, -cf.size * 0.35, cf.size, cf.size * 0.7);
      ctx.restore();
    }
  }

  // Sleek frosted-glass center banner
  if (state.banner) {
    const b = state.banner;
    const enter = Math.min(1, (b.duration - b.timer) * 6);
    const exit = Math.min(1, b.timer * 3);
    ctx.save();
    ctx.globalAlpha = Math.min(enter, exit);
    ctx.translate(FIELD.width / 2, 92 - (1 - enter) * 16);
    ctx.font = '900 22px system-ui, sans-serif';
    const w = Math.max(300, ctx.measureText(b.text).width + 56);
    ctx.fillStyle = 'rgba(15, 22, 34, 0.86)';
    ctx.strokeStyle = 'rgba(255, 224, 102, 0.65)';
    ctx.lineWidth = 2;
    rr(ctx, -w / 2, -24, w, 48, 24); ctx.fill(); ctx.stroke();
    ctx.fillStyle = b.color;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(b.text, 0, 1);
    ctx.restore();
  }
}

globalThis.EVO_RENDER = {
  render,
  drawPortrait,
  onReady: (fn) => fn(),
};

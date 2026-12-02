// 1:1 Pure Geometric Vector Renderer for Candidate Style 01: 火柴人 (Stickman Night Battle)
window.EVO_STICKMAN = (() => {
  'use strict';

  const { FIELD, ERAS } = window.EVO_DATA;
  const BLK = '#111722';
  const TEAL = '#1dbba8';
  const TEAL_DK = '#118075';
  const CRIMSON = '#e03c32';
  const CRIMSON_DK = '#a6221b';
  const GOLD = '#f4c552';
  const CREAM = '#f3e6d3';

  const pt = (x, y) => ({ x, y });
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function poly(ctx, pts, fill, stroke = null, lw = 2) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i) ctx.lineTo(pts[i].x, pts[i].y);
      else ctx.moveTo(pts[i].x, pts[i].y);
    }
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  }

  function pine(ctx, x, y, w, h, col1, col2) {
    // Faceted 2-tone geometric pine tree
    poly(ctx, [pt(x, y - h), pt(x + w * 0.5, y), pt(x - w * 0.5, y)], col1);
    poly(ctx, [pt(x, y - h), pt(x + w * 0.5, y), pt(x, y)], col2);
  }

  function autumnTree(ctx, x, y, sc) {
    // Vibrant coral-orange cloud tree matching 01-火柴人 concept 1:1!
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sc, sc);
    ctx.strokeStyle = '#d94d36';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(0, -34);
    ctx.moveTo(0, -22); ctx.lineTo(-12, -32);
    ctx.moveTo(0, -18); ctx.lineTo(13, -30);
    ctx.stroke();

    ctx.fillStyle = '#f16143';
    for (const [cx, cy, r] of [[-14, -40, 17], [14, -40, 18], [0, -56, 21], [2, -36, 15]]) {
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#ff7d59';
    ctx.beginPath(); ctx.arc(-4, -58, 12, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawStage(ctx, tNow) {
    // 1. Deep navy night sky
    const sky = ctx.createLinearGradient(0, 0, 0, 340);
    sky.addColorStop(0, '#0a1c30');
    sky.addColorStop(1, '#153959');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, 355);

    // 2. Layered faceted geometric alpine peaks
    poly(ctx, [pt(0, 260), pt(125, 115), pt(275, 220), pt(415, 72), pt(580, 225), pt(740, 145), pt(905, 68), pt(1080, 215), pt(1210, 108), pt(1280, 185), pt(1280, 340), pt(0, 340)], '#173f61');
    poly(ctx, [pt(125, 115), pt(275, 220), pt(175, 290)], '#112f4a');
    poly(ctx, [pt(415, 72), pt(580, 225), pt(465, 295)], '#12324f');
    poly(ctx, [pt(905, 68), pt(1080, 215), pt(960, 290)], '#11304b');
    poly(ctx, [pt(0, 295), pt(210, 178), pt(440, 275), pt(670, 188), pt(885, 265), pt(1110, 172), pt(1280, 260), pt(1280, 345), pt(0, 345)], '#0f2b44');

    // 3. Dark pine forest silhouette along tree line
    const bgPines = [
      [32, 320, 44, 120], [88, 322, 36, 92], [176, 322, 46, 130], [236, 322, 34, 88],
      [286, 322, 38, 106], [464, 322, 48, 132], [534, 322, 34, 86], [625, 322, 44, 118],
      [698, 322, 36, 94], [912, 322, 42, 116], [988, 322, 50, 134], [1052, 322, 34, 88],
      [1235, 322, 44, 122],
    ];
    for (const [px, py, pw, ph] of bgPines) {
      pine(ctx, px, py, pw, ph, '#0b2236', '#081a2a');
    }

    // 4. Two iconic vibrant coral-orange autumn trees (1:1 placement!)
    autumnTree(ctx, 364, 318, 1.05);
    autumnTree(ctx, 816, 318, 1.05);

    // 5. Crisp pale-ice-blue low stone parapet blocks
    const wallBlocks = [
      [240, 345], [392, 515], [552, 650], [685, 780], [818, 945], [985, 1068],
    ];
    for (const [x0, x1] of wallBlocks) {
      poly(ctx, [pt(x0, 312), pt(x1, 312), pt(x1, 322), pt(x0, 322)], '#e2eef5');
      poly(ctx, [pt(x0, 322), pt(x1, 322), pt(x1, 338), pt(x0, 338)], '#8ba8bc');
    }

    // 6. 4 geometric black pillar lanterns with glowing diamond flames
    const lanterns = [302, 535, 795, 965];
    for (let i = 0; i < lanterns.length; i++) {
      const lx = lanterns[i];
      const fl = 0.88 + Math.sin(tNow * 9 + i * 1.8) * 0.12;
      // Soft golden glow halo
      const g = ctx.createRadialGradient(lx, 294, 3, lx, 294, 32 * fl);
      g.addColorStop(0, 'rgba(255, 224, 128, 0.55)');
      g.addColorStop(1, 'rgba(255, 190, 75, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(lx, 294, 32 * fl, 0, Math.PI * 2); ctx.fill();

      // Pillar
      ctx.fillStyle = '#111d2c';
      ctx.fillRect(lx - 7, 304, 14, 36);
      ctx.fillStyle = '#24364a';
      ctx.fillRect(lx - 10, 301, 20, 5);
      // Glowing diamond flame
      poly(ctx, [pt(lx, 281), pt(lx + 11, 293), pt(lx, 302), pt(lx - 11, 293)], '#f4b544');
      poly(ctx, [pt(lx, 285), pt(lx + 6, 293), pt(lx, 299), pt(lx - 6, 293)], '#fff4c4');
    }

    // 7. Wide bright cream-sand road (1:1 bright contrast for pure-black stickmen!)
    ctx.fillStyle = CREAM;
    ctx.fillRect(0, 336, FIELD.width, 166);
    // Crisp flat taupe-grey stepping flagstones across the road
    const stones = [
      [256, 376, 16, 7], [344, 412, 22, 9], [420, 368, 18, 7], [492, 444, 24, 9],
      [564, 386, 18, 8], [648, 428, 26, 10], [720, 372, 16, 7], [786, 452, 22, 9],
      [855, 396, 20, 8], [932, 434, 24, 9], [1004, 376, 18, 7], [308, 466, 20, 8],
      [444, 476, 18, 7], [608, 472, 22, 9], [748, 478, 18, 7], [890, 470, 20, 8],
    ];
    ctx.fillStyle = '#858a91';
    for (const [sx, sy, rw, rh] of stones) {
      poly(ctx, [
        pt(sx - rw, sy), pt(sx - rw * 0.45, sy - rh), pt(sx + rw * 0.55, sy - rh * 0.9),
        pt(sx + rw, sy + rh * 0.1), pt(sx + rw * 0.45, sy + rh), pt(sx - rw * 0.55, sy + rh * 0.85),
      ], '#838890');
    }

    // 8. Midnight-navy river + faceted blue boulders + 3 iconic center river stones + 2 bright teal pines!
    ctx.fillStyle = '#091b2e';
    ctx.fillRect(0, 502, FIELD.width, FIELD.height - 502);
    // Subtle dark water band
    ctx.fillStyle = '#0f2840';
    ctx.fillRect(0, 502, FIELD.width, 28);

    // 3 iconic rounded faceted river stones center-bottom!
    for (const rx of [496, 558, 620]) {
      poly(ctx, [pt(rx - 26, 536), pt(rx - 14, 518), pt(rx + 12, 518), pt(rx + 26, 534), pt(rx + 18, 550), pt(rx - 18, 550)], '#6d889b');
      poly(ctx, [pt(rx - 26, 536), pt(rx + 26, 534), pt(rx + 18, 550), pt(rx - 18, 550)], '#314c63');
    }

    // Faceted foreground rocks framing bottom foreground (leave bottom-left & right pines for drawForeground so they sit IN FRONT of castle edges, never like green pedestals!)
    poly(ctx, [pt(0, 560), pt(96, 538), pt(220, 575), pt(260, 620), pt(0, 620)], '#132e47');
    poly(ctx, [pt(130, 590), pt(210, 550), pt(315, 588), pt(265, 645), pt(120, 645)], '#1f4564');
    poly(ctx, [pt(690, 595), pt(760, 548), pt(870, 585), pt(840, 645), pt(660, 645)], '#1c405e');
    poly(ctx, [pt(1020, 580), pt(1155, 542), pt(1280, 568), pt(1280, 650), pt(985, 650)], '#132e47');
  }

  function drawForeground(ctx) {
    // 2 bright teal-emerald foreground corner pine trees framing the outer corners IN FRONT of castle bases!
    pine(ctx, 44, 540, 64, 122, '#159182', '#0b5e57');
    pine(ctx, 1236, 544, 68, 128, '#159182', '#0b5e57');
  }

  function drawCastle(ctx, state, side, tNow) {
    const camp = state[side];
    const isPlayer = side === 'player';
    const baseX = isPlayer ? FIELD.leftCastleX : FIELD.rightCastleX;
    const baseY = 484;
    const dir = isPlayer ? 1 : -1;
    const era = camp.era;
    const pop = camp.castlePop;
    const scaleY = 1 + Math.sin(pop * Math.PI * 2.6) * pop * 0.24;
    const scaleX = 1 - Math.sin(pop * Math.PI * 2.6) * pop * 0.14;

    ctx.save();
    ctx.translate(baseX, baseY);
    ctx.scale(scaleX, scaleY);
    if (camp.castleHitFlash > 0) ctx.translate((Math.random() - 0.5) * 7, 0);

    if (isPlayer) {
      if (era === 0) {
        // 1:1 Geometric Stone Cave with flat slab roof, carved swirl rune, glowing door & teal flag!
        poly(ctx, [pt(-140, 0), pt(-140, -155), pt(-60, -186), pt(25, -178), pt(80, -142), pt(92, -4), pt(-140, 0)], '#9aaec0');
        poly(ctx, [pt(-140, -135), pt(-40, -162), pt(48, -142), pt(20, -110), pt(-140, -110)], '#cbd9e4');
        poly(ctx, [pt(-140, -110), pt(20, -110), pt(20, 0), pt(-140, 0)], '#586d80');
        // Flat roof slab
        poly(ctx, [pt(-114, -142), pt(-15, -164), pt(38, -142), pt(-56, -124)], '#7d695b');
        // Glowing orange doorway
        poly(ctx, [pt(16, -110), pt(68, -132), pt(84, -4), pt(24, 0)], '#1c2432');
        poly(ctx, [pt(28, -98), pt(64, -116), pt(74, -8), pt(34, -4)], '#ff7034');
        poly(ctx, [pt(40, -82), pt(62, -94), pt(68, -12), pt(44, -8)], '#ffd166');
        // Front monolith rock with carved tribal spiral rune (01-石器守门!)
        poly(ctx, [pt(-136, 12), pt(-118, -92), pt(-42, -96), pt(-8, -28), pt(-22, 16)], '#b6c5d1');
        poly(ctx, [pt(-78, -94), pt(-42, -96), pt(-8, -28), pt(-22, 16), pt(-64, 14)], '#8598a8');
        ctx.strokeStyle = '#dde7ef'; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.arc(-72, -42, 15, 0, Math.PI * 1.65); ctx.stroke();
        ctx.beginPath(); ctx.arc(-72, -42, 7, 0.3, Math.PI * 1.8); ctx.stroke();
        // Teal flag on pole
        ctx.strokeStyle = BLK; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(-64, -142); ctx.lineTo(-78, -225); ctx.stroke();
        poly(ctx, [pt(-78, -222), pt(0, -238), pt(6, -198), pt(-70, -182)], TEAL);
      } else if (era === 1) {
        // 1:1 Bronze Age Turquoise-Bronze Riveted Fort (02-青铜推进!)
        poly(ctx, [pt(-136, 0), pt(-124, -138), pt(78, -138), pt(92, 0)], '#2e887e');
        poly(ctx, [pt(-126, -138), pt(-112, -166), pt(68, -166), pt(80, -138)], '#42a898');
        // Golden trim band + bronze rivets
        ctx.fillStyle = GOLD;
        ctx.fillRect(-124, -144, 206, 12);
        for (const rx of [-108, -76, -42, -8, 26, 58]) {
          ctx.fillStyle = '#ffe58f'; ctx.beginPath(); ctx.arc(rx, -138, 4.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#d9a438'; ctx.beginPath(); ctx.arc(rx + 6, -98, 4, 0, Math.PI * 2); ctx.fill();
        }
        // Glowing golden gate
        poly(ctx, [pt(12, -112), pt(72, -124), pt(82, 0), pt(18, 0)], '#1c2432');
        poly(ctx, [pt(24, -98), pt(64, -108), pt(72, -4), pt(28, -4)], '#ff9442');
        poly(ctx, [pt(34, -84), pt(58, -90), pt(64, -8), pt(38, -8)], '#ffd978');
        // Teal flag
        ctx.strokeStyle = BLK; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(-62, -166); ctx.lineTo(-74, -232); ctx.stroke();
        poly(ctx, [pt(-74, -228), pt(-4, -242), pt(2, -204), pt(-68, -192)], TEAL);
      } else {
        // 1:1 Gunpowder Age Blue-Grey Crenellated Stone Bastion with Teal Bomb Banner (03-火药反推!)
        poly(ctx, [pt(-138, 0), pt(-138, -158), pt(88, -158), pt(94, 0)], '#4b6b84');
        poly(ctx, [pt(-138, -158), pt(-138, -180), pt(88, -180), pt(88, -158)], '#8ba8bf');
        // Crenellations
        for (const cx of [-132, -84, -36, 12, 56]) {
          ctx.fillStyle = '#a8c2d6'; ctx.fillRect(cx, -194, 30, 16);
        }
        // Glowing iron-barred gate
        poly(ctx, [pt(18, -112), pt(76, -122), pt(82, 0), pt(20, 0)], '#16202e');
        poly(ctx, [pt(28, -100), pt(68, -108), pt(72, -4), pt(30, -4)], '#ff8836');
        // Hanging teal banner with white bomb emblem
        poly(ctx, [pt(-94, -138), pt(-32, -138), pt(-32, -52), pt(-63, -36), pt(-94, -52)], TEAL, BLK, 2.4);
        ctx.fillStyle = '#fff8e8'; ctx.beginPath(); ctx.arc(-63, -84, 11, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fff8e8'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(-63, -95); ctx.lineTo(-56, -108); ctx.stroke();
        // Teal flag
        ctx.strokeStyle = BLK; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(-62, -180); ctx.lineTo(-70, -242); ctx.stroke();
        poly(ctx, [pt(-70, -238), pt(0, -248), pt(4, -214), pt(-66, -206)], TEAL);
      }
    } else {
      // Right Enemy Fortress: Era 0 Crimson Cave | Era 1 Red-Gold Bronze Keep | Era 2 Dark-Brick Red-Trim Cannon Keep!
      if (era === 0) {
        poly(ctx, [pt(-92, 0), pt(-78, -142), pt(-10, -182), pt(78, -186), pt(140, -145), pt(140, 0)], '#6a2b32');
        poly(ctx, [pt(-78, -142), pt(-10, -182), pt(78, -186), pt(140, -145), pt(40, -118)], '#9e3838');
        poly(ctx, [pt(-78, -102), pt(-22, -120), pt(-16, 0), pt(-84, 0)], '#161b26');
        poly(ctx, [pt(-68, -92), pt(-32, -104), pt(-28, -6), pt(-72, -4)], '#ff7a33');
      } else if (era === 1) {
        // Exact 1:1 Stepped Crimson-Gold Riveted Bronze Keep (01-石器守门 / 03-火药反推!)
        poly(ctx, [pt(-110, 0), pt(-92, -96), pt(140, -96), pt(140, 0)], '#b1221b');
        poly(ctx, [pt(-94, -96), pt(-72, -152), pt(140, -152), pt(140, -96)], CRIMSON);
        poly(ctx, [pt(-56, -152), pt(-34, -186), pt(140, -186), pt(140, -152)], '#f24b3a');
        ctx.fillStyle = GOLD;
        ctx.fillRect(-88, -104, 228, 12);
        for (const rx of [-70, -34, 4, 42, 80]) {
          ctx.fillStyle = '#ffe58f'; ctx.beginPath(); ctx.arc(rx, -98, 4.2, 0, Math.PI * 2); ctx.fill();
        }
        poly(ctx, [pt(-96, -8), pt(-78, -112), pt(-28, -90), pt(-46, 4)], '#18202c');
        poly(ctx, [pt(-84, -14), pt(-70, -98), pt(-38, -82), pt(-52, -4)], '#ff6f31');
        poly(ctx, [pt(-76, -24), pt(-66, -84), pt(-46, -74), pt(-56, -14)], '#ffd269');
      } else {
        // 1:1 Gunpowder Age Dark Iron-Brick Fortress with Vermilion Trim (02-青铜推进!)
        poly(ctx, [pt(-112, 0), pt(-96, -102), pt(140, -102), pt(140, 0)], '#2a3342');
        poly(ctx, [pt(-94, -102), pt(-76, -158), pt(140, -158), pt(140, -102)], '#394558');
        poly(ctx, [pt(-62, -158), pt(-42, -186), pt(140, -186), pt(140, -158)], '#4c5b72');
        // Bright crimson horizontal battle-bands
        ctx.fillStyle = CRIMSON;
        ctx.fillRect(-94, -112, 234, 14);
        ctx.fillRect(-72, -166, 212, 12);
        poly(ctx, [pt(-96, -8), pt(-78, -112), pt(-28, -90), pt(-46, 4)], '#131922');
        poly(ctx, [pt(-84, -14), pt(-70, -98), pt(-38, -82), pt(-52, -4)], '#ff8636');
        poly(ctx, [pt(-76, -24), pt(-66, -84), pt(-46, -74), pt(-56, -14)], '#ffe082');
      }
    }

    // 1:1 Flat-Vector Rooftop Defense Weapon (Catapult / Ballista / Cannon)
    if (camp.turretEra >= 0) {
      const recoil = camp.turretRecoil;
      const lv2 = camp.turretLevel >= 2 ? 1.14 : 1.0;
      const roofY = isPlayer ? (era === 0 ? -152 : -186) : (era === 0 ? -172 : -186);
      const roofX = isPlayer ? -32 : 34;
      ctx.save();
      ctx.translate(roofX - dir * recoil * 12, roofY - recoil * 3);
      ctx.scale(dir * lv2, lv2);
      ctx.rotate(-recoil * 0.22);
      drawVectorTurret(ctx, camp.turretEra);
      ctx.restore();
    } else if (isPlayer && state.phase === 'playing') {
      // Subtle silent golden spark shimmer on empty roof pad when turret is affordable (no cluttered English pill!)
      const cost = window.EVO_ENGINE.getTurretCost(state);
      if (cost !== null && camp.energy >= cost) {
        const pulse = 0.45 + Math.sin(tNow * 5.5) * 0.35;
        ctx.save();
        ctx.translate(-32, era === 0 ? -158 : -190);
        ctx.globalAlpha = pulse;
        ctx.fillStyle = '#ffe588';
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          const rad = i % 2 === 0 ? 11 : 4.2;
          if (i) ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }

    ctx.restore();
  }

  function drawVectorTurret(ctx, tEra) {
    ctx.strokeStyle = BLK;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (tEra === 0) {
      // Bold flat-shaded geometric Catapult (1:1!)
      ctx.fillStyle = '#c8874b';
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.rect(-36, -12, 72, 12); ctx.fill(); ctx.stroke();
      poly(ctx, [pt(-20, -12), pt(-6, -48), pt(12, -48), pt(24, -12)], '#b3723b', BLK, 3.5);
      // Throwing arm + rock
      ctx.lineWidth = 7; ctx.strokeStyle = BLK;
      ctx.beginPath(); ctx.moveTo(6, -24); ctx.lineTo(-34, -56); ctx.stroke();
      ctx.lineWidth = 3.5; ctx.strokeStyle = '#d9995a';
      ctx.beginPath(); ctx.moveTo(6, -24); ctx.lineTo(-34, -56); ctx.stroke();
      ctx.fillStyle = '#d8e0e8'; ctx.strokeStyle = BLK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(-38, -58, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      for (const wx of [-22, 22]) {
        ctx.fillStyle = '#8b572e'; ctx.beginPath(); ctx.arc(wx, 2, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = BLK; ctx.beginPath(); ctx.arc(wx, 2, 3.5, 0, Math.PI * 2); ctx.fill();
      }
    } else if (tEra === 1) {
      // Bold Geometric Bronze Ballista
      poly(ctx, [pt(-14, 0), pt(-8, -28), pt(8, -28), pt(14, 0)], '#c89232', BLK, 3);
      poly(ctx, [pt(-34, -30), pt(34, -30), pt(34, -20), pt(-34, -20)], '#f0be4d', BLK, 3);
      ctx.strokeStyle = BLK; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(8, -54); ctx.quadraticCurveTo(28, -26, 8, 0); ctx.stroke();
      ctx.strokeStyle = GOLD; ctx.lineWidth = 3.5; ctx.stroke();
      ctx.strokeStyle = '#ffe588'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-24, -25); ctx.lineTo(44, -25); ctx.stroke();
    } else {
      // Bold Geometric Black-Powder Cannon
      poly(ctx, [pt(-28, -8), pt(24, -8), pt(20, 4), pt(-32, 4)], '#8c5630', BLK, 3);
      poly(ctx, [pt(-26, -30), pt(40, -38), pt(44, -18), pt(-22, -12)], '#333d4f', BLK, 3.5);
      ctx.fillStyle = GOLD;
      ctx.fillRect(-10, -30, 6, 17);
      ctx.fillRect(16, -34, 6, 18);
      ctx.fillStyle = '#a5693d'; ctx.strokeStyle = BLK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(-4, 2, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }

  function drawStickmanCore(ctx, opts) {
    const {
      unitId, side, eraIndex, weapon, isBoss,
      moving, walkPhase, wind, strike, time, uid, outlineWhite,
    } = opts;
    const isPlayer = side === 'player';
    const teamCol = isPlayer ? TEAL : CRIMSON;
    const bodyCol = outlineWhite ? '#f4f7fa' : BLK;
    const isHeavy = unitId === 'brute' || unitId === 'axeman' || unitId === 'grenadier';
    const walk = moving ? Math.sin(walkPhase) : 0;
    const bob = moving ? Math.abs(walk) * 4 : 0;
    const lean = (moving ? 8 : 2) - wind * 10 + strike * 14;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 1. Era-matched Silhouette Capes / Tribal Fur (04-剪影对照 & 01/02/03时代战场!)
    if (!outlineWhite) {
      const wave = Math.sin(time * 11 + uid * 1.5) * 5;
      if (eraIndex === 0 && isPlayer) {
        // Jagged tribal teal fur mantle on back (04-剪影对照!)
        poly(ctx, [
          pt(lean - 3, -43 - bob),
          pt(lean - 18, -40 - bob),
          pt(lean - 26, -28 - bob + wave * 0.4),
          pt(lean - 18, -26 - bob),
          pt(lean - 23, -18 - bob + wave * 0.4),
          pt(lean - 6, -24 - bob),
        ], TEAL_DK);
      } else if (!isPlayer || eraIndex >= 1) {
        // Flowing waist-sash / hero cape!
        poly(ctx, [
          pt(lean - 2, -40 - bob),
          pt(lean - 24, -44 - bob + wave * 0.6),
          pt(lean - 38, -34 - bob + wave),
          pt(lean - 25, -30 - bob + wave * 0.4),
          pt(lean - 4, -33 - bob),
        ], teamCol);
      }
    }

    // 2. Pumping articulated stick legs!
    const hip = pt(lean * 0.4, -22 - bob);
    for (const leg of [-1, 1]) {
      const stride = leg * walk * (isHeavy ? 14 : 18);
      const lift = Math.max(0, Math.cos(walkPhase) * leg) * (moving ? 10 : 0);
      const knee = pt(hip.x + stride * 0.55 + 4, -12 - lift * 0.5);
      const foot = pt(hip.x + stride + leg * 6, -lift);
      ctx.strokeStyle = bodyCol;
      ctx.lineWidth = isHeavy ? 6.2 : 5.0;
      ctx.beginPath();
      ctx.moveTo(hip.x, hip.y); ctx.lineTo(knee.x, knee.y); ctx.lineTo(foot.x, foot.y);
      ctx.stroke();
    }

    // 3. Stick spine + iconic team waistcloth/tunic!
    const neck = pt(lean, -44 - bob);
    ctx.strokeStyle = bodyCol;
    ctx.lineWidth = isHeavy ? 7.0 : 5.8;
    ctx.beginPath(); ctx.moveTo(hip.x, hip.y); ctx.lineTo(neck.x, neck.y); ctx.stroke();

    // Teal loincloth (Player) or Crimson waist wrap (Enemy) — 1:1 signature detail!
    poly(ctx, [
      pt(hip.x - 8, hip.y - 6),
      pt(hip.x + 9, hip.y - 6),
      pt(hip.x + 12, hip.y + 6),
      pt(hip.x - 10, hip.y + 5),
    ], teamCol, outlineWhite ? null : BLK, 1.8);

    // Crisp warm-cream silhouette head for 07 frameless bottom bar (outlineWhite=true) or matte-black in battle!
    const headX = neck.x + 2;
    const headY = neck.y - 10;
    ctx.fillStyle = outlineWhite ? '#f7ebd1' : BLK;
    ctx.beginPath(); ctx.arc(headX, headY, isHeavy ? 11.5 : 10.2, 0, Math.PI * 2); ctx.fill();

    if (eraIndex === 0 && !outlineWhite) {
      // Spiky tribal ponytail + tiny bone hair-tie (04-剪影对照!)
      poly(ctx, [pt(headX - 6, headY - 8), pt(headX - 18, headY - 19), pt(headX - 9, headY - 14), pt(headX - 16, headY - 9)], BLK);
      ctx.strokeStyle = '#f2dfc2'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(headX - 12, headY - 12); ctx.lineTo(headX - 4, headY - 14); ctx.stroke();
    } else if (eraIndex === 1 && !outlineWhite) {
      // Crisp crested bronze helm
      poly(ctx, [pt(headX - 8, headY - 8), pt(headX + 4, headY - 17), pt(headX + 10, headY - 8)], teamCol);
    } else if (eraIndex === 2 && !outlineWhite) {
      // Jaunty tricorn hat with gold trim (02-青铜推进!)
      poly(ctx, [pt(headX - 15, headY - 6), pt(headX + 2, headY - 18), pt(headX + 15, headY - 6)], '#2a3342', GOLD, 1.8);
    }
    if (isBoss) {
      poly(ctx, [pt(headX - 9, headY - 12), pt(headX - 11, headY - 24), pt(headX, headY - 17), pt(headX + 11, headY - 24), pt(headX + 9, headY - 12)], GOLD);
    }

    // 5. Kinetic Arms & Geometric Weapons!
    const sh = pt(neck.x, neck.y + 4);
    const armAng = -0.35 - wind * 1.45 + strike * 1.35;
    const hand = pt(
      sh.x + Math.cos(armAng) * 20,
      sh.y + Math.sin(armAng) * 20
    );
    const offHand = pt(sh.x - 10 - walk * 6, sh.y + 13);

    ctx.strokeStyle = bodyCol;
    ctx.lineWidth = isHeavy ? 5.6 : 4.5;
    ctx.beginPath(); ctx.moveTo(sh.x, sh.y); ctx.lineTo(offHand.x, offHand.y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sh.x, sh.y); ctx.lineTo(hand.x, hand.y); ctx.stroke();

    // Draw crisp geometric weapon matching 01-火柴人!
    ctx.save();
    if (weapon === 'club') {
      ctx.translate(hand.x, hand.y); ctx.rotate(armAng);
      poly(ctx, [pt(-2, -2), pt(22, -7), pt(28, 0), pt(22, 7), pt(-2, 2)], outlineWhite ? '#dda064' : '#8a5836', BLK, 2.0);
    } else if (weapon === 'maul') {
      ctx.translate(hand.x, hand.y); ctx.rotate(armAng - 0.08);
      ctx.strokeStyle = outlineWhite ? '#cfa06e' : bodyCol; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(24, 0); ctx.stroke();
      poly(ctx, [pt(16, -12), pt(34, -10), pt(36, 9), pt(16, 11)], '#dce4ec', BLK, 2.2);
      poly(ctx, [pt(22, -11), pt(34, -10), pt(36, 9), pt(22, 10)], '#96a5b4');
    } else if (weapon === 'sling') {
      const spin = time * 12 + wind * 8;
      ctx.strokeStyle = outlineWhite ? '#f4c652' : '#26384c';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(hand.x + 8, hand.y - 6, 17, 7, -0.25, 0, Math.PI * 1.72);
      ctx.stroke();
      ctx.fillStyle = '#e8eff7';
      ctx.beginPath(); ctx.arc(hand.x + 8 + Math.cos(spin) * 15, hand.y - 6 + Math.sin(spin) * 7, 4.5, 0, Math.PI * 2); ctx.fill();
    } else if (weapon === 'sword') {
      // Square Crimson/Teal Shield with white diamond dot (1:1!)
      poly(ctx, [pt(sh.x + 4, sh.y - 2), pt(sh.x + 26, sh.y - 6), pt(sh.x + 28, sh.y + 18), pt(sh.x + 6, sh.y + 22)], teamCol, BLK, 2.6);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sh.x + 16, sh.y + 8, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.translate(hand.x, hand.y); ctx.rotate(armAng);
      poly(ctx, [pt(0, -3), pt(24, -2), pt(30, 0), pt(24, 2), pt(0, 3)], '#e6edf4', BLK, 2);
    } else if (weapon === 'bow') {
      ctx.strokeStyle = outlineWhite ? '#f4f7fa' : GOLD; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(sh.x + 14, sh.y - 20); ctx.quadraticCurveTo(sh.x + 30, sh.y, sh.x + 14, sh.y + 20); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(sh.x + 14, sh.y - 20); ctx.lineTo(sh.x + 6 - wind * 10, sh.y); ctx.lineTo(sh.x + 14, sh.y + 20); ctx.stroke();
    } else if (weapon === 'greataxe') {
      ctx.translate(hand.x, hand.y); ctx.rotate(armAng);
      ctx.strokeStyle = bodyCol; ctx.lineWidth = 4.2;
      ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(30, 0); ctx.stroke();
      poly(ctx, [pt(18, -14), pt(34, -10), pt(34, 10), pt(18, 14)], GOLD, BLK, 2.4);
    } else if (weapon === 'pike') {
      ctx.translate(hand.x, hand.y); ctx.rotate(-0.15 + strike * 0.25);
      ctx.strokeStyle = bodyCol; ctx.lineWidth = 3.8;
      ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(44, 0); ctx.stroke();
      poly(ctx, [pt(38, -4), pt(54, 0), pt(38, 4)], '#e6edf4', BLK, 2);
    } else if (weapon === 'musket') {
      ctx.translate(sh.x + 8, sh.y + 2); ctx.rotate(-strike * 0.2);
      ctx.strokeStyle = outlineWhite ? '#f4f7fa' : '#4a3525'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(-8, 4); ctx.lineTo(18, 0); ctx.stroke();
      ctx.strokeStyle = outlineWhite ? '#f4f7fa' : '#1b2638'; ctx.lineWidth = 3.6;
      ctx.beginPath(); ctx.moveTo(4, -2); ctx.lineTo(38, -2); ctx.stroke();
    } else if (weapon === 'bomb') {
      ctx.fillStyle = outlineWhite ? '#f4f7fa' : '#1b202b';
      ctx.beginPath(); ctx.arc(hand.x + 6, hand.y - 4, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff9838';
      ctx.beginPath(); ctx.arc(hand.x + 11, hand.y - 13, 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawUnit(ctx, u, state) {
    const dir = u.side === 'player' ? 1 : -1;
    const roadT = clamp((u.y - FIELD.roadTop) / (FIELD.roadBottom - FIELD.roadTop), 0, 1);
    const persp = 0.88 + roadT * 0.20;
    const sc = 0.96 * u.def.scale * persp * (u.isBoss ? 1.2 : 1.0);
    const wind = u.windup > 0 && u.windupMax > 0 ? clamp(1 - u.windup / u.windupMax, 0, 1) : 0;
    const strike = u.attackAnim > 0 && u.attackAnimMax > 0 ? clamp(u.attackAnim / u.attackAnimMax, 0, 1) : 0;
    const fall = u.dead ? clamp(1 - (u.deadTimer || 0) / 0.65, 0, 1) : 0;
    const alpha = u.dead ? clamp((u.deadTimer || 0) / 0.38, 0, 1) : 1;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(u.x, u.y - (u.z || 0));
    ctx.scale(dir * sc, sc);
    ctx.rotate(-fall * 1.4);

    drawStickmanCore(ctx, {
      unitId: u.def.id,
      side: u.side,
      eraIndex: u.def.eraIndex ?? 0,
      weapon: u.def.weapon,
      isBoss: !!u.isBoss,
      moving: !!u.isMoving,
      walkPhase: u.walkPhase || 0,
      wind,
      strike,
      time: state.time || 0,
      uid: u.uid || 1,
      outlineWhite: u.hitFlash > 0,
    });

    // Crisp white comic impact burst lines on strike (1:1 matching 01-火柴人 doorway sparks!)
    if (strike > 0.35 && u.def.role !== 'ranged') {
      ctx.strokeStyle = '#fffef0';
      ctx.lineWidth = 3.2;
      for (const [a, len] of [[-0.9, 18], [-0.35, 22], [0.25, 16]]) {
        ctx.beginPath();
        ctx.moveTo(26 + Math.cos(a) * 8, -36 + Math.sin(a) * 8);
        ctx.lineTo(26 + Math.cos(a) * (8 + len), -36 + Math.sin(a) * (8 + len));
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  function drawPortrait(canvas, unitId) {
    if (!canvas) return false;
    const def = window.EVO_DATA.getUnitDef(unitId);
    if (!def) return false;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    // Generous headroom so Club, Sling loop, and Stone Maul NEVER clip at top edge!
    const sc = h / 102;
    ctx.translate(w * 0.40, h * 0.96);
    ctx.scale(sc, sc);
    drawStickmanCore(ctx, {
      unitId: def.id,
      side: 'player',
      eraIndex: def.eraIndex ?? 0,
      weapon: def.weapon,
      isBoss: false,
      moving: true,
      walkPhase: 0.72,
      wind: def.weapon === 'maul' ? 0.14 : 0.18,
      strike: 0,
      time: 0.25,
      uid: 2,
      outlineWhite: true,
    });
    ctx.restore();
    return true;
  }

  return { drawStage, drawForeground, drawCastle, drawUnit, drawPortrait };
})();

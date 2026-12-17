// Pure 03-钢笔线描 (Antique Fountain-Pen & Watercolor Parchment Sketchbook) 2200px Scrollable 7-Era Renderer
window.EVO_RENDER = (() => {
  'use strict';

  const { FIELD, ERAS, getTurretDef } = window.EVO_DATA;
  const CHIBI = window.EVO_CHIBI;
  const INK = '#241b17';
  const PAPER = '#f6ecd4';
  const PAPER_SH = '#dfd0af';
  const GOLD = '#dfad45';
  const GOLD_LT = '#f6d87a';
  const VERMILION = '#c94034';
  const TEAL = '#2e9c92';
  const CYAN_LT = '#7ce8df';

  const ASSET_LIST = [
    ['pen_bg_wide', 'assets/styles/pen/bg_wide.jpg'],
    ['pen_bg', 'assets/styles/pen/bg.jpg'],
    // ALL 7 Era Hand-Inked Castles (Both Player & Enemy — ZERO geometric Canvas castles!)
    ['pen_castle_p_0', 'assets/styles/pen/castle_p_0.png'],
    ['pen_castle_p_1', 'assets/styles/pen/castle_p_1.png'],
    ['pen_castle_p_2', 'assets/styles/pen/castle_p_2.png'],
    ['pen_castle_p_3', 'assets/styles/pen/castle_p_3.png'],
    ['pen_castle_p_4', 'assets/styles/pen/castle_p_4.png'],
    ['pen_castle_p_5', 'assets/styles/pen/castle_p_5.png'],
    ['pen_castle_p_6', 'assets/styles/pen/castle_p_6.png'],
    ['pen_castle_e_0', 'assets/styles/pen/castle_e_0.png'],
    ['pen_castle_e_1', 'assets/styles/pen/castle_e_1.png'],
    ['pen_castle_e_2', 'assets/styles/pen/castle_e_2.png'],
    ['pen_castle_e_3', 'assets/styles/pen/castle_e_3.png'],
    ['pen_castle_e_4', 'assets/styles/pen/castle_e_4.png'],
    ['pen_castle_e_5', 'assets/styles/pen/castle_e_5.png'],
    ['pen_castle_e_6', 'assets/styles/pen/castle_e_6.png'],
    // Hand-inked Modular Upward Wooden Watchtower Tier + Rooftop Turrets + Stage Signature Props
    ['pen_tower_tier', 'assets/styles/pen/tower_tier.png'],
    ['pen_turret_0', 'assets/styles/pen/turret_0.png'],
    ['pen_turret_1', 'assets/styles/pen/turret_1.png'],
    ['pen_turret_2', 'assets/styles/pen/turret_2.png'],
    ['pen_prop_steam_tower', 'assets/styles/pen/prop_steam_tower.png'],
    ['pen_prop_sun_obelisk', 'assets/styles/pen/prop_sun_obelisk.png'],
    ['pen_prop_supply_crate', 'assets/styles/pen/prop_supply_crate.png'],
    ['pen_prop_supply_box', 'assets/styles/pen/prop_supply_box.png'],
  ];

  const sprites = {};
  const flashCache = {};
  const readyCallbacks = [];
  let loadedCount = 0;

  function buildFlash(key, img) {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#fff9e8';
    g.fillRect(0, 0, c.width, c.height);
    flashCache[key] = c;
  }

  for (const [key, src] of ASSET_LIST) {
    const img = new Image();
    img.onload = () => {
      sprites[key] = img;
      if (key.startsWith('pen_castle_') || key.startsWith('pen_turret_')) {
        buildFlash(key, img);
      }
      loadedCount++;
      if (loadedCount === ASSET_LIST.length) readyCallbacks.forEach(fn => fn());
    };
    img.onerror = () => {
      loadedCount++;
      if (loadedCount === ASSET_LIST.length) readyCallbacks.forEach(fn => fn());
    };
    img.src = src;
  }

  if (CHIBI) CHIBI.onReady(() => readyCallbacks.forEach(fn => fn()));

  function onReady(fn) {
    readyCallbacks.push(fn);
    if (loadedCount === ASSET_LIST.length) fn();
    if (CHIBI) CHIBI.onReady(fn);
  }

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function poly(ctx, pts, fill, stroke = INK, lw = 2.6) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i) ctx.lineTo(pts[i][0], pts[i][1]);
      else ctx.moveTo(pts[i][0], pts[i][1]);
    }
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  }

  // Exact world-space coordinates for the 3 UPWARD-STACKED turret tower tiers!
  // Compact 50px vertical tiers ensure ALL 3 stacked turrets + star badges stay 100% inside the 720p viewport on EVERY era!
  function getTurretSlotPos(side, slotIdx) {
    const isPlayer = side === 'player';
    const baseX = isPlayer ? FIELD.leftCastleX : FIELD.rightCastleX;
    const baseY = 486;
    const dir = isPlayer ? 1 : -1;
    if (slotIdx === 0) return { x: baseX + dir * 2, y: baseY - 204 };
    if (slotIdx === 1) return { x: baseX + dir * 2, y: baseY - 254 };
    return { x: baseX + dir * 2, y: baseY - 304 };
  }

  // =========================================================================
  // 7-ERA CASTLE ARCHITECTURE (Real PNGs for Eras 0, 1, 3 + Hand-Inked Pen
  // Architecture for Era 2 天守阁, Era 4 钢铁碉堡, Era 5 现代掩体, Era 6 浮空鸟居)
  // =========================================================================
  function drawVectorCastle(ctx, era, isPlayer, tNow) {
    const teamCol = isPlayer ? TEAL : VERMILION;
    const accentRoof = isPlayer ? '#3d5863' : '#5e3236';

    if (era === 2) {
      // Era 2: 战国·天守阁 (Sengoku Japanese Castle Keep on Stone Ishigaki Base!)
      poly(ctx, [[-86, 6], [-64, -72], [64, -72], [86, 6]], '#a49b8a', INK, 3.0);
      // Stone masonry courses
      ctx.strokeStyle = 'rgba(36,27,23,0.34)'; ctx.lineWidth = 1.6;
      for (let ry = -56; ry <= -12; ry += 16) {
        const w = 66 + ((ry + 72) / 78) * 18;
        ctx.beginPath(); ctx.moveTo(-w, ry); ctx.lineTo(w, ry); ctx.stroke();
      }
      // Arched timber gate
      poly(ctx, [[-20, 6], [-18, -42], [18, -42], [20, 6]], '#4a3228', INK, 2.6);
      // 1st floor white plaster wall + curved roof
      poly(ctx, [[-56, -72], [-52, -118], [52, -118], [56, -72]], PAPER, INK, 2.8);
      poly(ctx, [[-76, -112], [-56, -130], [56, -130], [76, -112], [64, -108], [-64, -108]], accentRoof, INK, 2.8);
      // 2nd floor + curved roof
      poly(ctx, [[-40, -130], [-36, -166], [36, -166], [40, -130]], PAPER, INK, 2.8);
      poly(ctx, [[-58, -162], [-38, -178], [38, -178], [58, -162], [46, -158], [-46, -158]], accentRoof, INK, 2.8);
      // Top Tenshu roof + golden shachihoko finials
      poly(ctx, [[-26, -178], [-22, -206], [22, -206], [26, -178]], PAPER_SH, INK, 2.6);
      poly(ctx, [[-42, -202], [0, -226], [42, -202], [30, -198], [-30, -198]], accentRoof, INK, 2.8);
      // Golden finials
      ctx.fillStyle = GOLD_LT; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(-20, -214, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(20, -214, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Clan flag banner on front wall
      poly(ctx, [[22, -112], [36, -112], [36, -84], [22, -84]], teamCol, INK, 2.0);
      return;
    }

    if (era === 4) {
      // Era 4: 大正·钢铁工业碉堡 (Industrial Riveted Concrete & Iron Bastion with Smokestack)
      // Tall brick factory chimney on rear side
      poly(ctx, [[-58, -110], [-52, -216], [-32, -216], [-26, -110]], '#8c604e', INK, 2.8);
      poly(ctx, [[-56, -216], [-28, -216], [-28, -206], [-56, -206]], '#4a3d38', INK, 2.4);
      // Heavy riveted steel-concrete fortress block
      poly(ctx, [[-82, 6], [-78, -124], [74, -124], [82, 6]], '#8a8d89', INK, 3.0);
      poly(ctx, [[-64, -124], [-58, -172], [58, -172], [64, -124]], '#717777', INK, 2.8);
      // Armored steel blast gate + horizontal gun slit
      poly(ctx, [[-24, 6], [-24, -54], [24, -54], [24, 6]], '#474c52', INK, 2.8);
      poly(ctx, [[-44, -98], [44, -98], [44, -84], [-44, -84]], '#2b2829', INK, 2.4);
      // Rivet dots & team identification stripe
      poly(ctx, [[-74, -120], [70, -120], [70, -108], [-74, -108]], teamCol, INK, 2.2);
      ctx.fillStyle = INK;
      for (let rx = -54; rx <= 54; rx += 18) {
        ctx.beginPath(); ctx.arc(rx, -162, 2.2, 0, Math.PI * 2); ctx.fill();
      }
      return;
    }

    if (era === 5) {
      // Era 5: 现代·重装防卫掩体 (Modern Sloped Concrete Bunker + Rotating Radar Dish!)
      // Sloped reinforced concrete walls
      poly(ctx, [[-88, 6], [-72, -116], [68, -116], [88, 6]], '#7c847d', INK, 3.0);
      poly(ctx, [[-56, -116], [-44, -168], [44, -168], [56, -116]], '#656e68', INK, 2.8);
      // Tactical dark armored gate + hazard chevron bar
      poly(ctx, [[-26, 6], [-22, -56], [22, -56], [26, 6]], '#373e3f', INK, 2.8);
      poly(ctx, [[-66, -78], [62, -78], [64, -66], [-68, -66]], teamCol, INK, 2.2);
      // Antenna spire & gently oscillating radar dish on roof
      ctx.strokeStyle = INK; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(-26, -168); ctx.lineTo(-26, -212); ctx.stroke();
      const radarSweep = Math.sin(tNow * 2.2) * 0.45;
      ctx.save();
      ctx.translate(-26, -202);
      ctx.rotate(radarSweep);
      ctx.beginPath();
      ctx.arc(0, 0, 18, -Math.PI * 0.65, Math.PI * 0.25);
      ctx.fillStyle = PAPER; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
      ctx.restore();
      // Comms beacon dot
      ctx.fillStyle = isPlayer ? CYAN_LT : '#ff6b6b';
      ctx.beginPath(); ctx.arc(-26, -214, 3.6, 0, Math.PI * 2); ctx.fill();
      return;
    }

    // Era 6: 浮世·神域幻想 (Floating Vermilion Torii Sanctuary & Cloud Ink Halo!)
    const bob = Math.sin(tNow * 2.4 + (isPlayer ? 0 : 1.7)) * 6;

    // Ground stone anchor dais + drifting ukiyo-e cloud pillows
    poly(ctx, [[-76, 6], [-60, -24], [60, -24], [76, 6]], '#b5aa95', INK, 2.8);
    ctx.save();
    ctx.translate(0, bob);

    // Floating swirling ink halo ring behind the grand Torii!
    ctx.save();
    ctx.translate(0, -124);
    ctx.rotate(tNow * 0.45);
    ctx.strokeStyle = isPlayer ? TEAL : VERMILION;
    ctx.lineWidth = 4.0;
    ctx.setLineDash([18, 10]);
    ctx.beginPath(); ctx.arc(0, 0, 74, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Ukiyo-e parchment clouds supporting the levitating shrine
    for (const [cx, cy, cr] of [[-52, -44, 22], [-22, -38, 25], [14, -38, 25], [48, -44, 21]]) {
      ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fillStyle = PAPER; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
    }

    // Grand Vermilion Torii Gate Pillars & Double Lintels!
    poly(ctx, [[-50, -48], [-44, -184], [-30, -184], [-34, -48]], VERMILION, INK, 2.8);
    poly(ctx, [[34, -48], [30, -184], [44, -184], [50, -48]], VERMILION, INK, 2.8);
    // Lower Nuki crossbar
    poly(ctx, [[-66, -152], [66, -152], [66, -138], [-66, -138]], VERMILION, INK, 2.6);
    // Upper curving Kasagi roof beam (black cap + vermilion underbeam)
    poly(ctx, [[-82, -188], [0, -176], [82, -188], [72, -172], [-72, -172]], VERMILION, INK, 2.8);
    poly(ctx, [[-88, -196], [0, -184], [88, -196], [82, -186], [0, -176], [-82, -186]], '#2b2427', INK, 2.6);
    // Golden center plaque + floating shrine pavilion core
    poly(ctx, [[-12, -174], [12, -174], [10, -146], [-10, -146]], GOLD_LT, INK, 2.2);
    // Inner glowing spirit sanctuary core
    poly(ctx, [[-26, -54], [-22, -112], [0, -128], [22, -112], [26, -54]], PAPER, INK, 2.6);
    poly(ctx, [[-14, -56], [-12, -96], [12, -96], [14, -56]], isPlayer ? TEAL : VERMILION, INK, 2.0);
    // Sacred golden bell & hanging paper shide
    ctx.fillStyle = GOLD_LT; ctx.strokeStyle = INK; ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.arc(0, -106, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    ctx.restore();
  }

  // Draw an individual turret weapon on a rack slot (both PNG eras 0-3 and custom pen-ink weapons 4-6!)
  function drawTurretWeapon(ctx, turret, x, y, dir, isPlayer, tNow) {
    const def = getTurretDef(turret.era, turret.kind);
    if (!def) return;
    const recoil = turret.recoil || 0;
    const lvScale = turret.level >= 3 ? 1.12 : turret.level === 2 ? 1.05 : 0.96;
    const isHeavy = turret.kind === 'heavy';

    ctx.save();
    ctx.translate(x - dir * recoil * 10, y - recoil * 3);
    ctx.scale(dir * lvScale, lvScale);
    ctx.rotate(-recoil * 0.16);

    // Subtle ink platform bracket underneath slot 1 & 2
    ctx.fillStyle = 'rgba(36, 27, 23, 0.28)';
    ctx.beginPath(); ctx.ellipse(0, 6, isHeavy ? 28 : 22, 7, 0, 0, Math.PI * 2); ctx.fill();

    if (turret.era <= 3) {
      const spriteIdx = def.spriteEra ?? Math.min(2, turret.era);
      const tImg = sprites[`pen_turret_${spriteIdx}`];
      if (tImg) {
        const th = isHeavy ? 68 : 54;
        const tw = (tImg.width / tImg.height) * th;
        ctx.drawImage(tImg, -tw * 0.5, -th + 10, tw, th);
        // Subtle hand-inked silhouette differentiation for Heavy turrets (ammo stack / burning brazier!)
        if (isHeavy) {
          ctx.fillStyle = turret.era === 3 ? '#3b373a' : '#8d8171';
          ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.arc(-tw * 0.34, 4, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.arc(-tw * 0.24, 5, 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          if (turret.era === 2) {
            // Burning flame glow on Sengoku Fire-Arrow Rack (焙烙火矢台)!
            ctx.fillStyle = '#f5a638';
            ctx.beginPath(); ctx.arc(tw * 0.14, -th * 0.58, 4.2 + Math.sin(tNow * 14) * 1.1, 0, Math.PI * 2); ctx.fill();
          }
        }
      }
    } else if (turret.era === 4 || turret.era === 5) {
      // Hand-inked Industrial / Modern Turret (Autocannon or Howitzer/Missile Pod!)
      poly(ctx, [[-22, 4], [-18, -16], [18, -16], [22, 4]], isPlayer ? '#5d736a' : '#6f484a', INK, 2.6);
      if (isHeavy) {
        if (turret.era === 5) {
          // 4-tube Missile Pod
          poly(ctx, [[-16, -34], [24, -40], [28, -16], [-12, -10]], '#4d5d56', INK, 2.6);
          ctx.fillStyle = VERMILION;
          for (let my = -31; my <= -21; my += 9) {
            ctx.beginPath(); ctx.arc(24, my, 3.6, 0, Math.PI * 2); ctx.fill();
          }
        } else {
          // Heavy Howitzer Cannon
          ctx.strokeStyle = INK; ctx.lineWidth = 11;
          ctx.beginPath(); ctx.moveTo(4, -20); ctx.lineTo(44, -28); ctx.stroke();
          ctx.strokeStyle = '#9aa3ad'; ctx.lineWidth = 5.5; ctx.stroke();
          poly(ctx, [[-18, -12], [-14, -30], [14, -30], [18, -12]], '#74786b', INK, 2.6);
        }
      } else {
        // Twin Fast Autocannon / Bunker MG
        ctx.strokeStyle = INK; ctx.lineWidth = 7.5;
        ctx.beginPath(); ctx.moveTo(6, -22); ctx.lineTo(40, -22); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(6, -15); ctx.lineTo(36, -15); ctx.stroke();
        ctx.strokeStyle = '#b4bdc7'; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.moveTo(6, -22); ctx.lineTo(40, -22); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(6, -15); ctx.lineTo(36, -15); ctx.stroke();
      }
    } else {
      // Era 6 Surreal Turret: Floating Talisman Spire (Light) or Raijin Drum Halo (Heavy)!
      const floatY = Math.sin(tNow * 4 + x) * 4;
      ctx.translate(0, floatY);
      if (isHeavy) {
        ctx.strokeStyle = GOLD; ctx.lineWidth = 3.6;
        ctx.beginPath(); ctx.arc(0, -24, 20, 0, Math.PI * 2); ctx.stroke();
        for (let i = 0; i < 6; i++) {
          const a = tNow * 1.4 + (i * Math.PI) / 3;
          ctx.fillStyle = PAPER; ctx.strokeStyle = INK; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(Math.cos(a) * 20, -24 + Math.sin(a) * 20, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        ctx.fillStyle = isPlayer ? CYAN_LT : VERMILION; ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(0, -24, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else {
        poly(ctx, [[0, -48], [14, -22], [0, 0], [-14, -22]], PAPER, INK, 2.6);
        poly(ctx, [[0, -38], [7, -22], [0, -8], [-7, -22]], isPlayer ? TEAL : VERMILION, INK, 1.8);
      }
    }
    ctx.restore();

    // Clean compact antique level badge tucked right beneath turret base (never overlaps lower tier!)
    ctx.save();
    ctx.translate(x, y + 10);
    const stars = '★'.repeat(turret.level || 1);
    const w = 14 + (turret.level || 1) * 9;
    ctx.fillStyle = turret.level >= 3 ? '#f4cd5a' : '#f4e6c4';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    rr(ctx, -w * 0.5, -6.5, w, 13, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = '900 9px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(stars, 0, 0.5);
    ctx.restore();
  }

  function drawStageCastleAndTurrets(ctx, state, side, tNow) {
    const camp = state[side];
    const isPlayer = side === 'player';
    const dir = isPlayer ? 1 : -1;
    const era = camp.era;
    const baseX = isPlayer ? FIELD.leftCastleX : FIELD.rightCastleX;
    const baseY = 486;

    // 1. Castle Base & Sprite/Vector Architecture (Enlarged heroic scale + 100% correct inward doorway facing!)
    const pop = camp.castlePop || 0;
    const scY = 1 + Math.sin(pop * Math.PI * 2.6) * pop * 0.16;
    const scX = 1 - Math.sin(pop * Math.PI * 2.6) * pop * 0.08;

    ctx.save();
    ctx.translate(baseX, baseY + 12);
    ctx.fillStyle = 'rgba(46, 32, 22, 0.28)';
    ctx.beginPath();
    ctx.ellipse(isPlayer ? 8 : -8, -6, 134, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(scX, scY);
    if (camp.castleHitFlash > 0) ctx.translate((Math.random() - 0.5) * 5, 0);

    // ALL 7 Eras use real finely crosshatched hand-inked PNG castles!
    const cKey = `pen_castle_${isPlayer ? 'p' : 'e'}_${era}`;
    const cImg = sprites[cKey];

    if (cImg) {
      const floatBob = era === 6 ? Math.sin(tNow * 2.4 + (isPlayer ? 0 : 1.7)) * 5 : 0;
      ctx.save();
      ctx.translate(0, floatBob);
      // Every enemy castle EXCEPT era 1 (already painted facing left) is flipped so doorway ALWAYS faces inward!
      if (!isPlayer && era !== 1) ctx.scale(-1, 1);
      const dh = era === 2 ? 294 : era === 6 ? 286 : era === 5 ? 256 : 278;
      const dw = (cImg.width / cImg.height) * dh;
      ctx.drawImage(cImg, -dw * 0.5, -dh + 12, dw, dh);
      // Warm hand-inked parchment impact flash when castle takes damage!
      if (camp.castleHitFlash > 0 && flashCache[cKey]) {
        ctx.save();
        ctx.globalAlpha = Math.min(0.45, (camp.castleHitFlash / 0.16) * 0.42);
        ctx.drawImage(flashCache[cKey], -dw * 0.5, -dh + 12, dw, dh);
        ctx.restore();
      }
      // Subtle inked battle damage cracks when castle drops below 50% HP!
      if (camp.hp < camp.maxHp * 0.5) {
        ctx.save();
        ctx.strokeStyle = 'rgba(36, 22, 16, 0.72)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-18, -96); ctx.lineTo(-6, -78); ctx.lineTo(-14, -56);
        if (camp.hp < camp.maxHp * 0.3) {
          ctx.moveTo(22, -118); ctx.lineTo(12, -94); ctx.lineTo(20, -72);
        }
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    } else {
      ctx.save();
      if (!isPlayer) ctx.scale(-1, 1);
      drawVectorCastle(ctx, era, isPlayer, tNow);
      ctx.restore();
    }
    ctx.restore();

    // Castle burning smoke below 45% HP (or Industrial smokestack steam!)
    if (era === 4 && Math.random() < 0.08 && state.phase === 'playing') {
      state.particles.push({
        kind: 'smoke',
        x: baseX - dir * 64,
        y: baseY - 246,
        vx: dir * 12,
        vy: -34,
        size: 10,
        color: '#8e867c',
        life: 0.9,
        maxLife: 0.9,
      });
    }
    if (camp.hp < camp.maxHp * 0.45 && Math.random() < 0.14 && state.phase === 'playing') {
      state.particles.push({
        kind: 'smoke',
        x: baseX + (Math.random() - 0.5) * 68,
        y: baseY - 148 - Math.random() * 44,
        vx: (Math.random() - 0.5) * 16,
        vy: -38 - Math.random() * 20,
        size: 11 + Math.random() * 10,
        color: '#6b6058',
        life: 0.78,
        maxLife: 0.78,
      });
      if (camp.hp < camp.maxHp * 0.32 && Math.random() < 0.6) {
        state.particles.push({
          kind: 'spark',
          x: baseX + (Math.random() - 0.5) * 60,
          y: baseY - 125 - Math.random() * 45,
          vx: (Math.random() - 0.5) * 32,
          vy: -55 - Math.random() * 25,
          size: 3.4,
          color: '#ffae42',
          life: 0.45,
          maxLife: 0.45,
        });
      }
    }

    // 2A. Draw ALL upward era-matched watchtower tiers FIRST
    // For enemy castle, ONLY draw upper tower tier if enemy actually built a turret on that tier (ZERO phantom empty tower!)
    const tierImg = sprites.pen_tower_tier;
    for (let slot = 1; slot < 3; slot++) {
      const pos = getTurretSlotPos(side, slot);
      const isUnlocked = slot < (camp.unlockedSlots || 1);
      const enemyHasUpper = !isPlayer && camp.turrets && (camp.turrets[slot] || (slot === 1 && camp.turrets[2]));
      if (isPlayer ? !isUnlocked : !enemyHasUpper) continue;
      const lowerPos = getTurretSlotPos(side, slot - 1);
      const tierH = lowerPos.y - pos.y;
      if (era <= 3 && tierImg) {
        const th = tierH + 22;
        const tw = (tierImg.width / tierImg.height) * th;
        ctx.save();
        ctx.translate(pos.x, lowerPos.y + 8);
        if (!isPlayer) ctx.scale(-1, 1);
        ctx.drawImage(tierImg, -tw * 0.5, -th, tw, th);
        ctx.restore();
      } else if (era === 4 || era === 5) {
        // Hand-inked riveted steel & concrete armored turret deck (matches Era 4 Industrial & Era 5 Modern!)
        ctx.save();
        ctx.translate(pos.x, lowerPos.y + 6);
        const steelMain = isPlayer ? '#6e7b77' : '#736562';
        const steelDk = '#474c4c';
        // Cross-braced steel girders
        poly(ctx, [[-26, -6], [-21, -tierH - 6], [-14, -tierH - 6], [-18, -6]], steelDk, INK, 1.8);
        poly(ctx, [[18, -6], [14, -tierH - 6], [21, -tierH - 6], [26, -6]], steelDk, INK, 1.8);
        ctx.strokeStyle = INK; ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-18, -10); ctx.lineTo(18, -tierH);
        ctx.moveTo(18, -10); ctx.lineTo(-18, -tierH);
        ctx.stroke();
        // Armored platform deck with rivets
        poly(ctx, [[-34, -tierH - 12], [34, -tierH - 12], [30, -tierH], [-30, -tierH]], steelMain, INK, 2.0);
        ctx.fillStyle = INK;
        for (const rx of [-24, -12, 0, 12, 24]) {
          ctx.beginPath(); ctx.arc(rx, -tierH - 6, 1.6, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      } else {
        // Era 6 Surreal: Floating vermilion shrine pillars + parchment cloud dais!
        const floatY = Math.sin(tNow * 2.4 + slot * 1.1) * 3;
        ctx.save();
        ctx.translate(pos.x, pos.y + 4 + floatY);
        ctx.strokeStyle = isPlayer ? TEAL : VERMILION;
        ctx.lineWidth = 1.8;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(-16, 8); ctx.lineTo(-16, tierH - 6);
        ctx.moveTo(16, 8); ctx.lineTo(16, tierH - 6);
        ctx.stroke();
        ctx.setLineDash([]);
        // Ukiyo-e cloud pillow + vermilion shrine rail
        for (const [cx, cy, cr] of [[-20, 4, 11], [0, 6, 13], [20, 4, 11]]) {
          ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2);
          ctx.fillStyle = PAPER; ctx.fill();
          ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke();
        }
        poly(ctx, [[-30, -5], [30, -5], [27, 2], [-27, 2]], VERMILION, INK, 1.8);
        ctx.restore();
      }
    }

    // 2B. Draw all 3 turrets & interactive '+' / '扩' pads cleanly IN FRONT of scaffold beams!
    for (let slot = 0; slot < 3; slot++) {
      const pos = getTurretSlotPos(side, slot);
      const t = camp.turrets ? camp.turrets[slot] : null;
      const isUnlocked = slot < (camp.unlockedSlots || 1);
      const isSelected = isPlayer && state.selectedTurretSlot === slot;
      const isHovered = isPlayer && state.hoverTurretSlot === slot;

      if (t) {
        if (isSelected || isHovered) {
          ctx.save();
          ctx.strokeStyle = isSelected ? '#f6d87a' : 'rgba(246, 216, 122, 0.75)';
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(pos.x, pos.y - 16, 30, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
        drawTurretWeapon(ctx, t, pos.x, pos.y, dir, isPlayer, tNow);
      } else if (isPlayer && state.phase === 'playing') {
        if (isUnlocked) {
          // Restrained antique brass-parchment build medallion tucked cleanly on the castle roof (ZERO wireframe gizmo!)
          const pulse = isHovered || isSelected ? 1.08 : 1 + Math.sin(tNow * 3.6 + slot) * 0.04;
          ctx.save();
          ctx.translate(pos.x, pos.y - 10);
          ctx.scale(pulse, pulse);
          ctx.globalAlpha = isSelected || isHovered ? 0.98 : 0.82;
          ctx.fillStyle = isSelected ? '#f2cc6a' : isHovered ? '#faecc6' : '#f1dfb8';
          ctx.strokeStyle = isSelected ? '#96261d' : '#3a271a';
          ctx.lineWidth = isSelected ? 2.6 : 2.0;
          ctx.beginPath(); ctx.arc(0, 0, 12.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = 'rgba(138, 102, 54, 0.55)'; ctx.lineWidth = 1.0;
          ctx.beginPath(); ctx.arc(0, 0, 9.6, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = '#362418'; ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(-4.5, 0); ctx.lineTo(4.5, 0);
          ctx.moveTo(0, -4.5); ctx.lineTo(0, 4.5);
          ctx.stroke();
          if (isHovered || isSelected) {
            ctx.fillStyle = 'rgba(250, 240, 216, 0.95)';
            ctx.strokeStyle = '#362418';
            ctx.lineWidth = 1.5;
            rr(ctx, 18, -11, 56, 22, 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#2b1c12';
            ctx.font = '900 11px "Songti SC", "Microsoft YaHei", serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('筑城防', 46, 0.5);
          }
          ctx.restore();
        } else if (slot === camp.unlockedSlots && (isHovered || isSelected || state.selectedTurretSlot >= 0)) {
          // Next upward expandable tower tier ONLY reveals gently when inspecting/hovering turret rack (ZERO floating box in trees!)
          const lowerPos = getTurretSlotPos(side, slot - 1);
          const tierH = lowerPos.y - pos.y;
          ctx.save();
          ctx.translate(pos.x, pos.y);
          ctx.strokeStyle = isSelected || isHovered ? 'rgba(64, 44, 28, 0.65)' : 'rgba(64, 44, 28, 0.34)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 4]);
          ctx.strokeRect(-24, -2, 48, tierH);
          ctx.setLineDash([]);
          ctx.translate(0, -10);
          ctx.fillStyle = isSelected || isHovered ? '#faecc6' : 'rgba(246, 234, 206, 0.88)';
          ctx.strokeStyle = isSelected || isHovered ? '#96261d' : '#3a271a';
          ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#362418';
          ctx.font = '900 10px "Songti SC", serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('扩', 0, 0.5);
          if (isHovered || isSelected) {
            ctx.fillStyle = 'rgba(250, 240, 216, 0.95)';
            ctx.strokeStyle = '#362418';
            ctx.lineWidth = 1.5;
            rr(ctx, 17, -11, 66, 22, 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#8f261b';
            ctx.font = '900 11px "Songti SC", "Microsoft YaHei", serif';
            ctx.fillText('向上扩建', 50, 0.5);
          }
          ctx.restore();
        }
      }
    }
  }

  // Real firing-range dotted ink arcs on the battlefield road!
  function drawTurretRangePreview(ctx, state) {
    if (state.phase !== 'playing') return;
    const slot = state.selectedTurretSlot >= 0
      ? state.selectedTurretSlot
      : state.hoverTurretSlot >= 0
        ? state.hoverTurretSlot
        : (state.hoverTurretRange ? 0 : -1);
    if (slot < 0) return;

    const p = state.player;
    const turretPos = getTurretSlotPos('player', slot);
    const rx = turretPos.x + 6;
    const ry = (FIELD.roadTop + FIELD.roadBottom) * 0.5;
    const existing = p.turrets[slot];

    // Subtle vertical sightline connecting the rooftop turret down to the road range origin!
    ctx.save();
    ctx.strokeStyle = 'rgba(202, 138, 32, 0.52)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(turretPos.x, turretPos.y + 8);
    ctx.lineTo(rx, ry);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(202, 138, 32, 0.72)';
    ctx.beginPath(); ctx.arc(rx, ry, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    function strokeRangeArc(range, strokeCol, fillCol, label, yOff) {
      ctx.save();
      // Smooth curved range fill (clamped strictly inside road band, ZERO ugly 90-degree L-corners!)
      ctx.fillStyle = fillCol;
      ctx.beginPath();
      ctx.ellipse(rx, ry, range, 64, 0, -Math.PI * 0.48, Math.PI * 0.48);
      ctx.lineTo(rx, ry + 62);
      ctx.lineTo(rx, ry - 62);
      ctx.closePath();
      ctx.fill();

      // Stroke ONLY the smooth outer curved firing-range arc!
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 2.6;
      ctx.setLineDash([10, 7]);
      ctx.beginPath();
      ctx.ellipse(rx, ry, range, 64, 0, -Math.PI * 0.48, Math.PI * 0.48);
      ctx.stroke();
      ctx.setLineDash([]);

      // Place compact range label cleanly along bottom roadside rock edge, strictly clamped inside visible viewport!
      const rawLx = rx + range * 0.88;
      const viewLeft = (state.camX || 0) + 64;
      const viewRight = (state.camX || 0) + FIELD.viewWidth - 64;
      const lx = Math.max(viewLeft, Math.min(viewRight, Math.min(FIELD.width - 70, rawLx)));
      const ly = FIELD.roadBottom + 10 + (yOff > 0 ? 0 : -24);
      ctx.fillStyle = 'rgba(248, 238, 214, 0.94)';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      rr(ctx, lx - 52, ly - 10, 104, 20, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = '900 11px "Songti SC", "Microsoft YaHei", serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(label, lx, ly + 0.5);
      ctx.restore();
    }

    if (existing) {
      const stats = window.EVO_ENGINE.getTurretStats(existing);
      if (stats) {
        strokeRangeArc(stats.range, 'rgba(202, 138, 32, 0.92)', 'rgba(246, 216, 122, 0.14)', `${stats.def.cn} · ${stats.range}`, -54);
      }
    } else {
      const lightDef = getTurretDef(p.era, 'light');
      const heavyDef = getTurretDef(p.era, 'heavy');
      if (heavyDef) {
        strokeRangeArc(heavyDef.range, 'rgba(196, 78, 46, 0.85)', 'rgba(208, 92, 54, 0.08)', `重型射程 ${heavyDef.range}`, -60);
      }
      if (lightDef) {
        strokeRangeArc(lightDef.range, 'rgba(38, 132, 124, 0.92)', 'rgba(46, 156, 146, 0.12)', `轻型射程 ${lightDef.range}`, 56);
      }
    }
  }

  function drawEnemyWarnings(ctx, state) {
    if (!state.enemyWarnings || state.enemyWarnings.length === 0) return;
    for (const w of state.enemyWarnings) {
      const pct = 1 - Math.max(0, w.timer / w.maxTimer);
      ctx.save();
      ctx.translate(w.x, w.y);
      // Outer dashed target ring
      ctx.strokeStyle = 'rgba(196, 48, 44, 0.90)';
      ctx.lineWidth = 3.0;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.ellipse(0, 0, w.radius, w.radius * 0.36, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      // Expanding inner detonation fill!
      ctx.fillStyle = `rgba(214, 58, 48, ${0.14 + pct * 0.34})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, w.radius * pct, w.radius * 0.36 * pct, 0, 0, Math.PI * 2);
      ctx.fill();
      // Exclamation ink glyph
      ctx.fillStyle = '#a8221e';
      ctx.font = '900 18px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, -14 - Math.sin(pct * 16) * 3);
      ctx.restore();
    }
  }

  // Sweeping Hokusai-style Ukiyo-e Ink Wave (浮世大浪) Meta Special!
  function drawInkWaves(ctx, state, tNow) {
    if (!state.inkWaves || state.inkWaves.length === 0) return;
    for (const wv of state.inkWaves) {
      ctx.save();
      ctx.translate(wv.x, FIELD.roadBottom + 16);
      // Sweeping dark-teal woodblock wave crest!
      const grad = ctx.createLinearGradient(-150, 0, 50, -210);
      grad.addColorStop(0, 'rgba(26, 72, 82, 0.0)');
      grad.addColorStop(0.45, 'rgba(32, 118, 120, 0.78)');
      grad.addColorStop(0.85, 'rgba(22, 62, 78, 0.94)');
      grad.addColorStop(1, 'rgba(246, 236, 212, 0.95)');

      ctx.fillStyle = grad;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-165, 0);
      ctx.quadraticCurveTo(-55, -24, -18, -142);
      ctx.quadraticCurveTo(10, -218, 54, -172);
      ctx.quadraticCurveTo(22, -140, 32, -74);
      ctx.quadraticCurveTo(44, -20, 58, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // White-cream Ukiyo-e curling foam claws at the wave tip!
      ctx.fillStyle = PAPER;
      for (let i = 0; i < 6; i++) {
        const fx = 24 + i * 9 + Math.sin(tNow * 16 + i) * 4;
        const fy = -182 + i * 16;
        ctx.beginPath();
        ctx.arc(fx, fy, 11 - i * 1.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawUnitGroundShadows(ctx, state) {
    for (const u of state.units) {
      const roadT = Math.max(0, Math.min(1, (u.y - FIELD.roadTop) / (FIELD.roadBottom - FIELD.roadTop)));
      const persp = 0.86 + roadT * 0.22;
      const scale = u.def.scale * persp * (u.isBoss ? 1.18 : 1.0);
      const airScale = Math.max(0.35, 1 - (u.z || 0) / 240);
      const fade = u.dead ? Math.max(0, (u.deadTimer || 0) / 0.38) : 1;

      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(u.x, u.y);

      if (u.isBoss && !u.dead) {
        const pulse = 1 + Math.sin(performance.now() * 0.008) * 0.12;
        ctx.strokeStyle = '#dfad45';
        ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.ellipse(0, 2, 38 * pulse, 11 * pulse, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = 'rgba(46, 34, 28, 0.25)';
      ctx.beginPath();
      ctx.ellipse(2, 2, 24 * scale * airScale, 6.8 * scale * airScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawUnitHealthBars(ctx, state) {
    for (const u of state.units) {
      if (u.dead) continue;
      const fullHp = u.hp >= u.maxHp && (u.maxShield <= 0 || u.shield >= u.maxShield);
      const roadT = Math.max(0, Math.min(1, (u.y - FIELD.roadTop) / (FIELD.roadBottom - FIELD.roadTop)));
      const persp = 0.88 + roadT * 0.20;
      const w = (u.isBoss ? 66 : 34) * Math.min(1.20, u.def.scale);
      const h = u.isBoss ? 5.8 : 3.4;
      const headTop = (CHIBI && CHIBI.getUnitHeadTopY)
        ? CHIBI.getUnitHeadTopY(u)
        : (u.y - (u.z || 0) - 88 * u.def.scale * persp);
      const barY = headTop - (u.isBoss ? 14 : 9);

      ctx.save();
      ctx.globalAlpha = (!u.isBoss && fullHp) ? 0.56 : 0.96;

      if (u.isBoss) {
        ctx.font = '900 12px Georgia, "Songti SC", serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = INK; ctx.lineWidth = 3.0;
        ctx.strokeText('统领', u.x, barY - (u.maxShield > 0 ? 12 : 6));
        ctx.fillStyle = '#f6d87a';
        ctx.fillText('统领', u.x, barY - (u.maxShield > 0 ? 12 : 6));
      }

      // Clean refined HP Bar (Always gently visible so friend-vs-foe & health read instantly!)
      ctx.fillStyle = 'rgba(36, 27, 23, 0.82)';
      ctx.fillRect(u.x - w / 2 - 1, barY - 1, w + 2, h + 2);
      ctx.fillStyle = 'rgba(246, 236, 212, 0.35)';
      ctx.fillRect(u.x - w / 2, barY, w, h);
      ctx.fillStyle = u.isBoss ? '#d98c24' : u.side === 'player' ? '#2c968b' : '#be3b34';
      ctx.fillRect(u.x - w / 2, barY, w * Math.max(0, u.hp / u.maxHp), h);

      // Regenerating Barrier Shield Bar (Era 6 Surreal!)
      if (u.maxShield > 0 && u.shield > 0) {
        const sy = barY - 5.5;
        ctx.fillStyle = 'rgba(36, 27, 23, 0.82)';
        ctx.fillRect(u.x - w / 2 - 1, sy - 1, w + 2, 4.0);
        ctx.fillStyle = '#5ed9cf';
        ctx.fillRect(u.x - w / 2, sy, w * Math.max(0, u.shield / u.maxShield), 2.4);
      }
      ctx.restore();
    }
  }

  function drawProjectiles(ctx, state) {
    for (const pr of state.projectiles) {
      const x = pr.x ?? pr.startX;
      const y = (pr.y ?? pr.startY) - (pr.z ?? pr.startZ);
      const ang = pr.angle ?? (pr.dir > 0 ? 0 : Math.PI);
      ctx.save();
      ctx.translate(x, y);

      if (pr.weapon === 'cannon') {
        ctx.fillStyle = 'rgba(72, 60, 52, 0.35)';
        ctx.beginPath(); ctx.arc(-pr.dir * 9, 0, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#36323a'; ctx.strokeStyle = INK; ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.arc(0, 0, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#8b8580';
        ctx.beginPath(); ctx.arc(-2, -2, 2.2, 0, Math.PI * 2); ctx.fill();
      } else if (pr.weapon === 'bomb') {
        ctx.rotate(ang);
        ctx.fillStyle = '#353138'; ctx.strokeStyle = INK; ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.arc(0, 0, 6.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#e07a32';
        ctx.beginPath(); ctx.arc(-6, -4, 3.2, 0, Math.PI * 2); ctx.fill();
      } else if (pr.weapon === 'catapult' || pr.weapon === 'sling') {
        const r = pr.weapon === 'catapult' ? 9.0 : 4.8;
        ctx.fillStyle = '#9a9387'; ctx.strokeStyle = INK; ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(36,27,23,0.45)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(-r * 0.4, -r * 0.3); ctx.lineTo(r * 0.3, r * 0.3); ctx.stroke();
      } else if (pr.weapon === 'ballista') {
        ctx.rotate(ang);
        ctx.strokeStyle = INK; ctx.lineWidth = 4.6;
        ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(14, 0); ctx.stroke();
        ctx.strokeStyle = '#d4a348'; ctx.lineWidth = 2.2; ctx.stroke();
        poly(ctx, [[10, -4.5], [22, 0], [10, 4.5]], '#cfd6de', INK, 1.6);
      } else if (pr.weapon === 'musket') {
        ctx.rotate(ang);
        ctx.strokeStyle = 'rgba(46, 34, 24, 0.52)'; ctx.lineWidth = 3.6;
        ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(8, 0); ctx.stroke();
        ctx.strokeStyle = '#ffebb0'; ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(10, 0); ctx.stroke();
      } else if (pr.weapon === 'inkbolt') {
        ctx.rotate(ang);
        ctx.strokeStyle = INK; ctx.lineWidth = 5.0;
        ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(12, 0); ctx.stroke();
        ctx.strokeStyle = pr.side === 'player' ? TEAL : VERMILION; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(14, 0); ctx.stroke();
      } else if (pr.weapon === 'inkwave') {
        ctx.rotate(ang);
        ctx.strokeStyle = INK; ctx.lineWidth = 5.2;
        ctx.beginPath(); ctx.arc(-6, 0, 18, -0.95, 0.95); ctx.stroke();
        ctx.strokeStyle = pr.side === 'player' ? '#58c7bc' : '#c94c42'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(-6, 0, 18, -0.95, 0.95); ctx.stroke();
      } else {
        // Real parabolic rotating feathered wooden arrow + crisp fading flight ink streak!
        ctx.rotate(ang);
        ctx.strokeStyle = 'rgba(246, 236, 212, 0.48)'; ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(-14, 0); ctx.stroke();
        ctx.strokeStyle = INK; ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(11, 0); ctx.stroke();
        ctx.strokeStyle = '#c9a675'; ctx.lineWidth = 1.4; ctx.stroke();
        poly(ctx, [[8, -3.2], [16, 0], [8, 3.2]], '#4a4643', INK, 1.2);
        // White paper fletching feathers at tail
        ctx.strokeStyle = PAPER; ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-13, 0); ctx.lineTo(-17, -3.5);
        ctx.moveTo(-13, 0); ctx.lineTo(-17, 3.5);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawEffects(ctx, state) {
    for (const pt of state.particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha * (pt.kind === 'smoke' ? 0.62 : 0.85);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * (pt.kind === 'smoke' ? 1.45 - alpha * 0.4 : alpha), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const v of state.vfx) {
      const t = v.age / v.life;
      const inv = Math.max(0, 1 - t);
      ctx.save();
      ctx.translate(v.x, v.y);
      if (v.kind === 'slash') {
        // Tapered sumi-e calligraphy brush slash crescent (ZERO plain yellow stroke!)
        ctx.scale(v.dir || 1, 1);
        ctx.globalAlpha = inv * 0.92;
        const r = v.radius * (0.85 + t * 0.25);
        ctx.fillStyle = 'rgba(36, 27, 23, 0.78)';
        ctx.beginPath();
        ctx.arc(-6, 0, r, -0.95, 0.85);
        ctx.arc(-13, 2, r * 0.86, 0.82, -0.92, true);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = v.color || '#f6ebd0';
        ctx.beginPath();
        ctx.arc(-5, 0, r * 0.95, -0.78, 0.65);
        ctx.arc(-9, 1, r * 0.88, 0.62, -0.75, true);
        ctx.closePath();
        ctx.fill();
      } else if (v.kind === 'thrust') {
        // Sharp tapered spear/bayonet lance flash!
        ctx.scale(v.dir || 1, 1);
        ctx.globalAlpha = inv * 0.9;
        const len = (v.len || 44) * (0.7 + t * 0.45);
        ctx.fillStyle = 'rgba(36, 27, 23, 0.72)';
        ctx.beginPath();
        ctx.moveTo(-8, -4.5); ctx.lineTo(len, 0); ctx.lineTo(-8, 4.5); ctx.closePath(); ctx.fill();
        ctx.fillStyle = v.color || '#f6ebd0';
        ctx.beginPath();
        ctx.moveTo(-4, -2.5); ctx.lineTo(len * 0.94, 0); ctx.lineTo(-4, 2.5); ctx.closePath(); ctx.fill();
      } else if (v.kind === 'groundSlam') {
        // Hand-inked heavy boulder/brute ground shockwave ring!
        ctx.globalAlpha = inv * 0.88;
        const r = (v.radius || 50) * (0.4 + t * 0.75);
        ctx.strokeStyle = INK; ctx.lineWidth = 3.2 * inv;
        ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.34, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = v.color || '#dfc292'; ctx.lineWidth = 2.0 * inv;
        ctx.beginPath(); ctx.ellipse(0, 0, r * 0.82, r * 0.27, 0, 0, Math.PI * 2); ctx.stroke();
      } else if (v.kind === 'lightning') {
        // Jagged sky-to-ground monsoon thunderbolt in dip-pen ink & luminous pale cyan!
        ctx.globalAlpha = Math.min(1, inv * 1.4);
        const pts = [[0, -460], [-14, -360], [16, -270], [-18, -180], [12, -95], [0, 0]];
        ctx.strokeStyle = INK; ctx.lineWidth = 7.5 * inv;
        ctx.beginPath();
        pts.forEach(([px, py], idx) => idx ? ctx.lineTo(px, py) : ctx.moveTo(px, py));
        ctx.stroke();
        ctx.strokeStyle = v.color || '#9ef0ff'; ctx.lineWidth = 3.8 * inv;
        ctx.stroke();
        ctx.fillStyle = '#fff9e6';
        ctx.beginPath(); ctx.ellipse(0, 0, 32 * inv, 12 * inv, 0, 0, Math.PI * 2); ctx.fill();
      } else if (v.kind === 'solarBeam') {
        // Blazing desert Solar Beam sweep from Egypt Sun Obelisk across the road!
        const endX = (v.endX || FIELD.rightCastleX) - v.x;
        const h = (32 + Math.sin(t * Math.PI) * 24) * inv;
        ctx.globalAlpha = Math.min(0.95, inv * 1.35);
        const bg = ctx.createLinearGradient(0, -h, 0, h);
        bg.addColorStop(0, 'rgba(255, 200, 72, 0)');
        bg.addColorStop(0.25, 'rgba(255, 214, 96, 0.72)');
        bg.addColorStop(0.5, 'rgba(255, 252, 224, 0.96)');
        bg.addColorStop(0.75, 'rgba(255, 214, 96, 0.72)');
        bg.addColorStop(1, 'rgba(255, 200, 72, 0)');
        ctx.fillStyle = bg;
        ctx.fillRect(0, -h, endX, h * 2);
      } else if (v.kind === 'spark') {
        // Refined dip-pen impact hatching burst + ink flecks (ZERO cartoon 8-point star!)
        ctx.globalAlpha = inv * 0.9;
        const r = v.size * (0.45 + t * 0.85);
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3 + 0.35;
          const rIn = r * 0.28;
          const rOut = r * (i % 2 === 0 ? 1.0 : 0.72);
          ctx.strokeStyle = i % 2 === 0 ? INK : (v.color || '#d69e42');
          ctx.lineWidth = (i % 2 === 0 ? 2.4 : 1.8) * inv;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
          ctx.lineTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
          ctx.stroke();
        }
      } else if (v.kind === 'muzzle') {
        // Soft hand-inked gunsmoke puff + muted warm flash
        ctx.scale(v.dir || 1, 1);
        ctx.globalAlpha = inv * 0.88;
        const sc = (v.scale || 1) * (0.7 + t * 0.55);
        ctx.fillStyle = 'rgba(246, 234, 206, 0.85)';
        ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(10 * sc, 0, 8 * sc, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(235, 168, 72, 0.75)';
        ctx.beginPath(); ctx.arc(18 * sc, 0, 4.5 * sc * inv, 0, Math.PI * 2); ctx.fill();
      } else if (v.kind === 'explosion') {
        // Authentic Miyazaki/Ukiyo-e watercolor smoke cloud + fine radial sepia ink shocklines (ZERO orange spiky cartoon star!)
        ctx.globalAlpha = Math.max(0, 1 - t * t) * 0.92;
        const r = v.radius * (0.42 + Math.sin(t * Math.PI * 0.65) * 0.68);
        // Subtle radial ink shock lines
        ctx.strokeStyle = 'rgba(36, 27, 23, 0.55)';
        ctx.lineWidth = 1.8 * inv;
        for (let i = 0; i < 10; i++) {
          const a = (i * Math.PI * 2) / 10 + 0.2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.52);
          ctx.lineTo(Math.cos(a) * r * 1.18, Math.sin(a) * r * 0.82);
          ctx.stroke();
        }
        // Layered watercolor smoke puffs (charcoal-ochre outer + warm cream inner)
        const puffs = [
          [-r * 0.34, -r * 0.14, r * 0.44, '#6e6056'],
          [r * 0.32,  -r * 0.18, r * 0.42, '#7d6e62'],
          [0,         -r * 0.34, r * 0.48, '#a38d78'],
          [-r * 0.14,  r * 0.06, r * 0.36, '#c89b6e'],
          [r * 0.12,  -r * 0.08, r * 0.34, '#ead7b4'],
        ];
        for (const [px, py, pr2, col] of puffs) {
          ctx.fillStyle = col;
          ctx.strokeStyle = 'rgba(36, 27, 23, 0.72)';
          ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.arc(px, py, pr2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
      } else if (v.kind === 'inkBurst') {
        ctx.globalAlpha = inv;
        const r = v.radius * (0.35 + t * 0.75);
        ctx.strokeStyle = INK; ctx.lineWidth = 5.0 * inv;
        ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.40, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = v.color || TEAL; ctx.lineWidth = 2.8 * inv;
        ctx.beginPath(); ctx.ellipse(0, 0, r * 0.86, r * 0.34, 0, 0, Math.PI * 2); ctx.stroke();
      } else if (v.kind === 'evoBurst') {
        ctx.globalAlpha = inv; const r = 70 + t * 340;
        ctx.strokeStyle = INK; ctx.lineWidth = 6.5 * inv;
        ctx.beginPath(); ctx.ellipse(0, 88, r, r * 0.30, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = v.color || GOLD; ctx.lineWidth = 3.5 * inv; ctx.stroke();
      }
      ctx.restore();
    }

    for (const pop of state.popups) {
      const alpha = Math.min(1, (pop.life / pop.maxLife) * 1.4);
      ctx.save(); ctx.globalAlpha = alpha;
      ctx.font = `900 ${pop.size}px Georgia, "Songti SC", serif`; ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#20140d'; ctx.lineWidth = 4.4; ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color; ctx.fillText(pop.text, pop.x, pop.y); ctx.restore();
    }
  }

  // 7-Era Dynamic Battlefield Atmosphere & Scenery Progression
  // Preserves exact 1760x720 road/mountain layout while visibly transforming lighting, wall props & sky per era!
  const BRAZIER_XS = [322, 535, 748, 962, 1175, 1388, 1598];

  function drawEraAtmosphereAndProps(ctx, era, tNow) {
    // 1. Sky & Terrain Lighting Wash (Distinct palette mood for each of the 7 eras!)
    ctx.save();
    if (era === 1) {
      // Era 1 (弥生·青铜): Warm golden sunrise over the ridge + sunlit amber road!
      const sky = ctx.createLinearGradient(0, 0, 0, 390);
      sky.addColorStop(0, 'rgba(248, 188, 86, 0.30)');
      sky.addColorStop(0.55, 'rgba(255, 212, 126, 0.16)');
      sky.addColorStop(1, 'rgba(246, 200, 110, 0.06)');
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, FIELD.width, 410);
    } else if (era === 2) {
      // Era 2 (战国·武士): Dramatic autumn vermilion-amber sunset sky!
      const sky = ctx.createLinearGradient(0, 0, 0, 380);
      sky.addColorStop(0, 'rgba(186, 62, 42, 0.30)');
      sky.addColorStop(0.55, 'rgba(232, 126, 64, 0.22)');
      sky.addColorStop(1, 'rgba(210, 110, 56, 0.04)');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, FIELD.width, 395);
    } else if (era === 3) {
      // Era 3 (幕末·铁炮): Moody indigo-ochre black-powder storm dusk!
      const sky = ctx.createLinearGradient(0, 0, 0, 400);
      sky.addColorStop(0, 'rgba(34, 48, 76, 0.36)');
      sky.addColorStop(0.6, 'rgba(92, 74, 58, 0.18)');
      sky.addColorStop(1, 'rgba(64, 54, 44, 0.06)');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, FIELD.width, 410);
    } else if (era === 4) {
      // Era 4 (大正·钢铁工业): Overcast industrial sepia-slate haze + distant factory chimneys!
      const sky = ctx.createLinearGradient(0, 0, 0, 410);
      sky.addColorStop(0, 'rgba(56, 58, 62, 0.38)');
      sky.addColorStop(0.65, 'rgba(116, 102, 86, 0.22)');
      sky.addColorStop(1, 'rgba(84, 76, 68, 0.08)');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, FIELD.width, 420);
      // Distant industrial brick smokestacks & rising charcoal smoke behind the mountains!
      const stacks = [420, 456, 860, 892, 1280, 1316];
      for (let i = 0; i < stacks.length; i++) {
        const sx = stacks[i];
        const sh = 58 + (i % 2) * 18;
        const sy = 258;
        ctx.fillStyle = 'rgba(54, 46, 44, 0.72)';
        ctx.strokeStyle = 'rgba(36, 27, 23, 0.65)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(sx - 6, sy); ctx.lineTo(sx - 4, sy - sh);
        ctx.lineTo(sx + 4, sy - sh); ctx.lineTo(sx + 6, sy);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // Drifting smoke plume
        for (let k = 0; k < 3; k++) {
          const ph = (tNow * 0.35 + i * 0.27 + k * 0.33) % 1;
          ctx.fillStyle = `rgba(98, 92, 88, ${(1 - ph) * 0.24})`;
          ctx.beginPath();
          ctx.arc(sx + ph * 46, sy - sh - 6 - ph * 34, 7 + ph * 14, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (era === 5) {
      // Era 5 (现代·重装防卫): Crisp cool steel-blue tactical daylight + sweeping sky searchlights!
      const sky = ctx.createLinearGradient(0, 0, 0, 390);
      sky.addColorStop(0, 'rgba(66, 124, 168, 0.26)');
      sky.addColorStop(0.6, 'rgba(130, 178, 206, 0.14)');
      sky.addColorStop(1, 'rgba(120, 152, 168, 0.04)');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, FIELD.width, 400);
      // Subtle atmospheric radar / spotlight cones sweeping across upper sky
      ctx.globalCompositeOperation = 'screen';
      for (const [bx, spd, dir] of [[440, 0.42, 1], [1320, 0.36, -1]]) {
        const ang = Math.sin(tNow * spd) * 0.32 * dir;
        ctx.save();
        ctx.translate(bx, 310);
        ctx.rotate(ang);
        const beam = ctx.createLinearGradient(0, 0, 0, -290);
        beam.addColorStop(0, 'rgba(176, 228, 245, 0.14)');
        beam.addColorStop(1, 'rgba(176, 228, 245, 0)');
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(-8, 0); ctx.lineTo(-56, -290); ctx.lineTo(56, -290); ctx.lineTo(8, 0);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    } else if (era === 6) {
      // Era 6 (浮世·神域幻想): Ethereal deep Ukiyo-e indigo-jade starlit twilight + swirling painted clouds!
      const sky = ctx.createLinearGradient(0, 0, 0, 410);
      sky.addColorStop(0, 'rgba(18, 46, 78, 0.44)');
      sky.addColorStop(0.55, 'rgba(34, 108, 118, 0.22)');
      sky.addColorStop(1, 'rgba(54, 146, 142, 0.05)');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, FIELD.width, 420);
      // Glowing painted Ukiyo-e golden moon halo in upper sky
      ctx.globalCompositeOperation = 'screen';
      const mg = ctx.createRadialGradient(900, 95, 10, 900, 95, 160);
      mg.addColorStop(0, 'rgba(164, 246, 236, 0.28)');
      mg.addColorStop(0.5, 'rgba(246, 214, 126, 0.14)');
      mg.addColorStop(1, 'rgba(246, 214, 126, 0)');
      ctx.fillStyle = mg;
      ctx.beginPath(); ctx.arc(900, 95, 160, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // 2. Era-Matched Wall Props along the 7 Stone Wall Pillars (Transforms the parapet architecture per era!)
    ctx.save();
    for (let i = 0; i < BRAZIER_XS.length; i++) {
      const bx = BRAZIER_XS[i];
      const by = 292;
      const sway = Math.sin(tNow * 3.4 + i * 1.1) * 3.2;

      if (era === 1) {
        // Bronze Age: Ceremonial bronze-gold sun pennants flanking the wall pillars!
        const px = bx + 36;
        ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(px, by + 30); ctx.lineTo(px, by - 46); ctx.stroke();
        poly(ctx, [[px, by - 44], [px + 20, by - 40], [px + 18 + sway, by - 8], [px + 9 + sway * 0.6, by - 14], [px + sway * 0.4, by - 8]], '#d9a442', INK, 1.8);
        ctx.fillStyle = '#2e8b82';
        ctx.beginPath(); ctx.arc(px + 10 + sway * 0.35, by - 27, 4.2, 0, Math.PI * 2); ctx.fill();
      } else if (era === 2) {
        // Sengoku Samurai: Tall Japanese clan sashimono war flags along the stone parapet!
        const px = bx + 38;
        ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(px, by + 30); ctx.lineTo(px, by - 58); ctx.lineTo(px + 22, by - 56); ctx.stroke();
        const isLeftHalf = i < 4;
        poly(ctx, [[px, by - 56], [px + 22, by - 54], [px + 21 + sway, by - 12], [px + sway * 0.4, by - 14]], isLeftHalf ? '#f3e7c8' : '#b8382e', INK, 1.8);
        ctx.fillStyle = isLeftHalf ? '#2b827a' : '#f2ca5c';
        ctx.beginPath(); ctx.arc(px + 11 + sway * 0.35, by - 36, 4.8, 0, Math.PI * 2); ctx.fill();
      } else if (era === 3) {
        // Bakumatsu Gunpowder: Hanging wrought-iron red paper lanterns glowing on the parapet!
        const px = bx + 34;
        ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(px, by + 28); ctx.lineTo(px, by - 40); ctx.lineTo(px + 14, by - 40); ctx.stroke();
        ctx.fillStyle = '#d65238'; ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(px + 14 + sway * 0.25, by - 26, 7.5, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else if (era === 4) {
        // Industrial Steel: Riveted iron posts + coiled barbed wire strung between wall pillars!
        if (i < BRAZIER_XS.length - 1) {
          const nx = BRAZIER_XS[i + 1];
          ctx.strokeStyle = 'rgba(42, 36, 34, 0.78)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(bx + 18, by + 8); ctx.lineTo(nx - 18, by + 8);
          ctx.moveTo(bx + 18, by + 18); ctx.lineTo(nx - 18, by + 18);
          ctx.stroke();
          // Coiled wire loops
          for (let wx = bx + 32; wx < nx - 26; wx += 22) {
            ctx.beginPath(); ctx.arc(wx, by + 13, 6.5, 0, Math.PI * 2); ctx.stroke();
          }
        }
      } else if (era === 5) {
        // Modern Armor: Hand-inked olive-steel sandbag/armor plates tucked along low stone wall (muted & crosshatched!)
        if (i < BRAZIER_XS.length - 1) {
          const mx = (bx + BRAZIER_XS[i + 1]) * 0.5;
          ctx.globalAlpha = 0.78;
          poly(ctx, [[mx - 40, by + 24], [mx - 36, by + 8], [mx + 36, by + 8], [mx + 40, by + 24]], '#6b756e', INK, 1.5);
          ctx.strokeStyle = 'rgba(36, 27, 23, 0.32)'; ctx.lineWidth = 1.0;
          for (let hx = mx - 30; hx <= mx + 30; hx += 10) {
            ctx.beginPath(); ctx.moveTo(hx, by + 10); ctx.lineTo(hx - 4, by + 22); ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }
      } else if (era === 6) {
        // Surreal Future: Miniature vermilion spirit torii lanterns hovering above the stone pillars!
        const bob = Math.sin(tNow * 2.8 + i) * 3;
        const tx = bx;
        const ty = by - 26 + bob;
        poly(ctx, [[tx - 16, ty - 14], [tx + 16, ty - 14], [tx + 13, ty - 9], [tx - 13, ty - 9]], '#c94034', INK, 1.5);
        poly(ctx, [[tx - 10, ty - 9], [tx - 7, ty + 10], [tx - 11, ty + 10]], '#c94034', INK, 1.3);
        poly(ctx, [[tx + 10, ty - 9], [tx + 7, ty + 10], [tx + 11, ty + 10]], '#c94034', INK, 1.3);
        ctx.fillStyle = '#7ce8df';
        ctx.beginPath(); ctx.arc(tx, ty - 2, 4.2, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();

    // 3. Soft breathing torchlight / spirit-lantern glow pools along wall pillars!
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const glowCore = era === 6 ? 'rgba(110, 238, 224, 0.28)' : era === 5 ? 'rgba(176, 224, 245, 0.16)' : 'rgba(255, 206, 118, 0.22)';
    const glowMid = era === 6 ? 'rgba(46, 180, 174, 0.11)' : era === 5 ? 'rgba(110, 176, 210, 0.07)' : 'rgba(235, 162, 74, 0.09)';
    for (let i = 0; i < BRAZIER_XS.length; i++) {
      const bx = BRAZIER_XS[i];
      const by = 278;
      const flicker = 0.88 + Math.sin(tNow * 5.2 + i * 1.9) * 0.12;
      const grad = ctx.createRadialGradient(bx, by, 4, bx, by, 92 * flicker);
      grad.addColorStop(0, glowCore);
      grad.addColorStop(0.45, glowMid);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(bx, by, 92 * flicker, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawEraAmbientParticles(ctx, era, tNow) {
    ctx.save();
    if (era === 2) {
      // Era 2 (战国·武士): Gentle drifting Japanese Sakura Cherry Blossom petals (桜吹雪)!
      for (let m = 0; m < 26; m++) {
        const mx = ((m * 97 + tNow * (24 + (m % 5) * 6)) % (FIELD.width + 40)) - 20;
        const my = ((m * 53 + tNow * (16 + (m % 4) * 5)) % 460) + 40;
        const rot = tNow * 2.2 + m * 1.7;
        ctx.save();
        ctx.translate(mx, my);
        ctx.rotate(rot);
        ctx.globalAlpha = 0.72;
        ctx.fillStyle = m % 3 === 0 ? '#f8c8d2' : '#f4dce0';
        ctx.strokeStyle = 'rgba(130, 56, 68, 0.42)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.ellipse(0, 0, 4.6, 2.5, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.restore();
      }
    } else if (era === 6) {
      // Era 6 (浮世·神域幻想): Floating golden/cyan spirit wisps & drifting calligraphy paper talismans!
      for (let m = 0; m < 22; m++) {
        const mx = ((m * 107 + tNow * (14 + (m % 4) * 4)) % (FIELD.width - 80)) + 40;
        const my = 95 + ((m * 43) % 280) + Math.sin(tNow * 2.1 + m * 1.4) * 18;
        ctx.globalAlpha = 0.38 + (Math.sin(tNow * 3.2 + m) * 0.5 + 0.5) * 0.42;
        ctx.fillStyle = m % 2 === 0 ? '#86f2e8' : '#f6d87a';
        ctx.beginPath();
        ctx.arc(mx, my, m % 3 === 0 ? 2.8 : 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Era 0/1/3/4/5: Golden embers, sunlit motes, or drifting industrial ash!
      const colA = era === 1 ? '#ffe68a' : era === 4 ? '#78726c' : era === 5 ? '#d8eef8' : '#ffe09c';
      const colB = era === 1 ? '#f8d274' : era === 4 ? '#a69e94' : era === 5 ? '#f0f5f8' : '#f7e5bc';
      for (let m = 0; m < 18; m++) {
        const mx = ((m * 113 + tNow * (11 + (m % 4) * 3)) % (FIELD.width - 80)) + 40;
        const my = 110 + ((m * 47) % 245) + Math.sin(tNow * 1.6 + m * 1.3) * 14;
        const ma = 0.22 + (Math.sin(tNow * 2.8 + m * 2.1) * 0.5 + 0.5) * 0.34;
        ctx.globalAlpha = ma;
        ctx.fillStyle = m % 3 === 0 ? colA : colB;
        ctx.beginPath();
        ctx.arc(mx, my, m % 3 === 0 ? 2.1 : 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // ---- Country-Specific Signature Atmosphere & Diegetic Interactive Battlefield Props ----
  function drawCountryAtmosphere(ctx, state, tNow) {
    const theme = state.theme || 'japan';
    if (theme === 'japan') return;
    ctx.save();
    if (theme === 'britain') {
      // Moody Victorian Thames Sea-Fog wash + drifting layered mist ribbons!
      const fog = ctx.createLinearGradient(0, 0, 0, 420);
      fog.addColorStop(0, 'rgba(54, 72, 92, 0.34)');
      fog.addColorStop(0.65, 'rgba(138, 158, 174, 0.22)');
      fog.addColorStop(1, 'rgba(186, 198, 206, 0.06)');
      ctx.fillStyle = fog;
      ctx.fillRect(0, 0, FIELD.width, 430);
      for (let i = 0; i < 6; i++) {
        const fx = ((i * 340 + tNow * (14 + (i % 3) * 5)) % (FIELD.width + 360)) - 180;
        const fy = 285 + (i % 3) * 34;
        ctx.fillStyle = 'rgba(232, 238, 240, 0.16)';
        ctx.beginPath(); ctx.ellipse(fx, fy, 170, 26, 0, 0, Math.PI * 2); ctx.fill();
      }
    } else if (theme === 'india') {
      // Warm Saffron-Monsoon sky wash (darkens into indigo-teal during Thunderstorms!)
      const isStorm = state.weather && state.weather.phase === 'storm';
      const sky = ctx.createLinearGradient(0, 0, 0, 410);
      if (isStorm) {
        sky.addColorStop(0, 'rgba(26, 48, 66, 0.44)');
        sky.addColorStop(0.65, 'rgba(48, 76, 92, 0.22)');
        sky.addColorStop(1, 'rgba(48, 76, 92, 0.04)');
      } else {
        sky.addColorStop(0, 'rgba(228, 146, 54, 0.26)');
        sky.addColorStop(0.6, 'rgba(246, 196, 108, 0.14)');
        sky.addColorStop(1, 'rgba(246, 196, 108, 0.02)');
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, FIELD.width, 420);
    } else if (theme === 'italy') {
      // Sun-drenched Tuscan Terracotta & Imperial Gold Mediterranean sunset!
      const sky = ctx.createLinearGradient(0, 0, 0, 410);
      sky.addColorStop(0, 'rgba(196, 86, 46, 0.28)');
      sky.addColorStop(0.55, 'rgba(242, 168, 86, 0.18)');
      sky.addColorStop(1, 'rgba(242, 196, 118, 0.04)');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, FIELD.width, 420);
    } else if (theme === 'egypt') {
      // Scorching Golden-Amber Desert Sun + swirling parchment sandstorm streaks!
      const sky = ctx.createLinearGradient(0, 0, 0, 430);
      sky.addColorStop(0, 'rgba(232, 162, 52, 0.34)');
      sky.addColorStop(0.65, 'rgba(242, 198, 108, 0.22)');
      sky.addColorStop(1, 'rgba(226, 182, 102, 0.08)');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, FIELD.width, 440);
      // Blazing sun disc over desert mountains
      ctx.globalCompositeOperation = 'screen';
      const sg = ctx.createRadialGradient(880, 108, 12, 880, 108, 155);
      sg.addColorStop(0, 'rgba(255, 240, 176, 0.42)');
      sg.addColorStop(0.5, 'rgba(248, 192, 84, 0.18)');
      sg.addColorStop(1, 'rgba(248, 192, 84, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(880, 108, 155, 0, Math.PI * 2); ctx.fill();
    } else if (theme === 'america') {
      // Crisp High-Tech Steel-Cobalt Dusk with dual sweeping sky searchlights!
      const sky = ctx.createLinearGradient(0, 0, 0, 400);
      sky.addColorStop(0, 'rgba(28, 56, 94, 0.36)');
      sky.addColorStop(0.6, 'rgba(64, 108, 146, 0.18)');
      sky.addColorStop(1, 'rgba(72, 104, 128, 0.04)');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, FIELD.width, 410);
    }
    ctx.restore();
  }

  function drawStageGimmickProps(ctx, state, tNow) {
    // 1. Britain: Contested Center Steam Watchtower (x = 880)
    if (state.centerTower) {
      const tw = state.centerTower;
      const col = tw.owner === 'player' ? TEAL : tw.owner === 'enemy' ? VERMILION : '#b89b6a';
      ctx.save();
      ctx.translate(tw.x, tw.y);
      // Ground capture zone ring on the sand road
      ctx.strokeStyle = tw.owner === 'player' ? 'rgba(46, 156, 146, 0.58)' : tw.owner === 'enemy' ? 'rgba(201, 64, 52, 0.58)' : 'rgba(136, 104, 60, 0.50)';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.ellipse(0, 56, 130, 36, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      // Soft grounded contact shadow beneath watchtower plinth
      ctx.fillStyle = 'rgba(36, 24, 16, 0.24)';
      ctx.beginPath(); ctx.ellipse(0, 12, 54, 13, 0, 0, Math.PI * 2); ctx.fill();
      // Hand-Inked Victorian Stone & Brass Steam Watchtower Sprite (flips cleanly to face enemy when captured!)
      const towerImg = sprites.pen_prop_steam_tower;
      const dir = tw.owner === 'enemy' ? -1 : 1;
      const rec = (tw.recoil || 0) * 5;
      if (towerImg) {
        const th = 148;
        const twDraw = Math.round(th * (towerImg.naturalWidth / Math.max(1, towerImg.naturalHeight)));
        ctx.save();
        ctx.translate(-dir * rec, 0);
        ctx.scale(dir, 1);
        ctx.drawImage(towerImg, -twDraw * 0.5, -th + 14, twDraw, th);
        ctx.restore();
      } else {
        poly(ctx, [[-34, 8], [-28, -58], [28, -58], [34, 8]], '#7c7a74', INK, 2.4);
      }
      // Subtle rising chimney steam puffs
      const puffT = (tNow * 0.85) % 1;
      ctx.fillStyle = `rgba(246, 242, 232, ${(1 - puffT) * 0.42})`;
      ctx.beginPath(); ctx.arc(dir * -16 + puffT * 14, -126 - puffT * 26, 5 + puffT * 8, 0, Math.PI * 2); ctx.fill();
      // Faction pennant mast beside parapet
      const sway = Math.sin(tNow * 4.5) * 3;
      const mastX = dir * -36;
      ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(mastX, -98); ctx.lineTo(mastX, -142); ctx.stroke();
      poly(ctx, [[mastX, -140], [mastX + 26, -134 + sway], [mastX, -124]], col, INK, 1.8);
      // Capture progress bar
      ctx.fillStyle = 'rgba(36, 24, 16, 0.86)';
      rr(ctx, -38, -158, 76, 9, 3); ctx.fill();
      ctx.fillStyle = tw.capture >= 0 ? TEAL : VERMILION;
      const fillW = Math.abs(tw.capture / 100) * 36;
      ctx.fillRect(tw.capture >= 0 ? 0 : -fillW, -156.5, fillW, 6);
      // Label
      ctx.fillStyle = 'rgba(250, 240, 214, 0.95)';
      ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
      rr(ctx, -48, -180, 96, 18, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = tw.owner === 'player' ? '#186b62' : tw.owner === 'enemy' ? '#9e261d' : '#3a2818';
      ctx.font = '900 10.5px "Songti SC", "Microsoft YaHei", serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(tw.owner === 'player' ? '哨塔·+35%金' : tw.owner === 'enemy' ? '敌占蒸汽哨塔' : '争夺蒸汽哨塔', 0, -170.5);
      ctx.restore();
    }

    // 2. Italy: Golden Morale Shield Aura Ring around Roman Centurion Bosses!
    if (state.gimmick === 'testudo' && (state.enemyMoraleBroken || 0) <= 0) {
      for (const u of state.units) {
        if (u.side === 'enemy' && !u.dead && u.isBoss) {
          const pulse = 0.85 + Math.sin(tNow * 4) * 0.15;
          ctx.save();
          ctx.translate(u.x, u.y);
          ctx.strokeStyle = `rgba(236, 186, 68, ${0.65 * pulse})`;
          ctx.fillStyle = 'rgba(246, 206, 98, 0.08)';
          ctx.lineWidth = 2.6;
          ctx.setLineDash([10, 6]);
          ctx.beginPath(); ctx.ellipse(0, 0, 170, 50, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
      }
    }

    // 3. Egypt: Interactive Clickable Sun Obelisk & Swirling Resurrecting Sand Wisps!
    if (state.obelisk) {
      const ob = state.obelisk;
      ctx.save();
      ctx.translate(ob.x, ob.y);
      // Warm golden glow halo when charged & ready to click!
      if (ob.ready) {
        const pulse = 0.80 + Math.sin(tNow * 6.5) * 0.20;
        const g = ctx.createRadialGradient(0, -124, 6, 0, -124, 72 * pulse);
        g.addColorStop(0, 'rgba(255, 224, 108, 0.72)');
        g.addColorStop(0.55, 'rgba(255, 198, 72, 0.28)');
        g.addColorStop(1, 'rgba(255, 198, 72, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(0, -124, 72 * pulse, 0, Math.PI * 2); ctx.fill();
      }
      // Ground shadow beneath pedestal
      ctx.fillStyle = 'rgba(36, 24, 16, 0.24)';
      ctx.beginPath(); ctx.ellipse(0, 10, 32, 9, 0, 0, Math.PI * 2); ctx.fill();
      // Hand-Inked Sandstone Sun Obelisk Sprite
      const obImg = sprites.pen_prop_sun_obelisk;
      if (obImg) {
        const oh = 154;
        const ow = Math.round(oh * (obImg.naturalWidth / Math.max(1, obImg.naturalHeight)));
        ctx.drawImage(obImg, -ow * 0.5, -oh + 12, ow, oh);
      } else {
        poly(ctx, [[-26, 8], [-22, -10], [22, -10], [26, 8]], '#b89662', INK, 2.2);
        poly(ctx, [[-14, -10], [-9, -86], [9, -86], [14, -10]], '#d8b77c', INK, 2.4);
      }
      // Charge bar OR clickable prompt pill!
      if (ob.ready) {
        const bounce = Math.sin(tNow * 7) * 3;
        ctx.fillStyle = '#fdf0c8';
        ctx.strokeStyle = '#9e2a1c'; ctx.lineWidth = 2.0;
        rr(ctx, -56, -172 + bounce, 112, 22, 4); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#8f2218';
        ctx.font = '900 11.5px "Songti SC", "Microsoft YaHei", serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('✦ 点击激活灼光', 0, -160.5 + bounce);
      } else {
        const pct = Math.min(1, ob.charge / ob.maxCharge);
        ctx.fillStyle = 'rgba(36, 24, 14, 0.78)';
        rr(ctx, -28, -158, 56, 7, 3); ctx.fill();
        ctx.fillStyle = '#e8b648';
        ctx.fillRect(-26.5, -156.5, 53 * pct, 4);
      }
      ctx.restore();

      // Resurrecting Sand Wisps on the battlefield!
      for (const w of state.sandWisps || []) {
        const pct = 1 - Math.max(0, w.timer / w.maxTimer);
        ctx.save();
        ctx.translate(w.x, w.y - 14 - Math.sin(tNow * 8 + w.x) * 4);
        ctx.fillStyle = 'rgba(235, 174, 62, 0.78)';
        ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(0, 0, 9 + pct * 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#ffe594'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(0, 0, 14, -Math.PI * 0.5, -Math.PI * 0.5 + pct * Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
    }

    // 4. America: Interactive Hand-Inked Parachute Supply Crates!
    if (state.supplyDrops && state.supplyDrops.length > 0) {
      for (const cr of state.supplyDrops) {
        const cy = cr.y - cr.z;
        const sway = cr.z > 0 ? Math.sin(tNow * 3.8 + cr.x) * 0.14 : 0;
        // Ground landing shadow
        ctx.save();
        ctx.fillStyle = 'rgba(36, 24, 16, 0.22)';
        ctx.beginPath(); ctx.ellipse(cr.x, cr.y + 4, 22, 7, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.translate(cr.x, cy);
        ctx.rotate(sway);
        const chuteImg = sprites.pen_prop_supply_crate;
        const boxImg = sprites.pen_prop_supply_box;
        let badgeY = -44;
        if (cr.z > 2 && chuteImg) {
          const chH = 104;
          const chW = Math.round(chH * (chuteImg.naturalWidth / Math.max(1, chuteImg.naturalHeight)));
          ctx.drawImage(chuteImg, -chW * 0.5, -chH + 6, chW, chH);
          badgeY = -chH - 12;
        } else if (boxImg) {
          const bxH = 38;
          const bxW = Math.round(bxH * (boxImg.naturalWidth / Math.max(1, boxImg.naturalHeight)));
          ctx.drawImage(boxImg, -bxW * 0.5, -bxH + 4, bxW, bxH);
          badgeY = -bxH - 14;
        } else {
          poly(ctx, [[-16, -24], [16, -24], [16, 2], [-16, 2]], '#966c44', INK, 2.2);
        }
        // Pulsing click hint badge with reward type!
        const p = Math.sin(tNow * 7) * 2.5;
        ctx.fillStyle = cr.reward === 'gold' ? 'rgba(254, 244, 212, 0.96)' : 'rgba(226, 248, 242, 0.96)';
        ctx.strokeStyle = cr.reward === 'gold' ? '#9c2a1e' : '#1b7a6e'; ctx.lineWidth = 1.6;
        rr(ctx, -38, badgeY + p, 76, 18, 3); ctx.fill(); ctx.stroke();
        ctx.fillStyle = cr.reward === 'gold' ? '#8f2218' : '#145e54';
        ctx.font = '900 10px "Songti SC", "Microsoft YaHei", serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(cr.reward === 'gold' ? '✦ 军费空投' : '✦ 狂暴空投', 0, badgeY + 9 + p);
        ctx.restore();
      }
    }
  }

  function drawStageWeatherForeground(ctx, state, tNow) {
    // India Monsoon diagonal rain streaks during Thunderstorms!
    if (state.weather && state.weather.phase === 'storm') {
      ctx.save();
      ctx.strokeStyle = 'rgba(182, 216, 234, 0.36)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i < 48; i++) {
        const rx = ((i * 83 + tNow * 290) % (FIELD.viewWidth + 140)) - 70;
        const ry = ((i * 59 + tNow * 560) % (FIELD.height + 80)) - 40;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 14, ry + 26);
      }
      ctx.stroke();
      ctx.restore();
    }
    // Egypt swirling desert sandstorm gusts!
    if (state.theme === 'egypt') {
      ctx.save();
      ctx.strokeStyle = 'rgba(232, 196, 128, 0.28)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < 20; i++) {
        const sx = ((i * 117 - tNow * (220 + (i % 4) * 45)) % (FIELD.viewWidth + 160) + (FIELD.viewWidth + 160)) % (FIELD.viewWidth + 160) - 80;
        const sy = 150 + (i * 37) % 390;
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - 44, sy + 5);
      }
      ctx.stroke();
      ctx.restore();
    }
    // Compact Monsoon Weather Status Chip neatly below top-center dial (India stage only!)
    if (state.weather && state.phase === 'playing') {
      const w = state.weather;
      const txt = w.phase === 'tailwind' ? `🌬 顺风季风 · 提速 (${Math.ceil(w.timer)}s)`
        : w.phase === 'storm' ? `⛈ 季风雷暴 · 天雷 (${Math.ceil(w.timer)}s)`
          : `☀ 季风间歇 (${Math.ceil(w.timer)}s)`;
      ctx.save();
      ctx.translate(FIELD.viewWidth * 0.5, 125);
      ctx.fillStyle = w.phase === 'storm' ? 'rgba(42, 58, 74, 0.88)' : 'rgba(248, 236, 208, 0.92)';
      ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
      rr(ctx, -88, -11, 176, 22, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = w.phase === 'storm' ? '#c8ecff' : '#2c1d12';
      ctx.font = '900 11px "Songti SC", "Microsoft YaHei", serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(txt, 0, 0.5);
      ctx.restore();
    }
  }

  function render(ctx, state) {
    const tNow = performance.now() * 0.001;
    const maxCam = Math.max(0, FIELD.width - FIELD.viewWidth);
    const camX = Math.max(0, Math.min(maxCam, state.camX || 0));
    const curEra = (state.player && typeof state.player.era === 'number') ? state.player.era : 0;

    ctx.save();
    if (state.shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    }

    // ---- WORLD SPACE (1760×720 Scrollable Battlefield) ----
    ctx.save();
    ctx.translate(-Math.round(camX), 0);

    const bgImg = sprites.pen_bg_wide || sprites.pen_bg;
    if (bgImg) {
      ctx.drawImage(bgImg, 0, 0, FIELD.width, FIELD.height);
    } else {
      ctx.fillStyle = '#e8d7b8';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }

    // 7-Era Dynamic Battlefield Atmosphere + Country Theme Overlay!
    drawEraAtmosphereAndProps(ctx, curEra, tNow);
    drawCountryAtmosphere(ctx, state, tNow);

    // Sweeping Golden-Ink Evolution Light Wave across the battlefield when evolving eras!
    if (state.eraWave && state.eraWave.progress < 1.1) {
      const wx = state.eraWave.progress * FIELD.width;
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const wg = ctx.createLinearGradient(wx - 220, 0, wx + 90, 0);
      wg.addColorStop(0, 'rgba(248, 214, 120, 0)');
      wg.addColorStop(0.65, 'rgba(255, 224, 134, 0.34)');
      wg.addColorStop(0.92, 'rgba(255, 246, 206, 0.52)');
      wg.addColorStop(1, 'rgba(255, 246, 206, 0)');
      ctx.fillStyle = wg;
      ctx.fillRect(wx - 220, 0, 310, FIELD.height);
      ctx.restore();
    }

    // Castles + 3-Slot Turrets + Country Interactive Battlefield Props (Steam Tower, Sun Obelisk, Parachute Crates!)
    drawStageCastleAndTurrets(ctx, state, 'player', tNow);
    drawStageCastleAndTurrets(ctx, state, 'enemy', tNow);
    drawStageGimmickProps(ctx, state, tNow);

    // Firing-Range Dotted Arcs & Enemy Telegraphed Warnings on the Road
    drawTurretRangePreview(ctx, state);
    drawEnemyWarnings(ctx, state);

    // Ground Shadows + Depth-Sorted Units
    drawUnitGroundShadows(ctx, state);
    if (state.units.length > 0 && CHIBI) {
      const sorted = state.units.slice().sort((a, b) => (Math.round(a.y) - Math.round(b.y)) || (a.uid - b.uid));
      for (const u of sorted) {
        CHIBI.drawUnit(ctx, u, state);
      }
    }

    // Sweeping Ukiyo-e Ink Waves, Projectiles, HP/Shield Bars, VFX & Confetti
    drawInkWaves(ctx, state, tNow);
    drawProjectiles(ctx, state);
    drawUnitHealthBars(ctx, state);
    drawEffects(ctx, state);

    // Painterly Depth Layer 2: Era-matched ambient particles (Embers, Sakura Petals, Ash, Spirit Wisps)!
    drawEraAmbientParticles(ctx, curEra, tNow);

    if (state.confetti && state.confetti.length > 0) {
      for (const cf of state.confetti) {
        ctx.save(); ctx.translate(cf.x, cf.y); ctx.rotate(cf.rot);
        ctx.fillStyle = cf.color; ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
        ctx.fillRect(-cf.size / 2, -cf.size * 0.35, cf.size, cf.size * 0.7);
        ctx.strokeRect(-cf.size / 2, -cf.size * 0.35, cf.size, cf.size * 0.7);
        ctx.restore();
      }
    }
    ctx.restore();
    // ---- END WORLD SPACE ----

    // Painterly Depth Layer 3: Subtle Museum Storybook Corner Vignette (never darkens center combat!)
    ctx.save();
    const vig = ctx.createRadialGradient(
      FIELD.viewWidth * 0.5, FIELD.height * 0.44, FIELD.viewWidth * 0.36,
      FIELD.viewWidth * 0.5, FIELD.height * 0.48, FIELD.viewWidth * 0.64
    );
    vig.addColorStop(0, 'rgba(36, 24, 14, 0)');
    vig.addColorStop(1, 'rgba(36, 22, 12, 0.22)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, FIELD.viewWidth, FIELD.height);
    ctx.restore();

    // Country Weather Foreground (India Monsoon Rain, Egypt Sandstorm Gusts, Weather Status Chip)
    drawStageWeatherForeground(ctx, state, tNow);

    // Off-Screen Left-Edge Base Attack Alert & Right-Edge Boss / Telegraph Alerts!
    if (state.phase === 'playing') {
      const viewRight = camX + FIELD.viewWidth;
      const offBoss = state.units.some(u => u.side === 'enemy' && !u.dead && u.isBoss && u.x > viewRight - 20);
      const offWarn = state.enemyWarnings && state.enemyWarnings.some(w => w.x > viewRight - 20);
      const leftUnderAttack = camX > 36 && (
        state.player.castleHitFlash > 0 ||
        (state.player.castleAlertTimer || 0) > 0 ||
        state.units.some(u => u.side === 'enemy' && !u.dead && u.x < FIELD.leftCastleX + 240)
      );
      if (leftUnderAttack) {
        const pulse = 0.82 + Math.sin(tNow * 8) * 0.18;
        ctx.save();
        ctx.globalAlpha = pulse;
        ctx.translate(18, 224);
        ctx.fillStyle = 'rgba(250, 238, 210, 0.95)';
        ctx.strokeStyle = '#9c241b';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(114, -16); ctx.lineTo(12, -16); ctx.lineTo(0, 0); ctx.lineTo(12, 16); ctx.lineTo(114, 16);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#9c241b';
        ctx.font = '900 12.5px Georgia, "Songti SC", serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('◀ 我方城堡遇袭', 60, 0.5);
        ctx.restore();
      }
      if (state.enemyTelegraph) {
        const tg = state.enemyTelegraph;
        const pulse = tg.urgent ? (0.82 + Math.sin(tNow * 10) * 0.18) : 0.94;
        ctx.save();
        ctx.globalAlpha = pulse;
        ctx.translate(FIELD.viewWidth - 18, 126);
        ctx.fillStyle = 'rgba(250, 238, 210, 0.95)';
        ctx.strokeStyle = '#9c281e';
        ctx.lineWidth = 1.8;
        rr(ctx, -184, -14, 184, 28, 3); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#9c281e';
        ctx.font = '900 12px Georgia, "Songti SC", serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(`⚠ ${tg.text}`, -92, 0.5);
        ctx.restore();
      }
      if (offBoss || offWarn) {
        const pulse = 0.85 + Math.sin(tNow * 7) * 0.15;
        ctx.save();
        ctx.globalAlpha = pulse;
        ctx.translate(FIELD.viewWidth - 18, 224);
        ctx.fillStyle = 'rgba(246, 234, 206, 0.94)';
        ctx.strokeStyle = '#98241b';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-112, -16); ctx.lineTo(-10, -16); ctx.lineTo(2, 0); ctx.lineTo(-10, 16); ctx.lineTo(-112, 16);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#98241b';
        ctx.font = '900 12.5px Georgia, "Songti SC", serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(offBoss ? '敌军统领来袭 ▶' : '右侧炮火预警 ▶', -58, 0.5);
        ctx.restore();
      }
    }

    // Viewport-Space Torn-Washi Calligraphy Event Banner (ZERO dark rounded SaaS pill!)
    if (state.banner) {
      const b = state.banner;
      const dur = b.duration || b.maxTimer || 3.0;
      const enter = Math.max(0, Math.min(1, (dur - b.timer) * 6));
      const exit = Math.max(0, Math.min(1, b.timer * 3));
      ctx.save();
      ctx.globalAlpha = Math.min(enter, exit);
      ctx.translate(FIELD.viewWidth / 2, 148 - (1 - enter) * 14);
      ctx.font = '900 20px Georgia, "Songti SC", serif';
      const w = Math.max(280, ctx.measureText(b.text).width + 64);
      // Warm hand-cut parchment strip with tapered ends & double sepia hairline rule!
      ctx.fillStyle = 'rgba(248, 238, 214, 0.95)';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-w * 0.5 + 10, -20);
      ctx.lineTo(w * 0.5 - 6, -20);
      ctx.lineTo(w * 0.5, 0);
      ctx.lineTo(w * 0.5 - 10, 20);
      ctx.lineTo(-w * 0.5 + 6, 20);
      ctx.lineTo(-w * 0.5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(154, 42, 30, 0.42)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(-w * 0.5 + 18, -14); ctx.lineTo(w * 0.5 - 18, -14);
      ctx.moveTo(-w * 0.5 + 18, 14); ctx.lineTo(w * 0.5 - 18, 14);
      ctx.stroke();
      ctx.fillStyle = b.color === '#ff6b6b' || b.color === '#ff5268' ? '#9c221b' : '#24170f';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(b.text, 0, 1);
      ctx.restore();
    }

    ctx.restore();
  }

  function drawPortrait(canvas, unitId, side = 'player') {
    if (!canvas) return false;
    // Always use CHIBI.drawPortrait so bottom unit ribbons match the EXACT distinct-face hand-inked warrior on the battlefield!
    if (CHIBI) return CHIBI.drawPortrait(canvas, unitId, side);
    return false;
  }

  return { render, drawPortrait, onReady, getTurretSlotPos };
})();

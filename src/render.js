// Unified 1:1 3-Candidate-Style Renderer:
//   'stickman' -> 01-火柴人 (Pure flat-vector geometric night battle)
//   'anime'    -> 02-Q版二次元 (1:1 anime night stage + all 10 real chibi sprites & portraits!)
//   'pen'      -> 03-钢笔线描 (1:1 antique parchment sketchbook spread + crosshatched warriors & portraits!)
window.EVO_RENDER = (() => {
  'use strict';

  const { FIELD, ERAS } = window.EVO_DATA;
  const STICKMAN = window.EVO_STICKMAN;
  const CHIBI = window.EVO_CHIBI;
  const INK = '#1e1620';

  // Exact mapping of our 9 game units to the user's 10 anime character sheets in 02-Q版二次元/角色评审/
  const ANIME_UNIT_CODE = {
    clubman:   '01', // 01-元气木棒兵
    slinger:   '02', // 02-软萌投石手
    brute:     '03', // 03-御姐重锤兵
    shieldman: '04', // 04-冷面方盾手
    archer:    '05', // 05-沉静弓手
    axeman:    '06', // 06-短发重斧兵
    pikeman:   '10', // 10-圆盾守卫 (持矛+圆盾!)
    musketeer: '07', // 07-慵懒火枪手
    grenadier: '08', // 08-卷发掷弹兵
  };

  const ASSET_LIST = [
    // Anime 1:1 stage
    ['anime_bg', 'assets/styles/anime/bg.jpg'],
    // Pen 1:1 stage & portraits (Stone + Bronze + Gunpowder!)
    ['pen_bg', 'assets/styles/pen/bg.jpg'],
    ['pen_port_clubman', 'assets/styles/pen/port_clubman.jpg'],
    ['pen_port_slinger', 'assets/styles/pen/port_slinger.jpg'],
    ['pen_port_brute', 'assets/styles/pen/port_brute.jpg'],
    ['pen_port_shieldman', 'assets/styles/pen/port_shieldman.jpg'],
    ['pen_port_archer', 'assets/styles/pen/port_archer.jpg'],
    ['pen_port_axeman', 'assets/styles/pen/port_axeman.jpg'],
    ['pen_port_musketeer', 'assets/styles/pen/port_musketeer.jpg'],
    // Handink castles & turrets (used for anime evolutions & rooftop weapons)
    ['castle_p_0', 'assets/handink/castle_p_0.png'],
    ['castle_p_1', 'assets/handink/castle_p_1.png'],
    ['castle_p_2', 'assets/handink/castle_p_2.png'],
    ['castle_e_0', 'assets/handink/castle_e_0.png'],
    ['castle_e_1', 'assets/handink/castle_e_1.png'],
    ['castle_e_2', 'assets/handink/castle_e_2.png'],
    ['turret_0', 'assets/handink/turret_0.png'],
    ['turret_1', 'assets/handink/turret_1.png'],
    ['turret_2', 'assets/handink/turret_2.png'],
    // Pen-crosshatched castles & turrets
    ['pen_castle_p_1', 'assets/styles/pen/castle_p_1.png'],
    ['pen_castle_p_2', 'assets/styles/pen/castle_p_2.png'],
    ['pen_castle_e_0', 'assets/styles/pen/castle_e_0.png'],
    ['pen_castle_e_2', 'assets/styles/pen/castle_e_2.png'],
    ['pen_turret_0', 'assets/styles/pen/turret_0.png'],
    ['pen_turret_1', 'assets/styles/pen/turret_1.png'],
    ['pen_turret_2', 'assets/styles/pen/turret_2.png'],
  ];

  // Add all 10 anime portraits + 10 player chibis + 10 enemy crimson chibis!
  for (const code of ['01','02','03','04','05','06','07','08','09','10']) {
    ASSET_LIST.push([`anime_port_${code}`, `assets/styles/anime/port_${code}.jpg`]);
    ASSET_LIST.push([`anime_p_${code}`, `assets/styles/anime/chibi_${code}.png`]);
    ASSET_LIST.push([`anime_e_${code}`, `assets/styles/anime/enemy_${code}.png`]);
  }

  const sprites = {};
  const flashCache = {};
  const moonCache = {};
  const readyCallbacks = [];
  let loadedCount = 0;
  let currentStyle = 'anime'; // 'stickman' | 'anime' | 'pen'

  function setStyle(style) {
    if (style === 'stickman' || style === 'anime' || style === 'pen') {
      currentStyle = style;
    }
  }
  function getStyle() {
    return currentStyle;
  }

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

    if (key.startsWith('castle_') || key.startsWith('turret_')) {
      const m = document.createElement('canvas');
      m.width = img.naturalWidth;
      m.height = img.naturalHeight;
      const mg = m.getContext('2d');
      mg.drawImage(img, 0, 0);
      mg.globalCompositeOperation = 'source-atop';
      const gr = mg.createLinearGradient(0, 0, 0, m.height);
      gr.addColorStop(0, 'rgba(34, 42, 92, 0.34)');
      gr.addColorStop(0.6, 'rgba(34, 38, 82, 0.22)');
      gr.addColorStop(1, 'rgba(255, 148, 62, 0.10)');
      mg.fillStyle = gr;
      mg.fillRect(0, 0, m.width, m.height);
      moonCache[key] = m;
    }
  }

  for (const [key, src] of ASSET_LIST) {
    const img = new Image();
    img.onload = () => {
      sprites[key] = img;
      if (key.startsWith('anime_p_') || key.startsWith('anime_e_') || key.startsWith('castle_') || key.startsWith('turret_') || key.startsWith('pen_castle_') || key.startsWith('pen_turret_')) {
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

  // =========================================================================
  // ANIME (02-Q版二次元) & PEN (03-钢笔线描) STAGE CASTLES + ROOFTOP TURRETS
  // Note: Both 1:1 backgrounds already feature the exact Stone Cave (left) &
  //       Bronze Keep (right). We overlay hit-flash / evolution upgrades &
  //       live animated rooftop turrets right on the exact flat roof pads!
  // =========================================================================
  function drawStageCastleAndTurret(ctx, state, side, tNow) {
    const camp = state[side];
    const isPlayer = side === 'player';
    const isPen = currentStyle === 'pen';
    const dir = isPlayer ? 1 : -1;
    const era = camp.era;

    // Exact roof & doorway coordinates aligned 1:1 to anime/bg.jpg & pen/bg.jpg (1280x720)!
    const baseX = isPlayer ? 105 : 1172;
    const baseY = 472;
    const roofX = isPlayer ? 92 : 1192;
    const roofY = isPlayer ? (era === 0 ? 250 : 232) : 212;

    // Keep castle art 100% synced with actual Era!
    // Built-in background has Left = Era 0 Stone Cave, Right = Era 1 Bronze Keep.
    // Whenever Left >= 1 OR Right !== 1 (i.e. Right Era 0 Stone Cave OR Era 2 Gunpowder),
    // cleanly mask the old built-in castle/flagpad and render the true Era fortress!
    const needOverlayCastle = isPlayer ? era >= 1 : era !== 1;
    if (needOverlayCastle) {
      // Mask out old built-in flagpole/castle silhouette seamlessly with stage sky & road tones!
      ctx.save();
      if (isPlayer) {
        const skyFill = isPen ? '#d9cde0' : '#1b274b';
        ctx.fillStyle = skyFill;
        ctx.beginPath(); ctx.ellipse(98, 225, 118, 128, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = isPen ? '#f3dfc0' : '#8a7e9e';
        ctx.fillRect(0, 345, 220, 145);
      } else {
        const skyFill = isPen ? '#d9cde0' : '#1b274b';
        ctx.fillStyle = skyFill;
        ctx.beginPath(); ctx.ellipse(1182, 235, 126, 126, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = isPen ? '#f3dfc0' : '#8a7e9e';
        ctx.fillRect(1055, 345, 225, 145);
      }
      ctx.restore();

      const cKey = (isPen ? 'pen_' : '') + `castle_${isPlayer ? 'p' : 'e'}_${era}`;
      const cImg = (!isPen && moonCache[cKey]) ? moonCache[cKey] : sprites[cKey];
      if (cImg) {
        const pop = camp.castlePop;
        const scY = 1 + Math.sin(pop * Math.PI * 2.6) * pop * 0.25;
        const scX = 1 - Math.sin(pop * Math.PI * 2.6) * pop * 0.14;
        ctx.save();
        ctx.translate(baseX + (isPlayer ? 22 : -22), baseY + 10);
        ctx.scale(scX, scY);
        if (camp.castleHitFlash > 0) ctx.translate((Math.random() - 0.5) * 6, 0);
        const dh = 232;
        const dw = (cImg.width / cImg.height) * dh;
        ctx.drawImage(cImg, -dw * 0.5, -dh + 10, dw, dh);
        if (camp.castleHitFlash > 0 && flashCache[cKey]) {
          ctx.globalAlpha = 0.5;
          ctx.drawImage(flashCache[cKey], -dw * 0.5, -dh + 10, dw, dh);
        }
        ctx.restore();
      }
    } else if (camp.castleHitFlash > 0) {
      // Subtle impact flash pulse on the built-in 1:1 Stone Cave / Bronze Keep!
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = `rgba(255, 228, 175, ${Math.min(0.45, camp.castleHitFlash * 2.4)})`;
      ctx.beginPath();
      ctx.ellipse(baseX, baseY - 105, 118, 108, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Live warm flickering firelight spilling out of the cave/keep doorway!
    const fl = 0.88 + Math.sin(tNow * 10 + (isPlayer ? 0 : 2.1)) * 0.12;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const fx = isPlayer ? 196 : 1074;
    const fy = 408;
    const glow = ctx.createRadialGradient(fx, fy, 6, fx + dir * 55, fy + 6, 130 * fl);
    glow.addColorStop(0, isPen ? 'rgba(255, 198, 102, 0.34)' : 'rgba(255, 192, 86, 0.44)');
    glow.addColorStop(0.5, isPen ? 'rgba(255, 145, 58, 0.14)' : 'rgba(255, 132, 46, 0.18)');
    glow.addColorStop(1, 'rgba(255, 120, 30, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(fx + dir * 48, fy + 4, 128, 52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Castle burning smoke below 45% HP
    if (camp.hp < camp.maxHp * 0.45 && Math.random() < 0.16 && state.phase === 'playing') {
      state.particles.push({
        kind: 'smoke',
        x: baseX + (Math.random() - 0.5) * 60,
        y: baseY - 115 - Math.random() * 40,
        vx: (Math.random() - 0.5) * 16,
        vy: -38 - Math.random() * 20,
        size: 12 + Math.random() * 11,
        color: isPen ? '#6b6058' : '#463f54',
        life: 0.78,
        maxLife: 0.78,
      });
    }

    // Live Animated Rooftop Defense Weapon (Catapult / Ballista / Cannon)!
    if (camp.turretEra >= 0) {
      const tKey = (isPen ? 'pen_' : '') + `turret_${camp.turretEra}`;
      const tImg = (!isPen && moonCache[tKey]) ? moonCache[tKey] : sprites[tKey];
      if (tImg) {
        const recoil = camp.turretRecoil;
        const lv2Boost = camp.turretLevel >= 2 ? 1.14 : 1.0;
        ctx.save();
        ctx.translate(roofX - dir * recoil * 12, roofY - recoil * 4);
        ctx.scale(dir * lv2Boost, lv2Boost);
        ctx.rotate(-recoil * 0.22);
        const th = camp.turretEra === 1 ? 84 : 78;
        const tw = (tImg.width / tImg.height) * th;
        ctx.fillStyle = 'rgba(18, 14, 28, 0.30)';
        ctx.beginPath();
        ctx.ellipse(0, 6, tw * 0.36, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(tImg, -tw * 0.5, -th + 10, tw, th);
        ctx.restore();

        if (camp.turretLevel >= 2) {
          ctx.save();
          ctx.translate(roofX, roofY + 14);
          ctx.fillStyle = '#f8d35c';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2.4;
          rr(ctx, -28, -10, 56, 20, 10); ctx.fill(); ctx.stroke();
          ctx.fillStyle = INK;
          ctx.font = '900 11px system-ui, sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('★★ LV.2', 0, 0);
          ctx.restore();
        }
      }
    } else if (isPlayer && state.phase === 'playing') {
      const cost = window.EVO_ENGINE.getTurretCost(state);
      if (cost !== null && camp.energy >= cost) {
        const pulse = 0.82 + Math.sin(tNow * 6) * 0.18;
        ctx.save();
        ctx.translate(roofX, roofY - 18);
        ctx.globalAlpha = pulse;
        ctx.fillStyle = '#f7d560';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.5;
        rr(ctx, -46, -13, 92, 26, 13); ctx.fill(); ctx.stroke();
        ctx.fillStyle = INK;
        ctx.font = '900 12px system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(`+ ${ERAS[era].turret.name}`, 0, 0);
        ctx.restore();
      }
    }
  }

  // =========================================================================
  // ANIME CHIBI SPRITE RENDERER (Style 02 — ALL 10 REAL CHARACTER SHEETS!)
  // =========================================================================
  function drawAnimeUnit(ctx, u) {
    const isPlayer = u.side === 'player';
    let code = ANIME_UNIT_CODE[u.def.id] || '01';
    // Use 09-大小姐弓手 for Boss archers / variety!
    if (u.def.id === 'archer' && (u.isBoss || (u.uid % 3 === 0))) code = '09';

    const key = `anime_${isPlayer ? 'p' : 'e'}_${code}`;
    const img = sprites[key];
    if (!img) return;

    const dir = isPlayer ? 1 : -1;
    const roadT = Math.max(0, Math.min(1, (u.y - FIELD.roadTop) / (FIELD.roadBottom - FIELD.roadTop)));
    const persp = 0.86 + roadT * 0.22;

    // Lively anime chibi bounce-walk + windup + strike lunge + hit flash!
    const walk = u.isMoving && !u.dead ? Math.abs(Math.sin(u.walkPhase || 0)) : 0;
    const sway = u.isMoving && !u.dead ? Math.sin(u.walkPhase || 0) : Math.sin(u.idlePhase || 0) * 0.15;
    const wind = u.windup > 0 && u.windupMax > 0 ? Math.max(0, Math.min(1, 1 - u.windup / u.windupMax)) : 0;
    const strike = u.attackAnim > 0 && u.attackAnimMax > 0 ? Math.max(0, Math.min(1, u.attackAnim / u.attackAnimMax)) : 0;
    const fall = u.dead ? Math.max(0, Math.min(1, 1 - (u.deadTimer || 0) / 0.65)) : 0;
    const alpha = u.dead ? Math.max(0, Math.min(1, (u.deadTimer || 0) / 0.38)) : 1;

    const hopY = walk * 7.5;
    const lungeX = (-wind * 8 + strike * 16) * dir;
    const tilt = sway * 0.08 - wind * 0.18 + strike * 0.22;

    // Target sprite display height (~82..108px, matching Panel 03 scale in user's character sheets!)
    const targetH = (84 * u.def.scale + (u.def.id === 'brute' ? 14 : 0)) * persp * (u.isBoss ? 1.24 : 1.0);
    const drawW = (img.naturalWidth / img.naturalHeight) * targetH;
    const drawH = targetH;

    // Elastic squash-and-stretch on hop landing & attack impact!
    const sqX = 1 + strike * 0.12 - walk * 0.05;
    const sqY = 1 - strike * 0.09 + walk * 0.06;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(u.x + lungeX, u.y - (u.z || 0) - hopY);
    ctx.scale(dir * sqX, sqY);
    ctx.rotate(tilt - fall * 1.45);

    ctx.drawImage(img, -drawW * 0.5, -drawH + 6, drawW, drawH);

    if (u.hitFlash > 0 && flashCache[key]) {
      ctx.globalAlpha = alpha * 0.72;
      ctx.drawImage(flashCache[key], -drawW * 0.5, -drawH + 6, drawW, drawH);
    }

    // Golden Crown above Boss chibis
    if (u.isBoss && !u.dead) {
      ctx.save();
      ctx.translate(0, -drawH + 2);
      ctx.fillStyle = '#f4c552';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-12, 0); ctx.lineTo(-14, -14); ctx.lineTo(-4, -7);
      ctx.lineTo(0, -18); ctx.lineTo(5, -7); ctx.lineTo(14, -14); ctx.lineTo(12, 0);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawUnitGroundShadows(ctx, state) {
    const isStick = currentStyle === 'stickman';
    const isPen = currentStyle === 'pen';
    for (const u of state.units) {
      const roadT = Math.max(0, Math.min(1, (u.y - FIELD.roadTop) / (FIELD.roadBottom - FIELD.roadTop)));
      const persp = 0.86 + roadT * 0.22;
      const scale = u.def.scale * persp * (u.isBoss ? 1.2 : 1.0);
      const airScale = Math.max(0.35, 1 - (u.z || 0) / 240);
      const fade = u.dead ? Math.max(0, (u.deadTimer || 0) / 0.38) : 1;

      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(u.x, u.y);

      if (u.isBoss && !u.dead) {
        const pulse = 1 + Math.sin(performance.now() * 0.008) * 0.12;
        ctx.strokeStyle = '#ffbe0b';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.ellipse(0, 2, 38 * pulse, 11 * pulse, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = isStick
        ? 'rgba(18, 28, 42, 0.22)'
        : isPen
          ? 'rgba(46, 34, 28, 0.28)'
          : 'rgba(24, 18, 42, 0.38)';
      ctx.beginPath();
      ctx.ellipse(2, 2, 24 * scale * airScale, 7 * scale * airScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawUnitHealthBars(ctx, state) {
    for (const u of state.units) {
      if (u.dead || (!u.isBoss && u.hp >= u.maxHp)) continue;
      const roadT = Math.max(0, Math.min(1, (u.y - FIELD.roadTop) / (FIELD.roadBottom - FIELD.roadTop)));
      const persp = 0.86 + roadT * 0.22;
      const w = (u.isBoss ? 68 : 36) * Math.min(1.2, u.def.scale);
      const h = u.isBoss ? 6.5 : 4.5;
      const barY = u.y - (u.z || 0) - (currentStyle === 'stickman' ? 68 : 88) * u.def.scale * persp - (u.isBoss ? 18 : 6);
      if (u.isBoss) {
        ctx.save();
        ctx.font = '900 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
        ctx.strokeText('👑 BOSS', u.x, barY - 6);
        ctx.fillStyle = '#ffe066';
        ctx.fillText('👑 BOSS', u.x, barY - 6);
        ctx.restore();
      }
      ctx.fillStyle = INK;
      ctx.fillRect(u.x - w / 2 - 1.5, barY - 1.5, w + 3, h + 3);
      ctx.fillStyle = '#241f30';
      ctx.fillRect(u.x - w / 2, barY, w, h);
      ctx.fillStyle = u.isBoss ? '#ff9f1c' : u.side === 'player' ? '#2ec4b6' : '#e64952';
      ctx.fillRect(u.x - w / 2, barY, w * Math.max(0, u.hp / u.maxHp), h);
    }
  }

  function drawProjectiles(ctx, state) {
    for (const pr of state.projectiles) {
      const x = pr.x ?? pr.startX;
      const y = (pr.y ?? pr.startY) - (pr.z ?? pr.startZ);
      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      if (pr.weapon === 'cannon') {
        ctx.fillStyle = 'rgba(255, 152, 42, 0.78)';
        ctx.beginPath(); ctx.arc(-pr.dir * 10, 0, 11, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#2d2b38';
        ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else if (pr.weapon === 'bomb') {
        ctx.fillStyle = '#282633';
        ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ff9838';
        ctx.beginPath(); ctx.arc(-pr.dir * 4, -8, 4.5, 0, Math.PI * 2); ctx.fill();
      } else if (pr.weapon === 'catapult' || pr.weapon === 'sling') {
        const r = pr.weapon === 'catapult' ? 10 : 5.5;
        ctx.fillStyle = currentStyle === 'stickman' ? '#dce4ec' : '#8e95a3';
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else if (pr.weapon === 'ballista') {
        ctx.strokeStyle = INK; ctx.lineWidth = 7.5;
        ctx.beginPath(); ctx.moveTo(-pr.dir * 24, 0); ctx.lineTo(pr.dir * 16, 0); ctx.stroke();
        ctx.strokeStyle = '#ffdd57'; ctx.lineWidth = 3.8;
        ctx.beginPath(); ctx.moveTo(-pr.dir * 24, 0); ctx.lineTo(pr.dir * 16, 0); ctx.stroke();
      } else if (pr.weapon === 'musket') {
        ctx.strokeStyle = '#fff3b0'; ctx.lineWidth = 3.6;
        ctx.beginPath(); ctx.moveTo(-pr.dir * 28, 0); ctx.lineTo(pr.dir * 8, 0); ctx.stroke();
      } else {
        ctx.strokeStyle = INK; ctx.lineWidth = 4.2;
        ctx.beginPath(); ctx.moveTo(-pr.dir * 14, 0); ctx.lineTo(pr.dir * 12, 0); ctx.stroke();
        ctx.strokeStyle = '#f3d189'; ctx.lineWidth = 2.0; ctx.stroke();
      }
      ctx.restore();
    }

    for (const s of state.skyStrikes) {
      if (s.delay > 0) continue;
      ctx.fillStyle = 'rgba(255, 110, 60, 0.28)';
      ctx.beginPath(); ctx.ellipse(s.tx, s.ty, 22, 8, 0, 0, Math.PI * 2); ctx.fill();
      const y = s.y - s.z;
      ctx.save(); ctx.translate(s.x, y);
      if (s.kind === 'barrage') {
        ctx.fillStyle = 'rgba(255, 108, 48, 0.82)'; ctx.beginPath(); ctx.arc(-8, -10, 13, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#292734'; ctx.strokeStyle = INK; ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else if (s.kind === 'rockslide') {
        ctx.fillStyle = '#8b929e'; ctx.strokeStyle = INK; ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else {
        ctx.rotate(1.15); ctx.strokeStyle = INK; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(13, 0); ctx.stroke();
        ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 3; ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawEffects(ctx, state) {
    for (const pt of state.particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * (pt.kind === 'smoke' ? 1.45 - alpha * 0.4 : alpha), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const v of state.vfx) {
      const t = v.age / v.life;
      ctx.save();
      ctx.translate(v.x, v.y);
      if (v.kind === 'slash') {
        ctx.scale(v.dir || 1, 1); ctx.globalAlpha = 1 - t;
        ctx.strokeStyle = currentStyle === 'stickman' ? '#ffffff' : INK;
        ctx.lineWidth = 8.5 * (1 - t);
        ctx.beginPath(); ctx.arc(-8, 0, v.radius, -1.0, 0.9); ctx.stroke();
        ctx.strokeStyle = v.color; ctx.lineWidth = 4.5 * (1 - t); ctx.stroke();
      } else if (v.kind === 'spark') {
        ctx.globalAlpha = 1 - t; const r = v.size * (0.5 + t * 0.75);
        ctx.fillStyle = v.color; ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4, rad = i % 2 === 0 ? r : r * 0.38;
          ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (v.kind === 'muzzle') {
        ctx.scale(v.dir || 1, 1); const sc = (v.scale || 1) * (1 - t * 0.5);
        ctx.fillStyle = '#fff1a8'; ctx.strokeStyle = '#ff7b00'; ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(24 * sc, -9 * sc); ctx.lineTo(15 * sc, 0); ctx.lineTo(28 * sc, 0);
        ctx.lineTo(15 * sc, 3 * sc); ctx.lineTo(22 * sc, 10 * sc);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (v.kind === 'explosion') {
        ctx.globalAlpha = Math.max(0, 1 - t * t); const r = v.radius * (0.4 + Math.sin(t * Math.PI * 0.65) * 0.85);
        for (const [rad, col, sc, lw] of [[r, '#ff6b35', INK, 3], [r * 0.6, '#ffe066', INK, 2]]) {
          ctx.fillStyle = col; ctx.strokeStyle = sc; ctx.lineWidth = lw;
          ctx.beginPath();
          for (let i = 0; i < 14; i++) {
            const a = (i * Math.PI * 2) / 14 + t * 0.4, rr2 = i % 2 === 0 ? rad : rad * 0.55;
            ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2);
          }
          ctx.closePath(); ctx.fill(); ctx.stroke();
        }
      } else if (v.kind === 'evoBurst') {
        ctx.globalAlpha = Math.max(0, 1 - t); const r = 80 + t * 380;
        ctx.strokeStyle = INK; ctx.lineWidth = 11 * (1 - t);
        ctx.beginPath(); ctx.ellipse(0, 88, r, r * 0.32, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = v.color || '#ffe066'; ctx.lineWidth = 6 * (1 - t); ctx.stroke();
      }
      ctx.restore();
    }

    for (const pop of state.popups) {
      const alpha = Math.min(1, (pop.life / pop.maxLife) * 1.4);
      ctx.save(); ctx.globalAlpha = alpha;
      ctx.font = `900 ${pop.size}px system-ui, sans-serif`; ctx.textAlign = 'center';
      ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color; ctx.fillText(pop.text, pop.x, pop.y); ctx.restore();
    }
  }

  function drawLanternShimmer(ctx, tNow) {
    // Live gentle flame flicker over the 4 stone braziers in Anime & Pen 1:1 stages!
    const lanterns = [312, 530, 778, 960];
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < lanterns.length; i++) {
      const lx = lanterns[i];
      const fl = 0.82 + Math.sin(tNow * 8.5 + i * 1.7) * 0.18;
      const g = ctx.createRadialGradient(lx, 260, 2, lx, 260, 34 * fl);
      g.addColorStop(0, 'rgba(255, 238, 165, 0.42)');
      g.addColorStop(0.5, 'rgba(255, 164, 58, 0.16)');
      g.addColorStop(1, 'rgba(255, 140, 40, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lx, 260, 34 * fl, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function render(ctx, state) {
    const tNow = performance.now() * 0.001;
    ctx.save();
    if (state.shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    }

    // 1. Render Selected 1:1 Candidate Stage + Castles!
    if (currentStyle === 'stickman' && STICKMAN) {
      STICKMAN.drawStage(ctx, tNow);
      STICKMAN.drawCastle(ctx, state, 'player', tNow);
      STICKMAN.drawCastle(ctx, state, 'enemy', tNow);
    } else {
      const bgKey = currentStyle === 'pen' ? 'pen_bg' : 'anime_bg';
      const bgImg = sprites[bgKey];
      if (bgImg) {
        ctx.drawImage(bgImg, 0, 0, FIELD.width, FIELD.height);
      } else {
        ctx.fillStyle = currentStyle === 'pen' ? '#e8d7b8' : '#161b34';
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      }
      drawLanternShimmer(ctx, tNow);
      drawStageCastleAndTurret(ctx, state, 'player', tNow);
      drawStageCastleAndTurret(ctx, state, 'enemy', tNow);
    }

    // Turret Range Arc Preview on Hover
    if (state.hoverTurretRange && state.phase === 'playing') {
      const turret = ERAS[state.player.era].turret;
      const rx = FIELD.leftCastleX + 8;
      const ry = (FIELD.roadTop + FIELD.roadBottom) * 0.5;
      ctx.save();
      ctx.fillStyle = 'rgba(255, 224, 102, 0.14)';
      ctx.strokeStyle = 'rgba(255, 224, 102, 0.85)';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 7]);
      ctx.beginPath();
      ctx.ellipse(rx, ry, turret.range, 86, 0, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.lineTo(rx, ry);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // 2. Ground Shadows + Depth-Sorted Units!
    drawUnitGroundShadows(ctx, state);
    if (state.units.length > 0) {
      const sorted = state.units.slice().sort((a, b) => a.y - b.y);
      for (const u of sorted) {
        if (currentStyle === 'stickman' && STICKMAN) {
          STICKMAN.drawUnit(ctx, u, state);
        } else if (currentStyle === 'anime') {
          drawAnimeUnit(ctx, u);
        } else if (CHIBI) {
          CHIBI.drawUnit(ctx, u, state, 'pen');
        }
      }
    }

    // 3. Projectiles, Unit HP Bars, VFX & Confetti
    drawProjectiles(ctx, state);
    drawUnitHealthBars(ctx, state);
    drawEffects(ctx, state);

    if (state.confetti && state.confetti.length > 0) {
      for (const cf of state.confetti) {
        ctx.save(); ctx.translate(cf.x, cf.y); ctx.rotate(cf.rot);
        ctx.fillStyle = cf.color; ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
        ctx.fillRect(-cf.size / 2, -cf.size * 0.35, cf.size, cf.size * 0.7);
        ctx.strokeRect(-cf.size / 2, -cf.size * 0.35, cf.size, cf.size * 0.7);
        ctx.restore();
      }
    }

    // 4. Event Banner
    if (state.banner) {
      const b = state.banner;
      const enter = Math.min(1, (b.duration - b.timer) * 6);
      const exit = Math.min(1, b.timer * 3);
      ctx.save(); ctx.globalAlpha = Math.min(enter, exit);
      ctx.translate(FIELD.width / 2, 114 - (1 - enter) * 18);
      ctx.font = '900 24px system-ui, sans-serif';
      const w = Math.max(320, ctx.measureText(b.text).width + 64);
      ctx.fillStyle = currentStyle === 'pen' ? '#2c2420' : 'rgba(14, 22, 38, 0.90)';
      ctx.strokeStyle = currentStyle === 'pen' ? '#e5c998' : 'rgba(255, 224, 130, 0.58)';
      ctx.lineWidth = 2.6;
      rr(ctx, -w / 2, -24, w, 48, 15); ctx.fill(); ctx.stroke();
      ctx.fillStyle = b.color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(b.text, 0, 1); ctx.restore();
    }

    ctx.restore();
  }

  function drawPortrait(canvas, unitId, side = 'player') {
    if (!canvas) return false;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (currentStyle === 'stickman' && STICKMAN) {
      return STICKMAN.drawPortrait(canvas, unitId);
    }

    if (currentStyle === 'anime') {
      const code = ANIME_UNIT_CODE[unitId] || '01';
      const img = sprites[`anime_port_${code}`];
      if (img) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(2, 2, w - 4, h - 4, 10);
        ctx.clip();
        // Cover-fit high-res anime portrait cleanly!
        const sc = Math.max((w - 4) / img.naturalWidth, (h - 4) / img.naturalHeight);
        const dw = img.naturalWidth * sc;
        const dh = img.naturalHeight * sc;
        ctx.drawImage(img, (w - dw) * 0.5, (h - dh) * 0.35, dw, dh);
        ctx.restore();
        ctx.strokeStyle = 'rgba(255, 232, 175, 0.42)';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.roundRect(2, 2, w - 4, h - 4, 10); ctx.stroke();
        return true;
      }
    }

    if (currentStyle === 'pen') {
      const penPort = sprites[`pen_port_${unitId}`];
      if (penPort) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(2, 2, w - 4, h - 4, 9);
        ctx.clip();
        const sc = Math.max((w - 4) / penPort.naturalWidth, (h - 4) / penPort.naturalHeight);
        const dw = penPort.naturalWidth * sc;
        const dh = penPort.naturalHeight * sc;
        ctx.drawImage(penPort, (w - dw) * 0.5, (h - dh) * 0.5, dw, dh);
        ctx.restore();
        ctx.strokeStyle = '#d4b582';
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.roundRect(2, 2, w - 4, h - 4, 9); ctx.stroke();
        return true;
      }
      if (CHIBI) return CHIBI.drawPortrait(canvas, unitId, side, 'pen');
    }

    return false;
  }

  return { render, drawPortrait, onReady, setStyle, getStyle };
})();

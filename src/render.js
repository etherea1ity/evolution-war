// Pure Unified Dual-Theme Hand-Inked 2.5D Storybook Renderer (Sunset Ref A + Moonlit Lantern Ref B)
window.EVO_RENDER = (() => {
  'use strict';

  const { FIELD, ERAS } = window.EVO_DATA;
  const CHIBI = window.EVO_CHIBI;
  const INK = '#1e1620';
  const PAPER = '#fbf2de';

  const ASSET_KEYS = [
    ['bg_sunset', 'assets/handink/bg_sunset.jpg'],
    ['bg_moonlit', 'assets/handink/bg_moonlit.jpg'],
    ['castle_p_0', 'assets/handink/castle_p_0.png'],
    ['castle_p_1', 'assets/handink/castle_p_1.png'],
    ['castle_p_2', 'assets/handink/castle_p_2.png'],
    ['castle_e_0', 'assets/handink/castle_e_0.png'],
    ['castle_e_1', 'assets/handink/castle_e_1.png'],
    ['castle_e_2', 'assets/handink/castle_e_2.png'],
    ['turret_0', 'assets/handink/turret_0.png'],
    ['turret_1', 'assets/handink/turret_1.png'],
    ['turret_2', 'assets/handink/turret_2.png'],
  ];

  const sprites = {};
  const flashCache = {};
  const moonCastleCache = {};
  const readyCallbacks = [];
  let loadedImages = 0;
  let currentTheme = 'sunset'; // 'sunset' (Ref A) | 'moonlit' (Ref B)

  function setTheme(theme) {
    currentTheme = theme === 'moonlit' ? 'moonlit' : 'sunset';
  }
  function getTheme() {
    return currentTheme;
  }

  function checkAllReady() {
    if (loadedImages === ASSET_KEYS.length) {
      readyCallbacks.forEach(fn => fn());
    }
  }

  function buildCaches(key, img) {
    // 1. Crisp white hit-flash silhouette
    const fc = document.createElement('canvas');
    fc.width = img.naturalWidth;
    fc.height = img.naturalHeight;
    const fg = fc.getContext('2d');
    fg.drawImage(img, 0, 0);
    fg.globalCompositeOperation = 'source-in';
    fg.fillStyle = '#fff9e6';
    fg.fillRect(0, 0, fc.width, fc.height);
    flashCache[key] = fc;

    // 2. Moonlit-graded variant for castles & turrets so they blend natively into the sapphire night!
    if (key.startsWith('castle_') || key.startsWith('turret_')) {
      const mc = document.createElement('canvas');
      mc.width = img.naturalWidth;
      mc.height = img.naturalHeight;
      const mg = mc.getContext('2d');
      mg.drawImage(img, 0, 0);
      mg.globalCompositeOperation = 'source-atop';
      // Cool sapphire-indigo night shade on top, fading to warm firelit tint near base doorway!
      const gr = mg.createLinearGradient(0, 0, 0, mc.height);
      gr.addColorStop(0.0, 'rgba(28, 56, 108, 0.36)');
      gr.addColorStop(0.55, 'rgba(24, 44, 86, 0.24)');
      gr.addColorStop(1.0, 'rgba(255, 138, 48, 0.08)');
      mg.fillStyle = gr;
      mg.fillRect(0, 0, mc.width, mc.height);
      moonCastleCache[key] = mc;
    }
  }

  for (const [key, src] of ASSET_KEYS) {
    const img = new Image();
    img.onload = () => {
      sprites[key] = img;
      if (!key.startsWith('bg_')) buildCaches(key, img);
      loadedImages++;
      checkAllReady();
    };
    img.onerror = () => {
      loadedImages++;
      checkAllReady();
    };
    img.src = src;
  }

  if (CHIBI) CHIBI.onReady(() => readyCallbacks.forEach(fn => fn()));

  function onReady(fn) {
    readyCallbacks.push(fn);
    if (loadedImages === ASSET_KEYS.length) fn();
    if (CHIBI) CHIBI.onReady(fn);
  }

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  const CASTLE_METRICS = {
    player: [
      { h: 214, roofX: -12, roofY: -188, doorX: 34, doorY: -36 },
      { h: 218, roofX: 0,   roofY: -192, doorX: 36, doorY: -32 },
      { h: 230, roofX: 4,   roofY: -172, doorX: 38, doorY: -30 },
    ],
    enemy: [
      { h: 214, roofX: 12,  roofY: -180, doorX: -34, doorY: -36 },
      { h: 222, roofX: 0,   roofY: -194, doorX: -36, doorY: -32 },
      { h: 230, roofX: -4,  roofY: -172, doorX: -38, doorY: -30 },
    ],
  };

  function drawDoorwayFirelight(ctx, state, side, tNow) {
    const camp = state[side];
    const isPlayer = side === 'player';
    const baseX = isPlayer ? FIELD.leftCastleX : FIELD.rightCastleX;
    const baseY = FIELD.roadTop + 124;
    const dir = isPlayer ? 1 : -1;
    const flicker = 0.88 + Math.sin(tNow * 11 + (isPlayer ? 0 : 2.3)) * 0.08 + Math.sin(tNow * 23) * 0.04;

    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    if (currentTheme === 'moonlit') {
      // Dramatic warm golden-orange firelight pouring out of the cave/gate onto the moonlit cobbles (Ref B!)
      const gx = baseX + dir * 48;
      const gy = baseY - 24;
      const cone = ctx.createRadialGradient(gx, gy, 10, gx + dir * 95, gy + 12, 235 * flicker);
      cone.addColorStop(0.0, 'rgba(255, 198, 92, 0.72)');
      cone.addColorStop(0.32, 'rgba(255, 134, 42, 0.44)');
      cone.addColorStop(0.68, 'rgba(235, 92, 28, 0.16)');
      cone.addColorStop(1.0, 'rgba(235, 92, 28, 0.0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.ellipse(gx + dir * 82, gy + 14, 210, 84, dir * 0.08, 0, Math.PI * 2);
      ctx.fill();

      // Hot glowing amber hearth right inside doorway
      const core = ctx.createRadialGradient(baseX + dir * 32, baseY - 34, 4, baseX + dir * 32, baseY - 34, 52 * flicker);
      core.addColorStop(0.0, 'rgba(255, 240, 175, 0.85)');
      core.addColorStop(0.5, 'rgba(255, 152, 48, 0.42)');
      core.addColorStop(1.0, 'rgba(255, 120, 30, 0.0)');
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(baseX + dir * 32, baseY - 34, 54, 0, Math.PI * 2);
      ctx.fill();
    } else if (camp.era === 0) {
      // Cozy subtle warm torch shimmer on the Stone Age cave in Sunset mode (Ref A!)
      const glow = ctx.createRadialGradient(baseX + dir * 30, baseY - 32, 4, baseX + dir * 30, baseY - 32, 72 * flicker);
      glow.addColorStop(0.0, 'rgba(255, 206, 112, 0.36)');
      glow.addColorStop(1.0, 'rgba(255, 148, 48, 0.0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(baseX + dir * 42, baseY - 18, 78, 36, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCastle(ctx, state, side, tNow) {
    const camp = state[side];
    const isPlayer = side === 'player';
    const baseX = isPlayer ? FIELD.leftCastleX : FIELD.rightCastleX;
    const baseY = FIELD.roadTop + 124;
    const dir = isPlayer ? 1 : -1;
    const era = camp.era;
    const metric = CASTLE_METRICS[side][era] || CASTLE_METRICS[side][0];

    const pop = camp.castlePop;
    const scaleY = 1 + Math.sin(pop * Math.PI * 2.6) * pop * 0.26;
    const scaleX = 1 - Math.sin(pop * Math.PI * 2.6) * pop * 0.14;

    ctx.save();
    ctx.translate(baseX, baseY);

    // Grounded contact shadow matching the stage lighting (NO pasted look!)
    ctx.fillStyle = currentTheme === 'moonlit' ? 'rgba(10, 14, 30, 0.56)' : 'rgba(54, 28, 18, 0.34)';
    ctx.beginPath();
    ctx.ellipse(isPlayer ? 8 : -8, -4, 112, 30, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(scaleX, scaleY);
    if (camp.castleHitFlash > 0) ctx.translate((Math.random() - 0.5) * 7, 0);

    const castleKey = `castle_${isPlayer ? 'p' : 'e'}_${era}`;
    const img = (currentTheme === 'moonlit' && moonCastleCache[castleKey]) ? moonCastleCache[castleKey] : sprites[castleKey];
    if (img) {
      const dh = metric.h;
      const dw = (img.width / img.height) * dh;
      ctx.drawImage(img, -dw / 2, -dh + 10, dw, dh);
      if (camp.castleHitFlash > 0 && flashCache[castleKey]) {
        ctx.save();
        ctx.globalAlpha = 0.52;
        ctx.drawImage(flashCache[castleKey], -dw / 2, -dh + 10, dw, dh);
        ctx.restore();
      }
    }

    // Castle burning smoke when below 45% HP
    if (camp.hp < camp.maxHp * 0.45 && Math.random() < 0.16 && state.phase === 'playing') {
      state.particles.push({
        kind: 'smoke',
        x: baseX + (Math.random() - 0.5) * 68,
        y: baseY - 118 - Math.random() * 42,
        vx: (Math.random() - 0.5) * 18,
        vy: -42 - Math.random() * 24,
        size: 13 + Math.random() * 12,
        color: '#463f4d',
        life: 0.78,
        maxLife: 0.78,
      });
    }

    // Roof-Mounted Hand-Inked Era Defense Weapon (ZERO white border!)
    if (camp.turretEra >= 0) {
      const tKey = `turret_${camp.turretEra}`;
      const tImg = (currentTheme === 'moonlit' && moonCastleCache[tKey]) ? moonCastleCache[tKey] : sprites[tKey];
      if (tImg) {
        const recoil = camp.turretRecoil;
        const lv2Boost = camp.turretLevel >= 2 ? 1.14 : 1.0;
        ctx.save();
        ctx.translate(metric.roofX - dir * recoil * 13, metric.roofY - recoil * 4);
        ctx.scale(dir * lv2Boost, lv2Boost);
        ctx.rotate(-recoil * 0.22);
        const th = camp.turretEra === 1 ? 82 : 76;
        const tw = (tImg.width / tImg.height) * th;
        ctx.fillStyle = 'rgba(20, 14, 28, 0.30)';
        ctx.beginPath();
        ctx.ellipse(0, 6, tw * 0.36, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(tImg, -tw / 2, -th + 12, tw, th);
        ctx.restore();

        if (camp.turretLevel >= 2) {
          ctx.save();
          ctx.translate(metric.roofX, metric.roofY + 14);
          ctx.fillStyle = '#f8d35c';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2.6;
          rr(ctx, -28, -10, 56, 20, 10);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = INK;
          ctx.font = '900 11px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('★★ LV.2', 0, 0);
          ctx.restore();
        }
      }
    } else if (isPlayer && state.phase === 'playing') {
      const cost = window.EVO_ENGINE.getTurretCost(state);
      if (cost !== null && camp.energy >= cost) {
        const pulse = 0.82 + Math.sin(tNow * 6) * 0.18;
        ctx.save();
        ctx.translate(metric.roofX, metric.roofY - 24);
        ctx.globalAlpha = pulse;
        ctx.fillStyle = '#f7d560';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.8;
        rr(ctx, -46, -14, 92, 26, 13);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.font = '900 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`+ ${ERAS[era].turret.name}`, 0, 0);
        ctx.restore();
      }
    }

    ctx.restore();

    // Doorway firelight spills out in front of the castle gate!
    drawDoorwayFirelight(ctx, state, side, tNow);
  }

  function drawCastleHpBar(ctx, state, side) {
    const camp = state[side];
    const isPlayer = side === 'player';
    const baseX = isPlayer ? FIELD.leftCastleX : FIELD.rightCastleX;
    const baseY = FIELD.roadTop + 124;
    const hpRatio = Math.max(0, camp.hp / camp.maxHp);
    const isMoon = currentTheme === 'moonlit';

    ctx.save();
    ctx.translate(baseX, baseY - 268);

    if (isMoon) {
      // Sleek dark-glass HP bar (Ref B!)
      ctx.fillStyle = 'rgba(13, 21, 36, 0.84)';
      ctx.strokeStyle = 'rgba(255, 245, 220, 0.28)';
      ctx.lineWidth = 2;
      rr(ctx, -64, -9, 128, 16, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      rr(ctx, -60, -5, 120, 8, 4);
      ctx.fill();

      ctx.fillStyle = isPlayer ? '#38d3c0' : '#ea4c54';
      rr(ctx, -60, -5, Math.max(0, 120 * hpRatio), 8, 4);
      ctx.fill();

      ctx.fillStyle = '#f5f2e8';
      ctx.strokeStyle = 'rgba(10, 15, 28, 0.9)';
      ctx.lineWidth = 3.5;
      ctx.font = '800 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      const label = `${Math.ceil(camp.hp)} / ${camp.maxHp}`;
      ctx.strokeText(label, 0, -15);
      ctx.fillText(label, 0, -15);
    } else {
      // Warm cream-parchment storybook HP bar (Ref A!)
      ctx.fillStyle = PAPER;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      rr(ctx, -66, -10, 132, 18, 9);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#2d2333';
      rr(ctx, -61, -6, 122, 10, 5);
      ctx.fill();

      ctx.fillStyle = isPlayer ? '#2ec4b6' : '#e64952';
      rr(ctx, -61, -6, Math.max(0, 122 * hpRatio), 10, 5);
      ctx.fill();

      ctx.fillStyle = PAPER;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.font = '800 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      const label = `${Math.ceil(camp.hp)} / ${camp.maxHp}`;
      ctx.strokeText(label, 0, -16);
      ctx.fillText(label, 0, -16);
    }
    ctx.restore();
  }

  function drawUnitGroundShadows(ctx, state) {
    const isMoon = currentTheme === 'moonlit';
    for (const u of state.units) {
      const roadT = Math.max(0, Math.min(1, (u.y - FIELD.roadTop) / (FIELD.roadBottom - FIELD.roadTop)));
      const persp = 0.88 + roadT * 0.22;
      const scale = u.def.scale * persp * (u.isBoss ? 1.18 : 1.0);
      const airScale = Math.max(0.35, 1 - (u.z || 0) / 240);
      const fade = u.dead ? Math.max(0, u.deathTimer / 0.35) : 1;

      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(u.x, u.y);

      if (u.isBoss && !u.dead) {
        const pulse = 1 + Math.sin(performance.now() * 0.008) * 0.12;
        ctx.strokeStyle = '#ffbe0b';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(0, 2, 42 * pulse, 13 * pulse, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (isMoon) {
        // Long dramatic angled shadow cast by cave firelight & roadside lanterns (Ref B!)
        const lightDir = u.x < 640 ? 1 : -1;
        ctx.fillStyle = 'rgba(12, 16, 32, 0.42)';
        ctx.beginPath();
        ctx.ellipse(lightDir * 14 * scale, 4, 32 * scale * airScale, 8.5 * scale * airScale, lightDir * 0.12, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Warm sunlit contact shadow on golden dirt (Ref A!)
        ctx.fillStyle = 'rgba(56, 30, 18, 0.34)';
        ctx.beginPath();
        ctx.ellipse(3, 2, 24 * scale * airScale, 7.5 * scale * airScale, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawUnitHealthBars(ctx, state) {
    for (const u of state.units) {
      if (u.dead || (!u.isBoss && u.hp >= u.maxHp)) continue;
      const roadT = Math.max(0, Math.min(1, (u.y - FIELD.roadTop) / (FIELD.roadBottom - FIELD.roadTop)));
      const persp = 0.88 + roadT * 0.22;
      const w = (u.isBoss ? 70 : 38) * Math.min(1.22, u.def.scale);
      const h = u.isBoss ? 7 : 4.5;
      const barY = u.y - (u.z || 0) - 96 * u.def.scale * persp - (u.isBoss ? 18 : 4);
      if (u.isBoss) {
        ctx.save();
        ctx.font = '900 13px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4;
        ctx.strokeText('👑 BOSS', u.x, barY - 6);
        ctx.fillStyle = '#ffe066';
        ctx.fillText('👑 BOSS', u.x, barY - 6);
        ctx.restore();
      }
      ctx.fillStyle = INK;
      ctx.fillRect(u.x - w / 2 - 1.5, barY - 1.5, w + 3, h + 3);
      ctx.fillStyle = '#261f30';
      ctx.fillRect(u.x - w / 2, barY, w, h);
      ctx.fillStyle = u.isBoss ? '#ff9f1c' : u.side === 'player' ? '#38d9a9' : '#ff595e';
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
      ctx.lineWidth = 2.8;
      if (pr.weapon === 'cannon') {
        ctx.fillStyle = 'rgba(255, 152, 42, 0.78)';
        ctx.beginPath(); ctx.arc(-pr.dir * 11, 0, 12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#2d2b38';
        ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#686780';
        ctx.beginPath(); ctx.arc(-3, -3, 3, 0, Math.PI * 2); ctx.fill();
      } else if (pr.weapon === 'bomb') {
        ctx.fillStyle = '#282633';
        ctx.beginPath(); ctx.arc(0, 0, 8.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ff8c24';
        ctx.beginPath(); ctx.arc(-pr.dir * 5, -8, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff29e';
        ctx.beginPath(); ctx.arc(-pr.dir * 5, -8, 2.6, 0, Math.PI * 2); ctx.fill();
      } else if (pr.weapon === 'catapult' || pr.weapon === 'sling') {
        const r = pr.weapon === 'catapult' ? 11 : 6;
        ctx.fillStyle = '#8b92a0';
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#bfc6d4';
        ctx.beginPath(); ctx.arc(-r * 0.28, -r * 0.28, r * 0.35, 0, Math.PI * 2); ctx.fill();
      } else if (pr.weapon === 'ballista') {
        ctx.strokeStyle = INK; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.moveTo(-pr.dir * 26, 0); ctx.lineTo(pr.dir * 18, 0); ctx.stroke();
        ctx.strokeStyle = '#ffdd57'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(-pr.dir * 26, 0); ctx.lineTo(pr.dir * 18, 0); ctx.stroke();
      } else if (pr.weapon === 'musket') {
        ctx.strokeStyle = '#fff3b0'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(-pr.dir * 30, 0); ctx.lineTo(pr.dir * 8, 0); ctx.stroke();
      } else {
        ctx.strokeStyle = INK; ctx.lineWidth = 4.6;
        ctx.beginPath(); ctx.moveTo(-pr.dir * 14, 0); ctx.lineTo(pr.dir * 13, 0); ctx.stroke();
        ctx.strokeStyle = '#f3d189'; ctx.lineWidth = 2.2; ctx.stroke();
        ctx.fillStyle = '#ffe066';
        ctx.beginPath(); ctx.arc(pr.dir * 13, 0, 3.2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    for (const s of state.skyStrikes) {
      if (s.delay > 0) continue;
      ctx.fillStyle = 'rgba(255, 110, 60, 0.30)';
      ctx.beginPath(); ctx.ellipse(s.tx, s.ty, 24, 9, 0, 0, Math.PI * 2); ctx.fill();
      const y = s.y - s.z;
      ctx.save(); ctx.translate(s.x, y);
      if (s.kind === 'barrage') {
        ctx.fillStyle = 'rgba(255, 108, 48, 0.82)'; ctx.beginPath(); ctx.arc(-8, -10, 14, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#292734'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else if (s.kind === 'rockslide') {
        ctx.fillStyle = '#8b929e'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else {
        ctx.rotate(1.15); ctx.strokeStyle = INK; ctx.lineWidth = 6.5;
        ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(14, 0); ctx.stroke();
        ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 3.2; ctx.stroke();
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
      if (pt.kind === 'smoke' || pt.kind === 'dust') {
        ctx.strokeStyle = 'rgba(30, 22, 32, 0.34)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      ctx.restore();
    }

    for (const v of state.vfx) {
      const t = v.age / v.life;
      ctx.save();
      ctx.translate(v.x, v.y);
      if (v.kind === 'slash') {
        ctx.scale(v.dir || 1, 1); ctx.globalAlpha = 1 - t;
        ctx.strokeStyle = INK; ctx.lineWidth = 9.5 * (1 - t);
        ctx.beginPath(); ctx.arc(-8, 0, v.radius, -1.0, 0.9); ctx.stroke();
        ctx.strokeStyle = v.color; ctx.lineWidth = 5.2 * (1 - t); ctx.stroke();
      } else if (v.kind === 'spark') {
        ctx.globalAlpha = 1 - t; const r = v.size * (0.5 + t * 0.75);
        ctx.fillStyle = v.color; ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4, rad = i % 2 === 0 ? r : r * 0.38;
          ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (v.kind === 'muzzle') {
        ctx.scale(v.dir || 1, 1); const sc = (v.scale || 1) * (1 - t * 0.5);
        ctx.fillStyle = '#fff1a8'; ctx.strokeStyle = '#ff7b00'; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(26 * sc, -10 * sc); ctx.lineTo(16 * sc, 0); ctx.lineTo(30 * sc, 0);
        ctx.lineTo(16 * sc, 3 * sc); ctx.lineTo(24 * sc, 11 * sc);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (v.kind === 'explosion') {
        ctx.globalAlpha = Math.max(0, 1 - t * t); const r = v.radius * (0.4 + Math.sin(t * Math.PI * 0.65) * 0.88);
        for (const [rad, col, sc, lw] of [[r, '#ff6b35', INK, 3.2], [r * 0.62, '#ffe066', INK, 2.2]]) {
          ctx.fillStyle = col; ctx.strokeStyle = sc; ctx.lineWidth = lw;
          ctx.beginPath();
          for (let i = 0; i < 14; i++) {
            const a = (i * Math.PI * 2) / 14 + t * 0.4, rr2 = i % 2 === 0 ? rad : rad * 0.55;
            ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2);
          }
          ctx.closePath(); ctx.fill(); ctx.stroke();
        }
      } else if (v.kind === 'evoBurst') {
        ctx.globalAlpha = Math.max(0, 1 - t); const r = 85 + t * 400;
        ctx.strokeStyle = INK; ctx.lineWidth = 12 * (1 - t);
        ctx.beginPath(); ctx.ellipse(0, 95, r, r * 0.34, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = v.color || '#ffe066'; ctx.lineWidth = 6.5 * (1 - t); ctx.stroke();
        ctx.fillStyle = 'rgba(255, 224, 102, 0.46)';
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI) / 6 + t * 0.3;
          ctx.beginPath();
          ctx.moveTo(0, -30);
          ctx.lineTo(Math.cos(a - 0.08) * r * 0.9, -30 + Math.sin(a - 0.08) * r * 0.9);
          ctx.lineTo(Math.cos(a + 0.08) * r * 0.9, -30 + Math.sin(a + 0.08) * r * 0.9);
          ctx.closePath(); ctx.fill();
        }
      }
      ctx.restore();
    }

    for (const pop of state.popups) {
      const alpha = Math.min(1, (pop.life / pop.maxLife) * 1.4);
      ctx.save(); ctx.globalAlpha = alpha;
      ctx.font = `900 ${pop.size}px system-ui, sans-serif`; ctx.textAlign = 'center';
      ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color; ctx.fillText(pop.text, pop.x, pop.y); ctx.restore();
    }
  }

  function drawAtmosphereFx(ctx, tNow) {
    ctx.save();
    if (currentTheme === 'moonlit') {
      // Live flickering lantern glow & warm dancing embers along the 4 roadside stone lanterns!
      ctx.globalCompositeOperation = 'screen';
      const lanterns = [318, 532, 748, 962];
      for (let i = 0; i < lanterns.length; i++) {
        const lx = lanterns[i];
        const fl = 0.86 + Math.sin(tNow * 8.5 + i * 1.9) * 0.14;
        const g = ctx.createRadialGradient(lx, 330, 3, lx, 330, 44 * fl);
        g.addColorStop(0.0, 'rgba(255, 240, 175, 0.55)');
        g.addColorStop(0.5, 'rgba(255, 168, 58, 0.24)');
        g.addColorStop(1.0, 'rgba(255, 140, 40, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(lx, 330, 44 * fl, 0, Math.PI * 2);
        ctx.fill();
      }
      // Cool pale moonlit fireflies floating over the valley & river
      for (let i = 0; i < 16; i++) {
        const fx = ((i * 179 + tNow * (10 + (i % 4) * 4)) % (FIELD.width + 60)) - 30;
        const fy = 120 + ((i * 93) % 240) + Math.sin(tNow * 1.9 + i) * 12;
        const alpha = 0.22 + Math.sin(tNow * 2.8 + i * 1.5) * 0.18;
        ctx.fillStyle = i % 3 === 0
          ? `rgba(255, 214, 130, ${Math.max(0.04, alpha)})`
          : `rgba(175, 224, 255, ${Math.max(0.04, alpha)})`;
        ctx.beginPath();
        ctx.arc(fx, fy, 1.8 + (i % 3) * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Warm drifting sunset sun-motes / autumn pollen (Ref A!)
      for (let i = 0; i < 16; i++) {
        const fx = ((i * 173 + tNow * (14 + (i % 4) * 5)) % (FIELD.width + 60)) - 30;
        const fy = 95 + ((i * 89) % 280) + Math.sin(tNow * 1.7 + i) * 14;
        const alpha = 0.22 + Math.sin(tNow * 2.4 + i * 1.7) * 0.18;
        ctx.fillStyle = `rgba(255, 232, 162, ${Math.max(0.05, alpha)})`;
        ctx.beginPath();
        ctx.arc(fx, fy, 1.8 + (i % 3) * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function render(ctx, state) {
    const tNow = performance.now() * 0.001;
    ctx.save();
    if (state.shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    }

    // 1. Hand-Inked Stage Background (Sunset Ref A or Moonlit Ref B!)
    const bgImg = sprites[currentTheme === 'moonlit' ? 'bg_moonlit' : 'bg_sunset'];
    if (bgImg) {
      ctx.drawImage(bgImg, 0, 0, FIELD.width, FIELD.height);
    } else {
      ctx.fillStyle = currentTheme === 'moonlit' ? '#0e1d36' : '#2a1d28';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }

    // Subtle atmospheric particles & lantern flicker
    drawAtmosphereFx(ctx, tNow);

    // Turret Range Arc Preview on Hover
    if (state.hoverTurretRange && state.phase === 'playing') {
      const turret = ERAS[state.player.era].turret;
      const rx = FIELD.leftCastleX + 8;
      const ry = (FIELD.roadTop + FIELD.roadBottom) * 0.5;
      ctx.save();
      ctx.fillStyle = 'rgba(255, 224, 102, 0.16)';
      ctx.strokeStyle = 'rgba(255, 224, 102, 0.88)';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 7]);
      ctx.beginPath();
      ctx.ellipse(rx, ry, turret.range, 92, 0, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.lineTo(rx, ry);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 2. Hand-Inked Evolving Castles + Roof Turrets + Doorway Firelight
    drawCastle(ctx, state, 'player', tNow);
    drawCastle(ctx, state, 'enemy', tNow);

    // 3. Ground Shadows + Boss Auras under our Chibi Warriors
    drawUnitGroundShadows(ctx, state);

    // 4. Depth-sorted 2.2-Head Articulated Hand-Inked Chibi Warriors!
    if (CHIBI && state.units.length > 0) {
      const sorted = state.units.slice().sort((a, b) => a.y - b.y);
      for (const u of sorted) {
        CHIBI.drawUnit(ctx, u, state, currentTheme);
      }
    }

    // 5. Projectiles, Combat VFX, Health Bars & Victory Confetti!
    drawProjectiles(ctx, state);
    drawUnitHealthBars(ctx, state);
    drawCastleHpBar(ctx, state, 'player');
    drawCastleHpBar(ctx, state, 'enemy');
    drawEffects(ctx, state);

    if (state.confetti && state.confetti.length > 0) {
      for (const cf of state.confetti) {
        ctx.save(); ctx.translate(cf.x, cf.y); ctx.rotate(cf.rot);
        ctx.fillStyle = cf.color; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
        ctx.fillRect(-cf.size / 2, -cf.size * 0.35, cf.size, cf.size * 0.7);
        ctx.strokeRect(-cf.size / 2, -cf.size * 0.35, cf.size, cf.size * 0.7);
        ctx.restore();
      }
    }

    // 6. Center Event Banner
    if (state.banner) {
      const b = state.banner;
      const enter = Math.min(1, (b.duration - b.timer) * 6);
      const exit = Math.min(1, b.timer * 3);
      ctx.save(); ctx.globalAlpha = Math.min(enter, exit);
      ctx.translate(FIELD.width / 2, 108 - (1 - enter) * 18);
      ctx.font = '900 25px system-ui, sans-serif';
      const w = Math.max(320, ctx.measureText(b.text).width + 64);
      if (currentTheme === 'moonlit') {
        ctx.fillStyle = 'rgba(14, 22, 38, 0.88)';
        ctx.strokeStyle = 'rgba(255, 224, 130, 0.55)';
        ctx.lineWidth = 2.5;
        rr(ctx, -w / 2, -25, w, 50, 16); ctx.fill(); ctx.stroke();
      } else {
        ctx.fillStyle = PAPER; ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
        rr(ctx, -w / 2, -25, w, 50, 16); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#231b2c'; rr(ctx, -w / 2 + 5, -20, w - 10, 40, 12); ctx.fill();
      }
      ctx.fillStyle = b.color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(b.text, 0, 1); ctx.restore();
    }

    ctx.restore();
  }

  function drawPortrait(canvas, unitId, side = 'player') {
    if (CHIBI && CHIBI.drawPortrait(canvas, unitId, side)) {
      return true;
    }
    return false;
  }

  return { render, drawPortrait, onReady, setTheme, getTheme };
})();

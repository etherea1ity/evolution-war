// Hybrid 2.5D Renderer: Lush Hand-Painted Storybook World & Castles + Real 3D Cel-Shaded Skeletal Warriors!
window.EVO_RENDER = (() => {
  'use strict';

  const { FIELD, ERAS } = window.EVO_DATA;
  const INK = '#1c1522';
  const PAPER = '#f8efd9';

  const ASSET_KEYS = [
    ['bg', 'assets/storybook/stage_bg.jpg'],
    ['castle_p_0', 'assets/storybook/castle_p_0.png'],
    ['castle_p_1', 'assets/storybook/castle_p_1.png'],
    ['castle_p_2', 'assets/storybook/castle_p_2.png'],
    ['castle_e_0', 'assets/storybook/castle_e_0.png'],
    ['castle_e_1', 'assets/storybook/castle_e_1.png'],
    ['castle_e_2', 'assets/storybook/castle_e_2.png'],
    ['turret_0', 'assets/storybook/turret_0.png'],
    ['turret_1', 'assets/storybook/turret_1.png'],
    ['turret_2', 'assets/storybook/turret_2.png'],
  ];

  const sprites = {};
  const flashCache = {};
  const readyCallbacks = [];
  let loadedImages = 0;

  function checkAllReady() {
    if (loadedImages === ASSET_KEYS.length) {
      readyCallbacks.forEach(fn => fn());
    }
  }

  function buildFlash(key, img) {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, c.width, c.height);
    flashCache[key] = c;
  }

  for (const [key, src] of ASSET_KEYS) {
    const img = new Image();
    img.onload = () => {
      sprites[key] = img;
      if (key !== 'bg') buildFlash(key, img);
      loadedImages++;
      checkAllReady();
    };
    img.onerror = () => {
      loadedImages++;
      checkAllReady();
    };
    img.src = src;
  }

  if (globalThis.EVO_MODELS3D) {
    globalThis.EVO_MODELS3D.onReady(() => readyCallbacks.forEach(fn => fn()));
  }

  function onReady(fn) {
    readyCallbacks.push(fn);
    if (loadedImages === ASSET_KEYS.length) fn();
    if (globalThis.EVO_MODELS3D) globalThis.EVO_MODELS3D.onReady(fn);
  }

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  const CASTLE_METRICS = {
    player: [
      { h: 218, roofX: -12, roofY: -194 },
      { h: 222, roofX: 0,   roofY: -198 },
      { h: 235, roofX: 4,   roofY: -176 },
    ],
    enemy: [
      { h: 218, roofX: 12,  roofY: -186 },
      { h: 226, roofX: 0,   roofY: -200 },
      { h: 235, roofX: -4,  roofY: -176 },
    ],
  };

  function drawCastle(ctx, state, side) {
    const camp = state[side];
    const isPlayer = side === 'player';
    const baseX = isPlayer ? FIELD.leftCastleX : FIELD.rightCastleX;
    const baseY = FIELD.roadTop + 114;
    const dir = isPlayer ? 1 : -1;
    const era = camp.era;
    const metric = CASTLE_METRICS[side][era] || CASTLE_METRICS[side][0];

    const pop = camp.castlePop;
    const scaleY = 1 + Math.sin(pop * Math.PI * 2.6) * pop * 0.28;
    const scaleX = 1 - Math.sin(pop * Math.PI * 2.6) * pop * 0.16;

    ctx.save();
    ctx.translate(baseX, baseY);

    ctx.fillStyle = 'rgba(22, 15, 28, 0.36)';
    ctx.beginPath();
    ctx.ellipse(isPlayer ? 8 : -8, -4, 108, 30, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(scaleX, scaleY);
    if (camp.castleHitFlash > 0) ctx.translate((Math.random() - 0.5) * 7, 0);

    const castleKey = `castle_${isPlayer ? 'p' : 'e'}_${era}`;
    const img = sprites[castleKey];
    if (img) {
      const dh = metric.h;
      const dw = (img.naturalWidth / img.naturalHeight) * dh;
      ctx.drawImage(img, -dw / 2, -dh + 10, dw, dh);
      if (camp.castleHitFlash > 0 && flashCache[castleKey]) {
        ctx.save();
        ctx.globalAlpha = 0.55;
        ctx.drawImage(flashCache[castleKey], -dw / 2, -dh + 10, dw, dh);
        ctx.restore();
      }
    }

    // Castle burning smoke when below 45% HP
    if (camp.hp < camp.maxHp * 0.45 && Math.random() < 0.16 && state.phase === 'playing') {
      state.particles.push({
        kind: 'smoke',
        x: baseX + (Math.random() - 0.5) * 70,
        y: baseY - 120 - Math.random() * 45,
        vx: (Math.random() - 0.5) * 18,
        vy: -42 - Math.random() * 24,
        size: 13 + Math.random() * 12,
        color: '#463f4d',
        life: 0.78,
        maxLife: 0.78,
      });
    }

    // Hand-Painted Roof-Mounted Era Defense Weapon with snappy launch recoil!
    if (camp.turretEra >= 0) {
      const tKey = `turret_${camp.turretEra}`;
      const tImg = sprites[tKey];
      if (tImg) {
        const recoil = camp.turretRecoil;
        const lv2Boost = camp.turretLevel >= 2 ? 1.13 : 1.0;
        ctx.save();
        ctx.translate(metric.roofX - dir * recoil * 13, metric.roofY - recoil * 4);
        ctx.scale(dir * lv2Boost, lv2Boost);
        ctx.rotate(-recoil * 0.22);
        const th = camp.turretEra === 1 ? 84 : 78;
        const tw = (tImg.naturalWidth / tImg.naturalHeight) * th;
        ctx.fillStyle = 'rgba(20, 14, 28, 0.28)';
        ctx.beginPath();
        ctx.ellipse(0, 6, tw * 0.36, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(tImg, -tw / 2, -th + 12, tw, th);
        ctx.restore();

        if (camp.turretLevel >= 2) {
          ctx.save();
          ctx.translate(metric.roofX, metric.roofY + 16);
          ctx.fillStyle = '#ffe066';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2.5;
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
        const pulse = 0.78 + Math.sin(state.time * 6) * 0.22;
        ctx.save();
        ctx.translate(metric.roofX, metric.roofY - 26);
        ctx.globalAlpha = pulse;
        ctx.fillStyle = '#ffe066';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        rr(ctx, -46, -15, 92, 28, 14);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.font = '900 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`+ ${ERAS[era].turret.name}`, 0, -1);
        ctx.restore();
      }
    }

    ctx.restore();
  }

  function drawCastleHpBar(ctx, state, side) {
    const camp = state[side];
    const isPlayer = side === 'player';
    const baseX = isPlayer ? FIELD.leftCastleX : FIELD.rightCastleX;
    const baseY = FIELD.roadTop + 114;
    const hpRatio = Math.max(0, camp.hp / camp.maxHp);

    ctx.save();
    ctx.translate(baseX, baseY - 278);
    ctx.fillStyle = PAPER;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    rr(ctx, -66, -10, 132, 18, 9);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#2a2232';
    rr(ctx, -61, -6, 122, 10, 5);
    ctx.fill();

    ctx.fillStyle = isPlayer ? '#2ec4b6' : '#e63946';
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
    ctx.restore();
  }

  function drawUnitGroundShadows(ctx, state) {
    for (const u of state.units) {
      const scale = u.def.scale;
      const shadowScale = Math.max(0.4, 1 - u.z / 260);
      ctx.save();
      ctx.translate(u.x, u.y);
      if (u.isBoss && !u.dead) {
        const pulse = 1 + Math.sin(performance.now() * 0.008) * 0.12;
        ctx.strokeStyle = '#ffbe0b';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(0, 2, 42 * pulse, 13 * pulse, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(22, 14, 28, 0.34)';
      ctx.beginPath();
      ctx.ellipse(3, 2, 23 * scale * shadowScale, 7.5 * scale * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawUnitHealthBars(ctx, state) {
    for (const u of state.units) {
      if (u.dead || (!u.isBoss && u.hp >= u.maxHp)) continue;
      const w = (u.isBoss ? 72 : 38) * Math.min(1.25, u.def.scale);
      const h = u.isBoss ? 7 : 4;
      const barY = u.y - u.z - 94 * u.def.scale - (u.isBoss ? 14 : 4);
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
      ctx.fillStyle = '#2d2536';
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
        ctx.fillStyle = '#ff9f1c';
        ctx.beginPath(); ctx.arc(-pr.dir * 10, 0, 14, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = PAPER;
        ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#2d2b38';
        ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else if (pr.weapon === 'bomb') {
        ctx.fillStyle = PAPER;
        ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#282633';
        ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffdd57';
        ctx.beginPath(); ctx.arc(-pr.dir * 5, -8, 4.5, 0, Math.PI * 2); ctx.fill();
      } else if (pr.weapon === 'catapult' || pr.weapon === 'sling') {
        const r = pr.weapon === 'catapult' ? 11 : 6;
        ctx.fillStyle = PAPER;
        ctx.beginPath(); ctx.arc(0, 0, r + 3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#7f8794';
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else if (pr.weapon === 'ballista') {
        ctx.strokeStyle = PAPER; ctx.lineWidth = 10;
        ctx.beginPath(); ctx.moveTo(-pr.dir * 26, 0); ctx.lineTo(pr.dir * 18, 0); ctx.stroke();
        ctx.strokeStyle = '#ffdd57'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(-pr.dir * 26, 0); ctx.lineTo(pr.dir * 18, 0); ctx.stroke();
      } else if (pr.weapon === 'musket') {
        ctx.strokeStyle = '#fff3b0'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(-pr.dir * 30, 0); ctx.lineTo(pr.dir * 8, 0); ctx.stroke();
      } else {
        ctx.strokeStyle = PAPER; ctx.lineWidth = 5.5;
        ctx.beginPath(); ctx.moveTo(-pr.dir * 14, 0); ctx.lineTo(pr.dir * 13, 0); ctx.stroke();
        ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.stroke();
        ctx.fillStyle = '#ffe066';
        ctx.beginPath(); ctx.arc(pr.dir * 13, 0, 3.2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    for (const s of state.skyStrikes) {
      if (s.delay > 0) continue;
      ctx.fillStyle = 'rgba(255, 110, 60, 0.28)';
      ctx.beginPath(); ctx.ellipse(s.tx, s.ty, 24, 9, 0, 0, Math.PI * 2); ctx.fill();
      const y = s.y - s.z;
      ctx.save(); ctx.translate(s.x, y);
      if (s.kind === 'barrage') {
        ctx.fillStyle = '#ff6b35'; ctx.beginPath(); ctx.arc(-8, -10, 15, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#292734'; ctx.strokeStyle = PAPER; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else if (s.kind === 'rockslide') {
        ctx.fillStyle = '#8b929e'; ctx.strokeStyle = PAPER; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else {
        ctx.rotate(1.15); ctx.strokeStyle = PAPER; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(14, 0); ctx.stroke();
        ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 3.5; ctx.stroke();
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
        ctx.strokeStyle = 'rgba(28, 21, 34, 0.32)';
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
        ctx.strokeStyle = PAPER; ctx.lineWidth = 10 * (1 - t);
        ctx.beginPath(); ctx.arc(-8, 0, v.radius, -1.0, 0.9); ctx.stroke();
        ctx.strokeStyle = v.color; ctx.lineWidth = 5 * (1 - t); ctx.stroke();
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
        ctx.fillStyle = '#fff1a8'; ctx.strokeStyle = '#ff7b00'; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(26 * sc, -10 * sc); ctx.lineTo(16 * sc, 0); ctx.lineTo(30 * sc, 0);
        ctx.lineTo(16 * sc, 3 * sc); ctx.lineTo(24 * sc, 11 * sc);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (v.kind === 'explosion') {
        ctx.globalAlpha = Math.max(0, 1 - t * t); const r = v.radius * (0.4 + Math.sin(t * Math.PI * 0.65) * 0.88);
        for (const [rad, col, sc, lw] of [[r * 1.1, PAPER, PAPER, 4], [r, '#ff6b35', INK, 3], [r * 0.62, '#ffe066', INK, 2]]) {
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
        ctx.strokeStyle = PAPER; ctx.lineWidth = 15 * (1 - t);
        ctx.beginPath(); ctx.ellipse(0, 95, r, r * 0.34, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = v.color || '#ffe066'; ctx.lineWidth = 7.5 * (1 - t); ctx.stroke();
        ctx.fillStyle = 'rgba(255, 224, 102, 0.52)';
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
      ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color; ctx.fillText(pop.text, pop.x, pop.y); ctx.restore();
    }
  }

  function render(ctx, state) {
    ctx.save();
    if (state.shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    }

    // 1. Hand-Painted 2.5D Storybook Twilight Battlefield Background
    if (sprites.bg) {
      ctx.drawImage(sprites.bg, 0, 0, FIELD.width, FIELD.height);
    } else {
      ctx.fillStyle = '#183148';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }

    // Chapter atmospheric lighting glaze (Twilight Dawn / Golden Sunset / Night Blitz)
    if (state.chapter && state.chapter.atmosphere) {
      ctx.fillStyle = state.chapter.atmosphere;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }

    // Floating warm golden fireflies / embers
    const tNow = performance.now() * 0.001;
    ctx.save();
    for (let i = 0; i < 18; i++) {
      const fx = ((i * 173 + tNow * (12 + (i % 4) * 5)) % (FIELD.width + 60)) - 30;
      const fy = 110 + ((i * 97) % 290) + Math.sin(tNow * 1.8 + i) * 14;
      const alpha = 0.25 + Math.sin(tNow * 2.6 + i * 1.7) * 0.22;
      ctx.fillStyle = `rgba(255, 232, 158, ${Math.max(0.05, alpha)})`;
      ctx.beginPath(); ctx.arc(fx, fy, 2 + (i % 3), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // Turret Range Arc Preview on Hover
    if (state.hoverTurretRange && state.phase === 'playing') {
      const turret = ERAS[state.player.era].turret;
      const rx = FIELD.leftCastleX + 8;
      const ry = (FIELD.roadTop + FIELD.roadBottom) * 0.5;
      ctx.save();
      ctx.fillStyle = 'rgba(255, 224, 102, 0.14)';
      ctx.strokeStyle = 'rgba(255, 224, 102, 0.85)';
      ctx.lineWidth = 3; ctx.setLineDash([10, 7]);
      ctx.beginPath(); ctx.ellipse(rx, ry, turret.range, 88, 0, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.lineTo(rx, ry); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // 2. Hand-Painted Evolving Castles + Roof Turrets
    drawCastle(ctx, state, 'player');
    drawCastle(ctx, state, 'enemy');

    // 3. Ground Shadows + Boss Auras under our 3D Warriors
    drawUnitGroundShadows(ctx, state);

    // 4. REAL SCULPTED 3D CEL-SHADED WARRIORS WITH FULL 3D SKELETAL ANIMATIONS!
    if (globalThis.EVO_MODELS3D) {
      globalThis.EVO_MODELS3D.drawUnits(ctx, state);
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

    // 6. Storybook Center Banner
    if (state.banner) {
      const b = state.banner;
      const enter = Math.min(1, (b.duration - b.timer) * 6);
      const exit = Math.min(1, b.timer * 3);
      ctx.save(); ctx.globalAlpha = Math.min(enter, exit);
      ctx.translate(FIELD.width / 2, 108 - (1 - enter) * 18);
      ctx.font = '900 26px system-ui, sans-serif';
      const w = Math.max(320, ctx.measureText(b.text).width + 64);
      ctx.fillStyle = PAPER; ctx.strokeStyle = INK; ctx.lineWidth = 4;
      rr(ctx, -w / 2, -26, w, 52, 16); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#231c2e'; rr(ctx, -w / 2 + 5, -21, w - 10, 42, 12); ctx.fill();
      ctx.fillStyle = b.color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(b.text, 0, 1); ctx.restore();
    }

    ctx.restore();
  }

  function drawPortrait(canvas, unitId, side = 'player') {
    if (globalThis.EVO_MODELS3D && globalThis.EVO_MODELS3D.drawPortrait(canvas, unitId, side)) {
      return true;
    }
    return false;
  }

  return { render, drawPortrait, onReady };
})();

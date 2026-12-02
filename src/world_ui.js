// Pure Hand-Inked World Map Renderer — Native Retina Canvas + Seamless Horizontal Wrapping + 1:1 Screen-Space Landmarks
window.EVO_WORLD_UI = (() => {
  'use strict';

  const WORLD = window.EVO_WORLD;
  const PROGRESS_KEY = 'evolution-war.world.japan.v2';
  const MAP_W = WORLD.MAP_SIZE.width;   // 1726 lossless PNG
  const MAP_H = WORLD.MAP_SIZE.height;  // 887  lossless PNG

  let progress = {};
  let activeCampaign = 'main';
  let selectedPlaceId = 'japan';
  let selectedStageId = 'jp_1';
  let dispatchOpen = true;
  let callbacks = { onLaunch: null, onToggleMute: null };

  // Preload lossless seamless map image
  const mapImg = new Image();
  let mapReady = false;
  mapImg.onload = () => { mapReady = true; };
  mapImg.src = 'assets/styles/pen/world_map.png';

  // Camera state (world coords in 1726x887, horizontal infinite seamless wrap!)
  const cam = {
    x: 0,
    y: 0,
    zoom: 1.08,
    vx: 0,
    vy: 0,
    dragging: false,
    wasDragging: false,
    pointerId: null,
    lastX: 0,
    lastY: 0,
    downX: 0,
    downY: 0,
    target: null,
  };

  let rafId = null;
  let lastNow = 0;
  let elapsed = 0;
  let isVisible = false;
  let toastTimer = null;

  // Crisp subtle hand-inked ambient life (world coords in 1726x887!)
  const clouds = Array.from({ length: 11 }, (_, i) => ({
    x: (i * 167 + 90) % MAP_W,
    y: 75 + ((i * 109) % (MAP_H - 180)),
    w: 72 + (i % 3) * 34,
    h: 22 + (i % 3) * 8,
    speed: 6.5 + (i % 4) * 2.4,
    alpha: 0.14 + (i % 3) * 0.04,
  }));

  const ships = [
    { x: 1465, y: 385, vx: 6.2,  phase: 0.5, minX: 1350, maxX: 1650 }, // East of Japan / Pacific
    { x: 1385, y: 495, vx: -5.4, phase: 2.2, minX: 1280, maxX: 1490 }, // Philippine / South China Sea
    { x: 1125, y: 540, vx: 4.8,  phase: 4.1, minX: 1010, maxX: 1245 }, // Indian Ocean
    { x: 565,  y: 365, vx: 5.5,  phase: 1.4, minX: 470,  maxX: 675  }, // North Atlantic
    { x: 660,  y: 625, vx: -4.6, phase: 3.3, minX: 560,  maxX: 745  }, // South Atlantic
  ];

  const birds = Array.from({ length: 5 }, (_, i) => ({
    x: (i * 340 + 180) % MAP_W,
    y: 165 + (i % 3) * 165,
    speed: 17 + (i % 3) * 4,
    phase: i * 1.5,
    count: 3 + (i % 2),
  }));

  const smokePuffs = [];
  let smokeAccum = 0;

  // Monochrome antique sepia-ink SVGs (ZERO Windows emojis!)
  const ICO_LOCK = `<svg class="ink-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="7.2" width="9" height="6.8" rx="1"/><path d="M5.5 7.2V5.2a2.5 2.5 0 0 1 5 0v2"/></svg>`;
  const ICO_CHECK = `<svg class="ink-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="3,8.5 6.5,12 13,4.5"/></svg>`;
  const ICO_CROWN = `<svg class="ink-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><path d="M2.2 12L3.2 5.2L6.2 8.2L8 3.6L9.8 8.2L12.8 5.2L13.8 12Z"/></svg>`;

  const $ = id => document.getElementById(id);
  const landmarkEls = new Map();

  function loadProgress() {
    try {
      const raw = JSON.parse(localStorage.getItem(PROGRESS_KEY));
      if (raw && typeof raw === 'object') progress = raw;
    } catch {
      progress = {};
    }
    const demoProg = new URLSearchParams(window.location.search).get('demo_progress');
    if (demoProg === '1') progress = { jp_1: 3 };
    else if (demoProg === '2') progress = { jp_1: 3, jp_2: 3 };
    else if (demoProg === '3') progress = { jp_1: 3, jp_2: 3, jp_grand: 3 };
  }

  function saveProgress() {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    } catch {}
  }

  function getStars(stageId) {
    return Math.max(0, Math.min(3, Number(progress[stageId]) || 0));
  }

  function isCleared(stageId) {
    return getStars(stageId) > 0;
  }

  function isPlaceCleared(place) {
    if (!place || !place.implemented || !place.stages) return false;
    return place.stages.every(s => isCleared(s.id));
  }

  function isStageUnlocked(stage) {
    if (!stage) return false;
    if (!stage.requires || !stage.requires.length) return true;
    return stage.requires.every(id => isCleared(id));
  }

  function getPlaceStatus(place, index) {
    const prevPlace = index > 0 ? WORLD.PLACES[index - 1] : null;
    const prevCleared = !prevPlace || isPlaceCleared(prevPlace);
    if (!place.implemented) {
      // Show immediate next stop (China) quietly along the dotted horizon arc right from Japan, matching 03-日本起点-选关预览.png!
      const showAsNextHorizon = index === 1;
      return {
        visible: prevCleared || showAsNextHorizon,
        unlocked: prevCleared,
        comingSoon: true,
        clearedCount: 0,
        totalStages: 2,
        cleared: false,
        grandUnlocked: false,
        grandCleared: false,
      };
    }
    const clearedCount = place.stages.filter(s => isCleared(s.id)).length;
    const totalStages = place.stages.length;
    const cleared = clearedCount >= totalStages;
    return {
      visible: prevCleared,
      unlocked: prevCleared,
      comingSoon: false,
      clearedCount,
      totalStages,
      cleared,
      grandUnlocked: cleared,
      grandCleared: place.grandStage ? isCleared(place.grandStage.id) : false,
    };
  }

  function findPlace(id) {
    return WORLD.PLACES.find(p => p.id === id) || WORLD.PLACES[0];
  }

  function getAllStagesOfPlace(place) {
    if (!place || !place.implemented) return [];
    const arr = [...place.stages];
    if (place.grandStage) arr.push(place.grandStage);
    return arr;
  }

  function ensureValidStageSelection(place, preferNextUnfinished = false) {
    const all = getAllStagesOfPlace(place);
    if (!preferNextUnfinished) {
      const existing = all.find(s => s.id === selectedStageId);
      if (existing && isStageUnlocked(existing)) return existing;
    }
    const next = all.find(s => isStageUnlocked(s) && !isCleared(s.id));
    const pick = next || all.find(s => isStageUnlocked(s)) || all[0];
    if (pick) selectedStageId = pick.id;
    return pick;
  }

  // ---- Crisp Native Camera Math (Horizontal Seamless Wrap + Vertical Clamp) ----
  function getViewport() {
    const vp = $('atlas-viewport');
    return {
      w: vp ? vp.clientWidth || window.innerWidth : window.innerWidth,
      h: vp ? vp.clientHeight || window.innerHeight : window.innerHeight,
    };
  }

  function getMinZoom() {
    const { h } = getViewport();
    // Fit vertical height cleanly; horizontal wraps seamlessly forever!
    return Math.max(0.76, h / MAP_H);
  }

  function getMaxZoom() {
    // Cap safely at 1.48x native pixels so lossless 1726x887 PNG NEVER blurs into mosaic!
    return Math.max(1.48, getMinZoom() * 1.65);
  }

  function clampCamera() {
    const { h } = getViewport();
    cam.zoom = Math.max(getMinZoom(), Math.min(getMaxZoom(), cam.zoom));
    const scaledW = MAP_W * cam.zoom;
    const scaledH = MAP_H * cam.zoom;
    // Wrap cam.x seamlessly into (-scaledW, 0]
    cam.x = ((cam.x % scaledW) + scaledW) % scaledW;
    if (cam.x > 0) cam.x -= scaledW;
    // Clamp vertical cleanly to poles
    const minY = Math.min(0, h - scaledH);
    cam.y = Math.max(minY, Math.min(0, cam.y));
  }

  function worldToScreenX(wx) {
    const { w } = getViewport();
    const scaledW = MAP_W * cam.zoom;
    let sx = cam.x + wx * cam.zoom;
    // Pick the wrapped tile copy closest to the viewport center
    while (sx < w * 0.5 - scaledW * 0.5) sx += scaledW;
    while (sx > w * 0.5 + scaledW * 0.5) sx -= scaledW;
    return sx;
  }

  function focusPlace(place, desiredZoom = null, animate = true) {
    if (!place) return;
    const { w, h } = getViewport();
    const z = desiredZoom !== null
      ? Math.max(getMinZoom(), Math.min(getMaxZoom(), desiredZoom))
      : Math.max(getMinZoom() * 1.15, 1.06);
    const wx = (place.x / 100) * MAP_W;
    const wy = (place.y / 100) * MAP_H;
    // Frame Japan cleanly in upper-right-center (just like 03-日本起点-选关预览.png!)
    const targetX = w * 0.66 - wx * z;
    const targetY = h * 0.44 - wy * z;

    if (!animate) {
      cam.target = null;
      cam.vx = 0;
      cam.vy = 0;
      cam.zoom = z;
      cam.x = targetX;
      cam.y = targetY;
      clampCamera();
      return;
    }
    cam.vx = 0;
    cam.vy = 0;
    cam.target = { x: targetX, y: targetY, zoom: z };
  }

  // ---- Crisp Native-DPR Canvas Rendering (Map + Living Ink Ambient FX + Dotted Route) ----
  function syncCanvasSize() {
    const canvas = $('atlas-canvas');
    if (!canvas) return null;
    const { w, h } = getViewport();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const pw = Math.max(1, Math.round(w * dpr));
    const ph = Math.max(1, Math.round(h * dpr));
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    return { canvas, ctx: canvas.getContext('2d'), w, h, dpr };
  }

  function renderCanvasFrame(dt) {
    const info = syncCanvasSize();
    if (!info) return;
    const { ctx, w, h, dpr } = info;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Fill antique ocean parchment base
    ctx.fillStyle = '#8fa4aa';
    ctx.fillRect(0, 0, w, h);

    const scaledW = MAP_W * cam.zoom;
    const scaledH = MAP_H * cam.zoom;

    // 1. Draw lossless 1726x887 seamless world map (tiled horizontally for infinite globe drag!)
    if (mapReady) {
      for (let tile = -1; tile <= 2; tile++) {
        const dx = cam.x + tile * scaledW;
        if (dx + scaledW < -2 || dx > w + 2) continue;
        ctx.drawImage(mapImg, dx, cam.y, scaledW, scaledH);
      }
    }

    // Helper: draw something at all visible wrapped tile offsets
    const forEachVisibleX = (wx, pad, fn) => {
      for (let tile = -1; tile <= 2; tile++) {
        const sx = cam.x + tile * scaledW + wx * cam.zoom;
        if (sx >= -pad && sx <= w + pad) fn(sx);
      }
    };

    // 2. Dotted hand-inked journey arc from Japan -> China (exact look of 03-日本起点-选关预览.png!)
    const jp = WORLD.PLACES[0];
    const cn = WORLD.PLACES[1];
    if (jp && cn) {
      const jpCleared = isPlaceCleared(jp);
      const ax = (jp.x / 100) * MAP_W;
      const ay = (jp.y / 100) * MAP_H;
      const bx = (cn.x / 100) * MAP_W;
      const by = (cn.y / 100) * MAP_H;
      for (let tile = -1; tile <= 2; tile++) {
        const x1 = cam.x + tile * scaledW + ax * cam.zoom;
        const y1 = cam.y + ay * cam.zoom;
        const x2 = cam.x + tile * scaledW + bx * cam.zoom;
        const y2 = cam.y + by * cam.zoom;
        if (Math.max(x1, x2) < -40 || Math.min(x1, x2) > w + 40) continue;
        const mx = (x1 + x2) * 0.5;
        const my = (y1 + y2) * 0.5 - 26 * cam.zoom;
        ctx.save();
        ctx.strokeStyle = jpCleared ? '#9e261d' : 'rgba(116, 86, 62, 0.72)';
        ctx.lineWidth = jpCleared ? 3.2 : 2.6;
        ctx.lineCap = 'round';
        ctx.setLineDash([1.5, 9.5]);
        if (jpCleared) ctx.lineDashOffset = -(elapsed * 18);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(mx, my, x2, y2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 3. Warm subtle watercolor beacon aura + curling smoke wisps behind Japan's real castle!
    smokeAccum += dt;
    const spawnSmoke = smokeAccum >= 0.48;
    if (spawnSmoke) smokeAccum = 0;

    const jpx = (jp.x / 100) * MAP_W;
    const jpy = (jp.y / 100) * MAP_H;
    const jpCleared = isPlaceCleared(jp);
    const jpGrand = jp.grandStage && isCleared(jp.grandStage.id);
    const glowR = (52 + Math.sin(elapsed * 2.8) * 6) * cam.zoom;
    forEachVisibleX(jpx, 90, sx => {
      const sy = cam.y + jpy * cam.zoom - 16 * cam.zoom;
      const g = ctx.createRadialGradient(sx, sy, 4, sx, sy, glowR);
      if (jpGrand) {
        g.addColorStop(0, 'rgba(232, 178, 56, 0.34)');
        g.addColorStop(1, 'rgba(232, 178, 56, 0)');
      } else if (jpCleared) {
        g.addColorStop(0, 'rgba(46, 148, 134, 0.28)');
        g.addColorStop(1, 'rgba(46, 148, 134, 0)');
      } else {
        g.addColorStop(0, 'rgba(196, 74, 52, 0.26)');
        g.addColorStop(1, 'rgba(196, 74, 52, 0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, glowR, 0, Math.PI * 2);
      ctx.fill();
    });

    if (spawnSmoke) {
      smokePuffs.push({
        wx: jpx - 8 + (Math.random() - 0.5) * 6,
        wy: jpy - 28,
        vx: 4 + Math.random() * 3.5,
        vy: -10 - Math.random() * 5,
        r: 2.2 + Math.random() * 1.8,
        life: 2.1,
        maxLife: 2.1,
      });
    }
    for (let i = smokePuffs.length - 1; i >= 0; i--) {
      const sp = smokePuffs[i];
      sp.life -= dt;
      if (sp.life <= 0) { smokePuffs.splice(i, 1); continue; }
      sp.wx += sp.vx * dt;
      sp.wy += sp.vy * dt;
      sp.r += dt * 2.8;
      const alpha = (sp.life / sp.maxLife) * 0.34;
      forEachVisibleX(sp.wx, 30, sx => {
        const sy = cam.y + sp.wy * cam.zoom;
        ctx.fillStyle = `rgba(248, 240, 224, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, sp.r * cam.zoom, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // 4. Crisp hand-inked tiny sailing ships cruising on ocean lanes!
    for (const sh of ships) {
      sh.x += sh.vx * dt;
      if (sh.x > sh.maxX) sh.vx = -Math.abs(sh.vx);
      if (sh.x < sh.minX) sh.vx = Math.abs(sh.vx);
      const dir = sh.vx >= 0 ? 1 : -1;
      const bob = Math.sin(elapsed * 2.5 + sh.phase) * 1.5;
      const tilt = Math.sin(elapsed * 2.0 + sh.phase) * 0.05;
      forEachVisibleX(sh.x, 40, sx => {
        const sy = cam.y + sh.y * cam.zoom + bob;
        ctx.save();
        ctx.translate(sx, sy);
        // Subtle foam wakes
        ctx.strokeStyle = 'rgba(252, 246, 232, 0.55)';
        ctx.lineWidth = 1.1;
        for (let k = 1; k <= 2; k++) {
          ctx.globalAlpha = 0.52 - k * 0.16;
          ctx.beginPath();
          ctx.moveTo(-dir * (8 + k * 5), 5 + k * 0.7);
          ctx.lineTo(-dir * (13 + k * 7), 5.6 + k * 0.8);
          ctx.stroke();
        }
        ctx.globalAlpha = 0.90;
        ctx.rotate(tilt);
        ctx.scale(dir, 1);
        ctx.fillStyle = '#4a3525';
        ctx.beginPath();
        ctx.moveTo(-7.5, 1.5); ctx.lineTo(8.5, 1.5); ctx.lineTo(5.5, 5); ctx.lineTo(-5.5, 5);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#332216';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(-1, 1.5); ctx.lineTo(-1, -10.5);
        ctx.moveTo(3.5, 1.5); ctx.lineTo(3.5, -7.5);
        ctx.stroke();
        ctx.fillStyle = '#f8eed8';
        ctx.beginPath();
        ctx.moveTo(-1, -9.8); ctx.quadraticCurveTo(4.8, -6, -1, -2); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(3.5, -7); ctx.quadraticCurveTo(7.8, -4.5, 3.5, -1.5); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
      });
    }

    // 5. Crisp tiny migrating sepia ink birds
    ctx.strokeStyle = 'rgba(62, 44, 28, 0.58)';
    ctx.lineWidth = 1.2;
    ctx.lineCap = 'round';
    for (const b of birds) {
      b.x = (b.x + b.speed * dt) % MAP_W;
      const wy = b.y + Math.sin(elapsed * 0.8 + b.phase) * 12;
      forEachVisibleX(b.x, 60, sx => {
        const sy = cam.y + wy * cam.zoom;
        for (let k = 0; k < b.count; k++) {
          const bx = sx - k * 9.5;
          const by = sy + (k % 2 === 0 ? -k * 3.5 : k * 3.6);
          const flap = Math.sin(elapsed * 7.8 + b.phase + k * 0.85) * 3.0;
          ctx.beginPath();
          ctx.moveTo(bx - 3.8, by - flap);
          ctx.quadraticCurveTo(bx - 1.6, by - 2.2, bx, by);
          ctx.quadraticCurveTo(bx + 1.6, by - 2.2, bx + 3.8, by - flap);
          ctx.stroke();
        }
      });
    }

    // 6. Delicate watercolor cloud wisps (subtle & feathery, zero muddy white ovals!)
    for (const cl of clouds) {
      cl.x = (cl.x + cl.speed * dt) % MAP_W;
      forEachVisibleX(cl.x, 140, sx => {
        const sy = cam.y + cl.y * cam.zoom;
        const cw = cl.w * cam.zoom;
        const ch = cl.h * cam.zoom;
        const grad = ctx.createRadialGradient(sx, sy, cw * 0.08, sx, sy, cw * 0.56);
        grad.addColorStop(0, `rgba(255, 250, 238, ${cl.alpha.toFixed(3)})`);
        grad.addColorStop(0.65, `rgba(255, 248, 234, ${(cl.alpha * 0.45).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(255, 248, 234, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(sx, sy, cw * 0.58, ch * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    ctx.restore();
  }

  // ---- Position 1:1 Screen-Space Crisp Landmarks (ZERO CSS scale blur!) ----
  function updateLandmarkScreenPositions() {
    WORLD.PLACES.forEach((place, idx) => {
      const el = landmarkEls.get(place.id);
      if (!el) return;
      const st = getPlaceStatus(place, idx);
      if (!st.visible) {
        el.hidden = true;
        return;
      }
      el.hidden = false;
      const wx = (place.x / 100) * MAP_W;
      const wy = (place.y / 100) * MAP_H;
      const sx = Math.round(worldToScreenX(wx));
      const sy = Math.round(cam.y + wy * cam.zoom);
      el.style.transform = `translate3d(${sx}px, ${sy}px, 0)`;
    });
  }

  function tick(now) {
    if (!isVisible) {
      rafId = null;
      return;
    }
    const dt = Math.min(0.05, (now - (lastNow || now)) / 1000);
    lastNow = now;
    elapsed += dt;

    // Update smooth focus or inertia glide
    if (cam.target) {
      const scaledW = MAP_W * cam.zoom;
      let dx = cam.target.x - cam.x;
      // Take shortest horizontal path across seamless seam!
      if (dx > scaledW * 0.5) dx -= scaledW;
      if (dx < -scaledW * 0.5) dx += scaledW;
      const dy = cam.target.y - cam.y;
      const dz = cam.target.zoom - cam.zoom;
      cam.x += dx * 0.16;
      cam.y += dy * 0.16;
      cam.zoom += dz * 0.16;
      clampCamera();
      if (Math.abs(dx) < 0.7 && Math.abs(dy) < 0.7 && Math.abs(dz) < 0.002) {
        cam.target = null;
      }
    } else if (!cam.dragging && (Math.abs(cam.vx) > 0.25 || Math.abs(cam.vy) > 0.25)) {
      cam.x += cam.vx;
      cam.y += cam.vy;
      cam.vx *= 0.90;
      cam.vy *= 0.90;
      clampCamera();
    }

    renderCanvasFrame(dt);
    updateLandmarkScreenPositions();
    rafId = requestAnimationFrame(tick);
  }

  function startLoop() {
    isVisible = true;
    if (!rafId) {
      lastNow = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  }

  function stopLoop() {
    isVisible = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function showToast(msg) {
    const el = $('atlas-toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2200);
  }

  // ---- Build Crisp 1:1 Screen-Space Real Illustrated Landmarks ----
  function renderLandmarks() {
    const layer = $('atlas-landmarks');
    if (!layer) return;
    layer.replaceChildren();
    landmarkEls.clear();

    WORLD.PLACES.forEach((place, idx) => {
      const st = getPlaceStatus(place, idx);
      if (!st.visible) return;

      const wrap = document.createElement('div');
      wrap.className = 'landmark-anchor';

      if (st.comingSoon) {
        // Exact 03-日本起点-选关预览.png quiet sepia horizon dot + bare ink name!
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `horizon-node${st.unlocked ? ' unlocked' : ''}`;
        btn.innerHTML = `
          <span class="horizon-dot" aria-hidden="true"></span>
          <span class="horizon-name">${place.name}</span>
        `;
        btn.addEventListener('click', ev => {
          ev.stopPropagation();
          if (cam.wasDragging) return;
          if (st.unlocked) {
            showToast(`前往「${place.name}」的航线已打通 · 后续章节筹备中`);
          } else {
            showToast(`通关「日本」两关后开启前往「${place.name}」的航线`);
          }
        });
        wrap.appendChild(btn);
      } else {
        // Exact 03-日本起点-选关预览.png REAL pen-drawn Castle + Warrior + tilted parchment ribbon!
        const castleImg = st.cleared
          ? 'assets/styles/pen/castle_p_2.png'
          : st.clearedCount >= 1
            ? 'assets/styles/pen/castle_p_1.png'
            : 'assets/styles/pen/castle_p_0.png';
        const warriorImg = st.cleared
          ? 'assets/styles/pen/unit_musketeer.png'
          : st.clearedCount >= 1
            ? 'assets/styles/pen/unit_archer.png'
            : 'assets/styles/pen/unit_slinger.png';

        let tagMain = `${place.name} · 第一关`;
        let tagSub = `${st.clearedCount}/${st.totalStages}`;
        if (st.grandCleared) {
          tagMain = `${place.name} · 全流程制霸`;
          tagSub = '';
        } else if (st.cleared) {
          tagMain = `${place.name} · 已通关`;
          tagSub = '困难已开';
        } else if (st.clearedCount === 1) {
          tagMain = `${place.name} · 第二关`;
        }

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `diorama-node${st.cleared ? ' cleared' : ''}${st.grandCleared ? ' grand' : ''}`;
        btn.innerHTML = `
          <div class="diorama-art">
            <img class="diorama-castle" src="${castleImg}" alt="${place.name}堡垒" draggable="false">
            <img class="diorama-warrior" src="${warriorImg}" alt="先锋战士" draggable="false">
          </div>
          <span class="diorama-ribbon">
            <strong>${tagMain}</strong>
            ${tagSub ? `<em>${tagSub}</em>` : ''}
          </span>
        `;
        btn.addEventListener('click', ev => {
          ev.stopPropagation();
          if (cam.wasDragging) return;
          selectedPlaceId = place.id;
          dispatchOpen = true;
          ensureValidStageSelection(place);
          focusPlace(place, Math.max(getMinZoom() * 1.15, 1.06), true);
          renderHud();
        });
        wrap.appendChild(btn);
      }

      layer.appendChild(wrap);
      landmarkEls.set(place.id, wrap);
    });

    updateLandmarkScreenPositions();
  }

  // ---- Frameless Diegetic Top Ribbon + Bottom-Right Angled Parchment Stage Strips ----
  function renderHud() {
    // 1. Top-Left bare campaign index (zero SaaS box!)
    const nav = $('atlas-campaign-links');
    if (nav) {
      nav.replaceChildren();
      WORLD.CAMPAIGNS.forEach((camp, idx) => {
        if (idx > 0) {
          const sep = document.createElement('span');
          sep.className = 'camp-sep';
          sep.textContent = '·';
          nav.appendChild(sep);
        }
        let unlocked = Boolean(camp.unlocked);
        if (camp.unlockedByPlace) unlocked = isPlaceCleared(findPlace(camp.unlockedByPlace));

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `camp-ink-link${activeCampaign === camp.id ? ' active' : ''}${!unlocked ? ' locked' : ''}`;
        btn.innerHTML = `${!unlocked ? ICO_LOCK : (camp.id === 'hard' ? ICO_CROWN : '')}<span>${camp.label}</span>`;
        btn.addEventListener('click', () => {
          if (camp.comingSoon) {
            showToast('邻国会战（BC / AD 史实跨国战役）将在后续国家开放');
            return;
          }
          if (!unlocked) {
            showToast('通关「日本」两关后解封困难全流程');
            return;
          }
          activeCampaign = camp.id;
          const place = findPlace(selectedPlaceId);
          if (camp.id === 'hard' && place.grandStage) {
            selectedStageId = place.grandStage.id;
            dispatchOpen = true;
          } else {
            const normal = place.stages.find(s => isStageUnlocked(s) && !isCleared(s.id)) || place.stages[0];
            if (normal) selectedStageId = normal.id;
            dispatchOpen = true;
          }
          renderHud();
        });
        nav.appendChild(btn);
      });
    }

    // 2. Bottom-Right Frameless Torn-Parchment Stage Ribbons + Organic Crimson Wax Seal
    const dispatch = $('atlas-dispatch');
    if (!dispatch) return;
    const place = findPlace(selectedPlaceId);
    if (!dispatchOpen || !place || !place.implemented) {
      dispatch.hidden = true;
      return;
    }
    dispatch.hidden = false;

    const picked = ensureValidStageSelection(place);
    const list = $('dispatch-ribbons');
    list.replaceChildren();

    getAllStagesOfPlace(place).forEach(stage => {
      const unlocked = isStageUnlocked(stage);
      const done = isCleared(stage.id);
      const isSelected = picked && picked.id === stage.id;
      const isGrand = Boolean(stage.hardMode);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = [
        'stage-ribbon',
        isGrand ? 'grand' : '',
        isSelected ? 'selected' : '',
        done ? 'done' : '',
        !unlocked ? 'locked' : '',
      ].filter(Boolean).join(' ');

      const iconHtml = !unlocked ? ICO_LOCK : (done ? ICO_CHECK : (isGrand ? ICO_CROWN : ''));
      const rightMeta = !unlocked ? '未解锁' : (done ? '已通关' : stage.eraTag);

      btn.innerHTML = `
        <span class="sr-left">
          ${iconHtml}
          <strong>${stage.label}</strong>
          <em>${stage.shortLabel}</em>
        </span>
        <span class="sr-right">
          <small class="sr-date">${stage.date}</small>
          <span class="sr-era">${rightMeta}</span>
        </span>
      `;

      btn.addEventListener('click', () => {
        if (!unlocked) {
          showToast(isGrand ? '通关第一关与第二关后解封困难全流程' : '请先通关第一关');
          return;
        }
        selectedStageId = stage.id;
        activeCampaign = isGrand ? 'hard' : 'main';
        renderHud();
      });
      list.appendChild(btn);
    });

    const sealBtn = $('btn-wax-launch');
    if (sealBtn && picked) {
      sealBtn.disabled = !isStageUnlocked(picked);
      sealBtn.classList.toggle('gold-seal', Boolean(picked.hardMode));
      sealBtn.querySelector('.seal-cn').textContent = picked.hardMode ? '挑战' : '出征';
    }
  }

  function renderAll() {
    renderLandmarks();
    renderHud();
  }

  function bindPanAndZoom() {
    const vp = $('atlas-viewport');
    if (!vp) return;

    vp.addEventListener('pointerdown', ev => {
      if (ev.button !== 0 && ev.pointerType === 'mouse') return;
      if (ev.target.closest('.atlas-title-corner, .atlas-tools-tr, #atlas-dispatch')) return;
      cam.dragging = true;
      cam.wasDragging = false;
      cam.pointerId = ev.pointerId;
      cam.target = null;
      cam.vx = 0;
      cam.vy = 0;
      cam.downX = ev.clientX;
      cam.downY = ev.clientY;
      cam.lastX = ev.clientX;
      cam.lastY = ev.clientY;
      vp.classList.add('grabbing');
      try { vp.setPointerCapture(ev.pointerId); } catch {}
    });

    vp.addEventListener('pointermove', ev => {
      if (!cam.dragging || ev.pointerId !== cam.pointerId) return;
      const dx = ev.clientX - cam.lastX;
      const dy = ev.clientY - cam.lastY;
      cam.lastX = ev.clientX;
      cam.lastY = ev.clientY;
      if (!cam.wasDragging && Math.hypot(ev.clientX - cam.downX, ev.clientY - cam.downY) > 6) {
        cam.wasDragging = true;
      }
      cam.x += dx;
      cam.y += dy;
      cam.vx = dx * 0.86;
      cam.vy = dy * 0.86;
      clampCamera();
    });

    const endDrag = ev => {
      if (!cam.dragging || ev.pointerId !== cam.pointerId) return;
      cam.dragging = false;
      vp.classList.remove('grabbing');
      try { vp.releasePointerCapture(ev.pointerId); } catch {}
      if (cam.wasDragging) {
        setTimeout(() => { cam.wasDragging = false; }, 30);
      } else if (!ev.target.closest('.diorama-node, .horizon-node')) {
        if (dispatchOpen) {
          dispatchOpen = false;
          renderHud();
        }
      }
    };
    vp.addEventListener('pointerup', endDrag);
    vp.addEventListener('pointercancel', endDrag);

    vp.addEventListener('wheel', ev => {
      ev.preventDefault();
      cam.target = null;
      cam.vx = 0;
      cam.vy = 0;
      const rect = vp.getBoundingClientRect();
      const mx = ev.clientX - rect.left;
      const my = ev.clientY - rect.top;
      const wx = (mx - cam.x) / cam.zoom;
      const wy = (my - cam.y) / cam.zoom;
      const factor = ev.deltaY < 0 ? 1.10 : 0.91;
      cam.zoom = Math.max(getMinZoom(), Math.min(getMaxZoom(), cam.zoom * factor));
      cam.x = mx - wx * cam.zoom;
      cam.y = my - wy * cam.zoom;
      clampCamera();
    }, { passive: false });

    window.addEventListener('resize', clampCamera);
  }

  function show() {
    const home = $('world-home');
    if (home) home.hidden = false;
    document.body.classList.add('in-atlas');
    renderAll();
    startLoop();
  }

  function hide() {
    const home = $('world-home');
    if (home) home.hidden = true;
    document.body.classList.remove('in-atlas');
    stopLoop();
  }

  function recordVictory(mission, stars) {
    if (!mission || !mission.stage || !mission.stage.id) return;
    const id = mission.stage.id;
    const prevCleared = mission.place ? isPlaceCleared(mission.place) : false;
    const clamped = Math.max(1, Math.min(3, Number(stars) || 1));
    if (clamped > getStars(id)) {
      progress[id] = clamped;
      saveProgress();
    }
    const nowCleared = mission.place ? isPlaceCleared(mission.place) : false;
    ensureValidStageSelection(mission.place || WORLD.PLACES[0], true);
    renderAll();
    if (!prevCleared && nowCleared) {
      showToast('日本已通关 · 困难全流程与华夏航线已解锁');
    }
  }

  function syncMute(isMuted) {
    const btn = $('btn-atlas-mute');
    if (!btn) return;
    btn.classList.toggle('muted', Boolean(isMuted));
    btn.setAttribute('aria-label', isMuted ? '开启音效' : '关闭音效');
  }

  function init(opts = {}) {
    callbacks = { ...callbacks, ...opts };
    loadProgress();
    bindPanAndZoom();

    $('btn-atlas-locate')?.addEventListener('click', () => {
      const target = WORLD.PLACES[0];
      selectedPlaceId = target.id;
      dispatchOpen = true;
      renderHud();
      focusPlace(target, Math.max(getMinZoom() * 1.15, 1.06), true);
    });

    $('btn-atlas-mute')?.addEventListener('click', () => {
      if (callbacks.onToggleMute) callbacks.onToggleMute();
    });

    $('btn-wax-launch')?.addEventListener('click', () => {
      const place = findPlace(selectedPlaceId);
      const stage = ensureValidStageSelection(place);
      if (stage && isStageUnlocked(stage) && callbacks.onLaunch) {
        callbacks.onLaunch({ place, stage });
      }
    });

    const params = new URLSearchParams(window.location.search);
    if (params.get('dock') === '0') dispatchOpen = false;
    ensureValidStageSelection(findPlace(selectedPlaceId), true);
    renderAll();

    requestAnimationFrame(() => {
      if (params.get('view') === 'world') {
        cam.zoom = getMinZoom();
        cam.x = 0;
        cam.y = 0;
        clampCamera();
      } else {
        focusPlace(WORLD.PLACES[0], Math.max(getMinZoom() * 1.15, 1.06), false);
      }
      updateLandmarkScreenPositions();
    });
  }

  return {
    init,
    show,
    hide,
    recordVictory,
    syncMute,
    closeDrawer: () => {
      dispatchOpen = false;
      renderHud();
    },
  };
})();

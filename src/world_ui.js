// Pure Pen-Ink World Map — Circular Flag 4-State Medallions + Draggable Top Progression Line + Seamless Living Canvas
window.EVO_WORLD_UI = (() => {
  'use strict';

  const WORLD = window.EVO_WORLD;
  const PROGRESS_KEY = 'evolution-war.world.japan.v2';
  const MAP_W = WORLD.MAP_SIZE.width;   // 1726 lossless PNG
  const MAP_H = WORLD.MAP_SIZE.height;  // 887  lossless PNG

  let progress = {};
  let selectedPlaceId = 'japan';
  let selectedStageId = 'jp_1';
  let callbacks = { onLaunch: null, onToggleMute: null };

  // Preload lossless seamless world map
  const mapImg = new Image();
  let mapReady = false;
  mapImg.onload = () => { mapReady = true; };
  mapImg.src = 'assets/styles/pen/world_map.png';

  // Map camera state (1726x887 seamless horizontal wrap)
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

  // Top draggable flag-rail scroll state
  const rail = {
    dragging: false,
    wasDragging: false,
    pointerId: null,
    startX: 0,
    startScroll: 0,
  };

  let rafId = null;
  let lastNow = 0;
  let elapsed = 0;
  let isVisible = false;
  let toastTimer = null;

  // Living subtle pen-ink ambient entities on Retina canvas
  const clouds = Array.from({ length: 10 }, (_, i) => ({
    x: (i * 179 + 85) % MAP_W,
    y: 95 + ((i * 113) % (MAP_H - 200)),
    w: 76 + (i % 3) * 32,
    h: 22 + (i % 3) * 8,
    speed: 6.2 + (i % 4) * 2.2,
    alpha: 0.14 + (i % 3) * 0.035,
  }));

  const ships = [
    { x: 1475, y: 395, vx: 6.0,  phase: 0.5, minX: 1360, maxX: 1655 },
    { x: 1385, y: 495, vx: -5.2, phase: 2.2, minX: 1280, maxX: 1490 },
    { x: 1125, y: 540, vx: 4.6,  phase: 4.1, minX: 1010, maxX: 1245 },
    { x: 565,  y: 365, vx: 5.4,  phase: 1.4, minX: 470,  maxX: 675  },
    { x: 660,  y: 625, vx: -4.5, phase: 3.3, minX: 560,  maxX: 745  },
  ];

  const birds = Array.from({ length: 5 }, (_, i) => ({
    x: (i * 340 + 160) % MAP_W,
    y: 175 + (i % 3) * 165,
    speed: 16 + (i % 3) * 4,
    phase: i * 1.5,
    count: 3 + (i % 2),
  }));

  const ICO_LOCK = `<svg class="ink-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="7.2" width="9" height="6.8" rx="1"/><path d="M5.5 7.2V5.2a2.5 2.5 0 0 1 5 0v2"/></svg>`;
  const ICO_CHECK = `<svg class="ink-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="3,8.5 6.5,12 13,4.5"/></svg>`;
  const ICO_CROWN = `<svg class="ink-ico" viewBox="0 0 16 16" fill="currentColor"><path d="M1.8 12.6L3 4.8l3.1 3.4L8 3l1.9 5.2L13 4.8l1.2 7.8H1.8z"/></svg>`;

  const $ = id => document.getElementById(id);
  const dotEls = new Map();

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

  function findPlace(id) {
    return WORLD.PLACES.find(p => p.id === id) || WORLD.PLACES[0];
  }

  function getAllStagesOfPlace(place) {
    if (!place || !place.implemented) return [];
    const arr = [...place.stages];
    if (place.grandStage) arr.push(place.grandStage);
    return arr;
  }

  // Returns exact 4-tier progress state for a country's circular flag badge:
  // 'locked' | 'tier0' (0/2 没打) | 'tier1' (1/2 第一关) | 'tier2' (2/2 第二关通关) | 'tier3' (全部通关含困难)
  function getCountryState(place, index) {
    const prev = index > 0 ? WORLD.PLACES[index - 1] : null;
    const unlocked = !prev || isPlaceCleared(prev);
    if (!unlocked) {
      return { tier: 'locked', unlocked: false, clearedCount: 0, cleared: false, grandCleared: false, label: '未解锁' };
    }
    if (!place.implemented) {
      return { tier: 'soon', unlocked: true, clearedCount: 0, cleared: false, grandCleared: false, label: '筹备中' };
    }
    const clearedCount = place.stages.filter(s => isCleared(s.id)).length;
    const cleared = clearedCount >= place.stages.length;
    const grandCleared = place.grandStage ? isCleared(place.grandStage.id) : false;

    if (grandCleared) return { tier: 'tier3', unlocked: true, clearedCount, cleared: true, grandCleared: true, label: '全部通关' };
    if (cleared)      return { tier: 'tier2', unlocked: true, clearedCount, cleared: true, grandCleared: false, label: '已通关' };
    if (clearedCount === 1) return { tier: 'tier1', unlocked: true, clearedCount, cleared: false, grandCleared: false, label: '1/2' };
    return { tier: 'tier0', unlocked: true, clearedCount: 0, cleared: false, grandCleared: false, label: '0/2' };
  }

  // Progressive Top Rail entries:
  // Before Japan cleared:  日本 —— 英国 (lock)
  // After Japan cleared:   日本 —— 英国 —— 印度 (lock)
  function getTopRailPlaces() {
    const unlockedCount = isPlaceCleared(WORLD.PLACES[0]) ? 2 : 1; // Japan, or Japan + Britain
    const showCount = Math.min(WORLD.PLACES.length, unlockedCount + 1); // +1 locked preview!
    return WORLD.PLACES.slice(0, showCount).map((place, idx) => ({
      place,
      idx,
      st: getCountryState(place, idx),
    }));
  }

  // On the World Map itself: ONLY show unlocked places (Japan initially; Japan + Britain once Japan cleared!)
  function getMapVisiblePlaces() {
    return WORLD.PLACES
      .map((place, idx) => ({ place, idx, st: getCountryState(place, idx) }))
      .filter(item => item.st.unlocked);
  }

  function ensureValidStageSelection(place, preferNextUnfinished = false) {
    const all = getAllStagesOfPlace(place);
    if (!all.length) return null;
    if (!preferNextUnfinished) {
      const existing = all.find(s => s.id === selectedStageId);
      if (existing && isStageUnlocked(existing)) return existing;
    }
    const next = all.find(s => isStageUnlocked(s) && !isCleared(s.id));
    const pick = next || all.find(s => isStageUnlocked(s)) || all[0];
    if (pick) selectedStageId = pick.id;
    return pick;
  }

  // Shared Circular National Flag Medallion HTML (keeps the flag clearly visible in ALL 4 progression states!)
  function buildFlagMedallionHtml(place, st) {
    const flagSvg = WORLD.FLAG_SVGS[place.flag] || WORLD.FLAG_SVGS.japan;
    // Outer SVG ring circumference for r=23 is 2 * PI * 23 = 144.5
    let ringDash = '0 145';
    if (st.tier === 'tier1') ringDash = '72.3 73';   // Exactly half circle (1/2 Stage 1 cleared!)
    else if (st.tier === 'tier2' || st.tier === 'tier3') ringDash = '145 0'; // Full circle!

    let cornerBadge = '';
    if (st.tier === 'locked') {
      cornerBadge = `<span class="flag-corner-badge lock-badge">${ICO_LOCK}</span>`;
    } else if (st.tier === 'tier1') {
      cornerBadge = `<span class="flag-corner-badge stage1-badge">1</span>`;
    } else if (st.tier === 'tier2') {
      cornerBadge = `<span class="flag-corner-badge clear-badge">${ICO_CHECK}</span>`;
    } else if (st.tier === 'tier3') {
      cornerBadge = `<span class="flag-crown-top">${ICO_CROWN}</span><span class="flag-corner-badge gold-badge">${ICO_CHECK}</span>`;
    }

    return `
      <span class="flag-medallion state-${st.tier}">
        <svg class="flag-ring-svg" viewBox="0 0 52 52" aria-hidden="true">
          <circle cx="26" cy="26" r="23" class="flag-ring-track"/>
          <circle cx="26" cy="26" r="23" class="flag-ring-fill" stroke-dasharray="${ringDash}"/>
        </svg>
        <span class="flag-disc">${flagSvg}</span>
        ${cornerBadge}
      </span>
    `;
  }

  // ---- Camera Math (Horizontal Seamless Wrap + Vertical Clamp) ----
  function getViewport() {
    const vp = $('atlas-viewport');
    return {
      w: vp ? vp.clientWidth || window.innerWidth : window.innerWidth,
      h: vp ? vp.clientHeight || window.innerHeight : window.innerHeight,
    };
  }

  function getMinZoom() {
    const { h } = getViewport();
    return Math.max(0.76, h / MAP_H);
  }

  function getMaxZoom() {
    return Math.max(1.48, getMinZoom() * 1.65);
  }

  function clampCamera() {
    const { h } = getViewport();
    cam.zoom = Math.max(getMinZoom(), Math.min(getMaxZoom(), cam.zoom));
    const scaledW = MAP_W * cam.zoom;
    const scaledH = MAP_H * cam.zoom;
    cam.x = ((cam.x % scaledW) + scaledW) % scaledW;
    if (cam.x > 0) cam.x -= scaledW;
    const minY = Math.min(0, h - scaledH);
    cam.y = Math.max(minY, Math.min(0, cam.y));
  }

  function worldToScreenX(wx) {
    const { w } = getViewport();
    const scaledW = MAP_W * cam.zoom;
    let sx = cam.x + wx * cam.zoom;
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
    const targetX = w * 0.56 - wx * z;
    const targetY = h * 0.54 - wy * z;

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

  // ---- Crisp Retina Canvas: Lossless Seamless Map + Living Ships/Birds/Clouds + Dotted Route ----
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
    return { ctx: canvas.getContext('2d'), w, h, dpr };
  }

  function renderCanvasFrame(dt) {
    const info = syncCanvasSize();
    if (!info) return;
    const { ctx, w, h, dpr } = info;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    ctx.fillStyle = '#8fa4aa';
    ctx.fillRect(0, 0, w, h);

    const scaledW = MAP_W * cam.zoom;
    const scaledH = MAP_H * cam.zoom;

    if (mapReady) {
      for (let tile = -1; tile <= 2; tile++) {
        const dx = cam.x + tile * scaledW;
        if (dx + scaledW < -2 || dx > w + 2) continue;
        ctx.drawImage(mapImg, dx, cam.y, scaledW, scaledH);
      }
    }

    const forEachVisibleX = (wx, pad, fn) => {
      for (let tile = -1; tile <= 2; tile++) {
        const sx = cam.x + tile * scaledW + wx * cam.zoom;
        if (sx >= -pad && sx <= w + pad) fn(sx);
      }
    };

    // Draw crisp dotted expedition route between unlocked countries on the map (e.g. Japan -> Britain!)
    const visible = getMapVisiblePlaces();
    for (let i = 0; i < visible.length - 1; i++) {
      const a = visible[i].place;
      const b = visible[i + 1].place;
      const ax = (a.x / 100) * MAP_W;
      const ay = (a.y / 100) * MAP_H;
      const bx = (b.x / 100) * MAP_W;
      const by = (b.y / 100) * MAP_H;
      for (let tile = -1; tile <= 2; tile++) {
        const x1 = cam.x + tile * scaledW + ax * cam.zoom;
        const y1 = cam.y + ay * cam.zoom;
        const x2 = cam.x + tile * scaledW + bx * cam.zoom;
        const y2 = cam.y + by * cam.zoom;
        if (Math.max(x1, x2) < -60 || Math.min(x1, x2) > w + 60) continue;
        const mx = (x1 + x2) * 0.5;
        const my = (y1 + y2) * 0.5 - 48 * cam.zoom;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.setLineDash([1.5, 11.5]);
        ctx.lineDashOffset = -(elapsed * 16);
        ctx.strokeStyle = 'rgba(46, 30, 18, 0.72)';
        ctx.lineWidth = 5.0;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(mx, my, x2, y2);
        ctx.stroke();

        ctx.strokeStyle = '#fbf1d8';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(mx, my, x2, y2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Crisp hand-inked sailing ships
    for (const sh of ships) {
      sh.x += sh.vx * dt;
      if (sh.x > sh.maxX) sh.vx = -Math.abs(sh.vx);
      if (sh.x < sh.minX) sh.vx = Math.abs(sh.vx);
      const dir = sh.vx >= 0 ? 1 : -1;
      const bob = Math.sin(elapsed * 2.4 + sh.phase) * 1.4;
      const tilt = Math.sin(elapsed * 2.0 + sh.phase) * 0.05;
      forEachVisibleX(sh.x, 40, sx => {
        const sy = cam.y + sh.y * cam.zoom + bob;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.strokeStyle = 'rgba(252, 246, 232, 0.52)';
        ctx.lineWidth = 1.1;
        for (let k = 1; k <= 2; k++) {
          ctx.globalAlpha = 0.5 - k * 0.16;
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

    // Crisp migrating sepia ink birds
    ctx.strokeStyle = 'rgba(62, 44, 28, 0.55)';
    ctx.lineWidth = 1.15;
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
          ctx.moveTo(bx - 3.6, by - flap);
          ctx.quadraticCurveTo(bx - 1.5, by - 2.1, bx, by);
          ctx.quadraticCurveTo(bx + 1.5, by - 2.1, bx + 3.6, by - flap);
          ctx.stroke();
        }
      });
    }

    // Subtle wispy parchment clouds
    for (const cl of clouds) {
      cl.x = (cl.x + cl.speed * dt) % MAP_W;
      forEachVisibleX(cl.x, 140, sx => {
        const sy = cam.y + cl.y * cam.zoom;
        const cw = cl.w * cam.zoom;
        const ch = cl.h * cam.zoom;
        const grad = ctx.createRadialGradient(sx, sy, cw * 0.08, sx, sy, cw * 0.56);
        grad.addColorStop(0, `rgba(255, 250, 238, ${cl.alpha.toFixed(3)})`);
        grad.addColorStop(0.65, `rgba(255, 248, 234, ${(cl.alpha * 0.42).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(255, 248, 234, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(sx, sy, cw * 0.58, ch * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    ctx.restore();
  }

  function updateDotPositions() {
    getMapVisiblePlaces().forEach(({ place }) => {
      const el = dotEls.get(place.id);
      if (!el) return;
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

    if (cam.target) {
      const scaledW = MAP_W * cam.zoom;
      let dx = cam.target.x - cam.x;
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
    updateDotPositions();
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
    toastTimer = setTimeout(() => { el.hidden = true; }, 2100);
  }

  // ---- 1. Crisp Circular National Flag Pins on the World Map ----
  function renderMapPins() {
    const layer = $('atlas-landmarks');
    if (!layer) return;
    layer.replaceChildren();
    dotEls.clear();

    getMapVisiblePlaces().forEach(({ place, st }) => {
      const wrap = document.createElement('div');
      wrap.className = 'map-dot-anchor';

      const isSelected = place.id === selectedPlaceId;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `map-flag-btn${isSelected ? ' selected' : ''} state-${st.tier}`;
      btn.innerHTML = `
        ${isSelected ? '<span class="active-pointer" aria-hidden="true"></span>' : ''}
        ${buildFlagMedallionHtml(place, st)}
        <span class="pin-bare-name">${place.name} <em>${st.label}</em></span>
      `;

      btn.addEventListener('click', ev => {
        ev.stopPropagation();
        if (cam.wasDragging) return;
        selectedPlaceId = place.id;
        if (place.implemented) ensureValidStageSelection(place);
        focusPlace(place, Math.max(getMinZoom() * 1.15, 1.06), true);
        renderAll();
      });

      wrap.appendChild(btn);
      layer.appendChild(wrap);
      dotEls.set(place.id, wrap);
    });

    updateDotPositions();
  }

  // ---- 2. Top Draggable Horizontal Progression Line: 日本 —— 英国(lock) -> 日本 —— 英国 —— 印度(lock) ----
  function renderTopFlagRail() {
    const track = $('flag-rail-track');
    if (!track) return;
    track.replaceChildren();

    const items = getTopRailPlaces();
    items.forEach((item, i) => {
      if (i > 0) {
        const line = document.createElement('span');
        line.className = `rail-connector${item.st.unlocked ? ' unlocked' : ' locked'}`;
        track.appendChild(line);
      }

      const { place, st } = item;
      const isSelected = place.id === selectedPlaceId;
      const node = document.createElement('button');
      node.type = 'button';
      node.className = `rail-node${isSelected ? ' selected' : ''} state-${st.tier}`;
      node.innerHTML = `
        ${buildFlagMedallionHtml(place, st)}
        <span class="rail-node-name">${place.name}</span>
        <small class="rail-node-sub">${st.label}</small>
      `;

      node.addEventListener('click', ev => {
        ev.stopPropagation();
        if (rail.wasDragging) return;
        if (!st.unlocked) {
          const prev = WORLD.PLACES[item.idx - 1];
          showToast(`通关「${prev ? prev.name : '上一国'}」前两关后解锁 ${place.name}`);
          return;
        }
        selectedPlaceId = place.id;
        if (place.implemented) ensureValidStageSelection(place);
        focusPlace(place, Math.max(getMinZoom() * 1.15, 1.06), true);
        renderAll();
      });

      track.appendChild(node);
    });

    // Update top-right minimal progress text
    const jp = WORLD.PLACES[0];
    const jpSt = getCountryState(jp, 0);
    const progEl = $('bc-top-progress');
    if (progEl) progEl.textContent = `日本 · ${jpSt.label}`;
  }

  // ---- 3. Bottom-Right Compact Stage Selector + Bold Start Battle Button ----
  function renderBottomStageControls() {
    const place = findPlace(selectedPlaceId);
    const tabsHost = $('bc-stage-tabs');
    const attackBtn = $('bc-attack-btn');
    const hintEl = $('bc-attack-hint');
    if (!tabsHost || !attackBtn) return;

    tabsHost.replaceChildren();

    if (!place.implemented) {
      if (hintEl) hintEl.textContent = `${place.name} · 航线已打通，战役筹备中`;
      attackBtn.disabled = true;
      attackBtn.classList.remove('is-grand');
      attackBtn.querySelector('strong').textContent = '筹备中';
      return;
    }

    const picked = ensureValidStageSelection(place);
    const allStages = getAllStagesOfPlace(place);

    allStages.forEach(stage => {
      const unlocked = isStageUnlocked(stage);
      const done = isCleared(stage.id);
      const isSelected = picked && picked.id === stage.id;
      const isGrand = Boolean(stage.hardMode);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = [
        'compact-stage-tab',
        isSelected ? 'active' : '',
        done ? 'done' : '',
        isGrand ? 'grand' : '',
        !unlocked ? 'locked' : '',
      ].filter(Boolean).join(' ');

      const icon = !unlocked ? ICO_LOCK : (done ? ICO_CHECK : (isGrand ? ICO_CROWN : ''));
      btn.innerHTML = `${icon}<span>${isGrand ? '困难全流程' : stage.label}</span>`;

      btn.addEventListener('click', () => {
        if (!unlocked) {
          showToast(isGrand ? '通关第一关与第二关后解锁困难全流程' : '请先通关第一关');
          return;
        }
        selectedStageId = stage.id;
        renderBottomStageControls();
      });

      tabsHost.appendChild(btn);
    });

    if (picked) {
      const canLaunch = isStageUnlocked(picked);
      attackBtn.disabled = !canLaunch;
      attackBtn.classList.toggle('is-grand', Boolean(picked.hardMode));
      attackBtn.querySelector('strong').textContent = picked.hardMode ? '困难挑战' : '战斗开始';
      if (hintEl) {
        hintEl.textContent = `${place.name} · ${picked.label}（${picked.date} · ${picked.eraTag}）`;
      }
    }
  }

  function renderAll() {
    renderMapPins();
    renderTopFlagRail();
    renderBottomStageControls();
  }

  function bindEvents() {
    // 1. World Map Drag & Zoom
    const vp = $('atlas-viewport');
    if (vp) {
      vp.addEventListener('pointerdown', ev => {
        if (ev.button !== 0 && ev.pointerType === 'mouse') return;
        if (ev.target.closest('.bc-top-strip, #flag-rail-viewport, .bc-bottom-br, .bc-bottom-bl')) return;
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
        }
      };
      vp.addEventListener('pointerup', endDrag);
      vp.addEventListener('pointercancel', endDrag);

      vp.addEventListener('wheel', ev => {
        if (ev.target.closest('#flag-rail-viewport')) return;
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
    }

    // 2. Top Flag Progression Line Horizontal Drag & Wheel Scroll (NO arrow buttons!)
    const railVp = $('flag-rail-viewport');
    if (railVp) {
      railVp.addEventListener('pointerdown', ev => {
        if (ev.button !== 0 && ev.pointerType === 'mouse') return;
        rail.dragging = true;
        rail.wasDragging = false;
        rail.pointerId = ev.pointerId;
        rail.startX = ev.clientX;
        rail.startScroll = railVp.scrollLeft;
        railVp.classList.add('grabbing');
        try { railVp.setPointerCapture(ev.pointerId); } catch {}
      });

      railVp.addEventListener('pointermove', ev => {
        if (!rail.dragging || ev.pointerId !== rail.pointerId) return;
        const dx = ev.clientX - rail.startX;
        if (!rail.wasDragging && Math.abs(dx) > 5) rail.wasDragging = true;
        railVp.scrollLeft = rail.startScroll - dx;
      });

      const endRail = ev => {
        if (!rail.dragging || ev.pointerId !== rail.pointerId) return;
        rail.dragging = false;
        railVp.classList.remove('grabbing');
        try { railVp.releasePointerCapture(ev.pointerId); } catch {}
        if (rail.wasDragging) setTimeout(() => { rail.wasDragging = false; }, 30);
      };
      railVp.addEventListener('pointerup', endRail);
      railVp.addEventListener('pointercancel', endRail);

      railVp.addEventListener('wheel', ev => {
        if (railVp.scrollWidth <= railVp.clientWidth) return;
        ev.preventDefault();
        railVp.scrollLeft += (Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY);
      }, { passive: false });
    }

    $('bc-attack-btn')?.addEventListener('click', () => {
      const place = findPlace(selectedPlaceId);
      if (!place || !place.implemented) {
        showToast(`${place ? place.name : '该地区'}战役筹备中`);
        return;
      }
      const stage = ensureValidStageSelection(place);
      if (!stage || !isStageUnlocked(stage)) {
        showToast('请先通关前一关');
        return;
      }
      if (callbacks.onLaunch) callbacks.onLaunch({ place, stage });
    });

    $('btn-atlas-locate')?.addEventListener('click', () => {
      const place = findPlace(selectedPlaceId);
      focusPlace(place, Math.max(getMinZoom() * 1.15, 1.06), true);
    });

    $('btn-atlas-mute')?.addEventListener('click', () => {
      if (callbacks.onToggleMute) callbacks.onToggleMute();
    });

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
      showToast('日本已通关 · 困难全流程与英国航线已解锁');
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
    bindEvents();
    ensureValidStageSelection(findPlace(selectedPlaceId), true);
    renderAll();

    requestAnimationFrame(() => {
      focusPlace(findPlace(selectedPlaceId), Math.max(getMinZoom() * 1.15, 1.06), false);
      updateDotPositions();
    });
  }

  return {
    init,
    show,
    hide,
    recordVictory,
    syncMute,
    closeDrawer: () => {},
  };
})();

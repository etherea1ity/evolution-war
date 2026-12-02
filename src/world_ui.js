// Battle-Cats-Inspired Antique Pen-Ink World Map (Top Stage Carousel + Minimal Map Dots + Seamless Living Canvas)
window.EVO_WORLD_UI = (() => {
  'use strict';

  const WORLD = window.EVO_WORLD;
  const PROGRESS_KEY = 'evolution-war.world.japan.v2';
  const MAP_W = WORLD.MAP_SIZE.width;   // 1726 lossless PNG
  const MAP_H = WORLD.MAP_SIZE.height;  // 887  lossless PNG

  let progress = {};
  let selectedEntryIndex = 0; // Index into the flat chronological stage carousel!
  let callbacks = { onLaunch: null, onToggleMute: null };

  // Preload lossless seamless world map
  const mapImg = new Image();
  let mapReady = false;
  mapImg.onload = () => { mapReady = true; };
  mapImg.src = 'assets/styles/pen/world_map.png';

  // Camera state (world coords in 1726x887, infinite horizontal wrap!)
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

  // Subtle living antique ambient life on Retina canvas
  const clouds = Array.from({ length: 10 }, (_, i) => ({
    x: (i * 179 + 85) % MAP_W,
    y: 95 + ((i * 113) % (MAP_H - 200)),
    w: 76 + (i % 3) * 32,
    h: 22 + (i % 3) * 8,
    speed: 6.2 + (i % 4) * 2.2,
    alpha: 0.14 + (i % 3) * 0.035,
  }));

  const ships = [
    { x: 1465, y: 385, vx: 6.0,  phase: 0.5, minX: 1350, maxX: 1650 },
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

  const ICO_LOCK = `<svg class="ink-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="7.2" width="9" height="6.8" rx="1"/><path d="M5.5 7.2V5.2a2.5 2.5 0 0 1 5 0v2"/></svg>`;
  const ICO_CROWN = `<svg class="ink-ico" viewBox="0 0 16 16" fill="currentColor"><path d="M2 12.5L3 5l3 3.2L8 3.2l2 5L13 5l1 7.5H2z"/></svg>`;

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

  // Build progressive Battle-Cats top carousel entries (ONLY unlocked + immediate next step!)
  function getCarouselEntries() {
    const entries = [];
    const jp = WORLD.PLACES[0];
    // Stage 1: always available
    entries.push({
      key: jp.stages[0].id,
      place: jp,
      stage: jp.stages[0],
      title: `${jp.name} · ${jp.stages[0].label}`,
      sub: jp.stages[0].date,
      eraTag: jp.stages[0].eraTag,
      unlocked: true,
      cleared: isCleared(jp.stages[0].id),
      isGrand: false,
      comingSoon: false,
    });
    // Stage 2: visible right beside Stage 1 (locked until Stage 1 cleared)
    entries.push({
      key: jp.stages[1].id,
      place: jp,
      stage: jp.stages[1],
      title: `${jp.name} · ${jp.stages[1].label}`,
      sub: jp.stages[1].date,
      eraTag: jp.stages[1].eraTag,
      unlocked: isStageUnlocked(jp.stages[1]),
      cleared: isCleared(jp.stages[1].id),
      isGrand: false,
      comingSoon: false,
    });
    // Grand Hard Full-Run: appears cleanly once Stage 1 is cleared (locked until Stage 2 cleared)
    if (isCleared(jp.stages[0].id) || isStageUnlocked(jp.grandStage)) {
      entries.push({
        key: jp.grandStage.id,
        place: jp,
        stage: jp.grandStage,
        title: `${jp.name} · 困难全流程`,
        sub: jp.grandStage.date,
        eraTag: jp.grandStage.eraTag,
        unlocked: isStageUnlocked(jp.grandStage),
        cleared: isCleared(jp.grandStage.id),
        isGrand: true,
        comingSoon: false,
      });
    }
    // Next Country (China): ONLY appears once Japan 2/2 is cleared!
    if (isPlaceCleared(jp)) {
      const cn = WORLD.PLACES[1];
      entries.push({
        key: cn.id,
        place: cn,
        stage: null,
        title: `${cn.name} · 下一站`,
        sub: '新航线已开辟',
        eraTag: '筹备中',
        unlocked: false,
        cleared: false,
        isGrand: false,
        comingSoon: true,
      });
    }
    return entries;
  }

  function getVisiblePlaces() {
    // Progressive map discovery: ONLY Japan initially; China appears after Japan is cleared!
    const jp = WORLD.PLACES[0];
    const list = [{ place: jp, idx: 0 }];
    if (isPlaceCleared(jp) && WORLD.PLACES[1]) {
      list.push({ place: WORLD.PLACES[1], idx: 1 });
    }
    return list;
  }

  function selectBestDefaultEntry() {
    const entries = getCarouselEntries();
    // Pick the furthest unlocked unfinished entry (Stage 1 -> Stage 2 -> Hard Full-Run!)
    const nextIdx = entries.findIndex(e => e.unlocked && !e.cleared);
    if (nextIdx >= 0) {
      selectedEntryIndex = nextIdx;
      return;
    }
    const lastUnlocked = [...entries].reverse().findIndex(e => e.unlocked);
    selectedEntryIndex = lastUnlocked >= 0 ? entries.length - 1 - lastUnlocked : 0;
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
    // Center nicely in the open map band below the top carousel!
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

  // ---- Crisp Retina Canvas: Lossless Seamless Map + Living Ships/Birds/Clouds + Dotted Trail ----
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

    // Battle-Cats-style crisp ivory/crimson dotted route ONLY when next country is revealed!
    const visible = getVisiblePlaces();
    if (visible.length >= 2) {
      const a = visible[0].place;
      const b = visible[1].place;
      const ax = (a.x / 100) * MAP_W;
      const ay = (a.y / 100) * MAP_H;
      const bx = (b.x / 100) * MAP_W;
      const by = (b.y / 100) * MAP_H;
      for (let tile = -1; tile <= 2; tile++) {
        const x1 = cam.x + tile * scaledW + ax * cam.zoom;
        const y1 = cam.y + ay * cam.zoom;
        const x2 = cam.x + tile * scaledW + bx * cam.zoom;
        const y2 = cam.y + by * cam.zoom;
        if (Math.max(x1, x2) < -40 || Math.min(x1, x2) > w + 40) continue;
        const mx = (x1 + x2) * 0.5;
        const my = (y1 + y2) * 0.5 - 24 * cam.zoom;
        ctx.save();
        // Crisp dark outline + cream dot core (Battle Cats style!)
        ctx.lineCap = 'round';
        ctx.setLineDash([1.5, 11]);
        ctx.lineDashOffset = -(elapsed * 16);
        ctx.strokeStyle = 'rgba(46, 30, 18, 0.72)';
        ctx.lineWidth = 5.4;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(mx, my, x2, y2);
        ctx.stroke();

        ctx.strokeStyle = '#fbf1d8';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(mx, my, x2, y2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Crisp hand-inked tiny sailing ships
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
    getVisiblePlaces().forEach(({ place }) => {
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

  // ---- Minimal Crisp Map Icons ONLY (ZERO castles, ZERO characters, ZERO giant boxes on map!) ----
  function renderMapDots() {
    const layer = $('atlas-landmarks');
    if (!layer) return;
    layer.replaceChildren();
    dotEls.clear();

    const entries = getCarouselEntries();
    const activeEntry = entries[selectedEntryIndex] || entries[0];
    const activePlaceId = activeEntry ? activeEntry.place.id : 'japan';

    getVisiblePlaces().forEach(({ place }) => {
      const wrap = document.createElement('div');
      wrap.className = 'map-dot-anchor';

      const isSelected = place.id === activePlaceId;
      const clearedCount = place.implemented ? place.stages.filter(s => isCleared(s.id)).length : 0;
      const cleared = isPlaceCleared(place);
      const grandCleared = place.grandStage ? isCleared(place.grandStage.id) : false;

      // Single clean iconic marker per country (like Battle Cats' red dot / active icon!)
      let markerInner = '';
      if (!place.implemented) {
        markerInner = `<span class="dot-core soon-dot"></span>`;
      } else if (grandCleared) {
        markerInner = `<span class="dot-core grand-dot">${ICO_CROWN}</span>`;
      } else if (cleared) {
        // Clean conquered antique flag icon!
        markerInner = `<span class="dot-core cleared-dot"><svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4.5" y1="2.5" x2="4.5" y2="15.5"/><polygon points="4.5,3 14.5,6 4.5,10" fill="currentColor"/></svg></span>`;
      } else {
        // Clean crimson dot (with crisp SVG ring showing 0/2 or 1/2 progress around the single dot!)
        const arcDash = clearedCount === 1 ? '44 44' : '0 88';
        markerInner = `
          <span class="dot-core active-dot">
            <svg class="dot-prog-svg" viewBox="0 0 36 36">
              <circle cx="18" cy="18" r="14" class="dot-prog-track"/>
              <circle cx="18" cy="18" r="14" class="dot-prog-fill" stroke-dasharray="${arcDash}"/>
            </svg>
            <i class="dot-center-pip"></i>
          </span>
        `;
      }

      // Tiny clean state label right beneath the single icon (ONLY place name + minimal progress!)
      let tinyProg = '';
      if (!place.implemented) tinyProg = '';
      else if (grandCleared) tinyProg = '制霸';
      else if (cleared) tinyProg = '通关';
      else tinyProg = `${clearedCount}/2`;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `map-pin-btn${isSelected ? ' selected' : ''}${cleared ? ' cleared' : ''}${grandCleared ? ' grand' : ''}`;
      btn.innerHTML = `
        ${isSelected ? '<span class="active-pointer" aria-hidden="true"></span>' : ''}
        ${markerInner}
        <span class="pin-bare-name">${place.name}${tinyProg ? ` <em>${tinyProg}</em>` : ''}</span>
      `;

      btn.addEventListener('click', ev => {
        ev.stopPropagation();
        if (cam.wasDragging) return;
        const matchIdx = entries.findIndex(e => e.place.id === place.id && e.unlocked && !e.cleared);
        const fallbackIdx = entries.findIndex(e => e.place.id === place.id);
        const pickIdx = matchIdx >= 0 ? matchIdx : fallbackIdx;
        if (pickIdx >= 0) {
          selectedEntryIndex = pickIdx;
          focusPlace(place, Math.max(getMinZoom() * 1.15, 1.06), true);
          renderAll();
        }
      });

      wrap.appendChild(btn);
      layer.appendChild(wrap);
      dotEls.set(place.id, wrap);
    });

    updateDotPositions();
  }

  // ---- Battle-Cats Top Horizontal Stage Carousel + Bottom-Right Attack Button ----
  function renderTopCarouselAndControls() {
    const entries = getCarouselEntries();
    if (selectedEntryIndex >= entries.length) selectedEntryIndex = Math.max(0, entries.length - 1);
    const active = entries[selectedEntryIndex] || entries[0];

    // Top Header progress text
    const jp = WORLD.PLACES[0];
    const doneStages = [jp.stages[0], jp.stages[1], jp.grandStage].filter(s => isCleared(s.id)).length;
    const progEl = $('bc-top-progress');
    if (progEl) {
      progEl.textContent = isPlaceCleared(jp)
        ? (isCleared(jp.grandStage.id) ? '日本 · 全流程制霸' : '日本 · 已通关')
        : `日本 · ${doneStages}/2`;
    }

    // Horizontal Carousel Cards (exact Battle Cats top strip layout: prev | CENTER ACTIVE | next!)
    const track = $('bc-carousel-track');
    if (track) {
      track.replaceChildren();
      entries.forEach((entry, idx) => {
        const diff = idx - selectedEntryIndex;
        if (Math.abs(diff) > 2) return; // Show at most 2 neighbors on each side just like Battle Cats!

        const card = document.createElement('button');
        card.type = 'button';
        const isCenter = diff === 0;
        card.className = [
          'bc-stage-card',
          isCenter ? 'is-center' : 'is-side',
          entry.isGrand ? 'is-grand' : '',
          !entry.unlocked ? 'is-locked' : '',
          entry.cleared ? 'is-cleared' : '',
        ].filter(Boolean).join(' ');

        const clearStamp = entry.cleared ? `<span class="bc-clear-stamp">CLEAR</span>` : '';
        const lockPrefix = !entry.unlocked && !entry.comingSoon ? ICO_LOCK : (entry.isGrand ? ICO_CROWN : '');
        const subLine = isCenter
          ? `<div class="bc-center-meta"><span>${entry.sub}</span><em>${entry.eraTag}</em></div>`
          : `<div class="bc-side-meta">${entry.unlocked ? entry.eraTag : (entry.comingSoon ? '敬请期待' : '未解锁')}</div>`;

        card.innerHTML = `
          ${clearStamp}
          <div class="bc-card-plate">
            <strong>${lockPrefix}${entry.title}</strong>
          </div>
          ${subLine}
        `;

        card.addEventListener('click', () => {
          selectedEntryIndex = idx;
          focusPlace(entry.place, Math.max(getMinZoom() * 1.15, 1.06), true);
          renderAll();
        });
        track.appendChild(card);
      });
    }

    const prevBtn = $('bc-prev-btn');
    const nextBtn = $('bc-next-btn');
    if (prevBtn) prevBtn.disabled = selectedEntryIndex <= 0;
    if (nextBtn) nextBtn.disabled = selectedEntryIndex >= entries.length - 1;

    // Bottom-Right Iconic Battle-Cats Attack Button (styled in pure antique pen-ink parchment!)
    const attackBtn = $('bc-attack-btn');
    const attackHint = $('bc-attack-hint');
    if (attackBtn && active) {
      const canLaunch = Boolean(active.unlocked && active.stage);
      attackBtn.disabled = !canLaunch;
      attackBtn.classList.toggle('is-grand', Boolean(active.isGrand));
      attackBtn.querySelector('strong').textContent = !canLaunch
        ? (active.comingSoon ? '筹备中' : '未解锁')
        : (active.isGrand ? '困难挑战' : '战斗开始');
      if (attackHint) {
        attackHint.textContent = canLaunch
          ? `${active.title} · ${active.stage.desc}`
          : (active.comingSoon ? '后续国家战役敬请期待' : '通关前一关后自动解锁');
      }
    }
  }

  function renderAll() {
    renderMapDots();
    renderTopCarouselAndControls();
  }

  function bindEvents() {
    const vp = $('atlas-viewport');
    if (vp) {
      vp.addEventListener('pointerdown', ev => {
        if (ev.button !== 0 && ev.pointerType === 'mouse') return;
        if (ev.target.closest('.bc-top-strip, .bc-carousel-bar, .bc-bottom-br, .bc-bottom-bl')) return;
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

    $('bc-prev-btn')?.addEventListener('click', () => {
      if (selectedEntryIndex > 0) {
        selectedEntryIndex--;
        const entry = getCarouselEntries()[selectedEntryIndex];
        if (entry) focusPlace(entry.place, Math.max(getMinZoom() * 1.15, 1.06), true);
        renderAll();
      }
    });

    $('bc-next-btn')?.addEventListener('click', () => {
      const entries = getCarouselEntries();
      if (selectedEntryIndex < entries.length - 1) {
        selectedEntryIndex++;
        const entry = entries[selectedEntryIndex];
        if (entry) focusPlace(entry.place, Math.max(getMinZoom() * 1.15, 1.06), true);
        renderAll();
      }
    });

    $('bc-attack-btn')?.addEventListener('click', () => {
      const entry = getCarouselEntries()[selectedEntryIndex];
      if (!entry || !entry.unlocked || !entry.stage) {
        showToast(entry && entry.comingSoon ? '后续国家战役制作中' : '请先通关前一关');
        return;
      }
      if (callbacks.onLaunch) callbacks.onLaunch({ place: entry.place, stage: entry.stage });
    });

    $('btn-atlas-locate')?.addEventListener('click', () => {
      const entry = getCarouselEntries()[selectedEntryIndex];
      focusPlace(entry ? entry.place : WORLD.PLACES[0], Math.max(getMinZoom() * 1.15, 1.06), true);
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
    selectBestDefaultEntry();
    renderAll();
    if (!prevCleared && nowCleared) {
      showToast('日本已通关 · 困难全流程与下一站航线已解锁');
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
    selectBestDefaultEntry();
    renderAll();

    requestAnimationFrame(() => {
      const entry = getCarouselEntries()[selectedEntryIndex];
      focusPlace(entry ? entry.place : WORLD.PLACES[0], Math.max(getMinZoom() * 1.15, 1.06), false);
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

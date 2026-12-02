// Living Full-Screen Draggable World Map (Battle Cats UX + 60fps Pen-Ink Ambient Canvas + Progressive Reveal)
window.EVO_WORLD_UI = (() => {
  'use strict';

  const WORLD = window.EVO_WORLD;
  const PROGRESS_KEY = 'evolution-war.world.japan.v2';

  let progress = {}; // { [stageId]: stars (1..3) }
  let activeCampaign = 'main'; // 'main' | 'hard'
  let selectedPlaceId = 'japan';
  let selectedStageId = 'jp_1';
  let dockOpen = true;
  let callbacks = { onLaunch: null, onToggleMute: null };

  // Camera state (world coords: 2800 x 1400)
  const cam = {
    x: 0,
    y: 0,
    zoom: 0.92,
    vx: 0,
    vy: 0,
    dragging: false,
    wasDragging: false,
    pointerId: null,
    lastX: 0,
    lastY: 0,
    downX: 0,
    downY: 0,
    animId: null,
    target: null,
  };

  // Living 60fps Ambient World Entities (coords in 1400x700 FX canvas -> 2x maps to 2800x1400!)
  const FX_W = 1400;
  const FX_H = 700;
  let fxRaf = null;
  let fxLast = 0;
  let fxTime = 0;
  let fxVisible = false;

  const clouds = Array.from({ length: 15 }, (_, i) => ({
    x: (i * 103 + 45) % FX_W,
    y: 55 + ((i * 89) % (FX_H - 130)),
    w: 58 + (i % 4) * 26,
    h: 19 + (i % 3) * 7,
    speed: 4.5 + (i % 5) * 2.1,
    alpha: 0.16 + (i % 3) * 0.055,
    puffs: 3 + (i % 2),
  }));

  const ships = [
    { x: 1185, y: 295, vx: 6.2,  vy: 0.6,  dir: 1,  phase: 0.4,  minX: 1090, maxX: 1345 }, // Pacific East of Japan
    { x: 1140, y: 385, vx: -5.4, vy: 0.3,  dir: -1, phase: 2.1,  minX: 1060, maxX: 1275 }, // East China / Philippine Sea
    { x: 920,  y: 445, vx: 5.0,  vy: -0.2, dir: 1,  phase: 4.0,  minX: 835,  maxX: 1030 }, // Indian Ocean
    { x: 465,  y: 295, vx: 5.8,  vy: 0.4,  dir: 1,  phase: 1.3,  minX: 390,  maxX: 555  }, // North Atlantic
    { x: 545,  y: 505, vx: -4.8, vy: -0.3, dir: -1, phase: 3.5,  minX: 465,  maxX: 610  }, // South Atlantic
  ];

  const birds = Array.from({ length: 6 }, (_, i) => ({
    x: 180 + i * 215,
    y: 120 + (i % 3) * 145,
    speed: 14 + (i % 3) * 4,
    phase: i * 1.4,
    count: 3 + (i % 2),
  }));

  const waveGlints = Array.from({ length: 34 }, (_, i) => ({
    x: (i * 197 + 60) % FX_W,
    y: 80 + ((i * 131) % (FX_H - 160)),
    phase: i * 0.9,
    len: 10 + (i % 3) * 6,
  }));

  const smokePuffs = [];
  let smokeSpawnAccum = 0;

  let toastTimer = null;
  const $ = id => document.getElementById(id);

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
      return {
        visible: prevCleared, // Progressive reveal: ONLY show next stop after previous is conquered!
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

  function getFrontierPlace() {
    for (let i = WORLD.PLACES.length - 1; i >= 0; i--) {
      const p = WORLD.PLACES[i];
      const st = getPlaceStatus(p, i);
      if (st.unlocked && !st.comingSoon) return p;
    }
    return WORLD.PLACES[0];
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

  // ---- Camera Pan & Cursor-Anchored Zoom ----
  function getViewportSize() {
    const vp = $('atlas-viewport');
    return {
      w: vp ? vp.clientWidth || window.innerWidth : window.innerWidth,
      h: vp ? vp.clientHeight || window.innerHeight : window.innerHeight,
    };
  }

  function getMinZoom() {
    const { w, h } = getViewportSize();
    return Math.max(w / WORLD.MAP_SIZE.width, h / WORLD.MAP_SIZE.height);
  }

  function getMaxZoom() {
    return Math.max(1.55, getMinZoom() * 2.4);
  }

  function clampCamera() {
    const { w, h } = getViewportSize();
    const minZ = getMinZoom();
    cam.zoom = Math.max(minZ, Math.min(getMaxZoom(), cam.zoom));
    const scaledW = WORLD.MAP_SIZE.width * cam.zoom;
    const scaledH = WORLD.MAP_SIZE.height * cam.zoom;
    cam.x = Math.max(Math.min(0, w - scaledW), Math.min(0, cam.x));
    cam.y = Math.max(Math.min(0, h - scaledH), Math.min(0, cam.y));
  }

  function applyCameraTransform() {
    const el = $('atlas-world');
    if (!el) return;
    clampCamera();
    el.style.transform = `translate3d(${cam.x.toFixed(1)}px, ${cam.y.toFixed(1)}px, 0) scale(${cam.zoom.toFixed(4)})`;
    const pinScale = Math.max(0.76, Math.min(1.16, 1 / Math.pow(cam.zoom, 0.52)));
    el.style.setProperty('--pin-scale', pinScale.toFixed(3));
  }

  function focusPlace(place, desiredZoom = null, animate = true) {
    if (!place) return;
    const { w, h } = getViewportSize();
    const minZ = getMinZoom();
    const z = desiredZoom !== null
      ? Math.max(minZ, Math.min(getMaxZoom(), desiredZoom))
      : Math.max(minZ * 1.55, 0.90);
    const worldPxX = (place.x / 100) * WORLD.MAP_SIZE.width;
    const worldPxY = (place.y / 100) * WORLD.MAP_SIZE.height;
    // Frame Japan slightly above center so the bottom Battle-Cats stage bar never crowds it!
    const targetX = w * 0.56 - worldPxX * z;
    const targetY = h * 0.42 - worldPxY * z;

    if (!animate) {
      cam.target = null;
      cam.vx = 0;
      cam.vy = 0;
      cam.zoom = z;
      cam.x = targetX;
      cam.y = targetY;
      applyCameraTransform();
      return;
    }
    cam.vx = 0;
    cam.vy = 0;
    cam.target = { x: targetX, y: targetY, zoom: z };
    startCamLoop();
  }

  function startCamLoop() {
    if (cam.animId) return;
    const tick = () => {
      cam.animId = null;
      if (cam.target) {
        const dx = cam.target.x - cam.x;
        const dy = cam.target.y - cam.y;
        const dz = cam.target.zoom - cam.zoom;
        cam.x += dx * 0.15;
        cam.y += dy * 0.15;
        cam.zoom += dz * 0.15;
        applyCameraTransform();
        if (Math.abs(dx) > 0.6 || Math.abs(dy) > 0.6 || Math.abs(dz) > 0.002) {
          cam.animId = requestAnimationFrame(tick);
        } else {
          cam.x = cam.target.x;
          cam.y = cam.target.y;
          cam.zoom = cam.target.zoom;
          cam.target = null;
          applyCameraTransform();
        }
        return;
      }

      if (!cam.dragging && (Math.abs(cam.vx) > 0.35 || Math.abs(cam.vy) > 0.35)) {
        cam.x += cam.vx;
        cam.y += cam.vy;
        cam.vx *= 0.90;
        cam.vy *= 0.90;
        applyCameraTransform();
        cam.animId = requestAnimationFrame(tick);
      } else {
        cam.vx = 0;
        cam.vy = 0;
      }
    };
    cam.animId = requestAnimationFrame(tick);
  }

  // ---- Living 60fps Hand-Inked Ambient World Canvas ----
  function drawLivingFx(now) {
    if (!fxVisible) {
      fxRaf = null;
      return;
    }
    const dt = Math.min(0.05, (now - (fxLast || now)) / 1000);
    fxLast = now;
    fxTime += dt;

    const canvas = $('atlas-fx-canvas');
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, FX_W, FX_H);

      // 1. Subtle shimmer glints on open watercolor oceans
      ctx.strokeStyle = 'rgba(255, 248, 232, 0.42)';
      ctx.lineWidth = 1.2;
      ctx.lineCap = 'round';
      for (const wg of waveGlints) {
        const pulse = Math.sin(fxTime * 1.4 + wg.phase);
        if (pulse <= 0.15) continue;
        ctx.globalAlpha = (pulse - 0.15) * 0.52;
        ctx.beginPath();
        ctx.moveTo(wg.x - wg.len * 0.5, wg.y);
        ctx.quadraticCurveTo(wg.x, wg.y - 2.4, wg.x + wg.len * 0.5, wg.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // 2. Animated Hand-Inked Sailing Ships cruising with subtle wakes!
      for (const sh of ships) {
        sh.x += sh.vx * dt;
        sh.y += sh.vy * dt;
        if (sh.x > sh.maxX) { sh.vx = -Math.abs(sh.vx); sh.dir = -1; }
        if (sh.x < sh.minX) { sh.vx = Math.abs(sh.vx); sh.dir = 1; }
        const bob = Math.sin(fxTime * 2.4 + sh.phase) * 1.6;
        const tilt = Math.sin(fxTime * 2.0 + sh.phase) * 0.06;

        // Soft trailing wake ripples behind the hull
        ctx.save();
        ctx.translate(sh.x, sh.y + bob);
        ctx.strokeStyle = 'rgba(252, 244, 224, 0.55)';
        ctx.lineWidth = 1.1;
        for (let k = 1; k <= 3; k++) {
          ctx.globalAlpha = 0.5 - k * 0.13;
          ctx.beginPath();
          ctx.moveTo(-sh.dir * (7 + k * 5), 4 + k * 0.6);
          ctx.lineTo(-sh.dir * (12 + k * 7), 5 + k * 0.9);
          ctx.stroke();
        }
        ctx.globalAlpha = 0.88;
        ctx.rotate(tilt);
        ctx.scale(sh.dir, 1);

        // Tiny fountain-pen sailing galleon silhouette
        ctx.fillStyle = '#4a3525';
        ctx.beginPath();
        ctx.moveTo(-8, 1); ctx.lineTo(9, 1); ctx.lineTo(6, 5); ctx.lineTo(-6, 5);
        ctx.closePath(); ctx.fill();

        ctx.strokeStyle = '#3b281a';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-1, 1); ctx.lineTo(-1, -11);
        ctx.moveTo(4, 1); ctx.lineTo(4, -8);
        ctx.stroke();

        // Cream billowing watercolor sails
        ctx.fillStyle = '#faf0d7';
        ctx.strokeStyle = '#4a3525';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(-1, -10); ctx.quadraticCurveTo(5, -6, -1, -2); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(4, -7.5); ctx.quadraticCurveTo(8.5, -4.5, 4, -1.5); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
      }

      // 3. Flocks of tiny sepia ink birds gliding gently over continents & seas
      ctx.strokeStyle = 'rgba(58, 40, 26, 0.55)';
      ctx.lineWidth = 1.15;
      for (const b of birds) {
        b.x = (b.x + b.speed * dt) % (FX_W + 60);
        const by = b.y + Math.sin(fxTime * 0.7 + b.phase) * 14;
        for (let k = 0; k < b.count; k++) {
          const bx = b.x - 30 - k * 8.5;
          const oy = by + (k % 2 === 0 ? -k * 3.2 : k * 3.4);
          const flap = Math.sin(fxTime * 7.5 + b.phase + k * 0.8) * 3.0;
          ctx.beginPath();
          ctx.moveTo(bx - 3.6, oy - flap);
          ctx.quadraticCurveTo(bx - 1.5, oy - 2, bx, oy);
          ctx.quadraticCurveTo(bx + 1.5, oy - 2, bx + 3.6, oy - flap);
          ctx.stroke();
        }
      }

      // 4. Warm flickering hearth glow & tiny curling smoke wisps rising from unlocked places (Japan!)
      smokeSpawnAccum += dt;
      const shouldSpawnSmoke = smokeSpawnAccum >= 0.42;
      if (shouldSpawnSmoke) smokeSpawnAccum = 0;

      WORLD.PLACES.forEach((p, idx) => {
        const st = getPlaceStatus(p, idx);
        if (!st.visible || st.comingSoon) return;
        const px = (p.x / 100) * FX_W;
        const py = (p.y / 100) * FX_H;
        const glowPulse = 0.82 + Math.sin(fxTime * 3.6 + idx) * 0.18;
        const grad = ctx.createRadialGradient(px, py, 4, px, py, 46 * glowPulse);
        if (st.grandCleared) {
          grad.addColorStop(0, 'rgba(255, 212, 92, 0.36)');
          grad.addColorStop(1, 'rgba(255, 212, 92, 0)');
        } else if (st.cleared) {
          grad.addColorStop(0, 'rgba(54, 178, 160, 0.28)');
          grad.addColorStop(1, 'rgba(54, 178, 160, 0)');
        } else {
          grad.addColorStop(0, 'rgba(220, 74, 52, 0.30)');
          grad.addColorStop(1, 'rgba(220, 74, 52, 0)');
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, 46 * glowPulse, 0, Math.PI * 2);
        ctx.fill();

        if (shouldSpawnSmoke) {
          smokePuffs.push({
            x: px + (Math.random() - 0.5) * 6,
            y: py - 14,
            vx: 5 + Math.random() * 4,
            vy: -11 - Math.random() * 6,
            r: 2.5 + Math.random() * 2.5,
            life: 2.0,
            maxLife: 2.0,
          });
        }
      });

      for (let i = smokePuffs.length - 1; i >= 0; i--) {
        const sp = smokePuffs[i];
        sp.life -= dt;
        if (sp.life <= 0) {
          smokePuffs.splice(i, 1);
          continue;
        }
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.r += dt * 3.2;
        const t = sp.life / sp.maxLife;
        ctx.fillStyle = `rgba(246, 236, 214, ${(t * 0.38).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 5. Drifting translucent hand-painted parchment clouds & soft ground shadows!
      for (const cl of clouds) {
        cl.x += cl.speed * dt;
        if (cl.x - cl.w > FX_W + 40) cl.x = -cl.w - 30;

        // Soft warm sepia cloud shadow slightly below-right
        ctx.fillStyle = `rgba(68, 52, 36, ${(cl.alpha * 0.28).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(cl.x + 12, cl.y + 15, cl.w * 0.52, cl.h * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();

        // Layered cream cloud puffs
        ctx.fillStyle = `rgba(255, 250, 238, ${cl.alpha.toFixed(3)})`;
        for (let k = 0; k < cl.puffs; k++) {
          const ox = (k - (cl.puffs - 1) / 2) * (cl.w * 0.28);
          const oy = k % 2 === 0 ? -2 : 3;
          const rx = cl.w * (k === 1 ? 0.44 : 0.34);
          const ry = cl.h * (k === 1 ? 0.56 : 0.44);
          ctx.beginPath();
          ctx.ellipse(cl.x + ox, cl.y + oy, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    fxRaf = requestAnimationFrame(drawLivingFx);
  }

  function startLivingFx() {
    fxVisible = true;
    if (!fxRaf) {
      fxLast = performance.now();
      fxRaf = requestAnimationFrame(drawLivingFx);
    }
  }

  function stopLivingFx() {
    fxVisible = false;
    if (fxRaf) {
      cancelAnimationFrame(fxRaf);
      fxRaf = null;
    }
  }

  function showToast(msg) {
    const el = $('atlas-toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 2100);
  }

  // ---- Top Campaign Bar (Battle Cats Style) ----
  function renderTopCampaignBar() {
    const tabsHost = $('atlas-campaign-tabs');
    if (tabsHost) {
      tabsHost.replaceChildren();
      WORLD.CAMPAIGNS.forEach(camp => {
        const btn = document.createElement('button');
        btn.type = 'button';
        let unlocked = Boolean(camp.unlocked);
        if (camp.unlockedByPlace) {
          unlocked = isPlaceCleared(findPlace(camp.unlockedByPlace));
        }
        const isActive = activeCampaign === camp.id;
        btn.className = `camp-tab${isActive ? ' active' : ''}${!unlocked ? ' locked' : ''}`;
        btn.innerHTML = `
          <strong>${!unlocked ? '🔒 ' : ''}${camp.label}</strong>
          <small>${camp.id === 'main' ? `主线 · ${findPlace(selectedPlaceId).name}篇` : camp.sub}</small>
        `;
        btn.addEventListener('click', () => {
          if (camp.comingSoon) {
            showToast('邻国会战（BC / AD 史实跨国大战）将在后续国家解锁后开启！');
            return;
          }
          if (!unlocked) {
            showToast('先通关「日本」前两关，即可开启 👑 困难全流程战役！');
            return;
          }
          activeCampaign = camp.id;
          const place = findPlace(selectedPlaceId);
          if (camp.id === 'hard' && place.grandStage) {
            selectedStageId = place.grandStage.id;
            dockOpen = true;
          } else if (camp.id === 'main') {
            const firstNormal = place.stages.find(s => isStageUnlocked(s) && !isCleared(s.id)) || place.stages[0];
            if (firstNormal) selectedStageId = firstNormal.id;
            dockOpen = true;
          }
          renderAll();
        });
        tabsHost.appendChild(btn);
      });
    }

    // Top-right mastery summary
    const jp = WORLD.PLACES[0];
    const clearedCountries = WORLD.PLACES.filter(p => isPlaceCleared(p)).length;
    const totalStars = getAllStagesOfPlace(jp).reduce((s, st) => s + getStars(st.id), 0);
    const statEl = $('atlas-mastery-badge');
    if (statEl) {
      statEl.textContent = `已制霸 ${clearedCountries} 国 · ★ ${totalStars}`;
    }
  }

  // ---- Progressive Routes (ONLY draw routes between revealed/visible places!) ----
  function renderRoutes() {
    const svg = $('atlas-routes-svg');
    if (!svg) return;
    const parts = [];
    for (let i = 0; i < WORLD.PLACES.length - 1; i++) {
      const a = WORLD.PLACES[i];
      const b = WORLD.PLACES[i + 1];
      const stB = getPlaceStatus(b, i + 1);
      if (!stB.visible) continue; // Progressive reveal: hide future routes until unlocked!

      const x1 = (a.x / 100) * WORLD.MAP_SIZE.width;
      const y1 = (a.y / 100) * WORLD.MAP_SIZE.height;
      const x2 = (b.x / 100) * WORLD.MAP_SIZE.width;
      const y2 = (b.y / 100) * WORLD.MAP_SIZE.height;
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2 - 48;
      parts.push(`<path class="world-route lit" d="M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" />`);
    }
    svg.innerHTML = parts.join('');
  }

  // ---- Progressive Living Map Landmarks (ONLY visible countries — NO full-world lock spam!) ----
  function renderPlaces() {
    const layer = $('atlas-pins-layer');
    if (!layer) return;
    layer.replaceChildren();

    WORLD.PLACES.forEach((place, idx) => {
      const st = getPlaceStatus(place, idx);
      if (!st.visible) return; // Progressive discovery!

      const btn = document.createElement('button');
      btn.type = 'button';
      const classes = ['place-landmark'];
      if (st.comingSoon) classes.push('frontier-soon');
      else if (st.grandCleared) classes.push('grand-cleared');
      else if (st.cleared) classes.push('cleared');
      else classes.push('active-frontier');
      if (selectedPlaceId === place.id && dockOpen) classes.push('selected');

      btn.className = classes.join(' ');
      btn.style.left = `${place.x}%`;
      btn.style.top = `${place.y}%`;
      btn.dataset.place = place.id;

      // Hand-inked living fortress/torii landmark SVG with animated waving pennant flag!
      let landmarkSvg = '';
      if (st.comingSoon) {
        landmarkSvg = `
          <svg class="landmark-svg" viewBox="0 0 64 64" fill="none">
            <circle cx="32" cy="34" r="18" fill="rgba(248,236,208,0.88)" stroke="#6d5034" stroke-width="2.2" stroke-dasharray="4 3"/>
            <path d="M32 22v24M20 34h24" stroke="#7d5c3b" stroke-width="2" stroke-linecap="round"/>
            <circle cx="32" cy="34" r="5" fill="#8b653c"/>
          </svg>
        `;
      } else {
        const flagColor = st.grandCleared ? '#e6a825' : st.cleared ? '#28897e' : '#b22c22';
        landmarkSvg = `
          <svg class="landmark-svg" viewBox="0 0 72 72" fill="none">
            <!-- Ground Contact Shadow -->
            <ellipse cx="36" cy="58" rx="22" ry="6" fill="rgba(42,26,14,0.28)"/>
            <!-- Hand-Inked Japanese Keep / Torii Silhouette -->
            <path d="M18 54L22 39H50L54 54Z" fill="#efe0bc" stroke="#302016" stroke-width="2.2" stroke-linejoin="round"/>
            <path d="M14 40Q36 33 58 40L54 33Q36 27 18 33Z" fill="#5e4330" stroke="#2c1d13" stroke-width="2.2" stroke-linejoin="round"/>
            <path d="M23 31L26 23H46L49 31Z" fill="#f5e7c6" stroke="#302016" stroke-width="2"/>
            <path d="M19 24Q36 17 53 24L49 18Q36 12 23 18Z" fill="#473224" stroke="#2c1d13" stroke-width="2" stroke-linejoin="round"/>
            <rect x="32" y="44" width="8" height="10" rx="1" fill="#3a2518"/>
            <!-- Animated Fluttering Pennant Flag on Rooftop -->
            <g class="waving-flag">
              <line x1="36" y1="15" x2="36" y2="3" stroke="#2c1d13" stroke-width="2.2" stroke-linecap="round"/>
              <path d="M36 4Q46 2 55 7Q46 11 36 12Z" fill="${flagColor}" stroke="#2c1d13" stroke-width="1.5"/>
            </g>
          </svg>
        `;
      }

      let statusHtml = '';
      if (st.comingSoon) {
        statusHtml = `<span class="lm-tag soon">新航线已开辟 · 筹备中</span>`;
      } else if (st.grandCleared) {
        statusHtml = `<span class="lm-tag crown">👑 全流程制霸</span>`;
      } else if (st.cleared) {
        statusHtml = `<span class="lm-tag cleared">✓ 已通关 · 👑可挑战</span>`;
      } else {
        const dots = [];
        for (let i = 0; i < st.totalStages; i++) {
          dots.push(`<i class="prog-dot${i < st.clearedCount ? ' done' : ''}"></i>`);
        }
        statusHtml = `<span class="lm-dots">${dots.join('')}<em>${st.clearedCount}/${st.totalStages}</em></span>`;
      }

      btn.innerHTML = `
        <span class="lm-ring" aria-hidden="true"></span>
        ${landmarkSvg}
        <span class="lm-plaque">
          <strong>${place.name}</strong>
          ${statusHtml}
        </span>
      `;

      btn.addEventListener('click', ev => {
        ev.stopPropagation();
        if (cam.wasDragging) return;
        if (st.comingSoon) {
          showToast(`已打通前往「${place.name}」的航线，该国家战役制作中！`);
          return;
        }
        selectedPlaceId = place.id;
        dockOpen = true;
        ensureValidStageSelection(place);
        focusPlace(place, Math.max(getMinZoom() * 1.55, 0.92), true);
        renderAll();
      });

      layer.appendChild(btn);
    });
  }

  // ---- Battle-Cats-Style Bottom Stage Selector Ribbon + Big Crimson Attack Button ----
  function renderBattleDock() {
    const dock = $('battle-dock');
    if (!dock) return;
    if (!dockOpen) {
      dock.hidden = true;
      return;
    }

    const idx = WORLD.PLACES.findIndex(p => p.id === selectedPlaceId);
    const place = WORLD.PLACES[idx];
    if (!place || !place.implemented) {
      dock.hidden = true;
      return;
    }

    dock.hidden = false;
    const st = getPlaceStatus(place, idx);
    const picked = ensureValidStageSelection(place);

    $('dock-place-name').textContent = place.name;
    $('dock-place-status').textContent = st.grandCleared
      ? '👑 全流程制霸'
      : st.cleared
        ? '✓ 已通关 · 困难已解封'
        : `攻略中 ${st.clearedCount} / ${st.totalStages}`;

    const strip = $('dock-stages');
    strip.replaceChildren();

    const allStages = getAllStagesOfPlace(place);
    allStages.forEach(stage => {
      const unlocked = isStageUnlocked(stage);
      const done = isCleared(stage.id);
      const isSelected = picked && picked.id === stage.id;
      const isGrand = Boolean(stage.hardMode);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = [
        'dock-stage-pill',
        isGrand ? 'grand' : '',
        isSelected ? 'selected' : '',
        done ? 'done' : '',
        !unlocked ? 'locked' : '',
      ].filter(Boolean).join(' ');

      const badge = !unlocked
        ? '🔒 未解锁'
        : done
          ? (isGrand ? '👑 已制霸' : '✓ 已过')
          : stage.eraTag;

      btn.innerHTML = `
        <div class="dsp-head">
          <strong>${isGrand ? '👑 ' : ''}${stage.label} · ${stage.shortLabel}</strong>
          <span class="dsp-badge">${badge}</span>
        </div>
        <small class="dsp-date">${stage.date}</small>
      `;

      btn.addEventListener('click', () => {
        if (!unlocked) {
          showToast(isGrand ? '通关第一关与第二关后解锁 👑 困难全流程！' : '请先通关第一关！');
          return;
        }
        selectedStageId = stage.id;
        activeCampaign = isGrand ? 'hard' : 'main';
        renderTopCampaignBar();
        renderBattleDock();
      });

      strip.appendChild(btn);
    });

    const descEl = $('dock-stage-desc');
    const launchBtn = $('btn-dock-attack');
    if (picked) {
      descEl.textContent = `${picked.subtitle}（${picked.eraTag}）· ${picked.desc}`;
      launchBtn.disabled = !isStageUnlocked(picked);
      launchBtn.classList.toggle('grand-attack', Boolean(picked.hardMode));
      launchBtn.querySelector('strong').textContent = picked.hardMode ? '挑战！' : '出征！';
    }
  }

  function renderAll() {
    renderTopCampaignBar();
    renderRoutes();
    renderPlaces();
    renderBattleDock();
  }

  function bindPanAndZoom() {
    const vp = $('atlas-viewport');
    if (!vp) return;

    vp.addEventListener('pointerdown', ev => {
      if (ev.button !== 0 && ev.pointerType === 'mouse') return;
      if (ev.target.closest('#atlas-top-header, #battle-dock')) return;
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
      applyCameraTransform();
    });

    const endDrag = ev => {
      if (!cam.dragging || ev.pointerId !== cam.pointerId) return;
      cam.dragging = false;
      vp.classList.remove('grabbing');
      try { vp.releasePointerCapture(ev.pointerId); } catch {}
      if (cam.wasDragging) {
        startCamLoop();
        setTimeout(() => { cam.wasDragging = false; }, 30);
      } else if (!ev.target.closest('.place-landmark')) {
        // Tapping empty ocean gently toggles bottom dock away for pure sightseeing
        if (dockOpen) {
          dockOpen = false;
          renderPlaces();
          renderBattleDock();
        }
      }
    };
    vp.addEventListener('pointerup', endDrag);
    vp.addEventListener('pointercancel', endDrag);

    vp.addEventListener('wheel', ev => {
      if (ev.target.closest('#battle-dock')) return;
      ev.preventDefault();
      cam.target = null;
      cam.vx = 0;
      cam.vy = 0;
      const rect = vp.getBoundingClientRect();
      const mx = ev.clientX - rect.left;
      const my = ev.clientY - rect.top;
      const worldX = (mx - cam.x) / cam.zoom;
      const worldY = (my - cam.y) / cam.zoom;
      const factor = ev.deltaY < 0 ? 1.12 : 0.89;
      cam.zoom = Math.max(getMinZoom(), Math.min(getMaxZoom(), cam.zoom * factor));
      cam.x = mx - worldX * cam.zoom;
      cam.y = my - worldY * cam.zoom;
      applyCameraTransform();
    }, { passive: false });

    window.addEventListener('resize', applyCameraTransform);
  }

  function show() {
    const home = $('world-home');
    if (home) home.hidden = false;
    document.body.classList.add('in-atlas');
    dockOpen = true;
    renderAll();
    startLivingFx();
    requestAnimationFrame(() => applyCameraTransform());
  }

  function hide() {
    const home = $('world-home');
    if (home) home.hidden = true;
    document.body.classList.remove('in-atlas');
    stopLivingFx();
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
      showToast(`🎉 日本已通关！解锁 👑 困难全流程 与前往「华夏」的新航线！`);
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
      const target = getFrontierPlace();
      selectedPlaceId = target.id;
      dockOpen = true;
      renderAll();
      focusPlace(target, Math.max(getMinZoom() * 1.55, 0.92), true);
    });

    $('btn-atlas-mute')?.addEventListener('click', () => {
      if (callbacks.onToggleMute) callbacks.onToggleMute();
    });

    $('btn-dock-attack')?.addEventListener('click', () => {
      const place = findPlace(selectedPlaceId);
      const stage = ensureValidStageSelection(place);
      if (stage && isStageUnlocked(stage) && callbacks.onLaunch) {
        callbacks.onLaunch({ place, stage });
      }
    });

    const params = new URLSearchParams(window.location.search);
    const viewParam = params.get('view');
    if (params.get('dock') === '0') dockOpen = false;

    ensureValidStageSelection(findPlace(selectedPlaceId), true);
    renderAll();

    requestAnimationFrame(() => {
      if (viewParam === 'world') {
        cam.zoom = getMinZoom();
        cam.x = 0;
        cam.y = 0;
        applyCameraTransform();
      } else {
        focusPlace(getFrontierPlace(), Math.max(getMinZoom() * 1.55, 0.92), false);
      }
    });
  }

  return {
    init,
    show,
    hide,
    recordVictory,
    syncMute,
    closeDrawer: () => {
      dockOpen = false;
      renderPlaces();
      renderBattleDock();
    },
  };
})();

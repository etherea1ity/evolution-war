// Clean Full-Screen Draggable & Zoomable Antique Parchment World Map (Battle Cats / Kingdom Rush feel)
window.EVO_WORLD_UI = (() => {
  'use strict';

  const WORLD = window.EVO_WORLD;
  const PROGRESS_KEY = 'evolution-war.world.japan.v2';

  let progress = {}; // { [stageId]: stars (1..3) }
  let openPlaceId = null;
  let callbacks = { onLaunch: null, onToggleMute: null };

  // Camera state (world coords: 2560 x 1440)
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
    target: null, // smooth focus animation { x, y, zoom }
  };

  let toastTimer = null;
  const $ = id => document.getElementById(id);

  function loadProgress() {
    try {
      const raw = JSON.parse(localStorage.getItem(PROGRESS_KEY));
      if (raw && typeof raw === 'object') progress = raw;
    } catch {
      progress = {};
    }
    // Optional URL preview helper (does NOT overwrite localStorage!)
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

  function isCleared(stageId) {
    return (Number(progress[stageId]) || 0) > 0;
  }

  function getPlaceStatus(place, index) {
    const prevPlace = index > 0 ? WORLD.PLACES[index - 1] : null;
    const prevCleared = !prevPlace || isPlaceCleared(prevPlace);

    if (!place.implemented) {
      return {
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
    const grandUnlocked = cleared;
    const grandCleared = place.grandStage ? isCleared(place.grandStage.id) : false;

    return {
      unlocked: prevCleared,
      comingSoon: false,
      clearedCount,
      totalStages,
      cleared,
      grandUnlocked,
      grandCleared,
    };
  }

  function isPlaceCleared(place) {
    if (!place.implemented || !place.stages) return false;
    return place.stages.every(s => isCleared(s.id));
  }

  function isStageUnlocked(stage) {
    if (!stage.requires || !stage.requires.length) return true;
    return stage.requires.every(id => isCleared(id));
  }

  function getFrontierPlace() {
    // Return the furthest unlocked implemented place (Japan right now!)
    for (let i = WORLD.PLACES.length - 1; i >= 0; i--) {
      const p = WORLD.PLACES[i];
      const st = getPlaceStatus(p, i);
      if (st.unlocked && !st.comingSoon) return p;
    }
    return WORLD.PLACES[0];
  }

  // ---- Camera Math & Smooth Drag/Zoom ----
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
    return Math.max(1.65, getMinZoom() * 2.5);
  }

  function clampCamera() {
    const { w, h } = getViewportSize();
    const minZ = getMinZoom();
    cam.zoom = Math.max(minZ, Math.min(getMaxZoom(), cam.zoom));
    const scaledW = WORLD.MAP_SIZE.width * cam.zoom;
    const scaledH = WORLD.MAP_SIZE.height * cam.zoom;
    const minX = Math.min(0, w - scaledW);
    const minY = Math.min(0, h - scaledH);
    cam.x = Math.max(minX, Math.min(0, cam.x));
    cam.y = Math.max(minY, Math.min(0, cam.y));
  }

  function applyCameraTransform() {
    const el = $('atlas-world');
    if (!el) return;
    clampCamera();
    el.style.transform = `translate3d(${cam.x.toFixed(1)}px, ${cam.y.toFixed(1)}px, 0) scale(${cam.zoom.toFixed(4)})`;
    // Keep pins & labels readable at any zoom level via counter-scale CSS variable!
    const pinScale = Math.max(0.76, Math.min(1.18, 1 / Math.pow(cam.zoom, 0.55)));
    el.style.setProperty('--pin-scale', pinScale.toFixed(3));
  }

  function focusPlace(place, desiredZoom = null, animate = true) {
    if (!place) return;
    const { w, h } = getViewportSize();
    const minZ = getMinZoom();
    const z = desiredZoom !== null
      ? Math.max(minZ, Math.min(getMaxZoom(), desiredZoom))
      : Math.max(minZ * 1.48, 0.88);
    const worldPxX = (place.x / 100) * WORLD.MAP_SIZE.width;
    const worldPxY = (place.y / 100) * WORLD.MAP_SIZE.height;
    // Slightly offset left when Japan is on the far-right so it feels naturally balanced on screen!
    const targetX = w * 0.52 - worldPxX * z;
    const targetY = h * 0.48 - worldPxY * z;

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
        cam.x += dx * 0.16;
        cam.y += dy * 0.16;
        cam.zoom += dz * 0.16;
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

  function showToast(msg) {
    const el = $('atlas-toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.remove('show');
      el.hidden = true;
    }, 1900);
  }

  // ---- Rendering Map Routes, Places & Clean Popover ----
  function renderRoutes() {
    const svg = $('atlas-routes-svg');
    if (!svg) return;
    const parts = [];
    for (let i = 0; i < WORLD.PLACES.length - 1; i++) {
      const a = WORLD.PLACES[i];
      const b = WORLD.PLACES[i + 1];
      const x1 = (a.x / 100) * WORLD.MAP_SIZE.width;
      const y1 = (a.y / 100) * WORLD.MAP_SIZE.height;
      const x2 = (b.x / 100) * WORLD.MAP_SIZE.width;
      const y2 = (b.y / 100) * WORLD.MAP_SIZE.height;
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2 - Math.min(72, Math.hypot(x2 - x1, y2 - y1) * 0.14);
      const lit = isPlaceCleared(a);
      parts.push(`<path class="world-route${lit ? ' lit' : ''}" d="M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" />`);
    }
    svg.innerHTML = parts.join('');
  }

  function renderPlaces() {
    const layer = $('atlas-pins-layer');
    if (!layer) return;
    layer.replaceChildren();

    WORLD.PLACES.forEach((place, idx) => {
      const st = getPlaceStatus(place, idx);
      const btn = document.createElement('button');
      btn.type = 'button';

      const classes = ['place-node'];
      if (!st.unlocked) classes.push('locked');
      else if (st.comingSoon) classes.push('reached-soon');
      else if (st.grandCleared) classes.push('grand-cleared');
      else if (st.cleared) classes.push('cleared');
      else classes.push('active-frontier');
      if (openPlaceId === place.id) classes.push('selected');

      btn.className = classes.join(' ');
      btn.style.left = `${place.x}%`;
      btn.style.top = `${place.y}%`;
      btn.dataset.place = place.id;

      // Clean Emblem SVG (Lock / Active Crest / Conquered Flag / Golden Crown)
      let emblemSvg = '';
      if (!st.unlocked) {
        emblemSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`;
      } else if (st.comingSoon) {
        emblemSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/></svg>`;
      } else if (st.grandCleared) {
        emblemSvg = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 18h18l-1.5-10-4.5 4-3-6-3 6-4.5-4L3 18zm1 2h16v2H4v-2z"/></svg>`;
      } else if (st.cleared) {
        emblemSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="6" y1="3" x2="6" y2="21"/><polygon points="6,4 20,7.5 6,13" fill="currentColor"/></svg>`;
      } else {
        emblemSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19L19 5M14 5h5v5M5 5l14 14M10 5H5v5"/></svg>`;
      }

      // Ultra-clean progress indicator under place name: ONLY dots or clear/crown tag!
      let statusHtml = '';
      if (!st.unlocked) {
        statusHtml = '';
      } else if (st.comingSoon) {
        statusHtml = `<span class="node-soon-tag">已解锁 · 筹备中</span>`;
      } else if (st.grandCleared) {
        statusHtml = `<span class="node-crown-tag">👑 全流程制霸</span>`;
      } else if (st.cleared) {
        statusHtml = `<span class="node-clear-tag">✓ 已通关 · 👑可挑战</span>`;
      } else {
        const dots = [];
        for (let i = 0; i < st.totalStages; i++) {
          dots.push(`<i class="prog-dot${i < st.clearedCount ? ' done' : ''}"></i>`);
        }
        statusHtml = `<span class="node-dots" aria-label="进度 ${st.clearedCount}/${st.totalStages}">${dots.join('')}<em>${st.clearedCount}/${st.totalStages}</em></span>`;
      }

      btn.innerHTML = `
        <span class="node-halo" aria-hidden="true"></span>
        <span class="node-seal">${emblemSvg}</span>
        <span class="node-label">
          <strong>${place.name}</strong>
          ${statusHtml}
        </span>
      `;

      btn.addEventListener('click', ev => {
        ev.stopPropagation();
        if (cam.wasDragging) return;
        if (!st.unlocked) {
          const prev = WORLD.PLACES[idx - 1];
          showToast(`通关「${prev ? prev.name : '前序地区'}」全部关卡后解锁 ${place.name}`);
          return;
        }
        if (st.comingSoon) {
          showToast(`已打通前往「${place.name}」的航线 · 后续版本开放`);
          return;
        }
        openPlaceCard(place.id);
      });

      layer.appendChild(btn);
    });
  }

  function openPlaceCard(placeId) {
    openPlaceId = placeId;
    renderPlaces();
    renderPlaceCard();
  }

  function closePlaceCard() {
    if (!openPlaceId) return;
    openPlaceId = null;
    renderPlaces();
    renderPlaceCard();
  }

  function renderPlaceCard() {
    const card = $('place-card');
    if (!card) return;
    if (!openPlaceId) {
      card.hidden = true;
      return;
    }

    const idx = WORLD.PLACES.findIndex(p => p.id === openPlaceId);
    const place = WORLD.PLACES[idx];
    if (!place || !place.implemented) {
      card.hidden = true;
      return;
    }

    const st = getPlaceStatus(place, idx);
    card.hidden = false;

    $('card-place-name').textContent = place.name;
    $('card-place-en').textContent = place.en;

    const pill = $('card-status-pill');
    if (st.grandCleared) {
      pill.textContent = '👑 困难全流程制霸';
      pill.className = 'card-status-pill crown';
    } else if (st.cleared) {
      pill.textContent = '✓ 已通关 · 解锁总关卡';
      pill.className = 'card-status-pill cleared';
    } else {
      pill.textContent = `进度 ${st.clearedCount} / ${st.totalStages}`;
      pill.className = 'card-status-pill';
    }

    const list = $('card-stage-list');
    list.replaceChildren();

    // 1. Two main stages (First Half -> Second Half)
    place.stages.forEach(stage => {
      const unlocked = isStageUnlocked(stage);
      const done = isCleared(stage.id);
      const row = document.createElement('div');
      row.className = `stage-row${!unlocked ? ' locked' : ''}${done ? ' done' : ''}`;
      row.innerHTML = `
        <div class="stage-info">
          <div class="stage-top">
            <strong>${stage.label} · ${stage.subtitle}</strong>
            <span class="stage-era-pill">${stage.eraTag}</span>
          </div>
          <div class="stage-meta">${stage.date}</div>
          <p class="stage-desc">${stage.desc}</p>
        </div>
        <button class="stage-go-btn${done ? ' replay' : ''}" type="button" ${!unlocked ? 'disabled' : ''}>
          ${!unlocked ? '🔒 未解锁' : done ? '✓ 重玩' : '出征'}
        </button>
      `;
      const goBtn = row.querySelector('.stage-go-btn');
      if (unlocked && goBtn) {
        goBtn.addEventListener('click', () => {
          if (callbacks.onLaunch) callbacks.onLaunch({ place, stage });
        });
      }
      list.appendChild(row);
    });

    // 2. Hard Full-Run Grand Stage (unlocks after clearing both Stage 1 & Stage 2!)
    if (place.grandStage) {
      const g = place.grandStage;
      const unlocked = isStageUnlocked(g);
      const done = isCleared(g.id);
      const row = document.createElement('div');
      row.className = `stage-row grand-row${!unlocked ? ' locked' : ''}${done ? ' done' : ''}`;
      row.innerHTML = `
        <div class="stage-info">
          <div class="stage-top">
            <strong>👑 ${g.label}</strong>
            <span class="stage-era-pill grand-pill">${g.eraTag}</span>
          </div>
          <div class="stage-meta">${g.date} · 困难模式</div>
          <p class="stage-desc">${unlocked ? g.desc : '通关第一关与第二关后自动解锁！'}</p>
        </div>
        <button class="stage-go-btn grand-go${done ? ' replay' : ''}" type="button" ${!unlocked ? 'disabled' : ''}>
          ${!unlocked ? '🔒 待解锁' : done ? '👑 重玩' : '挑战'}
        </button>
      `;
      const goBtn = row.querySelector('.stage-go-btn');
      if (unlocked && goBtn) {
        goBtn.addEventListener('click', () => {
          if (callbacks.onLaunch) callbacks.onLaunch({ place, stage: g });
        });
      }
      list.appendChild(row);
    }
  }

  function renderCornerHud() {
    const clearedCountries = WORLD.PLACES.filter(p => isPlaceCleared(p)).length;
    const badge = $('atlas-progress-text');
    if (badge) {
      const jp = WORLD.PLACES[0];
      const st = getPlaceStatus(jp, 0);
      if (st.grandCleared) badge.textContent = `已通关 ${clearedCountries} / ${WORLD.PLACES.length} · 👑 日本制霸`;
      else if (st.cleared) badge.textContent = `已通关 ${clearedCountries} / ${WORLD.PLACES.length} · 👑 总关卡已开`;
      else badge.textContent = `日本进度 ${st.clearedCount} / ${st.totalStages}`;
    }
  }

  function renderAll() {
    renderCornerHud();
    renderRoutes();
    renderPlaces();
    renderPlaceCard();
  }

  function bindPanAndZoom() {
    const vp = $('atlas-viewport');
    if (!vp) return;

    vp.addEventListener('pointerdown', ev => {
      if (ev.button !== 0 && ev.pointerType === 'mouse') return;
      if (ev.target.closest('#place-card, .atlas-corner-tl, .atlas-corner-br')) return;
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
      cam.vx = dx * 0.85;
      cam.vy = dy * 0.85;
      applyCameraTransform();
    });

    const endDrag = ev => {
      if (!cam.dragging || ev.pointerId !== cam.pointerId) return;
      cam.dragging = false;
      vp.classList.remove('grabbing');
      try { vp.releasePointerCapture(ev.pointerId); } catch {}
      if (cam.wasDragging) {
        startCamLoop();
        // Keep wasDragging true for the click microtask so pin click doesn't misfire!
        setTimeout(() => { cam.wasDragging = false; }, 30);
      } else if (!ev.target.closest('.place-node')) {
        closePlaceCard();
      }
    };
    vp.addEventListener('pointerup', endDrag);
    vp.addEventListener('pointercancel', endDrag);

    // Smooth cursor-anchored mouse wheel zoom!
    vp.addEventListener('wheel', ev => {
      if (ev.target.closest('#place-card')) return;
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
    renderAll();
    requestAnimationFrame(() => applyCameraTransform());
  }

  function hide() {
    const home = $('world-home');
    if (home) home.hidden = true;
    document.body.classList.remove('in-atlas');
  }

  function recordVictory(mission, stars) {
    if (!mission || !mission.stage || !mission.stage.id) return;
    const id = mission.stage.id;
    const prevPlaceCleared = mission.place ? isPlaceCleared(mission.place) : false;
    const clamped = Math.max(1, Math.min(3, Number(stars) || 1));
    if (clamped > (Number(progress[id]) || 0)) {
      progress[id] = clamped;
      saveProgress();
    }
    const nowPlaceCleared = mission.place ? isPlaceCleared(mission.place) : false;
    renderAll();
    if (!prevPlaceCleared && nowPlaceCleared) {
      showToast(`🎉 ${mission.place.name}已通关！解锁👑困难全流程与下一站航线！`);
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

    $('card-close-btn')?.addEventListener('click', closePlaceCard);
    $('btn-atlas-locate')?.addEventListener('click', () => {
      focusPlace(getFrontierPlace(), Math.max(getMinZoom() * 1.48, 0.92), true);
    });
    $('btn-atlas-mute')?.addEventListener('click', () => {
      if (callbacks.onToggleMute) callbacks.onToggleMute();
    });

    const params = new URLSearchParams(window.location.search);
    const viewParam = params.get('view');
    const openParam = params.get('open');

    renderAll();

    // Position initial camera cleanly!
    requestAnimationFrame(() => {
      if (viewParam === 'world') {
        cam.zoom = getMinZoom();
        cam.x = 0;
        cam.y = 0;
        applyCameraTransform();
      } else {
        focusPlace(getFrontierPlace(), Math.max(getMinZoom() * 1.45, 0.90), false);
      }
      if (openParam === 'japan') {
        openPlaceCard('japan');
      }
    });
  }

  return {
    init,
    show,
    hide,
    recordVictory,
    syncMute,
    closeDrawer: closePlaceCard,
  };
})();

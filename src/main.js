// Main game loop, 2200px scrollable camera + minimap, 3-slot castle turret popover, 7-era HUD & Meta Specials
(() => {
  'use strict';

  const {
    FIELD,
    ERAS,
    INCOME_LEVELS,
    CHAPTERS,
    getTurretDef,
    getMetaSpecial,
  } = window.EVO_DATA;
  const ENGINE = window.EVO_ENGINE;
  const RENDER = window.EVO_RENDER;
  const AUDIO = window.EVO_AUDIO;
  const WORLD_UI = window.EVO_WORLD_UI;

  const STORAGE_KEY = 'evolution-war.storybook.stars.v2';
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const minimapCanvas = document.getElementById('minimap-canvas');
  const minimapCtx = minimapCanvas ? minimapCanvas.getContext('2d') : null;
  const $ = id => document.getElementById(id);

  const urlParams = new URLSearchParams(window.location.search);
  document.body.dataset.style = 'pen';
  let lastEraDrawn = -1;
  let lastSpecialIcon = null;
  let lastPopoverKey = '';

  let savedStars = [0, 0, 0];
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(raw) && raw.length === CHAPTERS.length) savedStars = raw.map(n => Number(n) || 0);
  } catch {}

  function persistStars() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(savedStars)); } catch {}
  }

  let selectedChapter = 0;
  let activeMission = null;
  let battleSpeed = 1;
  let state = ENGINE.createState(selectedChapter);
  let lastFrame = performance.now();

  const keysHeld = { left: false, right: false };
  const unitButtons = [...document.querySelectorAll('.unit-btn')];

  function syncSpeedBtn() {
    const btn = $('btn-speed');
    if (!btn) return;
    btn.textContent = `${battleSpeed}×`;
    btn.classList.toggle('fast', battleSpeed > 1);
  }
  function toggleBattleSpeed() {
    battleSpeed = battleSpeed === 1 ? 2 : 1;
    syncSpeedBtn();
    AUDIO.play('spawn');
  }

  function getViewportCropX() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return 0;
    const scale = Math.max(rect.width / FIELD.viewWidth, rect.height / FIELD.height);
    const visW = rect.width / scale;
    return Math.max(0, (FIELD.viewWidth - visW) * 0.5);
  }

  function minCamX() {
    return -getViewportCropX();
  }

  function maxCamX() {
    return Math.max(0, FIELD.width - FIELD.viewWidth) + getViewportCropX();
  }

  function setCamX(val) {
    state.camTargetX = null;
    state.camX = Math.max(minCamX(), Math.min(maxCamX(), val));
  }

  function openWorldAtlas() {
    AUDIO.stopBgm();
    closeTurretPopover();
    setupTitleShowcase();
    $('overlay').hidden = true;
    if (WORLD_UI) WORLD_UI.show();
  }

  function launchFromWorld(mission) {
    activeMission = mission || null;
    if (WORLD_UI) WORLD_UI.hide();
    const stage = mission && mission.stage ? mission.stage : null;
    const chIdx = stage && typeof stage.chapterIndex === 'number' ? stage.chapterIndex : 0;
    startNewBattle(chIdx, mission);
  }

  function renderChapterPicker() {
    const picker = $('chapter-picker');
    if (!picker) return;
    picker.replaceChildren();
    CHAPTERS.forEach((ch, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chapter-pill${idx === selectedChapter ? ' active' : ''}`;
      const s = savedStars[idx] || 0;
      const starStr = '★'.repeat(s) + '☆'.repeat(3 - s);
      btn.innerHTML = `<strong>Ch.${idx + 1} · ${ch.cnTitle}</strong><small>${ch.subtitle}</small><span class="stars">${starStr}</span>`;
      btn.addEventListener('click', () => {
        selectedChapter = idx;
        setupTitleShowcase();
      });
      picker.appendChild(btn);
    });
  }

  function setupTitleShowcase() {
    AUDIO.stopBgm();
    state = ENGINE.createState(selectedChapter);
    state.phase = 'title';
    state.camX = 0;
    ENGINE.spawnUnit(state, 'player', 'clubman');
    ENGINE.spawnUnit(state, 'player', 'slinger');
    ENGINE.spawnUnit(state, 'player', 'brute');
    ENGINE.spawnUnit(state, 'enemy', 'shieldman');
    ENGINE.spawnUnit(state, 'enemy', 'slinger');
    state.units[0].x = 460; state.units[0].y = 432; state.units[0].z = 0;
    state.units[1].x = 345; state.units[1].y = 462; state.units[1].z = 0;
    state.units[2].x = 560; state.units[2].y = 415; state.units[2].z = 0;
    state.units[3].x = 760; state.units[3].y = 436; state.units[3].z = 0;
    state.units[4].x = 875; state.units[4].y = 464; state.units[4].z = 0;
    lastEraDrawn = -1;
    renderChapterPicker();
    syncOverlay();
    updateHud();
  }

  function startNewBattle(chIdx = selectedChapter, mission = activeMission) {
    selectedChapter = chIdx;
    activeMission = mission || activeMission;
    AUDIO.unlock();
    if (WORLD_UI) WORLD_UI.hide();
    const stage = activeMission && activeMission.stage ? activeMission.stage : null;
    const opts = stage ? {
      startEra: stage.startEra,
      maxEra: stage.maxEra,
      hardMode: stage.hardMode,
      equippedSpecial: activeMission.equippedSpecial || null,
    } : null;
    state = ENGINE.createState(selectedChapter, opts);
    state.phase = 'playing';
    state.camX = minCamX();
    closeTurretPopover();
    lastEraDrawn = -1;
    lastSpecialIcon = null;
    syncOverlay();
    syncSpeedBtn();
    updateHud();
    AUDIO.play('spawn');
    AUDIO.startBgm(state.player.era);
  }

  function togglePause() {
    if (state.phase === 'playing') {
      state.phase = 'paused';
      closeTurretPopover();
      AUDIO.stopBgm();
      syncOverlay();
    } else if (state.phase === 'paused') {
      state.phase = 'playing';
      lastFrame = performance.now();
      AUDIO.startBgm(state.player.era);
      syncOverlay();
    }
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  function getNextMissionForCurrent() {
    if (!activeMission || !activeMission.place || !activeMission.stage) return null;
    const place = activeMission.place;
    const all = [...(place.stages || [])];
    if (place.grandStage) all.push(place.grandStage);
    const idx = all.findIndex(s => s.id === activeMission.stage.id);
    if (idx < 0 || idx + 1 >= all.length) return null;
    const nextStage = all[idx + 1];
    const unlockedSpec = (window.EVO_DATA.META_SPECIALS || []).find(sp => sp.unlockBy === activeMission.stage.id);
    return {
      place,
      stage: nextStage,
      equippedSpecial: activeMission.equippedSpecial || (unlockedSpec ? unlockedSpec.id : null),
    };
  }

  function syncOverlay() {
    const overlay = $('overlay');
    const tag = $('overlay-tag');
    const title = $('overlay-title');
    const subtitle = $('overlay-subtitle');
    const desc = $('overlay-desc');
    const unlockBox = $('overlay-unlock');
    const picker = $('chapter-picker');
    const starsBox = $('overlay-stars');
    const stats = $('overlay-stats');
    const startBtn = $('btn-start');
    const nextBtn = $('btn-next');
    const restartBtn = $('btn-restart');
    const ch = state.chapter;

    if (state.phase === 'playing') {
      overlay.hidden = true;
      return;
    }
    overlay.hidden = false;
    picker.hidden = true;
    starsBox.hidden = true;
    starsBox.innerHTML = '';
    stats.hidden = true;
    stats.innerHTML = '';
    nextBtn.hidden = true;
    restartBtn.hidden = true;
    if (unlockBox) { unlockBox.hidden = true; unlockBox.textContent = ''; }

    if (state.phase === 'title') {
      if (WORLD_UI && !$('world-home').hidden) {
        overlay.hidden = true;
        return;
      }
      picker.hidden = false;
      tag.textContent = ch.tag;
      title.textContent = ch.cnTitle;
      subtitle.textContent = ch.subtitle;
      desc.textContent = ch.cnDesc;
      startBtn.textContent = '开始战斗';
    } else if (state.phase === 'paused') {
      tag.textContent = '休战';
      title.textContent = '暂歇片刻';
      subtitle.textContent = `已战 ${formatTime(state.time)}`;
      desc.textContent = '整顿军备，待命再战。可拖拽战场或按 A / D 移动视野，按 F 切换倍速。';
      startBtn.textContent = '继续战斗';
      restartBtn.hidden = false;
    } else if (state.phase === 'victory') {
      closeTurretPopover();
      const stars = ENGINE.computeStars(state);
      if (stars > (savedStars[selectedChapter] || 0)) {
        savedStars[selectedChapter] = stars;
        persistStars();
      }
      if (WORLD_UI && activeMission) {
        WORLD_UI.recordVictory(activeMission, stars);
      }
      const era = ERAS[state.player.era];
      tag.textContent = '大捷';
      title.textContent = '攻破敌方要塞';
      subtitle.textContent = `通关时代 · ${era.cn}`;
      desc.textContent = '战绩已刻录在世界地图上，可直接征战下一关或返回地图整军。';

      // Celebrate newly unlocked Meta Special (e.g. 维新疾风 / 浮世大浪) cleanly in 1 compact line!
      const stageId = activeMission && activeMission.stage ? activeMission.stage.id : (selectedChapter === 0 ? 'jp_1' : selectedChapter === 1 ? 'jp_2' : null);
      const specUnlock = stageId && (window.EVO_DATA.META_SPECIALS || []).find(sp => sp.unlockBy === stageId);
      if (unlockBox && specUnlock) {
        unlockBox.hidden = false;
        unlockBox.textContent = `✦ 解锁新大招 · ${specUnlock.name}（已自动就绪）`;
      }

      starsBox.hidden = false;
      starsBox.innerHTML = [1, 2, 3].map(n =>
        `<img class="wax-star-img${n <= stars ? ' earned' : ''}" src="assets/styles/pen/ui_star_seal.png" alt="★">`
      ).join('');
      stats.hidden = false;
      stats.innerHTML = `
        <div class="stat-chip">用时 ${formatTime(state.time)}</div>
        <div class="stat-chip">击杀 ${state.stats.kills}</div>
        <div class="stat-chip">进化 ${state.stats.evolutions} 次</div>
      `;
      startBtn.textContent = '再来一局';
      if (getNextMissionForCurrent() || (!activeMission && selectedChapter + 1 < CHAPTERS.length)) {
        nextBtn.hidden = false;
      }
      renderChapterPicker();
    } else if (state.phase === 'defeat') {
      closeTurretPopover();
      tag.textContent = '败退';
      title.textContent = '城堡陷落';
      subtitle.textContent = '前期升产能、向上加盖炮台架，稳扎稳打再战！';
      desc.textContent = '合理搭配前排与破甲远程，攒足军费与经验果断进化。';
      stats.hidden = false;
      stats.innerHTML = `
        <div class="stat-chip">坚持 ${formatTime(state.time)}</div>
        <div class="stat-chip">击杀 ${state.stats.kills}</div>
      `;
      startBtn.textContent = '重新挑战';
      picker.hidden = Boolean(activeMission);
    }
  }

  const TURRET_SVGS = [
    `<svg viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><line x1="7" y1="33" x2="37" y2="33"/><path d="M13 33L22 17L30 33"/><line x1="22" y1="26" x2="36" y2="11"/><circle cx="37" cy="10" r="3.8" fill="currentColor" stroke="none"/><circle cx="13" cy="36" r="4" fill="none"/><circle cx="31" cy="36" r="4" fill="none"/></svg>`,
    `<svg viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M16 37L22 25L28 37M12 37h20"/><path d="M26 10Q36 22 26 32"/><line x1="8" y1="21" x2="38" y2="21"/><polygon points="39,21 32,17 32,25" fill="currentColor" stroke="none"/></svg>`,
    `<svg viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 25L34 15L37 22L13 31Z" fill="currentColor" opacity="0.22"/><path d="M10 25L34 15L37 22L13 31Z"/><circle cx="21" cy="33" r="6"/><circle cx="21" cy="33" r="1.8" fill="currentColor"/><path d="M8 23L5 19" stroke-width="2"/></svg>`,
  ];

  const META_SPECIAL_SVGS = {
    wind_rush: `<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M6 15h18a4 4 0 1 0-3-6.5"/><path d="M4 22h25a4.5 4.5 0 1 1-3.2 7.5"/><path d="M9 29h12"/></svg>`,
    ink_wave: `<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 29c6-2 9-12 15-16 6-4 13-1 13 4 0 4-4 5-6 3-2-2 1-5 3-4"/><path d="M5 33h30"/><path d="M10 29c3-5 7-9 11-10"/></svg>`,
  };

  function redrawUnitPortraits() {
    const era = ERAS[state.player.era];
    lastEraDrawn = state.player.era;
    unitButtons.forEach((btn, idx) => {
      const def = era.units[idx];
      btn.querySelector('.u-cn').textContent = def.cn;
      btn.querySelector('.u-cost').textContent = `${def.cost}`;
      RENDER.drawPortrait(btn.querySelector('canvas'), def.id, 'player');
    });
    const tIco = $('turret-ico');
    if (tIco) {
      const iconIdx = state.player.era <= 0 ? 0 : state.player.era <= 2 ? 1 : 2;
      tIco.innerHTML = TURRET_SVGS[iconIdx];
    }
  }

  // ---- 3-Slot Independent Castle Turret Popover ----
  function openTurretPopover(slotIdx = 0) {
    if (state.phase !== 'playing') return;
    state.selectedTurretSlot = Math.max(0, Math.min(2, slotIdx));
    if (state.camX > 180) state.camTargetX = 0; // Pan back smoothly to inspect castle & range arcs!
    lastPopoverKey = '';
    renderTurretPopover();
  }

  function closeTurretPopover() {
    state.selectedTurretSlot = -1;
    state.hoverTurretRange = false;
    lastPopoverKey = '';
    const pop = $('turret-popover');
    if (pop) pop.hidden = true;
  }

  function renderTurretPopover() {
    const pop = $('turret-popover');
    if (!pop) return;
    if (state.phase !== 'playing' || state.selectedTurretSlot < 0) {
      pop.hidden = true;
      return;
    }

    const p = state.player;
    const slot = state.selectedTurretSlot;
    const t = p.turrets[slot];
    const isUnlocked = slot < p.unlockedSlots;
    const exp = ENGINE.getNextRackExpansion(state);
    const lDef = getTurretDef(p.era, 'light');
    const hDef = getTurretDef(p.era, 'heavy');
    const upCost = t ? ENGINE.getTurretUpgradeCost(t) : null;

    // Build compact dirty-key so we only rebuild DOM when state/affordability changes!
    const key = [
      slot, p.era, p.unlockedSlots,
      t ? `${t.era}:${t.kind}:${t.level}` : 'empty',
      p.energy >= (lDef ? lDef.cost : 9999),
      p.energy >= (hDef ? hDef.cost : 9999),
      upCost !== null && p.energy >= upCost,
      exp ? p.energy >= exp.cost : false,
    ].join('|');

    if (key === lastPopoverKey && !pop.hidden) return;
    lastPopoverKey = key;
    pop.hidden = false;

    const slotNames = ['1层·底座', '2层·中塔', '3层·高塔'];
    const tabsHtml = slotNames.map((nm, i) => {
      const unlocked = i < p.unlockedSlots;
      const occupied = Boolean(p.turrets[i]);
      const cls = ['tp-tab', i === slot ? 'active' : '', !unlocked ? 'locked' : ''].filter(Boolean).join(' ');
      const mark = !unlocked ? '锁' : occupied ? `★${p.turrets[i].level}` : '空';
      return `<button type="button" class="${cls}" data-tp-slot="${i}">${nm} ${mark}</button>`;
    }).join('');

    let bodyHtml = '';
    if (!isUnlocked) {
      if (exp && exp.slot === slot) {
        const canAfford = p.energy >= exp.cost;
        bodyHtml = `
          <div class="tp-info"><span>向上扩建炮台架</span><span>永久增加 +${exp.hpBonus} 城防血量</span></div>
          <button type="button" class="tp-btn expand-opt" data-tp-action="expand" ${canAfford ? '' : 'disabled'}>
            <span class="tp-btn-main">
              <strong>扩建 ${exp.name}</strong>
              <small>在城堡上方加盖一层炮台架 · 独立开火</small>
            </span>
            <span class="tp-btn-cost">${exp.cost} 金</span>
          </button>
        `;
      } else {
        bodyHtml = `<div class="tp-info"><span>需先扩建 2层·中塔炮台架</span><span>当前 ${p.unlockedSlots}/3 层</span></div>`;
      }
    } else if (!t) {
      const lAff = p.energy >= lDef.cost;
      const hAff = p.energy >= hDef.cost;
      const hTag = hDef.splash ? '范围溅射' : hDef.pierce ? `贯穿×${hDef.pierce}` : '重击破甲';
      // Ensure Light vs Heavy always show distinct weapon sketches!
      const lImg = p.era <= 2 ? 'assets/styles/pen/turret_1.png' : 'assets/styles/pen/turret_2.png';
      const hImg = p.era <= 0 ? 'assets/styles/pen/turret_0.png' : p.era <= 2 ? 'assets/styles/pen/turret_0.png' : 'assets/styles/pen/turret_2.png';
      bodyHtml = `
        <div class="tp-info"><span>${ERAS[p.era].cn} · 空炮台位</span><span>场上虚线即真实射程</span></div>
        <button type="button" class="tp-btn light-opt" data-tp-action="build-light" ${lAff ? '' : 'disabled'}>
          <span class="tp-btn-left">
            <img class="tp-weapon-thumb" src="${lImg}" alt="">
            <span class="tp-btn-main">
              <strong>轻型 · ${lDef.cn}</strong>
              <small>射程 ${lDef.range} · 高频速射 · 伤害 ${lDef.dmg}</small>
            </span>
          </span>
          <span class="tp-btn-cost">${lDef.cost} 金</span>
        </button>
        <button type="button" class="tp-btn heavy-opt" data-tp-action="build-heavy" ${hAff ? '' : 'disabled'}>
          <span class="tp-btn-left">
            <img class="tp-weapon-thumb" src="${hImg}" alt="">
            <span class="tp-btn-main">
              <strong>重型 · ${hDef.cn}</strong>
              <small>射程 ${hDef.range} · ${hTag} · 伤害 ${hDef.dmg}</small>
            </span>
          </span>
          <span class="tp-btn-cost">${hDef.cost} 金</span>
        </button>
      `;
    } else {
      const stats = ENGINE.getTurretStats(t);
      const refund = ENGINE.getTurretSellRefund(t);
      const upAff = upCost !== null && p.energy >= upCost;
      const upTxt = upCost === null
        ? '已满级 Lv.3'
        : t.level === 2
          ? `升级 Lv.3 (双发连射)`
          : `升级 Lv.2 (+38%伤)`;
      bodyHtml = `
        <div class="tp-info">
          <span>${stats.def.cn} · Lv.${t.level}</span>
          <span>射程 ${stats.range} · 伤害 ${stats.dmg}${stats.shots > 1 ? '×2' : ''}</span>
        </div>
        <div class="tp-row-2">
          <button type="button" class="tp-btn light-opt" data-tp-action="upgrade" ${upAff ? '' : 'disabled'}>
            <span class="tp-btn-main">
              <strong>${upTxt}</strong>
              <small>${upCost === null ? '顶级火力' : `射程 +35`}</small>
            </span>
            <span class="tp-btn-cost">${upCost === null ? 'MAX' : `${upCost}金`}</span>
          </button>
          <button type="button" class="tp-btn sell-opt" data-tp-action="sell">
            <span class="tp-btn-main">
              <strong>拆除换代</strong>
              <small>返还 65%</small>
            </span>
            <span class="tp-btn-cost">+${refund}</span>
          </button>
        </div>
      `;
    }

    pop.innerHTML = `
      <div class="tp-head">
        <div class="tp-tabs">${tabsHtml}</div>
        <button type="button" class="tp-close" data-tp-action="close" aria-label="关闭">×</button>
      </div>
      <div class="tp-body">${bodyHtml}</div>
    `;
  }

  // Event delegation on #turret-popover
  $('turret-popover')?.addEventListener('click', ev => {
    ev.stopPropagation();
    const tab = ev.target.closest('[data-tp-slot]');
    if (tab) {
      openTurretPopover(Number(tab.dataset.tpSlot));
      return;
    }
    const actBtn = ev.target.closest('[data-tp-action]');
    if (!actBtn) return;
    const action = actBtn.dataset.tpAction;
    const slot = state.selectedTurretSlot;
    AUDIO.unlock();
    if (action === 'close') {
      closeTurretPopover();
    } else if (action === 'expand') {
      if (ENGINE.expandTurretRack(state)) { lastPopoverKey = ''; updateHud(); }
    } else if (action === 'build-light') {
      if (ENGINE.buildTurret(state, slot, 'light')) { lastPopoverKey = ''; updateHud(); }
    } else if (action === 'build-heavy') {
      if (ENGINE.buildTurret(state, slot, 'heavy')) { lastPopoverKey = ''; updateHud(); }
    } else if (action === 'upgrade') {
      if (ENGINE.upgradeTurret(state, slot)) { lastPopoverKey = ''; updateHud(); }
    } else if (action === 'sell') {
      if (ENGINE.sellTurret(state, slot)) { lastPopoverKey = ''; updateHud(); }
    }
  });

  // ---- Slim Frameless Battlefield Minimap Rendering ----
  function renderMinimap() {
    if (!minimapCtx) return;
    const w = minimapCanvas.width;
    const h = minimapCanvas.height;
    minimapCtx.clearRect(0, 0, w, h);

    // Subtle sepia road baseline
    minimapCtx.fillStyle = 'rgba(214, 192, 152, 0.45)';
    minimapCtx.fillRect(0, 0, w, h);
    minimapCtx.strokeStyle = 'rgba(64, 46, 30, 0.35)';
    minimapCtx.lineWidth = 1;
    minimapCtx.beginPath();
    minimapCtx.moveTo(4, h * 0.5);
    minimapCtx.lineTo(w - 4, h * 0.5);
    minimapCtx.stroke();

    // Left & Right Castle ticks
    const lx = (FIELD.leftCastleX / FIELD.width) * w;
    const rx = (FIELD.rightCastleX / FIELD.width) * w;
    minimapCtx.fillStyle = '#247c73';
    minimapCtx.fillRect(lx - 3, 2, 6, h - 4);
    minimapCtx.fillStyle = '#a8332c';
    minimapCtx.fillRect(rx - 3, 2, 6, h - 4);

    // Live Unit Dots
    for (const u of state.units) {
      if (u.dead) continue;
      const ux = (u.x / FIELD.width) * w;
      const uy = 3 + ((u.y - FIELD.roadTop) / (FIELD.roadBottom - FIELD.roadTop)) * (h - 6);
      minimapCtx.fillStyle = u.isBoss ? '#d98a12' : u.side === 'player' ? '#1f9488' : '#c93a3a';
      const sz = u.isBoss ? 4.5 : 2.6;
      minimapCtx.fillRect(ux - sz * 0.5, uy - sz * 0.5, sz, sz);
    }

    // Current Camera Viewport Frame (clamped cleanly inside minimap bounds!)
    const vw = Math.min(w, (FIELD.viewWidth / FIELD.width) * w);
    const vx = Math.max(0, Math.min(w - vw, (state.camX / FIELD.width) * w));
    minimapCtx.strokeStyle = '#24170f';
    minimapCtx.lineWidth = 1.8;
    minimapCtx.strokeRect(vx + 0.5, 0.5, vw - 1, h - 1);
  }

  function updateHud() {
    const p = state.player;
    const e = state.enemy;
    const pEra = ERAS[p.era];
    const eEra = ERAS[e.era];
    const playing = state.phase === 'playing';

    if (lastEraDrawn !== p.era) redrawUnitPortraits();

    $('player-era-label').textContent = pEra.cn;
    $('enemy-era-label').textContent = eEra.cn;
    $('battle-timer').textContent = formatTime(state.time);

    // Castle HP Bars
    $('player-hp-text').textContent = `${Math.ceil(Math.max(0, p.hp))}/${p.maxHp}`;
    $('player-hp-fill').style.width = `${Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100))}%`;
    $('enemy-hp-text').textContent = `${Math.ceil(Math.max(0, e.hp))}/${e.maxHp}`;
    $('enemy-hp-fill').style.width = `${Math.max(0, Math.min(100, (e.hp / e.maxHp) * 100))}%`;

    // Energy & Slow-Start 8-Level Circular Income Medallion
    $('energy-val').textContent = Math.floor(p.energy);
    const inc = INCOME_LEVELS[p.incomeLevel];
    const nextInc = INCOME_LEVELS[p.incomeLevel + 1] || null;
    const effectiveRate = (inc.rate * state.chapter.incomeMult).toFixed(1);
    $('income-rate').textContent = `+${effectiveRate}/s`;
    $('income-lv').textContent = `Lv.${p.incomeLevel + 1}`;
    const incBtn = $('btn-income');
    const incCharge = $('income-charge-fill');
    if (inc.upgradeCost === null || !nextInc) {
      $('income-cost').textContent = '已满';
      incBtn.title = '产能已满级 (I)';
      if (incCharge) incCharge.style.width = '100%';
      incBtn.disabled = true;
      incBtn.classList.remove('ready');
    } else {
      const nextRate = (nextInc.rate * state.chapter.incomeMult).toFixed(1);
      const pct = Math.min(100, Math.round((p.energy / inc.upgradeCost) * 100));
      const ready = playing && p.energy >= inc.upgradeCost;
      $('income-cost').textContent = `${inc.upgradeCost}`;
      incBtn.title = `升级产能 Lv.${p.incomeLevel + 2} (+${nextRate}/s) · 快捷键 I`;
      if (incCharge) incCharge.style.width = `${pct}%`;
      incBtn.disabled = !ready;
      incBtn.classList.toggle('ready', ready);
    }

    // 3 Frameless Unit Buttons (Pure Gold-Gated, ZERO Cooldown!)
    unitButtons.forEach((btn, idx) => {
      const def = pEra.units[idx];
      const canBuy = playing && p.energy >= def.cost;
      btn.disabled = !canBuy;
      const pct = Math.min(100, Math.round((p.energy / def.cost) * 100));
      const fillEl = btn.querySelector('.ribbon-fill');
      if (fillEl) fillEl.style.setProperty('--fill', `${pct}%`);
      const cdEl = btn.querySelector('.cd-overlay');
      if (cdEl) cdEl.hidden = true;
    });

    // Bottom-Right Castle Fortification Seal + 3 Live Slot Pips!
    const turretBtn = $('btn-turret');
    const builtCount = p.turrets.filter(Boolean).length;
    $('turret-name').textContent = '城防架';
    $('turret-cost').textContent = `${builtCount}/${p.unlockedSlots}`;
    turretBtn.disabled = !playing;
    turretBtn.classList.toggle('active-open', state.selectedTurretSlot >= 0);
    const pipsEl = $('turret-pips');
    if (pipsEl) {
      const pips = pipsEl.querySelectorAll('.slot-pip');
      pips.forEach((pip, i) => {
        pip.className = 'slot-pip' + (p.turrets[i] ? ' armed' : i < p.unlockedSlots ? ' open' : ' locked');
      });
    }

    // Bottom-Left Evolution Medallion right beside Income (XP + Gold!)
    const evoBtn = $('btn-evolve');
    const evoFill = $('evolve-fill');
    const evoLabel = $('evolve-label');
    const evoXp = $('evolve-xp');
    const evoBadge = $('evolve-badge');
    const nextEra = (p.era < state.maxEra) ? ERAS[p.era + 1] : null;
    if (!nextEra) {
      if (evoLabel) evoLabel.textContent = '进化';
      evoXp.textContent = '上限';
      if (evoBadge) evoBadge.textContent = p.era < ERAS.length - 1 ? '满代' : '终极';
      evoFill.style.width = '100%';
      evoBtn.title = p.era < ERAS.length - 1 ? '已达本关最高时代' : '已达终极时代';
      evoBtn.disabled = true;
      evoBtn.classList.remove('ready', 'need-gold');
    } else {
      const needed = pEra.evoXpNeeded;
      const gCost = pEra.evoGoldCost || 0;
      const pct = Math.min(100, (p.xp / needed) * 100);
      const xpFull = p.xp >= needed;
      const ready = ENGINE.canEvolve(state);
      const shortEra = nextEra.cn.split('·').pop();
      evoFill.style.width = `${pct}%`;
      if (ready && playing) {
        if (evoLabel) evoLabel.textContent = `升${shortEra}`;
        evoXp.textContent = `${gCost}金`;
        if (evoBadge) evoBadge.textContent = '可进化';
      } else if (xpFull) {
        if (evoLabel) evoLabel.textContent = `升${shortEra}`;
        evoXp.textContent = `${gCost}金`;
        if (evoBadge) evoBadge.textContent = '经验满';
      } else {
        if (evoLabel) evoLabel.textContent = '进化';
        evoXp.textContent = `${Math.floor(p.xp)}/${needed}`;
        if (evoBadge) evoBadge.textContent = `升${shortEra}`;
      }
      evoBtn.title = `进化至 ${nextEra.cn}（经验 ${Math.floor(p.xp)}/${needed} · 需 ${gCost} 金） · 快捷键 E`;
      evoBtn.disabled = !(playing && ready);
      evoBtn.classList.toggle('ready', playing && ready);
      evoBtn.classList.toggle('need-gold', xpFull && !ready);
    }

    // Meta Special Button — 100% HIDDEN when state.equippedSpecial is null!
    // Built-In 7-Era Gold-Funded Tactical Volley (Always available from Stage 1!)
    const volleyBtn = $('btn-volley');
    if (volleyBtn && window.EVO_DATA.getEraVolley) {
      const vDef = window.EVO_DATA.getEraVolley(p.era);
      const vCd = p.volleyCooldown || 0;
      const vReady = vCd <= 0 && p.energy >= vDef.cost;
      const vPct = vCd > 0 ? Math.round((1 - Math.min(1, vCd / vDef.cd)) * 100) : Math.min(100, Math.round((p.energy / vDef.cost) * 100));
      $('volley-name').textContent = vDef.cn;
      $('volley-cost').textContent = vCd > 0 ? `${Math.ceil(vCd)}s` : `${vDef.cost}`;
      $('volley-ring')?.style.setProperty('--pct', String(vPct));
      volleyBtn.disabled = !playing || !vReady;
      volleyBtn.classList.toggle('ready', playing && vReady);
      volleyBtn.classList.toggle('cooling', vCd > 0);
    }

    const specBtn = $('btn-special');
    const specDef = state.equippedSpecial ? getMetaSpecial(state.equippedSpecial) : null;
    if (!specDef) {
      specBtn.hidden = true;
    } else {
      specBtn.hidden = false;
      if (lastSpecialIcon !== specDef.id) {
        lastSpecialIcon = specDef.id;
        $('special-ico').innerHTML = META_SPECIAL_SVGS[specDef.id] || META_SPECIAL_SVGS.wind_rush;
      }
      const specRing = $('special-ring');
      const readyPct = Math.round((1 - Math.min(1, p.specialCooldown / specDef.cooldown)) * 100);
      const specReady = p.specialCooldown <= 0;
      $('special-name').textContent = specDef.shortName;
      $('special-status').textContent = specReady ? '就绪' : `${Math.ceil(p.specialCooldown)}s`;
      specRing.style.setProperty('--pct', String(readyPct));
      specBtn.disabled = !playing || !specReady;
      specBtn.classList.toggle('ready', playing && specReady);
    }

    renderTurretPopover();
  }

  // ---- Screen-to-World Coordinate Conversion (handles object-fit: cover + camX!) ----
  function eventToWorld(ev) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.max(rect.width / FIELD.viewWidth, rect.height / FIELD.height);
    const offsetX = (rect.width - FIELD.viewWidth * scale) / 2;
    const offsetY = (rect.height - FIELD.height * scale) / 2;
    const vx = (ev.clientX - rect.left - offsetX) / scale;
    const vy = (ev.clientY - rect.top - offsetY) / scale;
    return { wx: vx + state.camX, wy: vy, vx, vy, scale };
  }

  function hitTestPlayerTurretSlot(wx, wy) {
    for (let slot = 0; slot < 3; slot++) {
      if (slot > state.player.unlockedSlots) continue; // Can click unlocked slots + next expandable slot!
      const pos = RENDER.getTurretSlotPos('player', slot);
      if (Math.hypot(wx - pos.x, wy - (pos.y - 10)) <= 34) return slot;
    }
    return -1;
  }

  // ---- Hand-Inked Tactical Unit Hover Tooltip ----
  function showUnitTooltip(slotIdx, btnEl) {
    const tip = $('unit-tooltip');
    if (!tip || state.phase !== 'playing') return;
    const era = ERAS[state.player.era];
    const def = era && era.units[slotIdx];
    if (!def) { tip.hidden = true; return; }
    const roleMap = {
      melee:  { label: '先锋·克远程', cls: 'role-melee' },
      ranged: { label: '远程·克重甲', cls: 'role-ranged' },
      heavy:  { label: '重装·高血溅射', cls: 'role-heavy' },
    };
    const r = roleMap[def.role] || roleMap.melee;
    const traits = [];
    if (def.armor > 0) traits.push(`护甲 ${Math.round(def.armor * 100)}%`);
    if (def.shield > 0) traits.push(`护盾 ${def.shield}`);
    if (def.armorPierce) traits.push('无视护甲');
    if (def.splash > 0) traits.push(`范围溅射`);
    if (def.pierce > 0) traits.push(`穿透 ${def.pierce + 1} 目标`);
    if (def.knockback >= 65) traits.push('强力击退');
    if (!traits.length) traits.push(def.role === 'ranged' ? '中远距离压制火力' : '低费高性价比前线兵');
    const rangeTxt = def.range >= 140 ? `射程 ${def.range}` : '近战';

    tip.innerHTML = `
      <div class="ut-head">
        <span class="ut-name">${def.cn}</span>
        <span class="ut-cost">${def.cost}金</span>
        <span class="ut-role ${r.cls}">${r.label}</span>
      </div>
      <div class="ut-stats">
        <span>生命 <b>${def.hp}</b></span>
        <span>攻击 <b>${def.dmg}</b></span>
        <span>${rangeTxt}</span>
      </div>
      <div class="ut-trait">${traits.join(' · ')}</div>
    `;
    const rect = btnEl.getBoundingClientRect();
    const shell = document.querySelector('.stage-shell').getBoundingClientRect();
    const cx = Math.max(134, Math.min(shell.width - 134, rect.left + rect.width * 0.5 - shell.left));
    tip.style.left = `${cx}px`;
    tip.hidden = false;
  }

  function hideUnitTooltip() {
    const tip = $('unit-tooltip');
    if (tip) tip.hidden = true;
  }

  // ---- Canvas Horizontal Camera Drag + Inertia + Direct Castle Turret Slot Click ----
  const camDrag = { active: false, moved: false, startX: 0, startCamX: 0, lastX: 0, vx: 0, pointerId: null };

  canvas.addEventListener('pointerdown', ev => {
    if (state.phase !== 'playing') return;
    if (ev.button !== 0 && ev.pointerType === 'mouse') return;
    camDrag.active = true;
    camDrag.moved = false;
    camDrag.startX = ev.clientX;
    camDrag.lastX = ev.clientX;
    camDrag.startCamX = state.camX;
    camDrag.vx = 0;
    camDrag.pointerId = ev.pointerId;
    try { canvas.setPointerCapture(ev.pointerId); } catch {}
  });

  canvas.addEventListener('pointermove', ev => {
    if (state.phase !== 'playing') return;
    const pt = eventToWorld(ev);
    if (camDrag.active && ev.pointerId === camDrag.pointerId) {
      const dx = ev.clientX - camDrag.startX;
      if (!camDrag.moved && Math.abs(dx) > 7) {
        camDrag.moved = true;
        canvas.style.cursor = 'grabbing';
      }
      if (camDrag.moved) {
        const stepDx = ev.clientX - camDrag.lastX;
        camDrag.vx = -stepDx / pt.scale * 22;
        camDrag.lastX = ev.clientX;
        setCamX(camDrag.startCamX - dx / pt.scale);
      }
      return;
    }
    state.hoverTurretSlot = hitTestPlayerTurretSlot(pt.wx, pt.wy);
    canvas.style.cursor = state.hoverTurretSlot >= 0 ? 'pointer' : 'grab';
  });

  function endCanvasDrag(ev) {
    if (!camDrag.active || ev.pointerId !== camDrag.pointerId) return;
    const wasMoved = camDrag.moved;
    camDrag.active = false;
    canvas.style.cursor = 'grab';
    try { canvas.releasePointerCapture(ev.pointerId); } catch {}

    if (!wasMoved && state.phase === 'playing') {
      camDrag.vx = 0;
      const pt = eventToWorld(ev);
      const slot = hitTestPlayerTurretSlot(pt.wx, pt.wy);
      if (slot >= 0) {
        AUDIO.unlock();
        if (state.selectedTurretSlot === slot) closeTurretPopover();
        else openTurretPopover(slot);
      } else if (pt.wx > 20 && pt.wx < 230 && pt.wy > 210 && pt.wy < 500) {
        AUDIO.unlock();
        openTurretPopover(0);
      } else if (state.selectedTurretSlot >= 0) {
        closeTurretPopover();
      }
    }
  }
  canvas.addEventListener('pointerup', endCanvasDrag);
  canvas.addEventListener('pointercancel', endCanvasDrag);

  canvas.addEventListener('wheel', ev => {
    if (state.phase !== 'playing') return;
    ev.preventDefault();
    camDrag.vx = 0;
    const delta = Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY;
    setCamX(state.camX + delta * 0.9);
  }, { passive: false });

  // Edge Pan Buttons (Click to glide smoothly toward own castle or enemy frontline!)
  $('cam-hint-left')?.addEventListener('click', () => {
    camDrag.vx = 0;
    state.camTargetX = Math.max(minCamX(), state.camX - 360);
  });
  $('cam-hint-right')?.addEventListener('click', () => {
    camDrag.vx = 0;
    state.camTargetX = Math.min(maxCamX(), state.camX + 360);
  });

  // ---- Minimap Click / Drag to Pan Camera ----
  let minimapDragging = false;
  function panFromMinimap(ev) {
    if (!minimapCanvas) return;
    const rect = minimapCanvas.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
    setCamX(ratio * FIELD.width - FIELD.viewWidth * 0.5);
  }
  minimapCanvas?.addEventListener('pointerdown', ev => {
    if (state.phase !== 'playing') return;
    minimapDragging = true;
    panFromMinimap(ev);
    try { minimapCanvas.setPointerCapture(ev.pointerId); } catch {}
  });
  minimapCanvas?.addEventListener('pointermove', ev => {
    if (minimapDragging) panFromMinimap(ev);
  });
  minimapCanvas?.addEventListener('pointerup', ev => {
    minimapDragging = false;
    try { minimapCanvas.releasePointerCapture(ev.pointerId); } catch {}
  });

  // ---- HUD Button Bindings ----
  $('btn-start').addEventListener('click', () => {
    if (state.phase === 'paused') togglePause();
    else startNewBattle(selectedChapter);
  });
  $('btn-next').addEventListener('click', () => {
    const nextMission = getNextMissionForCurrent();
    if (nextMission) {
      launchFromWorld(nextMission);
    } else {
      startNewBattle(Math.min(CHAPTERS.length - 1, selectedChapter + 1));
    }
  });
  $('btn-restart').addEventListener('click', () => startNewBattle(selectedChapter));
  $('btn-world-map')?.addEventListener('click', openWorldAtlas);
  $('btn-top-map')?.addEventListener('click', openWorldAtlas);
  $('btn-pause').addEventListener('click', togglePause);
  $('btn-speed')?.addEventListener('click', () => { AUDIO.unlock(); toggleBattleSpeed(); });

  const SVG_SOUND_ON = `<svg viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="4,8 8.5,8 13,4 13,18 8.5,14 4,14" fill="currentColor" stroke="none"/><path d="M16 7.5a5 5 0 0 1 0 7"/><path d="M18.6 5a8.5 8.5 0 0 1 0 12"/></svg>`;
  const SVG_SOUND_OFF = `<svg viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="4,8 8.5,8 13,4 13,18 8.5,14 4,14" fill="currentColor" stroke="none"/><line x1="16" y1="8" x2="21" y2="14"/><line x1="21" y1="8" x2="16" y2="14"/></svg>`;
  function handleToggleMute() {
    const muted = AUDIO.toggleMute();
    $('btn-mute').innerHTML = muted ? SVG_SOUND_OFF : SVG_SOUND_ON;
    if (WORLD_UI) WORLD_UI.syncMute(muted);
  }
  $('btn-mute').addEventListener('click', handleToggleMute);

  unitButtons.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      AUDIO.unlock();
      hideUnitTooltip();
      if (ENGINE.deployUnit(state, idx)) updateHud();
    });
    btn.addEventListener('mouseenter', () => showUnitTooltip(idx, btn));
    btn.addEventListener('mouseleave', hideUnitTooltip);
    btn.addEventListener('focus', () => showUnitTooltip(idx, btn));
    btn.addEventListener('blur', hideUnitTooltip);
  });

  $('btn-income').addEventListener('click', () => {
    AUDIO.unlock();
    if (ENGINE.upgradeIncome(state)) updateHud();
  });

  const turretBtnEl = $('btn-turret');
  turretBtnEl.addEventListener('click', () => {
    AUDIO.unlock();
    if (state.selectedTurretSlot >= 0) closeTurretPopover();
    else openTurretPopover(0);
  });
  turretBtnEl.addEventListener('mouseenter', () => { state.hoverTurretRange = true; });
  turretBtnEl.addEventListener('mouseleave', () => { state.hoverTurretRange = false; });

  $('btn-evolve').addEventListener('click', () => {
    AUDIO.unlock();
    closeTurretPopover();
    if (ENGINE.evolvePlayer(state)) { lastPopoverKey = ''; updateHud(); }
  });

  $('btn-volley')?.addEventListener('click', () => {
    AUDIO.unlock();
    closeTurretPopover();
    if (ENGINE.triggerEraVolley(state)) updateHud();
  });

  $('btn-special').addEventListener('click', () => {
    AUDIO.unlock();
    closeTurretPopover();
    if (ENGINE.triggerSpecial(state)) updateHud();
  });

  window.addEventListener('keydown', ev => {
    const k = ev.key.toLowerCase();
    if (k === 'a' || ev.key === 'ArrowLeft') keysHeld.left = true;
    if (k === 'd' || ev.key === 'ArrowRight') keysHeld.right = true;
    if (ev.repeat) return;

    if (document.body.classList.contains('in-atlas')) {
      if (ev.key === 'Escape' && WORLD_UI) WORLD_UI.closeDrawer();
      return;
    }
    if (ev.key === 'Escape') {
      closeTurretPopover();
      return;
    }
    if (k === ' ') {
      ev.preventDefault();
      if (state.phase === 'title') startNewBattle(selectedChapter);
      else togglePause();
      return;
    }
    if (state.phase !== 'playing') return;
    if (k === '1') ENGINE.deployUnit(state, 0);
    else if (k === '2') ENGINE.deployUnit(state, 1);
    else if (k === '3') ENGINE.deployUnit(state, 2);
    else if (k === 'i') ENGINE.upgradeIncome(state);
    else if (k === 'b') {
      if (state.selectedTurretSlot >= 0) closeTurretPopover();
      else openTurretPopover(0);
    }
    else if (k === 'e') { closeTurretPopover(); ENGINE.evolvePlayer(state); }
    else if (k === 'v') { closeTurretPopover(); ENGINE.triggerEraVolley(state); }
    else if (k === 'q') { closeTurretPopover(); ENGINE.triggerSpecial(state); }
    else if (k === 'f') toggleBattleSpeed();
    updateHud();
  });

  window.addEventListener('keyup', ev => {
    const k = ev.key.toLowerCase();
    if (k === 'a' || ev.key === 'ArrowLeft') keysHeld.left = false;
    if (k === 'd' || ev.key === 'ArrowRight') keysHeld.right = false;
  });

  let hudAccum = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;

    if (state.phase === 'playing') {
      if (keysHeld.left) { camDrag.vx = 0; setCamX(state.camX - 720 * dt); }
      if (keysHeld.right) { camDrag.vx = 0; setCamX(state.camX + 720 * dt); }
      if (!camDrag.active && Math.abs(camDrag.vx) > 6) {
        setCamX(state.camX + camDrag.vx * dt);
        camDrag.vx *= Math.pow(0.025, dt);
        if (Math.abs(camDrag.vx) <= 6) camDrag.vx = 0;
      }
      // Show subtle left/right edge scroll arrows ONLY when battlefield extends offscreen!
      const minC = minCamX();
      const maxC = maxCamX();
      const leftHint = $('cam-hint-left');
      const rightHint = $('cam-hint-right');
      if (leftHint) leftHint.hidden = state.camX <= minC + 16;
      if (rightHint) rightHint.hidden = state.camX >= maxC - 16;
    } else {
      const leftHint = $('cam-hint-left');
      const rightHint = $('cam-hint-right');
      if (leftHint) leftHint.hidden = true;
      if (rightHint) rightHint.hidden = true;
      hideUnitTooltip();
      if (state.phase === 'title') {
        state.time += dt;
        for (const u of state.units) {
          u.idlePhase += dt * 3.2;
          u.isMoving = false;
        }
      }
    }

    const prevPhase = state.phase;
    const steps = state.phase === 'playing' && battleSpeed > 1 ? 2 : 1;
    for (let s = 0; s < steps; s++) {
      ENGINE.step(state, dt);
      if (state.phase !== prevPhase) break;
    }
    if (state.phase !== prevPhase) syncOverlay();

    RENDER.render(ctx, state);
    renderMinimap();

    hudAccum += dt;
    if (hudAccum >= 0.08) {
      hudAccum = 0;
      updateHud();
    }
    requestAnimationFrame(frame);
  }

  if (WORLD_UI) {
    WORLD_UI.init({
      onLaunch: launchFromWorld,
      onToggleMute: handleToggleMute,
    });
  }

  // ---- Automated Visual QA Demo Hooks ----
  const demo = urlParams.get('demo');
  if (demo) {
    const jp = window.EVO_WORLD ? window.EVO_WORLD.PLACES[0] : null;
    if (demo === 'jp1') {
      launchFromWorld({ place: jp, stage: jp.stages[0], equippedSpecial: null });
      state.player.energy = 190;
      ENGINE.deployUnit(state, 0);
      ENGINE.deployUnit(state, 1);
      ENGINE.deployUnit(state, 2);
      ENGINE.spawnUnit(state, 'enemy', 'clubman');
      ENGINE.spawnUnit(state, 'enemy', 'slinger');
      state.units[3].x = 840; state.units[4].x = 960;
      for (let i = 0; i < 65; i++) ENGINE.step(state, 0.05);
    } else if (demo === 'pause' || demo === 'victory') {
      launchFromWorld({ place: jp, stage: jp.stages[0], equippedSpecial: null });
      state.player.era = 2; state.enemy.era = 2;
      ENGINE.spawnUnit(state, 'player', 'ashigaru');
      ENGINE.spawnUnit(state, 'player', 'red_samurai');
      ENGINE.spawnUnit(state, 'enemy', 'samurai_bow');
      state.units[0].x = 460; state.units[1].x = 580; state.units[2].x = 760;
      state.time = 49;
      state.stats.kills = 18;
      state.stats.evolutions = 2;
      state.phase = demo === 'pause' ? 'paused' : 'victory';
      syncOverlay();
    } else if (demo === 'turret') {
      launchFromWorld({ place: jp, stage: jp.stages[0], equippedSpecial: null });
      state.player.energy = 115;
      ENGINE.deployUnit(state, 0);
      ENGINE.deployUnit(state, 1);
      for (let i = 0; i < 120; i++) ENGINE.step(state, 0.05);
      openTurretPopover(0);
    } else if (demo === 'bronze') {
      launchFromWorld({ place: jp, stage: jp.stages[0], equippedSpecial: null });
      state.player.era = 1; state.enemy.era = 1;
      state.player.energy = 320;
      ENGINE.deployUnit(state, 0);
      ENGINE.deployUnit(state, 1);
      ENGINE.deployUnit(state, 2);
      ENGINE.spawnUnit(state, 'enemy', 'shieldman');
      ENGINE.spawnUnit(state, 'enemy', 'axeman');
      state.units[3].x = 760; state.units[4].x = 840;
      for (let i = 0; i < 45; i++) ENGINE.step(state, 0.05);
    } else if (demo === 'gunpowder') {
      launchFromWorld({ place: jp, stage: jp.stages[0], equippedSpecial: null });
      state.player.era = 3; state.enemy.era = 3;
      state.player.energy = 520;
      ENGINE.deployUnit(state, 0);
      ENGINE.deployUnit(state, 1);
      ENGINE.deployUnit(state, 2);
      ENGINE.spawnUnit(state, 'enemy', 'pikeman');
      ENGINE.spawnUnit(state, 'enemy', 'grenadier');
      state.units[3].x = 780; state.units[4].x = 860;
      for (let i = 0; i < 45; i++) ENGINE.step(state, 0.05);
    } else if (demo === 'feudal') {
      launchFromWorld({ place: jp, stage: jp.stages[0], equippedSpecial: null });
      state.player.era = 2;
      state.enemy.era = 2;
      state.player.unlockedSlots = 3;
      state.player.energy = 850;
      ENGINE.buildTurret(state, 0, 'heavy');
      ENGINE.buildTurret(state, 1, 'light');
      ENGINE.buildTurret(state, 2, 'light');
      ENGINE.spawnUnit(state, 'player', 'ashigaru');
      ENGINE.spawnUnit(state, 'player', 'samurai_bow');
      ENGINE.spawnUnit(state, 'player', 'red_samurai');
      ENGINE.spawnUnit(state, 'enemy', 'ashigaru');
      ENGINE.spawnUnit(state, 'enemy', 'red_samurai');
      state.units[0].x = 520; state.units[1].x = 390; state.units[2].x = 580;
      state.units[3].x = 760; state.units[4].x = 840;
      state.camX = 0;
      for (let i = 0; i < 45; i++) ENGINE.step(state, 0.05);
    } else if (demo === 'modern') {
      launchFromWorld({ place: jp, stage: jp.stages[1], equippedSpecial: 'wind_rush' });
      state.player.era = 5;
      state.enemy.era = 5;
      state.player.unlockedSlots = 3;
      state.player.energy = 1400;
      ENGINE.buildTurret(state, 0, 'heavy');
      ENGINE.buildTurret(state, 1, 'light');
      ENGINE.spawnUnit(state, 'player', 'assault');
      ENGINE.spawnUnit(state, 'player', 'at_rocket');
      ENGINE.spawnUnit(state, 'player', 'mbt_tank');
      ENGINE.spawnUnit(state, 'enemy', 'mbt_tank');
      ENGINE.spawnUnit(state, 'enemy', 'at_rocket');
      state.units[0].x = 740; state.units[1].x = 610; state.units[2].x = 820;
      state.units[3].x = 1040; state.units[4].x = 1140;
      state.camX = 240;
      for (let i = 0; i < 35; i++) ENGINE.step(state, 0.05);
    } else if (demo === 'surreal') {
      launchFromWorld({ place: jp, stage: jp.stages[1], equippedSpecial: 'ink_wave' });
      state.player.era = 6;
      state.enemy.era = 6;
      state.player.unlockedSlots = 3;
      state.player.energy = 2400;
      state.player.specialCooldown = 0;
      ENGINE.buildTurret(state, 0, 'heavy');
      ENGINE.buildTurret(state, 1, 'light');
      ENGINE.spawnUnit(state, 'player', 'shikigami');
      ENGINE.spawnUnit(state, 'player', 'onmyoji');
      ENGINE.spawnUnit(state, 'player', 'origami_titan');
      ENGINE.spawnUnit(state, 'enemy', 'shikigami');
      ENGINE.spawnUnit(state, 'enemy', 'origami_titan');
      state.units[0].x = 560; state.units[1].x = 420; state.units[2].x = 640;
      state.units[3].x = 890; state.units[4].x = 980;
      ENGINE.triggerSpecial(state);
      state.camX = 0;
      for (let i = 0; i < 16; i++) ENGINE.step(state, 0.05);
    }
    updateHud();
  } else {
    openWorldAtlas();
  }

  RENDER.onReady(() => {
    lastEraDrawn = -1;
    updateHud();
  });
  requestAnimationFrame(frame);
})();

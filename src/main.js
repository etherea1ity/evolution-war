// Main game loop, 3-chapter selector, stars persistence, HUD binding & BGM hooks
(() => {
  'use strict';

  const { FIELD, ERAS, INCOME_LEVELS, CHAPTERS } = window.EVO_DATA;
  const ENGINE = window.EVO_ENGINE;
  const RENDER = window.EVO_RENDER;
  const AUDIO = window.EVO_AUDIO;
  const WORLD_UI = window.EVO_WORLD_UI;

  const STORAGE_KEY = 'evolution-war.storybook.stars.v1';
  const STYLE_KEY = 'evolution-war.candidate.style.v1';
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const $ = id => document.getElementById(id);

  const styleBtns = [...document.querySelectorAll('.style-btn')];
  const urlParams = new URLSearchParams(window.location.search);
  let activeStyle = 'pen'; // Locked favorite style: 03-钢笔线描!
  try {
    const saved = localStorage.getItem(STYLE_KEY);
    if (saved === 'stickman' || saved === 'anime' || saved === 'pen') activeStyle = saved;
  } catch {}
  const paramStyle = urlParams.get('style');
  if (paramStyle === 'stickman' || paramStyle === 'anime' || paramStyle === 'pen') {
    activeStyle = paramStyle;
  }

  let lastEraDrawn = -1;

  function applyStyle(style, persist = true) {
    activeStyle = (style === 'stickman' || style === 'pen') ? style : 'anime';
    document.body.dataset.style = activeStyle;
    if (RENDER.setStyle) RENDER.setStyle(activeStyle);
    styleBtns.forEach(b => b.classList.toggle('active', b.dataset.style === activeStyle));
    lastEraDrawn = -1; // Force immediate unit card portrait redraw for the new art style!
    if (persist) {
      try { localStorage.setItem(STYLE_KEY, activeStyle); } catch {}
    }
  }
  styleBtns.forEach(b => b.addEventListener('click', () => {
    applyStyle(b.dataset.style);
    updateHud();
  }));
  applyStyle(activeStyle, false);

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
  let state = ENGINE.createState(selectedChapter);
  let lastFrame = performance.now();

  const unitButtons = [...document.querySelectorAll('.unit-btn')];

  function openWorldAtlas() {
    AUDIO.stopBgm();
    setupTitleShowcase();
    $('overlay').hidden = true;
    if (WORLD_UI) WORLD_UI.show();
  }

  function launchFromWorld(mission) {
    activeMission = mission || null;
    if (WORLD_UI) WORLD_UI.hide();
    const chIdx = (mission && mission.data && typeof mission.data.chapterIndex === 'number')
      ? mission.data.chapterIndex
      : 0;
    startNewBattle(chIdx, mission);
  }

  function renderChapterPicker() {
    const picker = $('chapter-picker');
    picker.replaceChildren();
    CHAPTERS.forEach((ch, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chapter-pill${idx === selectedChapter ? ' active' : ''}`;
      const s = savedStars[idx] || 0;
      const starStr = '★'.repeat(s) + '☆'.repeat(3 - s);
      btn.innerHTML = `<strong>Ch.${idx + 1} · ${ch.cnTitle}</strong><small>${ch.title}</small><span class="stars">${starStr}</span>`;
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
    ENGINE.spawnUnit(state, 'player', 'clubman');
    ENGINE.spawnUnit(state, 'player', 'slinger');
    ENGINE.spawnUnit(state, 'player', 'brute');
    ENGINE.spawnUnit(state, 'enemy', 'shieldman');
    ENGINE.spawnUnit(state, 'enemy', 'slinger');
    state.units[0].x = 460; state.units[0].y = 432; state.units[0].z = 0;
    state.units[1].x = 345; state.units[1].y = 462; state.units[1].z = 0;
    state.units[2].x = 560; state.units[2].y = 398; state.units[2].z = 0;
    state.units[3].x = 760; state.units[3].y = 436; state.units[3].z = 0;
    state.units[4].x = 875; state.units[4].y = 464; state.units[4].z = 0;
    state.player.turretEra = -1;
    state.player.turretLevel = 0;
    state.enemy.era = 1;
    state.enemy.turretEra = 0;
    state.enemy.turretLevel = 1;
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
    state = ENGINE.createState(selectedChapter);
    // Apply subtle national relic flavor when launching from the World Atlas!
    if (activeMission && activeMission.nation) {
      if (activeMission.nation.id === 'japan') {
        state.player.energy += 20;
      } else if (activeMission.nation.id === 'italy') {
        state.player.maxHp = Math.round(state.player.maxHp * 1.12);
        state.player.hp = state.player.maxHp;
      }
    }
    state.phase = 'playing';
    lastEraDrawn = -1;
    syncOverlay();
    updateHud();
    AUDIO.play('spawn');
    AUDIO.startBgm(0);
  }

  function togglePause() {
    if (state.phase === 'playing') {
      state.phase = 'paused';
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

  function syncOverlay() {
    const overlay = $('overlay');
    const tag = $('overlay-tag');
    const title = $('overlay-title');
    const subtitle = $('overlay-subtitle');
    const desc = $('overlay-desc');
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
    stats.hidden = true;
    nextBtn.hidden = true;
    restartBtn.hidden = true;

    if (state.phase === 'title') {
      if (WORLD_UI && !$('world-home').hidden) {
        overlay.hidden = true;
        return;
      }
      picker.hidden = false;
      tag.textContent = ch.tag;
      title.textContent = ch.cnTitle;
      subtitle.textContent = '石器时代 → 青铜时代 → 火药时代';
      desc.textContent = ch.cnDesc || ch.desc;
      startBtn.textContent = '开始战斗';
    } else if (state.phase === 'paused') {
      const mLabel = activeMission ? `${activeMission.data.date} · ${activeMission.data.title}` : ch.cnTitle;
      tag.textContent = `已暂停 · ${mLabel}`;
      title.textContent = '暂歇片刻';
      subtitle.textContent = `已战斗 ${formatTime(state.time)}`;
      desc.textContent = '大军正在原地待命，随时继续推进或返回世界地图。';
      startBtn.textContent = '继续战斗';
      restartBtn.hidden = false;
    } else if (state.phase === 'victory') {
      const stars = ENGINE.computeStars(state);
      if (stars > (savedStars[selectedChapter] || 0)) {
        savedStars[selectedChapter] = stars;
        persistStars();
      }
      if (WORLD_UI && activeMission) {
        WORLD_UI.recordVictory(activeMission, stars);
      }
      const era = ERAS[state.player.era];
      const mLabel = activeMission ? `${activeMission.data.date} · ${activeMission.data.title}` : ch.cnTitle;
      tag.textContent = `胜利 · ${mLabel} 通关！`;
      title.textContent = '攻破敌方要塞！';
      subtitle.textContent = `通关时代：${era.cn}`;
      desc.textContent = '你的进化军团彻底击溃了绯红防线，战果已铭刻进世界战史图册！';
      starsBox.hidden = false;
      starsBox.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
      stats.hidden = false;
      stats.innerHTML = `
        <div class="stat-chip">⏱ 用时 ${formatTime(state.time)}</div>
        <div class="stat-chip">⚔ 击杀 ${state.stats.kills}</div>
        <div class="stat-chip">✨ 进化 ${state.stats.evolutions} 次</div>
      `;
      startBtn.textContent = '再来一局';
      if (!activeMission && selectedChapter + 1 < CHAPTERS.length) {
        nextBtn.hidden = false;
      }
      renderChapterPicker();
    } else if (state.phase === 'defeat') {
      tag.textContent = '战败 · 城堡陷落';
      title.textContent = '再试一次！';
      subtitle.textContent = '提示：前期升产能、屋顶架城防，关键时刻用进化冲击波翻盘！';
      desc.textContent = '不要只出单一低费兵，合理搭配前排与远程并及时进化时代。';
      stats.hidden = false;
      stats.innerHTML = `
        <div class="stat-chip">⏱ 坚持 ${formatTime(state.time)}</div>
        <div class="stat-chip">⚔ 击杀 ${state.stats.kills}</div>
      `;
      startBtn.textContent = '重新挑战';
      picker.hidden = Boolean(activeMission);
    }
  }

  const TURRET_SVGS = [
    // Stone Catapult
    `<svg viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><line x1="7" y1="33" x2="37" y2="33"/><path d="M13 33L22 17L30 33"/><line x1="22" y1="26" x2="36" y2="11"/><circle cx="37" cy="10" r="3.8" fill="currentColor" stroke="none"/><circle cx="13" cy="36" r="4" fill="none"/><circle cx="31" cy="36" r="4" fill="none"/></svg>`,
    // Bronze Ballista
    `<svg viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M16 37L22 25L28 37M12 37h20"/><path d="M26 10Q36 22 26 32"/><line x1="8" y1="21" x2="38" y2="21"/><polygon points="39,21 32,17 32,25" fill="currentColor" stroke="none"/></svg>`,
    // Gunpowder Cannon
    `<svg viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 25L34 15L37 22L13 31Z" fill="currentColor" opacity="0.22"/><path d="M10 25L34 15L37 22L13 31Z"/><circle cx="21" cy="33" r="6"/><circle cx="21" cy="33" r="1.8" fill="currentColor"/><path d="M8 23L5 19" stroke-width="2"/></svg>`,
  ];

  const SPECIAL_SVGS = [
    // Rockslide
    `<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><line x1="16" y1="7" x2="10" y2="19"/><line x1="25" y1="6" x2="19" y2="17"/><line x1="33" y1="11" x2="27" y2="21"/><polygon points="10,23 15,25 13,31 7,29" fill="currentColor" stroke="none"/><polygon points="22,20 29,22 27,29 19,27" fill="currentColor" stroke="none"/><polygon points="30,27 35,28 34,34 28,32" fill="currentColor" stroke="none"/></svg>`,
    // Arrow Storm
    `<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="15" y1="7" x2="7" y2="26"/><line x1="24" y1="7" x2="16" y2="29"/><line x1="33" y1="9" x2="25" y2="30"/><polygon points="6,29 11,24 6,22" fill="currentColor" stroke="none"/><polygon points="15,32 20,27 15,25" fill="currentColor" stroke="none"/><polygon points="24,33 29,28 24,26" fill="currentColor" stroke="none"/></svg>`,
    // Cannon Barrage
    `<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="15" cy="24" r="6.5" fill="currentColor" stroke="none"/><circle cx="27" cy="28" r="5" fill="currentColor" stroke="none"/><path d="M18 17L24 9M28 21L33 13M10 15L14 8"/></svg>`,
  ];

  function redrawUnitPortraits() {
    const era = ERAS[state.player.era];
    lastEraDrawn = state.player.era;
    unitButtons.forEach((btn, idx) => {
      const def = era.units[idx];
      const nameEl = btn.querySelector('.u-name');
      if (nameEl) nameEl.textContent = def.name;
      btn.querySelector('.u-cn').textContent = def.cn;
      btn.querySelector('.u-cost').textContent = `${def.cost}`;
      RENDER.drawPortrait(btn.querySelector('canvas'), def.id, 'player');
    });
    $('turret-ico').innerHTML = TURRET_SVGS[state.player.era] || TURRET_SVGS[0];
    $('special-ico').innerHTML = SPECIAL_SVGS[state.player.era] || SPECIAL_SVGS[0];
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

    // Top-Left & Top-Right Segmented Castle HP
    $('player-hp-text').textContent = `${Math.ceil(Math.max(0, p.hp))}/${p.maxHp}`;
    $('player-hp-fill').style.width = `${Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100))}%`;
    $('enemy-hp-text').textContent = `${Math.ceil(Math.max(0, e.hp))}/${e.maxHp}`;
    $('enemy-hp-fill').style.width = `${Math.max(0, Math.min(100, (e.hp / e.maxHp) * 100))}%`;

    // Energy & Frameless Income
    $('energy-val').textContent = Math.floor(p.energy);
    const inc = INCOME_LEVELS[p.incomeLevel];
    const effectiveRate = (inc.rate * state.chapter.incomeMult).toFixed(1);
    $('income-rate').textContent = `+${effectiveRate}/s`;
    $('income-lv').textContent = `Lv.${p.incomeLevel + 1}`;
    const incBtn = $('btn-income');
    if (inc.upgradeCost === null) {
      $('income-cost').textContent = '已满';
      incBtn.disabled = true;
    } else {
      $('income-cost').textContent = `⚡ ${inc.upgradeCost}`;
      incBtn.disabled = !playing || p.energy < inc.upgradeCost;
    }

    // 3 Frameless Unit Buttons + Live Energy-Charge Ribbon Sweep!
    unitButtons.forEach((btn, idx) => {
      const def = pEra.units[idx];
      const canBuy = playing && p.energy >= def.cost && p.spawnCooldown <= 0;
      btn.disabled = !canBuy;
      const pct = Math.min(100, Math.round((p.energy / def.cost) * 100));
      const fillEl = btn.querySelector('.ribbon-fill');
      if (fillEl) fillEl.style.setProperty('--fill', `${pct}%`);
    });

    // Bottom-Right Frameless Castle Weapon Icon
    const turretBtn = $('btn-turret');
    const act = ENGINE.getTurretAction(state);
    if (!act) {
      $('turret-name').textContent = '城防';
      $('turret-cost').textContent = '满级';
      turretBtn.disabled = true;
    } else {
      $('turret-name').textContent = act.mode === 'LV.2' ? '强城防' : '城防';
      $('turret-cost').textContent = `${act.cost}`;
      turretBtn.disabled = !playing || p.energy < act.cost;
    }

    // Top-Left Frameless Evolution Line -> Glowing Golden Ribbon when Ready!
    const evoBtn = $('btn-evolve');
    const evoFill = $('evolve-fill');
    const evoCta = $('evolve-label');
    const evoXp = $('evolve-xp');
    const nextEra = ERAS[p.era + 1];
    if (!nextEra) {
      evoXp.textContent = '满级';
      evoCta.hidden = true;
      evoFill.style.width = '100%';
      evoBtn.disabled = true;
      evoBtn.classList.remove('ready');
    } else {
      const needed = pEra.evoXpNeeded;
      const pct = Math.min(100, (p.xp / needed) * 100);
      const ready = ENGINE.canEvolve(state);
      evoFill.style.width = `${pct}%`;
      evoXp.textContent = `${Math.floor(p.xp)} / ${needed}`;
      evoCta.hidden = !ready;
      evoCta.textContent = `✨ 进化${nextEra.cn}`;
      evoBtn.disabled = !playing || !ready;
      evoBtn.classList.toggle('ready', playing && ready);
    }

    // Bottom-Right Frameless Special Action + Live Radial Cooldown Ring!
    const specBtn = $('btn-special');
    const specRing = $('special-ring');
    const spec = pEra.special;
    const readyPct = Math.round((1 - Math.min(1, p.specialCooldown / spec.cooldown)) * 100);
    const specReady = p.specialCooldown <= 0;
    $('special-name').textContent = spec.cn;
    $('special-status').textContent = specReady ? '就绪' : `${Math.ceil(p.specialCooldown)}s`;
    specRing.style.setProperty('--pct', String(readyPct));
    specBtn.disabled = !playing || !specReady;
    specBtn.classList.toggle('ready', playing && specReady);
  }

  // Click bindings
  $('btn-start').addEventListener('click', () => {
    if (state.phase === 'paused') togglePause();
    else startNewBattle(selectedChapter);
  });
  $('btn-next').addEventListener('click', () => {
    startNewBattle(Math.min(CHAPTERS.length - 1, selectedChapter + 1));
  });
  $('btn-restart').addEventListener('click', () => startNewBattle(selectedChapter));
  $('btn-world-map')?.addEventListener('click', openWorldAtlas);
  $('btn-top-map')?.addEventListener('click', openWorldAtlas);
  $('btn-pause').addEventListener('click', togglePause);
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
      if (ENGINE.deployUnit(state, idx)) updateHud();
    });
  });

  $('btn-income').addEventListener('click', () => {
    AUDIO.unlock();
    if (ENGINE.upgradeIncome(state)) updateHud();
  });

  const turretBtnEl = $('btn-turret');
  turretBtnEl.addEventListener('click', () => {
    AUDIO.unlock();
    if (ENGINE.buildOrUpgradeTurret(state)) updateHud();
  });
  turretBtnEl.addEventListener('mouseenter', () => { state.hoverTurretRange = true; });
  turretBtnEl.addEventListener('mouseleave', () => { state.hoverTurretRange = false; });

  $('btn-evolve').addEventListener('click', () => {
    AUDIO.unlock();
    if (ENGINE.evolvePlayer(state)) updateHud();
  });

  $('btn-special').addEventListener('click', () => {
    AUDIO.unlock();
    if (ENGINE.triggerSpecial(state)) updateHud();
  });

  // Click directly on player castle roof to build/fortify castle weapon!
  canvas.addEventListener('click', (ev) => {
    if (state.phase !== 'playing') return;
    const rect = canvas.getBoundingClientRect();
    const scale = Math.max(rect.width / FIELD.width, rect.height / FIELD.height);
    const offsetX = (rect.width - FIELD.width * scale) / 2;
    const offsetY = (rect.height - FIELD.height * scale) / 2;
    const cx = (ev.clientX - rect.left - offsetX) / scale;
    const cy = (ev.clientY - rect.top - offsetY) / scale;
    if (cx > 15 && cx < 225 && cy > 180 && cy < 495) {
      AUDIO.unlock();
      if (ENGINE.buildOrUpgradeTurret(state)) updateHud();
    }
  });

  window.addEventListener('keydown', (ev) => {
    if (ev.repeat) return;
    if (document.body.classList.contains('in-atlas')) {
      if (ev.key === 'Escape' && WORLD_UI) WORLD_UI.closeDrawer();
      return;
    }
    const k = ev.key.toLowerCase();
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
    else if (k === 'b') ENGINE.buildOrUpgradeTurret(state);
    else if (k === 'e') ENGINE.evolvePlayer(state);
    else if (k === 'q') ENGINE.triggerSpecial(state);
    updateHud();
  });

  let hudAccum = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;

    // Keep title showcase 3D warriors gently marching/breathing in the diorama!
    if (state.phase === 'title') {
      state.time += dt;
      for (const u of state.units) {
        u.idlePhase += dt * 3.2;
        u.isMoving = false;
      }
    }

    const prevPhase = state.phase;
    ENGINE.step(state, dt);
    if (state.phase !== prevPhase) syncOverlay();

    RENDER.render(ctx, state);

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

  if (urlParams.get('demo') === '1') {
    setupTitleShowcase();
    startNewBattle(Number(urlParams.get('ch')) || 0);
    const forcedEra = urlParams.get('era');
    if (forcedEra !== null) {
      const er = Math.max(0, Math.min(2, Number(forcedEra) || 0));
      state.player.era = er;
      state.player.turretEra = er;
      state.player.turretLevel = er >= 1 ? 2 : 1;
      state.enemy.era = Math.min(2, er + 1);
      state.enemy.turretEra = state.enemy.era;
      state.enemy.turretLevel = 1;
      state.player.energy = 260;
    }
    for (let i = 0; i < 180; i++) {
      if (i === 10 || i === 80) ENGINE.deployUnit(state, 0);
      if (i === 40 || i === 120) ENGINE.deployUnit(state, 1);
      if (i === 150) ENGINE.deployUnit(state, 2);
      ENGINE.step(state, 0.05);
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

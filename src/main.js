// Main game loop, 3-chapter selector, stars persistence, HUD binding & BGM hooks
(() => {
  'use strict';

  const { FIELD, ERAS, INCOME_LEVELS, CHAPTERS } = window.EVO_DATA;
  const ENGINE = window.EVO_ENGINE;
  const RENDER = window.EVO_RENDER;
  const AUDIO = window.EVO_AUDIO;

  const STORAGE_KEY = 'evolution-war.storybook.stars.v1';
  const STYLE_KEY = 'evolution-war.artstyle.v1';
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const $ = id => document.getElementById(id);

  const styleButtons = [...document.querySelectorAll('.style-btn')];

  function applyArtStyle(styleId) {
    const chosen = RENDER.setStyle(styleId);
    document.body.dataset.style = chosen;
    try { localStorage.setItem(STYLE_KEY, chosen); } catch {}
    styleButtons.forEach(btn => btn.classList.toggle('active', btn.dataset.style === chosen));
    lastEraDrawn = -1; // Redraw HUD unit portraits in the new art style immediately!
    updateHud();
  }

  styleButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      AUDIO.unlock();
      applyArtStyle(btn.dataset.style);
      AUDIO.play('click');
    });
  });

  try {
    const savedStyle = localStorage.getItem(STYLE_KEY);
    if (savedStyle && RENDER.STYLES[savedStyle]) RENDER.setStyle(savedStyle);
  } catch {}

  let savedStars = [0, 0, 0];
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(raw) && raw.length === CHAPTERS.length) savedStars = raw.map(n => Number(n) || 0);
  } catch {}

  function persistStars() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(savedStars)); } catch {}
  }

  let selectedChapter = 0;
  let state = ENGINE.createState(selectedChapter);
  let lastEraDrawn = -1;
  let lastFrame = performance.now();

  const unitButtons = [...document.querySelectorAll('.unit-btn')];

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
    ENGINE.spawnUnit(state, 'enemy', selectedChapter >= 1 ? 'shieldman' : 'clubman');
    ENGINE.spawnUnit(state, 'enemy', selectedChapter >= 1 ? 'archer' : 'slinger');
    state.units[0].x = 460; state.units[0].y = 535; state.units[0].z = 0;
    state.units[1].x = 340; state.units[1].y = 580; state.units[1].z = 0;
    state.units[2].x = 520; state.units[2].y = 505; state.units[2].z = 0;
    state.units[3].x = 760; state.units[3].y = 540; state.units[3].z = 0;
    state.units[4].x = 870; state.units[4].y = 582; state.units[4].z = 0;
    state.player.turretEra = 0;
    state.player.turretLevel = 1;
    lastEraDrawn = -1;
    renderChapterPicker();
    syncOverlay();
    updateHud();
  }

  function startNewBattle(chIdx = selectedChapter) {
    selectedChapter = chIdx;
    AUDIO.unlock();
    state = ENGINE.createState(selectedChapter);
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
      picker.hidden = false;
      tag.textContent = ch.tag;
      title.textContent = ch.title;
      subtitle.textContent = ch.subtitle;
      desc.textContent = ch.desc;
      startBtn.textContent = 'PLAY · 开始战斗';
    } else if (state.phase === 'paused') {
      tag.textContent = `PAUSED · ${ch.cnTitle}`;
      title.textContent = 'TAKE A BREATHER';
      subtitle.textContent = `Elapsed ${formatTime(state.time)}`;
      desc.textContent = 'Your pop-up army is waiting for your command.';
      startBtn.textContent = 'RESUME · 继续';
      restartBtn.hidden = false;
    } else if (state.phase === 'victory') {
      const stars = ENGINE.computeStars(state);
      if (stars > (savedStars[selectedChapter] || 0)) {
        savedStars[selectedChapter] = stars;
        persistStars();
      }
      const era = ERAS[state.player.era];
      tag.textContent = `VICTORY · ${ch.cnTitle} 通关！`;
      title.textContent = 'FORTRESS SMASHED!';
      subtitle.textContent = `Finished in ${era.name} (${era.cn})`;
      desc.textContent = 'Your evolved army crushed the crimson fortress!';
      starsBox.hidden = false;
      starsBox.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
      stats.hidden = false;
      stats.innerHTML = `
        <div class="stat-chip">⏱ Time: ${formatTime(state.time)}</div>
        <div class="stat-chip">⚔ Kills: ${state.stats.kills}</div>
        <div class="stat-chip">✨ Evolutions: ${state.stats.evolutions}</div>
      `;
      startBtn.textContent = 'REPLAY · 再来一局';
      if (selectedChapter + 1 < CHAPTERS.length) {
        nextBtn.hidden = false;
      }
      renderChapterPicker();
    } else if (state.phase === 'defeat') {
      tag.textContent = 'DEFEAT · 城堡陷落';
      title.textContent = 'TRY AGAIN!';
      subtitle.textContent = 'Tip: Fortify your Castle Weapon (Lv.2) to crush heavy pushes!';
      desc.textContent = 'Upgrade income early, mount an era-matched weapon on your castle roof, and save your Evolution shockwave for clutch saves.';
      stats.hidden = false;
      stats.innerHTML = `
        <div class="stat-chip">⏱ Survived: ${formatTime(state.time)}</div>
        <div class="stat-chip">⚔ Kills: ${state.stats.kills}</div>
      `;
      startBtn.textContent = 'RETRY · 重新挑战';
      picker.hidden = false;
    }
  }

  function redrawUnitPortraits() {
    const era = ERAS[state.player.era];
    lastEraDrawn = state.player.era;
    unitButtons.forEach((btn, idx) => {
      const def = era.units[idx];
      btn.querySelector('.u-name').textContent = def.name;
      btn.querySelector('.u-cn').textContent = def.cn;
      btn.querySelector('.u-cost').textContent = `⚡ ${def.cost}`;
      RENDER.drawPortrait(btn.querySelector('canvas'), def.id, 'player');
    });
  }

  function updateHud() {
    const p = state.player;
    const e = state.enemy;
    const pEra = ERAS[p.era];
    const eEra = ERAS[e.era];
    const playing = state.phase === 'playing';

    if (lastEraDrawn !== p.era) redrawUnitPortraits();

    $('player-era-label').textContent = `${pEra.name} · ${pEra.cn}`;
    $('enemy-era-label').textContent = `${eEra.name} · ${eEra.cn}`;
    $('battle-timer').textContent = formatTime(state.time);

    // Energy & Income
    $('energy-val').textContent = Math.floor(p.energy);
    const inc = INCOME_LEVELS[p.incomeLevel];
    const effectiveRate = (inc.rate * state.chapter.incomeMult).toFixed(1);
    $('income-rate').textContent = `+${effectiveRate}/s`;
    $('income-lv').textContent = `Lv.${p.incomeLevel + 1}`;
    const incBtn = $('btn-income');
    if (inc.upgradeCost === null) {
      $('income-cost').textContent = 'MAX';
      incBtn.disabled = true;
    } else {
      $('income-cost').textContent = `⚡ ${inc.upgradeCost}`;
      incBtn.disabled = !playing || p.energy < inc.upgradeCost;
    }

    // 3 Unit Buttons
    unitButtons.forEach((btn, idx) => {
      const def = pEra.units[idx];
      btn.disabled = !playing || p.energy < def.cost || p.spawnCooldown > 0;
    });

    // Era-matched Castle Defense Weapon Button (supports Lv.1 -> Lv.2!)
    const turretBtn = $('btn-turret');
    const act = ENGINE.getTurretAction(state);
    if (!act) {
      $('turret-name').textContent = `${pEra.turret.lv2Name} · ${pEra.turret.lv2Cn}`;
      $('turret-cost').textContent = '★★ MAXED';
      turretBtn.disabled = true;
    } else {
      $('turret-name').textContent = `${act.name} · ${act.cn}`;
      $('turret-cost').textContent = `${act.mode} ⚡ ${act.cost}`;
      turretBtn.disabled = !playing || p.energy < act.cost;
    }

    // Evolve Button
    const evoBtn = $('btn-evolve');
    const evoFill = $('evolve-fill');
    const nextEra = ERAS[p.era + 1];
    if (!nextEra) {
      $('evolve-label').textContent = 'MAX ERA ✓';
      $('evolve-xp').textContent = 'Gunpowder';
      evoFill.style.width = '100%';
      evoBtn.disabled = true;
      evoBtn.classList.remove('ready');
    } else {
      const needed = pEra.evoXpNeeded;
      const pct = Math.min(100, (p.xp / needed) * 100);
      const ready = ENGINE.canEvolve(state);
      $('evolve-label').textContent = `${nextEra.name} · ${nextEra.cn}`;
      $('evolve-xp').textContent = ready ? 'CLICK TO EVOLVE!' : `${Math.floor(p.xp)} / ${needed} XP`;
      evoFill.style.width = `${pct}%`;
      evoBtn.disabled = !playing || !ready;
      evoBtn.classList.toggle('ready', playing && ready);
    }

    // Special Skill Button
    const specBtn = $('btn-special');
    const specFill = $('special-fill');
    const spec = pEra.special;
    const readyRatio = 1 - Math.min(1, p.specialCooldown / spec.cooldown);
    const specReady = p.specialCooldown <= 0;
    $('special-name').textContent = `${spec.name} · ${spec.cn}`;
    $('special-status').textContent = specReady ? 'READY!' : `${Math.ceil(p.specialCooldown)}s`;
    specFill.style.height = `${readyRatio * 100}%`;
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
  $('btn-pause').addEventListener('click', togglePause);
  $('btn-mute').addEventListener('click', () => {
    const muted = AUDIO.toggleMute();
    $('btn-mute').textContent = muted ? '🔇' : '🔊';
  });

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
    if (Math.abs(cx - FIELD.leftCastleX) < 115 && cy > 220 && cy < 520) {
      AUDIO.unlock();
      if (ENGINE.buildOrUpgradeTurret(state)) updateHud();
    }
  });

  window.addEventListener('keydown', (ev) => {
    if (ev.repeat) return;
    const k = ev.key.toLowerCase();
    if (k === ' ') {
      ev.preventDefault();
      if (state.phase === 'title') startNewBattle(selectedChapter);
      else togglePause();
      return;
    }
    if (k === 'v') {
      applyArtStyle(RENDER.cycleStyle());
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

    // Keep title showcase soldiers gently breathing/animating in the background!
    if (state.phase === 'title') {
      state.time += dt;
      for (const u of state.units) {
        u.idlePhase += dt * 3.2;
        u.walkPhase += dt * 5.2;
        u.isMoving = true;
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

  setupTitleShowcase();
  applyArtStyle(RENDER.getStyle().id);
  requestAnimationFrame(frame);
})();

// Interactive Antique Parchment World Atlas Homepage (03-钢笔线描 Hand-Inked Aesthetic)
window.EVO_WORLD_UI = (() => {
  'use strict';

  const WORLD = window.EVO_WORLD;
  const PROGRESS_KEY = 'evolution-war.world.progress.v1';

  let progress = {}; // { [actOrWarId]: stars (1..3) }
  let activeBand = 'all';
  let activeSelection = null; // { kind: 'nation', id } | { kind: 'war', id } | null
  let activeTab = 'nation';   // 'nation' | 'neighbor'
  let selectedMission = null; // act or war object currently targeted for launch
  let callbacks = { onLaunch: null, onToggleMute: null };

  const $ = id => document.getElementById(id);

  function loadProgress() {
    try {
      const raw = JSON.parse(localStorage.getItem(PROGRESS_KEY));
      if (raw && typeof raw === 'object') progress = raw;
    } catch {
      progress = {};
    }
  }

  function saveProgress() {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    } catch {}
  }

  function getStars(id) {
    return Math.max(0, Math.min(3, Number(progress[id]) || 0));
  }

  function isActUnlocked(act) {
    if (!act.playable) return false;
    if (!act.isGrandFlow || !Array.isArray(act.requiresActs)) return true;
    return act.requiresActs.every(reqId => getStars(reqId) > 0);
  }

  function getNationStats(nation) {
    const playable = nation.acts.filter(a => a.playable);
    const earned = playable.reduce((sum, a) => sum + getStars(a.id), 0);
    const max = playable.length * 3;
    const grandAct = nation.acts.find(a => a.isGrandFlow);
    const grandUnlocked = grandAct ? isActUnlocked(grandAct) : false;
    return { earned, max, grandUnlocked };
  }

  function getTotalStars() {
    let earned = 0;
    let max = 0;
    for (const n of WORLD.NATIONS) {
      const st = getNationStats(n);
      earned += st.earned;
      max += st.max;
    }
    for (const w of WORLD.NEIGHBOR_WARS) {
      if (w.playable) {
        earned += getStars(w.id);
        max += 3;
      }
    }
    return { earned, max };
  }

  function nationMatchesBand(nation, band) {
    if (band === 'all') return true;
    return nation.acts.some(a => a.band === band);
  }

  function warMatchesBand(war, band) {
    if (band === 'all') return true;
    return war.band === band;
  }

  function findNation(id) {
    return WORLD.NATIONS.find(n => n.id === id) || WORLD.NATIONS[0];
  }

  function findWar(id) {
    return WORLD.NEIGHBOR_WARS.find(w => w.id === id) || null;
  }

  function defaultMissionForNation(nation) {
    // Prefer first playable act matching activeBand, otherwise first incomplete playable act, otherwise first playable act
    const playable = nation.acts.filter(a => isActUnlocked(a));
    if (activeBand !== 'all') {
      const inBand = playable.find(a => a.band === activeBand);
      if (inBand) return { kind: 'act', nation, data: inBand };
    }
    const nextUnfinished = playable.find(a => !a.isGrandFlow && getStars(a.id) === 0);
    if (nextUnfinished) return { kind: 'act', nation, data: nextUnfinished };
    return playable[0] ? { kind: 'act', nation, data: playable[0] } : null;
  }

  function selectNation(nationId, tab = 'nation') {
    const nation = findNation(nationId);
    activeSelection = { kind: 'nation', id: nation.id };
    activeTab = tab;
    if (tab === 'neighbor') {
      const relWar = WORLD.NEIGHBOR_WARS.find(w => w.playerNation === nation.id) || WORLD.NEIGHBOR_WARS[0];
      selectedMission = relWar ? { kind: 'war', nation, data: relWar } : defaultMissionForNation(nation);
    } else {
      selectedMission = defaultMissionForNation(nation);
    }
    renderAll();
  }

  function selectWar(warId) {
    const war = findWar(warId);
    if (!war) return;
    const nation = findNation(war.playerNation);
    activeSelection = { kind: 'war', id: war.id };
    activeTab = 'neighbor';
    selectedMission = { kind: 'war', nation, data: war };
    renderAll();
  }

  function closeDrawer() {
    activeSelection = null;
    selectedMission = null;
    renderAll();
  }

  function renderTimelineBar() {
    const host = $('atlas-timeline');
    if (!host) return;
    host.replaceChildren();
    WORLD.TIMELINE_BANDS.forEach(b => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `era-filter-btn${activeBand === b.id ? ' active' : ''}`;
      btn.innerHTML = `<span>${b.label}</span><small>${b.span}</small>`;
      btn.addEventListener('click', () => {
        activeBand = b.id;
        renderAll();
      });
      host.appendChild(btn);
    });
  }

  function renderSvgRoutes() {
    const svg = $('atlas-routes-svg');
    if (!svg) return;
    const parts = [];

    // Subtle hand-inked Eurasian expedition arc linking Japan -> China -> Italy -> Britain (1280x720 viewBox!)
    parts.push(`
      <path class="route-expedition"
        d="M 1103 356 Q 760 296 410 341 Q 332 272 264 193"
        fill="none" />
    `);

    // Curved Neighbor War clash routes!
    WORLD.NEIGHBOR_WARS.forEach(war => {
      const x1 = war.from[0] * 12.8;
      const y1 = war.from[1] * 7.2;
      const x2 = war.to[0] * 12.8;
      const y2 = war.to[1] * 7.2;
      const mx = (x1 + x2) / 2 + (war.id === 'war_punic' ? -26 : war.id === 'war_hundred' ? -18 : 0);
      const my = (y1 + y2) / 2 + (war.id === 'war_east_sea' ? -28 : 0);
      const isSelected = selectedMission && selectedMission.kind === 'war' && selectedMission.data.id === war.id;
      const isMatch = warMatchesBand(war, activeBand);
      const cls = `route-war${isSelected ? ' active' : ''}${!isMatch ? ' dimmed' : ''}`;
      parts.push(`<path class="${cls}" d="M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}" fill="none" />`);
    });

    svg.innerHTML = parts.join('');
  }

  function renderMapPins() {
    const layer = $('atlas-pins-layer');
    if (!layer) return;
    layer.replaceChildren();

    // 1. Subtle sepia cartographic labels for neighboring lands
    WORLD.MAP_NEIGHBORS.forEach(nb => {
      const el = document.createElement('div');
      el.className = 'map-neighbor-label';
      el.style.left = `${nb.x}%`;
      el.style.top = `${nb.y}%`;
      el.innerHTML = `<span>${nb.name}</span><small>${nb.en}</small>`;
      layer.appendChild(el);
    });

    // 2. Playable Nation Wax-Seal Pins (01 Japan, 02 Britain, 03 Italy)
    WORLD.NATIONS.forEach(nation => {
      const st = getNationStats(nation);
      const isActive = activeSelection && (
        (activeSelection.kind === 'nation' && activeSelection.id === nation.id) ||
        (activeSelection.kind === 'war' && selectedMission && selectedMission.nation.id === nation.id)
      );
      const isMatch = nationMatchesBand(nation, activeBand);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `nation-pin${isActive ? ' active' : ''}${!isMatch ? ' dimmed' : ''}`;
      btn.style.left = `${nation.x}%`;
      btn.style.top = `${nation.y}%`;
      btn.dataset.nation = nation.id;
      btn.innerHTML = `
        <span class="pin-pulse" aria-hidden="true"></span>
        <span class="pin-seal">
          <span class="pin-order">0${nation.order}</span>
        </span>
        <span class="pin-plaque">
          <strong>${nation.name}</strong>
          <small>${nation.en} · ★ ${st.earned}/${st.max}</small>
        </span>
      `;
      btn.addEventListener('click', ev => {
        ev.stopPropagation();
        selectNation(nation.id, 'nation');
      });
      layer.appendChild(btn);
    });

    // 3. Crossed-Swords Neighbor War Pins with crisp English BC / AD tags!
    WORLD.NEIGHBOR_WARS.forEach(war => {
      const stars = getStars(war.id);
      const isActive = activeSelection && activeSelection.kind === 'war' && activeSelection.id === war.id;
      const isMatch = warMatchesBand(war, activeBand);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `war-pin${isActive ? ' active' : ''}${!isMatch ? ' dimmed' : ''}${stars > 0 ? ' cleared' : ''}`;
      btn.style.left = `${war.x}%`;
      btn.style.top = `${war.y}%`;
      btn.dataset.war = war.id;
      btn.title = `${war.date} · ${war.playerLabel} vs ${war.enemyLabel}`;
      btn.innerHTML = `
        <span class="war-medallion" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
            <path d="M5 19L19 5M14 5h5v5M5 5l14 14M10 5H5v5"/>
          </svg>
        </span>
        <span class="war-date-tag">${war.date}</span>
      `;
      btn.addEventListener('click', ev => {
        ev.stopPropagation();
        selectWar(war.id);
      });
      layer.appendChild(btn);
    });
  }

  function renderBottomDock() {
    const dock = $('atlas-bottom-dock');
    if (!dock) return;
    dock.replaceChildren();

    WORLD.NATIONS.forEach(nation => {
      const st = getNationStats(nation);
      const isSelected = activeSelection && (
        (activeSelection.kind === 'nation' && activeSelection.id === nation.id) ||
        (activeSelection.kind === 'war' && selectedMission && selectedMission.nation.id === nation.id)
      );
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `dock-nation-btn${isSelected ? ' active' : ''}`;
      btn.innerHTML = `
        <span class="dock-num">0${nation.order}</span>
        <span class="dock-meta">
          <strong>${nation.name} <em>${nation.en}</em></strong>
          <small>★ ${st.earned}/${st.max}${st.grandUnlocked ? ' · 👑 全流程已解封' : ''}</small>
        </span>
      `;
      btn.addEventListener('click', () => selectNation(nation.id, 'nation'));
      dock.appendChild(btn);
    });

    // Quick button to jump straight to Neighbor Historical Wars
    const warBtn = document.createElement('button');
    warBtn.type = 'button';
    const warActive = activeSelection && activeSelection.kind === 'war';
    warBtn.className = `dock-nation-btn dock-war-btn${warActive ? ' active' : ''}`;
    const clearedWars = WORLD.NEIGHBOR_WARS.filter(w => getStars(w.id) > 0).length;
    warBtn.innerHTML = `
      <span class="dock-num">⚔</span>
      <span class="dock-meta">
        <strong>邻国会战 <em>BC / AD</em></strong>
        <small>已胜 ${clearedWars}/${WORLD.NEIGHBOR_WARS.length} 场史实战役</small>
      </span>
    `;
    warBtn.addEventListener('click', () => {
      const target = WORLD.NEIGHBOR_WARS.find(w => warMatchesBand(w, activeBand)) || WORLD.NEIGHBOR_WARS[0];
      if (target) selectWar(target.id);
    });
    dock.appendChild(warBtn);
  }

  function renderDrawer() {
    const drawer = $('atlas-drawer');
    if (!drawer) return;

    if (!activeSelection) {
      drawer.hidden = true;
      drawer.classList.remove('side-left', 'side-right');
      return;
    }

    const nation = activeSelection.kind === 'nation'
      ? findNation(activeSelection.id)
      : findNation(findWar(activeSelection.id).playerNation);

    const side = activeSelection.kind === 'war'
      ? (findWar(activeSelection.id).drawerSide || nation.drawerSide || 'right')
      : (nation.drawerSide || 'right');

    drawer.hidden = false;
    drawer.classList.toggle('side-left', side === 'left');
    drawer.classList.toggle('side-right', side !== 'left');

    $('drawer-nation-order').textContent = `CHAPTER 0${nation.order} · ${nation.en}`;
    $('drawer-nation-name').textContent = `${nation.name}战史手札`;
    $('drawer-nation-span').textContent = nation.span;
    $('drawer-nation-summary').textContent = nation.summary;
    $('drawer-relic-name').textContent = nation.relic.name;
    $('drawer-relic-bonus').textContent = nation.relic.bonus;

    // Tabs
    const tabNation = $('drawer-tab-nation');
    const tabNeighbor = $('drawer-tab-neighbor');
    tabNation.classList.toggle('active', activeTab === 'nation');
    tabNeighbor.classList.toggle('active', activeTab === 'neighbor');

    const list = $('drawer-mission-list');
    list.replaceChildren();

    if (activeTab === 'nation') {
      // Order: playable story acts first -> unlockable Grand Flow finale -> compact upcoming era roadmap chips!
      const storyActs = nation.acts.filter(a => a.playable && !a.isGrandFlow);
      const grandActs = nation.acts.filter(a => a.isGrandFlow);
      const futureActs = nation.acts.filter(a => !a.playable);

      const renderActCard = act => {
        const unlocked = isActUnlocked(act);
        const stars = getStars(act.id);
        const isPicked = selectedMission && selectedMission.kind === 'act' && selectedMission.data.id === act.id;
        const dimByFilter = activeBand !== 'all' && act.band !== activeBand && !act.isGrandFlow;

        const card = document.createElement('button');
        card.type = 'button';
        card.className = [
          'chronicle-card',
          act.isGrandFlow ? 'grand-flow' : '',
          !act.playable ? 'coming-soon' : '',
          act.isGrandFlow && !unlocked ? 'sealed' : '',
          isPicked ? 'selected' : '',
          dimByFilter ? 'filtered-out' : '',
        ].filter(Boolean).join(' ');

        let statusHtml = '';
        if (!act.playable) {
          statusHtml = `<span class="card-badge soon">筹备中</span>`;
        } else if (act.isGrandFlow && !unlocked) {
          const doneCnt = (act.requiresActs || []).filter(r => getStars(r) > 0).length;
          const totalReq = (act.requiresActs || []).length;
          statusHtml = `<span class="card-badge sealed-tag">🔒 火漆封存 ${doneCnt}/${totalReq}</span>`;
        } else {
          const starText = '★'.repeat(stars) + '☆'.repeat(3 - stars);
          statusHtml = `<span class="card-stars">${starText}</span>`;
        }

        card.innerHTML = `
          <div class="card-top">
            <span class="card-date">${act.date}</span>
            <span class="card-era">${act.eraSpan}</span>
          </div>
          <div class="card-title-row">
            <strong><em>${act.actNo}</em> ${act.title}</strong>
            ${statusHtml}
          </div>
          <p class="card-desc">${act.desc}</p>
        `;

        card.addEventListener('click', () => {
          selectedMission = { kind: 'act', nation, data: act };
          renderDrawer();
          renderSvgRoutes();
        });
        list.appendChild(card);
      };

      storyActs.forEach(renderActCard);
      grandActs.forEach(renderActCard);

      if (futureActs.length) {
        const roadWrap = document.createElement('div');
        roadWrap.className = 'future-roadmap-group';
        roadWrap.innerHTML = `<div class="roadmap-heading">后续时代演进规划（筹备中）</div>`;
        futureActs.forEach(act => {
          const isPicked = selectedMission && selectedMission.kind === 'act' && selectedMission.data.id === act.id;
          const dimByFilter = activeBand !== 'all' && act.band !== activeBand;
          const row = document.createElement('button');
          row.type = 'button';
          row.className = `roadmap-row${isPicked ? ' selected' : ''}${dimByFilter ? ' filtered-out' : ''}`;
          row.innerHTML = `<span class="rm-date">${act.date}</span><strong>${act.title}</strong><span class="rm-tag">${act.eraSpan}</span>`;
          row.addEventListener('click', () => {
            selectedMission = { kind: 'act', nation, data: act };
            renderDrawer();
            renderSvgRoutes();
          });
          roadWrap.appendChild(row);
        });
        list.appendChild(roadWrap);
      }
    } else {
      // Neighbor Country vs Country Wars (highlight this nation's wars first, then others)
      const sortedWars = [...WORLD.NEIGHBOR_WARS].sort((a, b) => {
        const aOwn = a.playerNation === nation.id ? 0 : 1;
        const bOwn = b.playerNation === nation.id ? 0 : 1;
        return aOwn - bOwn;
      });

      sortedWars.forEach(war => {
        const stars = getStars(war.id);
        const isPicked = selectedMission && selectedMission.kind === 'war' && selectedMission.data.id === war.id;
        const dimByFilter = activeBand !== 'all' && war.band !== activeBand;
        const starText = '★'.repeat(stars) + '☆'.repeat(3 - stars);

        const card = document.createElement('button');
        card.type = 'button';
        card.className = [
          'chronicle-card war-card',
          isPicked ? 'selected' : '',
          dimByFilter ? 'filtered-out' : '',
        ].filter(Boolean).join(' ');

        card.innerHTML = `
          <div class="card-top">
            <span class="card-date war-date">${war.date}</span>
            <span class="card-era">${war.eraSpan}</span>
          </div>
          <div class="card-title-row">
            <strong>⚔ ${war.playerLabel} <span class="vs-sep">vs</span> ${war.enemyLabel}</strong>
            <span class="card-stars">${starText}</span>
          </div>
          <div class="card-sub">${war.title}</div>
          <p class="card-desc">${war.desc}</p>
        `;

        card.addEventListener('click', () => {
          activeSelection = { kind: 'war', id: war.id };
          selectedMission = { kind: 'war', nation: findNation(war.playerNation), data: war };
          renderAll();
        });
        list.appendChild(card);
      });
    }

    // Launch Footer & Crimson Wax Seal Button
    const launchBtn = $('btn-atlas-launch');
    const launchMeta = $('drawer-launch-meta');
    if (!selectedMission) {
      launchMeta.textContent = '请选择一场战役';
      launchBtn.disabled = true;
      launchBtn.querySelector('strong').textContent = '出征';
      return;
    }

    const d = selectedMission.data;
    if (selectedMission.kind === 'act') {
      const unlocked = isActUnlocked(d);
      if (!d.playable) {
        launchMeta.textContent = `${d.date} · ${d.title}（后续时代玩法扩展）`;
        launchBtn.disabled = true;
        launchBtn.querySelector('strong').textContent = '待启';
      } else if (!unlocked) {
        const doneCnt = (d.requiresActs || []).filter(r => getStars(r) > 0).length;
        const totalReq = (d.requiresActs || []).length;
        launchMeta.textContent = `通关 ${nation.name} 前序 ${totalReq} 幕（当前 ${doneCnt}/${totalReq}）解锁全流程！`;
        launchBtn.disabled = true;
        launchBtn.querySelector('strong').textContent = '封存';
      } else {
        launchMeta.textContent = `${nation.name} · ${d.date} · ${d.title}`;
        launchBtn.disabled = false;
        launchBtn.querySelector('strong').textContent = '出征';
      }
    } else {
      launchMeta.textContent = `${d.date} · ${d.playerLabel} vs ${d.enemyLabel}`;
      launchBtn.disabled = false;
      launchBtn.querySelector('strong').textContent = '出征';
    }
  }

  function renderHeaderStats() {
    const tot = getTotalStars();
    const el = $('atlas-total-stars');
    if (el) el.textContent = `★ ${tot.earned} / ${tot.max}`;
  }

  function renderAll() {
    renderHeaderStats();
    renderTimelineBar();
    renderSvgRoutes();
    renderMapPins();
    renderBottomDock();
    renderDrawer();
  }

  function show() {
    const home = $('world-home');
    if (home) home.hidden = false;
    document.body.classList.add('in-atlas');
    renderAll();
  }

  function hide() {
    const home = $('world-home');
    if (home) home.hidden = true;
    document.body.classList.remove('in-atlas');
  }

  function recordVictory(mission, stars) {
    if (!mission || !mission.data || !mission.data.id) return;
    const id = mission.data.id;
    const clamped = Math.max(1, Math.min(3, Number(stars) || 1));
    if (clamped > getStars(id)) {
      progress[id] = clamped;
      saveProgress();
    }
    renderAll();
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

    $('drawer-close')?.addEventListener('click', closeDrawer);
    $('drawer-tab-nation')?.addEventListener('click', () => {
      if (!activeSelection) return;
      const nation = activeSelection.kind === 'nation'
        ? findNation(activeSelection.id)
        : findNation(findWar(activeSelection.id).playerNation);
      selectNation(nation.id, 'nation');
    });
    $('drawer-tab-neighbor')?.addEventListener('click', () => {
      if (!activeSelection) return;
      const nation = activeSelection.kind === 'nation'
        ? findNation(activeSelection.id)
        : findNation(findWar(activeSelection.id).playerNation);
      selectNation(nation.id, 'neighbor');
    });

    $('btn-atlas-launch')?.addEventListener('click', () => {
      if (!selectedMission) return;
      if (selectedMission.kind === 'act' && !isActUnlocked(selectedMission.data)) return;
      if (callbacks.onLaunch) callbacks.onLaunch(selectedMission);
    });

    $('btn-atlas-mute')?.addEventListener('click', () => {
      if (callbacks.onToggleMute) callbacks.onToggleMute();
    });

    // Clicking empty parchment/sea closes the open chronicle drawer cleanly
    $('atlas-stage')?.addEventListener('click', ev => {
      if (ev.target.closest('.nation-pin, .war-pin, #atlas-drawer')) return;
      if (activeSelection) closeDrawer();
    });

    // URL query helper for instant inspection/testing (?atlas=japan | britain | italy | war_punic | war_hundred | war_east_sea)
    const params = new URLSearchParams(window.location.search);
    const atlasParam = params.get('atlas');
    if (atlasParam) {
      if (WORLD.NATIONS.some(n => n.id === atlasParam)) {
        selectNation(atlasParam, 'nation');
      } else if (WORLD.NEIGHBOR_WARS.some(w => w.id === atlasParam)) {
        selectWar(atlasParam);
      }
    }

    renderAll();
  }

  return {
    init,
    show,
    hide,
    recordVictory,
    syncMute,
    selectNation,
    selectWar,
    closeDrawer,
  };
})();

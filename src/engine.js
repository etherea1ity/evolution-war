// 2200px Scrollable 7-Era Combat Engine — 3-Slot Upgradeable Turrets, Armor/AP, Shields, Meta Specials & Telegraphed Enemy Barrages
window.EVO_ENGINE = (() => {
  'use strict';

  const {
    FIELD,
    ERAS,
    INCOME_LEVELS,
    TURRET_RACK_EXPANSIONS,
    CHAPTERS,
    getUnitDef,
    getTurretDef,
    getMetaSpecial,
  } = window.EVO_DATA;
  const AUDIO = window.EVO_AUDIO;

  function createState(chapterIndex = 0, opts = null) {
    const ch = CHAPTERS[chapterIndex] || CHAPTERS[0];
    const cfg = opts || {};
    const startEra = Math.max(0, Math.min(ERAS.length - 1, Number(cfg.startEra) || 0));
    const maxEra = cfg.maxEra !== undefined
      ? Math.max(startEra, Math.min(ERAS.length - 1, Number(cfg.maxEra)))
      : ERAS.length - 1;
    const hardMode = Boolean(cfg.hardMode);
    const equippedSpecial = cfg.equippedSpecial || null; // null at start -> special button hidden!
    const specDef = equippedSpecial ? getMetaSpecial(equippedSpecial) : null;

    const enemyHp = Math.round(ch.enemyHp * (hardMode ? 1.15 : 1.0));
    const enemyStartEra = Math.min(maxEra, Math.max(ch.enemyStartEra, startEra));
    const enemyTurrets = [null, null, null];
    if (ch.enemyStartTurret) {
      const et = ch.enemyStartTurret;
      const tEra = Math.min(maxEra, et.era);
      const tDef = getTurretDef(tEra, et.kind || 'light');
      if (tDef) {
        enemyTurrets[et.slot || 0] = {
          era: tEra,
          kind: et.kind || 'light',
          level: 1,
          spent: tDef.cost,
          cooldown: 1.5,
          recoil: 0,
        };
      }
    }

    return {
      chapterIndex: ch.id,
      chapter: ch,
      startEra,
      maxEra,
      hardMode,
      equippedSpecial: specDef ? specDef.id : null,
      time: 0,
      phase: 'title',
      camX: 0,
      camTargetX: null,
      hitstop: 0,
      shake: 0,
      banner: null,
      nextUid: 1,
      waveCursor: 0,
      eventCursor: 0,
      bossTriggered: (ch.bossThresholds || []).map(() => false),
      enemyQueue: [],
      enemyQueueTimer: 0,
      enemyContinuousTimer: 0,
      enemyTrickleTimer: 9.0,
      enemyDefenseCd: 0,
      enemySpecialTimer: (ch.enemySpecialInterval || 38) * 0.72,
      enemyTelegraph: null,
      enemyWarnings: [],
      inkWaves: [],
      selectedTurretSlot: -1, // -1 = none open, 0..2 = slot popover open + range preview
      hoverTurretSlot: -1,
      hoverTurretRange: false,
      stats: {
        kills: 0,
        unitsSpawned: 0,
        evolutions: 0,
        bossesSlain: 0,
      },
      theme: ch.theme || 'japan',
      gimmick: ch.gimmick || null,
      centerTower: ch.gimmick === 'center_tower'
        ? { x: 880, y: 406, owner: 'neutral', capture: 0, fireCd: 1.5, recoil: 0 }
        : null,
      weather: ch.gimmick === 'monsoon'
        ? { phase: 'tailwind', timer: 16, strikeCd: 5.0 }
        : null,
      obelisk: ch.gimmick === 'obelisk_undead'
        ? { x: 760, y: 404, charge: 15, maxCharge: 20, ready: false, beamTimer: 0 }
        : null,
      sandWisps: [],
      supplyDrops: [],
      supplyTimer: ch.gimmick === 'airdrop_blitz' ? 9 : 9999,
      supplyCounter: 0,
      enemyMoraleBroken: 0,
      aegisTimer: 0,
      pendingStrikes: [],
      player: {
        era: startEra,
        hp: ch.playerHp,
        maxHp: ch.playerHp,
        energy: ch.startEnergy,
        incomeLevel: ch.startIncomeLevel || 0,
        xp: 0,
        unlockedSlots: 1, // Starts with 1 turret rack slot! Expands up to 3!
        turrets: [null, null, null],
        unitCooldowns: [0, 0, 0],
        unitCooldownMax: [1, 1, 1],
        specialCooldown: specDef ? Math.round(specDef.cooldown * 0.45) : 0,
        hasteTimer: 0,
        castlePop: 0,
        castleHitFlash: 0,
      },
      enemy: {
        era: enemyStartEra,
        hp: enemyHp,
        maxHp: enemyHp,
        unlockedSlots: 2,
        turrets: enemyTurrets,
        castlePop: 0,
        castleHitFlash: 0,
      },
      units: [],
      projectiles: [],
      particles: [],
      confetti: [],
      vfx: [],
      popups: [],
    };
  }

  function showBanner(state, text, color = '#ffd966', duration = 2.8) {
    state.banner = { text, color, timer: duration, duration };
  }

  function addShake(state, amount) {
    state.shake = Math.min(20, Math.max(state.shake, amount));
  }

  function addHitstop(state, seconds) {
    state.hitstop = Math.max(state.hitstop, seconds);
  }

  function addPopup(state, x, y, text, color = '#fff5cc', size = 17) {
    state.popups.push({ x, y, vy: -50, text, color, size, life: 0.92, maxLife: 0.92 });
  }

  function addVfx(state, kind, x, y, extra = {}) {
    state.vfx.push({ kind, x, y, age: 0, life: extra.life || 0.35, ...extra });
  }

  function spawnDust(state, x, y, count = 4, color = '#f7e6c4') {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = 25 + Math.random() * 65;
      state.particles.push({
        kind: 'dust',
        x: x + (Math.random() - 0.5) * 16,
        y: y + (Math.random() - 0.5) * 8,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd * 0.45 - 18,
        size: 6 + Math.random() * 9,
        color,
        life: 0.35 + Math.random() * 0.28,
        maxLife: 0.63,
      });
    }
  }

  function spawnConfetti(state) {
    const colors = ['#ffe066', '#2ec4b6', '#ff6b6b', '#f8efd9', '#ff9f1c', '#7bf1a8'];
    for (let i = 0; i < 95; i++) {
      state.confetti.push({
        x: state.camX + FIELD.viewWidth * (0.1 + Math.random() * 0.8),
        y: -20 - Math.random() * 180,
        vx: (Math.random() - 0.5) * 180,
        vy: 110 + Math.random() * 170,
        size: 7 + Math.random() * 7,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 10,
        color: colors[i % colors.length],
        life: 3.5 + Math.random() * 1.8,
      });
    }
  }

  function spawnExplosion(state, x, y, radius = 64, showWord = false) {
    addVfx(state, 'explosion', x, y, { radius, life: 0.44 });
    addShake(state, Math.min(13, radius * 0.13));
    if (showWord && Math.random() < 0.45) {
      addPopup(state, x, y - 55, '轰！', '#ffbe0b', 20);
    }
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 65 + Math.random() * 145;
      state.particles.push({
        kind: i % 3 === 0 ? 'smoke' : 'spark',
        x,
        y: y - 10,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd * 0.65 - 45,
        size: i % 3 === 0 ? 12 + Math.random() * 14 : 4 + Math.random() * 5,
        color: i % 3 === 0 ? '#f4ecd8' : i % 2 === 0 ? '#ffdd57' : '#ff6b35',
        life: 0.42 + Math.random() * 0.35,
        maxLife: 0.77,
      });
    }
  }

  function spawnUnit(state, side, unitId, isBoss = false) {
    let baseDef = getUnitDef(unitId);
    if (!baseDef) return null;
    if (side === 'enemy' && baseDef.eraIndex > state.maxEra) {
      const capEra = ERAS[state.maxEra];
      const match = capEra.units.find(u => u.role === baseDef.role) || capEra.units[0];
      baseDef = getUnitDef(match.id) || baseDef;
    }
    const hardScale = (side === 'enemy' && state.hardMode) ? 1.09 : 1.0;
    const scaledBase = hardScale !== 1.0
      ? { ...baseDef, hp: Math.round(baseDef.hp * hardScale), dmg: Math.round(baseDef.dmg * 1.07) }
      : baseDef;

    const def = isBoss
      ? {
          ...scaledBase,
          name: `统领 ${scaledBase.cn}`,
          hp: Math.round(scaledBase.hp * 2.1),
          dmg: Math.round(scaledBase.dmg * 1.22),
          shieldMax: scaledBase.shieldMax ? Math.round(scaledBase.shieldMax * 1.45) : 0,
          scale: scaledBase.scale * 1.26,
          knockback: Math.round((scaledBase.knockback || 40) * 1.3),
          splash: Math.max(scaledBase.splash || 0, 76),
          xp: Math.round((scaledBase.xp || 40) * 2.4),
          bounty: Math.round((scaledBase.bounty || 30) * 2.8),
        }
      : scaledBase;

    // Italy Testudo Gimmick: Enemy frontline shieldmen march in tight high-ranged-block Testudo cohorts!
    if (side === 'enemy' && state.gimmick === 'testudo' && (def.id === 'shieldman' || def.role === 'melee')) {
      def.rangedResist = Math.max(def.rangedResist || 0, 0.54);
    }

    const isPlayer = side === 'player';
    // Spawn directly at the castle front doorway threshold, then fan cleanly into role-staggered battle lanes!
    const x = isPlayer ? FIELD.leftCastleX + 36 : FIELD.rightCastleX - 36;
    const roadMinY = FIELD.roadTop + 40;
    const roadMaxY = FIELD.roadBottom - 10;
    const y = 478 + (Math.random() - 0.5) * 14;
    let targetY;
    if (isBoss) {
      targetY = Math.round((roadMinY + roadMaxY) * 0.52);
    } else if (def.role === 'ranged') {
      // Ranged units stagger neatly along the upper-middle road band so they stay visible behind melee!
      targetY = roadMinY + Math.random() * ((roadMaxY - roadMinY) * 0.54);
    } else if (def.role === 'heavy') {
      // Heavy champions anchor center-to-foreground so silhouettes read clearly!
      targetY = roadMinY + (roadMaxY - roadMinY) * (0.34 + Math.random() * 0.52);
    } else {
      targetY = roadMinY + Math.random() * (roadMaxY - roadMinY);
    }

    const maxShield = def.shieldMax || 0;
    const unit = {
      uid: state.nextUid++,
      side,
      dir: isPlayer ? 1 : -1,
      id: def.id,
      def,
      isBoss,
      eraIndex: def.eraIndex,
      x,
      y,
      targetY,
      z: 0,
      vx: isPlayer ? 18 : -18,
      vz: 0,
      hp: def.hp,
      maxHp: def.hp,
      shield: maxShield,
      maxShield,
      shieldRegenDelay: 0,
      attackTimer: 0.25,
      windup: 0,
      windupMax: 0.18,
      attackAnim: 0,
      attackAnimMax: 0.26,
      isMoving: false,
      engaged: false,
      combatHold: 0,
      idlePhase: Math.random() * Math.PI * 2,
      pendingTargetUid: null,
      pendingTargetCastle: false,
      walkPhase: Math.random() * Math.PI * 2,
      hitFlash: 0,
      dead: false,
      deadTimer: 0,
      tumbleAngle: 0,
      tumbleSpeed: 0,
    };
    state.units.push(unit);
    spawnDust(state, x, y, isBoss ? 10 : 4, isBoss ? '#ff8585' : '#f5e2bc');
    if (isBoss) {
      addShake(state, 9);
      AUDIO.play('boss');
    }
    return unit;
  }

  // ---- Player Unit Deployment (Pure Gold-Gated, ZERO unit cooldown!) ----
  function deployUnit(state, slotIndex) {
    if (state.phase !== 'playing') return false;
    const p = state.player;
    const era = ERAS[p.era];
    const def = era.units[slotIndex];
    if (!def || p.energy < def.cost) return false;
    const allyCount = state.units.filter(u => u.side === 'player' && !u.dead).length;
    if (allyCount >= 32) return false;

    p.energy -= def.cost;
    state.stats.unitsSpawned++;
    spawnUnit(state, 'player', def.id);
    AUDIO.play('spawn');
    return true;
  }

  function upgradeIncome(state) {
    if (state.phase !== 'playing') return false;
    const p = state.player;
    const cur = INCOME_LEVELS[p.incomeLevel];
    if (!cur || cur.upgradeCost === null || p.energy < cur.upgradeCost) return false;
    p.energy -= cur.upgradeCost;
    p.incomeLevel++;
    addPopup(state, FIELD.leftCastleX + 24, FIELD.roadTop - 95, `产能 Lv.${p.incomeLevel + 1}!`, '#7bf1a8', 19);
    AUDIO.play('upgrade');
    return true;
  }

  // ---- 3-Slot Independent Turret Rack System (Expand / Build Light|Heavy / Upgrade Lv.1-3 / Sell!) ----
  function getNextRackExpansion(state) {
    const nextSlot = state.player.unlockedSlots;
    return TURRET_RACK_EXPANSIONS[nextSlot] || null;
  }

  function expandTurretRack(state) {
    if (state.phase !== 'playing') return false;
    const p = state.player;
    const exp = getNextRackExpansion(state);
    if (!exp || p.energy < exp.cost) return false;
    p.energy -= exp.cost;
    p.unlockedSlots++;
    p.maxHp += exp.hpBonus;
    p.hp = Math.min(p.maxHp, p.hp + exp.hpBonus);
    p.castlePop = 0.8;
    addPopup(state, FIELD.leftCastleX + 18, FIELD.roadTop - 122, `${exp.name} +${exp.hpBonus}HP`, '#ffe066', 18);
    spawnDust(state, FIELD.leftCastleX, FIELD.roadTop - 75, 10, '#fff1d0');
    addShake(state, 6);
    AUDIO.play('build');
    return true;
  }

  function getTurretStats(turret) {
    if (!turret) return null;
    const def = getTurretDef(turret.era, turret.kind);
    if (!def) return null;
    const lv = turret.level || 1;
    const dmgMult = lv === 1 ? 1.0 : lv === 2 ? 1.38 : 0.92; // Lv.3 fires twin burst (2 * 0.92 = 1.84x!)
    const rateMult = lv === 1 ? 1.0 : lv === 2 ? 0.88 : 0.82;
    const rangeBonus = (lv - 1) * 35;
    return {
      def,
      level: lv,
      dmg: Math.round(def.dmg * dmgMult),
      rate: def.rate * rateMult,
      range: def.range + rangeBonus,
      shots: lv >= 3 ? 2 : 1,
      splash: def.splash || 0,
      pierce: def.pierce || 0,
      armorPierce: Boolean(def.armorPierce),
      knockback: def.knockback || 30,
    };
  }

  function getTurretUpgradeCost(turret) {
    if (!turret || turret.level >= 3) return null;
    const def = getTurretDef(turret.era, turret.kind);
    if (!def || !def.upgradeCosts) return null;
    return def.upgradeCosts[turret.level - 1] || null;
  }

  function getTurretSellRefund(turret) {
    if (!turret) return 0;
    return Math.round((turret.spent || 40) * 0.65);
  }

  function buildTurret(state, slotIdx, kind = 'light') {
    if (state.phase !== 'playing') return false;
    const p = state.player;
    if (slotIdx < 0 || slotIdx >= p.unlockedSlots || p.turrets[slotIdx]) return false;
    const def = getTurretDef(p.era, kind);
    if (!def || p.energy < def.cost) return false;
    p.energy -= def.cost;
    p.turrets[slotIdx] = {
      era: p.era,
      kind,
      level: 1,
      spent: def.cost,
      cooldown: 0.35,
      recoil: 1.0,
    };
    addPopup(state, FIELD.leftCastleX + 20, FIELD.roadTop - 110 - slotIdx * 18, `建成 ${def.cn}!`, '#ffd166', 18);
    spawnDust(state, FIELD.leftCastleX, FIELD.roadTop - 95, 8, '#fff1d0');
    addShake(state, 5);
    AUDIO.play('build');
    return true;
  }

  function upgradeTurret(state, slotIdx) {
    if (state.phase !== 'playing') return false;
    const p = state.player;
    const t = p.turrets[slotIdx];
    const cost = getTurretUpgradeCost(t);
    if (!t || cost === null || p.energy < cost) return false;
    p.energy -= cost;
    t.level++;
    t.spent += cost;
    t.recoil = 0.9;
    const def = getTurretDef(t.era, t.kind);
    addPopup(state, FIELD.leftCastleX + 20, FIELD.roadTop - 110 - slotIdx * 18, `${def.cn} Lv.${t.level}!`, '#ffe066', 18);
    addShake(state, 5);
    AUDIO.play('upgrade');
    return true;
  }

  function sellTurret(state, slotIdx) {
    if (state.phase !== 'playing') return false;
    const p = state.player;
    const t = p.turrets[slotIdx];
    if (!t) return false;
    const refund = getTurretSellRefund(t);
    p.energy = Math.min(9999, p.energy + refund);
    p.turrets[slotIdx] = null;
    addPopup(state, FIELD.leftCastleX + 20, FIELD.roadTop - 100, `拆除 +${refund}`, '#80ed99', 17);
    AUDIO.play('coin');
    return true;
  }

  // Convenience action for 'B' hotkey / quick turret button
  function getTurretAction(state) {
    const p = state.player;
    // 1. If any unlocked slot is empty, offer current era's light turret
    for (let i = 0; i < p.unlockedSlots; i++) {
      if (!p.turrets[i]) {
        const def = getTurretDef(p.era, 'light');
        return { kind: 'build', slot: i, cn: def.cn, cost: def.cost };
      }
    }
    // 2. Otherwise offer upgrading lowest-level turret
    for (let i = 0; i < p.unlockedSlots; i++) {
      const c = getTurretUpgradeCost(p.turrets[i]);
      if (c !== null) {
        const def = getTurretDef(p.turrets[i].era, p.turrets[i].kind);
        return { kind: 'upgrade', slot: i, cn: `${def.cn} Lv.${p.turrets[i].level + 1}`, cost: c };
      }
    }
    // 3. Otherwise offer expanding turret rack
    const exp = getNextRackExpansion(state);
    if (exp) return { kind: 'expand', slot: exp.slot, cn: exp.name, cost: exp.cost };
    return null;
  }

  function getTurretCost(state) {
    const a = getTurretAction(state);
    return a ? a.cost : null;
  }

  function buildOrUpgradeTurret(state) {
    const a = getTurretAction(state);
    if (!a) return false;
    if (a.kind === 'build') return buildTurret(state, a.slot, 'light');
    if (a.kind === 'upgrade') return upgradeTurret(state, a.slot);
    if (a.kind === 'expand') return expandTurretRack(state);
    return false;
  }

  // ---- Dual-Cost Evolution (XP + Gold!) + Japan Passive「维新疾风」----
  function canEvolve(state) {
    const p = state.player;
    const era = ERAS[p.era];
    return p.era < state.maxEra
      && era.evoXpNeeded !== null
      && p.xp >= era.evoXpNeeded
      && p.energy >= (era.evoGoldCost || 0);
  }

  function evolvePlayer(state) {
    if (state.phase !== 'playing' || !canEvolve(state)) return false;
    const p = state.player;
    const oldEra = ERAS[p.era];
    p.xp -= oldEra.evoXpNeeded;
    p.energy -= (oldEra.evoGoldCost || 0);
    p.era++;
    const newEra = ERAS[p.era];
    p.castlePop = 1.0;
    const bonusHp = newEra.castleHpBonus || 0;
    // Only add newly fortified max HP — already lost castle HP is NEVER healed back!
    p.maxHp += bonusHp;
    p.hp = Math.min(p.maxHp, p.hp + bonusHp);
    p.hasteTimer = Math.max(p.hasteTimer, 5.0); // Japan Passive: 维新疾风 5s Haste!
    state.stats.evolutions++;

    AUDIO.setBgmEra(p.era);
    state.eraWave = { era: p.era, progress: 0 };
    addVfx(state, 'evoBurst', FIELD.leftCastleX, FIELD.roadTop - 15, { life: 0.95, color: newEra.accent });
    addShake(state, 15);
    addHitstop(state, 0.08);
    showBanner(state, `时代进化 · ${newEra.cn}（维新疾风 5s！）`, '#ffe066', 3.0);
    addPopup(state, FIELD.leftCastleX + 36, FIELD.roadTop - 115, `${newEra.cn}！`, '#ffe066', 24);

    // Evolution shockwave pushes back enemies pressing our gate!
    for (const u of state.units) {
      if (u.side === 'enemy' && !u.dead) {
        const dist = u.x - FIELD.leftCastleX;
        if (dist < 620) {
          const factor = 1 - dist / 620;
          applyDamageToUnit(state, u, 36 + p.era * 24, 1, 160 + factor * 180, true, true);
        }
      }
    }
    AUDIO.play('evolve');
    return true;
  }

  // ---- Meta Specials (ONLY available once unlocked & equipped outside battle!) ----
  function triggerSpecial(state) {
    if (state.phase !== 'playing' || !state.equippedSpecial) return false;
    const p = state.player;
    if (p.specialCooldown > 0) return false;
    const spec = getMetaSpecial(state.equippedSpecial);
    if (!spec) return false;
    p.specialCooldown = spec.cooldown;

    AUDIO.play('special');
    if (spec.id === 'wind_rush') {
      p.hasteTimer = Math.max(p.hasteTimer, spec.duration || 7.0);
      for (const u of state.units) {
        if (u.side === 'player' && !u.dead) {
          u.hp = Math.min(u.maxHp, u.hp + Math.round(u.maxHp * 0.22));
          if (u.maxShield > 0) u.shield = Math.min(u.maxShield, u.shield + Math.round(u.maxShield * 0.35));
          addVfx(state, 'spark', u.x, u.y - 34, { life: 0.3, size: 22, color: '#7bf1a8' });
        }
      }
      showBanner(state, '维新疾风！全军移速攻速爆发！', '#7bf1a8', 2.6);
      return true;
    }

    if (spec.id === 'ink_wave') {
      state.inkWaves.push({
        x: FIELD.leftCastleX + 40,
        speed: 880,
        dmg: spec.dmg + p.era * 28,
        knockback: spec.knockback || 145,
        hitIds: [],
      });
      addShake(state, 12);
      showBanner(state, '浮世大浪 · 万符降世！', '#5ce1d6', 2.6);
      return true;
    }

    if (spec.id === 'naval_broadside') {
      const enemies = state.units.filter(u => u.side === 'enemy' && !u.dead).sort((a, b) => a.x - b.x);
      const startX = enemies.length ? Math.max(360, enemies[0].x - 20) : 760;
      for (let i = 0; i < 5; i++) {
        const tx = Math.min(FIELD.rightCastleX - 45, startX + i * 115);
        const ty = FIELD.roadTop + 52 + (i % 3) * 24;
        state.pendingStrikes.push({
          kind: 'cannon', delay: i * 0.16, x: tx, y: ty,
          radius: 95, dmg: (spec.dmg || 135) + p.era * 30, kb: spec.knockback || 110, ap: true,
        });
      }
      addShake(state, 11);
      showBanner(state, '日不落齐射！皇家舰炮轰鸣！', '#e6a84c', 2.6);
      return true;
    }

    if (spec.id === 'monsoon_thunder') {
      const enemies = state.units.filter(u => u.side === 'enemy' && !u.dead).sort((a, b) => b.hp - a.hp);
      const targets = enemies.slice(0, 4);
      if (targets.length === 0) {
        state.pendingStrikes.push({ kind: 'lightning', delay: 0.05, x: FIELD.rightCastleX - 45, y: 465, radius: 90, dmg: 180 + p.era * 35, kb: 70, ap: true });
      } else {
        targets.forEach((t, i) => {
          state.pendingStrikes.push({
            kind: 'lightning', delay: i * 0.14, x: t.x, y: t.y,
            radius: 82, dmg: (spec.dmg || 195) + p.era * 38, kb: spec.knockback || 75, ap: true, stagger: 1.2,
          });
        });
      }
      addShake(state, 10);
      showBanner(state, '季风天雷 · 连锁破甲天罚！', '#78e0f5', 2.6);
      return true;
    }

    if (spec.id === 'legion_aegis') {
      state.aegisTimer = Math.max(state.aegisTimer || 0, spec.duration || 8.0);
      const bonus = (spec.shieldBonus || 220) + p.era * 45;
      for (const u of state.units) {
        if (u.side === 'player' && !u.dead) {
          u.maxShield = Math.max(u.maxShield || 0, bonus);
          u.shield = Math.min(u.maxShield, (u.shield || 0) + bonus);
          addVfx(state, 'inkBurst', u.x, u.y - 24, { radius: 42, color: '#f2c95c', life: 0.35 });
        }
      }
      showBanner(state, '军团圣盾！全军金色护盾与霸体护佑！', '#f5cd5a', 2.6);
      return true;
    }

    if (spec.id === 'solar_beam') {
      fireSolarBeam(state, FIELD.leftCastleX + 80, (spec.dmg || 130) + p.era * 28);
      showBanner(state, '太阳神灼光 · 净化沙暴！', '#ffbe42', 2.6);
      return true;
    }
    return false;
  }

  // ---- Egypt Solar Beam Sweep (Used by Clickable Sun Obelisk & Solar Beam Special!) ----
  function fireSolarBeam(state, originX, dmg) {
    if (state.obelisk) state.obelisk.beamTimer = 1.15;
    addVfx(state, 'solarBeam', originX, 468, { endX: FIELD.rightCastleX - 30, life: 0.95 });
    addShake(state, 10);
    AUDIO.play('special');
    // Instantly vaporize ALL Egypt resurrecting sand wisps!
    if (state.sandWisps && state.sandWisps.length > 0) {
      const purified = state.sandWisps.length;
      for (const w of state.sandWisps) {
        addVfx(state, 'spark', w.x, w.y - 18, { size: 28, life: 0.3, color: '#ffe078' });
        addPopup(state, w.x, w.y - 42, '净化!', '#ffe078', 13);
      }
      state.sandWisps = [];
      state.player.xp = Math.min(ERAS[state.player.era].evoXpNeeded || 9999, state.player.xp + purified * 12);
    }
    for (const u of state.units) {
      if (u.side !== 'enemy' || u.dead || u.x < originX - 40) continue;
      applyDamageToUnit(state, u, dmg, 1, 75, true, true, 'ranged', { ranged: true, stagger: 0.6 });
    }
  }

  // ---- Interactive Diegetic Battlefield Clicks (Egypt Sun Obelisk & America Parachute Supply Crates!) ----
  function interactBattlefield(state, wx, wy) {
    if (state.phase !== 'playing') return false;
    // 1. Click Egypt Charged Sun Obelisk
    if (state.obelisk && state.obelisk.ready) {
      const ob = state.obelisk;
      if (Math.abs(wx - ob.x) <= 62 && wy >= ob.y - 176 && wy <= ob.y + 18) {
        ob.ready = false;
        ob.charge = 0;
        fireSolarBeam(state, ob.x, 76 + state.player.era * 30);
        showBanner(state, '圣日方尖碑激活！太阳灼光净化敌阵！', '#ffcf5c', 2.4);
        return true;
      }
    }
    // 2. Click America Parachute Supply Crate (works mid-air OR landed!)
    if (state.supplyDrops && state.supplyDrops.length > 0) {
      for (let i = state.supplyDrops.length - 1; i >= 0; i--) {
        const cr = state.supplyDrops[i];
        const cy = cr.y - cr.z;
        if (Math.abs(wx - cr.x) <= 56 && wy >= cy - (cr.z > 2 ? 116 : 58) && wy <= cy + 18) {
          collectSupplyDrop(state, i);
          return true;
        }
      }
    }
    return false;
  }

  function collectSupplyDrop(state, idx) {
    const cr = state.supplyDrops[idx];
    if (!cr) return;
    state.supplyDrops.splice(idx, 1);
    const cy = cr.y - cr.z;
    addVfx(state, 'inkBurst', cr.x, cy, { radius: 52, color: '#f5cd5a', life: 0.38 });
    AUDIO.play('coin');
    if (cr.reward === 'gold') {
      state.player.energy = Math.min(9999, state.player.energy + cr.amount);
      addPopup(state, cr.x, cy - 28, `空投 +${cr.amount} 金!`, '#ffe066', 19);
    } else {
      state.player.hasteTimer = Math.max(state.player.hasteTimer, 6.0);
      for (const u of state.units) {
        if (u.side === 'player' && !u.dead) u.hp = Math.min(u.maxHp, u.hp + Math.round(u.maxHp * 0.25));
      }
      addPopup(state, cr.x, cy - 28, '空投狂暴 6s!', '#7bf1a8', 19);
      showBanner(state, '拦截空投弹药箱！全军狂暴 6s！', '#7bf1a8', 2.2);
    }
  }

  // ---- Damage with Role Counters (Melee > Ranged > Heavy), Shield Block, Armor, AP, Stagger & Barrier Shields! ----
  function applyDamageToUnit(state, target, rawDmg, pushDir, knockback = 25, isHeavy = false, armorPierce = false, attackerRole = null, hitMeta = null) {
    if (target.dead) return;
    let dmg = rawDmg;
    let isCounter = false;
    let shieldBlocked = false;
    let armorPierced = false;
    const isRangedHit = Boolean(hitMeta && hitMeta.ranged);
    const staggerSec = (hitMeta && hitMeta.stagger) || 0;

    if (attackerRole === 'melee' && target.def.role === 'ranged') {
      dmg = Math.round(dmg * 1.28);
      isCounter = true;
    } else if (attackerRole === 'ranged' && target.def.role === 'heavy') {
      dmg = Math.round(dmg * 1.26);
      isCounter = true;
    }

    const rResist = target.def.rangedResist || 0;
    const armor = target.def.armor || 0;
    if (armorPierce && (armor > 0 || rResist > 0)) {
      armorPierced = true;
    }
    if (isRangedHit && rResist > 0 && !armorPierce) {
      dmg = Math.max(2, Math.round(dmg * (1 - rResist)));
      shieldBlocked = true;
    }
    if (armor > 0 && !armorPierce) {
      dmg = Math.max(2, Math.round(dmg * (1 - armor)));
    }

    target.hitFlash = 0.14;
    target.shieldRegenDelay = 4.5;
    if (staggerSec > 0 && !target.isBoss) {
      target.attackTimer = Math.min(2.2, target.attackTimer + staggerSec);
    }

    // Absorb into Barrier Shield first!
    if (target.shield > 0) {
      const shieldHit = armorPierce ? Math.round(dmg * 1.25) : dmg;
      if (target.shield >= shieldHit) {
        target.shield -= shieldHit;
        dmg = 0;
        addVfx(state, 'spark', target.x, target.y - 32 - target.z, { life: 0.22, size: 24, color: '#6ee7df' });
      } else {
        dmg -= target.shield;
        target.shield = 0;
        addPopup(state, target.x, target.y - 60, '破盾！', '#7efce6', 16);
      }
    }

    if (dmg > 0) target.hp -= dmg;

    const resist = (target.side === 'player' && (state.aegisTimer || 0) > 0)
      ? 0.2
      : (target.isBoss ? 0.24 : target.def.role === 'heavy' ? 0.48 : 1.0);
    const kb = knockback * resist;
    if (kb > 8) {
      target.vx += pushDir * kb * 2.9;
      target.vz = Math.max(target.vz, Math.min(240, kb * 2.0));
    }

    if (dmg > 0) {
      addVfx(state, 'spark', target.x, target.y - 28 - target.z, {
        life: 0.24,
        size: isHeavy ? 32 : shieldBlocked ? 22 : isCounter ? 24 : 18,
        color: shieldBlocked ? '#f6e4b4' : (armor > 0 && !armorPierce) ? '#cbd5e1' : armorPierced ? '#ff9f43' : isCounter ? '#ffdd57' : isHeavy ? '#ffbe0b' : '#fff3b0',
      });
      if (shieldBlocked) {
        AUDIO.play('shieldClink');
        if (Math.random() < 0.34) addPopup(state, target.x, target.y - 68, '格挡', '#e8d8a8', 12);
      } else if (armor > 0 && !armorPierce) {
        AUDIO.play('armorClink');
      } else if (armorPierced && Math.random() < 0.36) {
        addPopup(state, target.x, target.y - 68, '破甲!', '#ffad5c', 13);
      } else if (isCounter && Math.random() < 0.30) {
        addPopup(state, target.x, target.y - 68, '克制!', '#ffd966', 13);
      }
    }

    if ((isHeavy || isCounter) && dmg > 0) {
      addHitstop(state, isHeavy ? 0.032 : 0.016);
      if (isHeavy) addShake(state, 5.2);
    }

    if (target.hp <= 0) {
      target.hp = 0;
      target.dead = true;
      target.deadTimer = 0.52;
      // Grounded natural fall onto the sand (NO floating spinning white ghost!)
      target.vx = pushDir * (46 + Math.random() * 26);
      target.vz = 24 + Math.random() * 14;
      target.tumbleSpeed = pushDir * 1.8;
      spawnDust(state, target.x, target.y, target.isBoss ? 12 : 5, '#e8d2ac');

      if (target.side === 'enemy') {
        state.stats.kills++;
        const p = state.player;
        const gainedBounty = Math.round(target.def.bounty || 12);
        const gainedXp = Math.round((target.def.xp || 16) * state.chapter.xpMult);
        p.energy = Math.min(9999, p.energy + gainedBounty);

        if (target.isBoss) {
          state.stats.bossesSlain++;
          showBanner(state, `统领已斩！+${gainedBounty} 军费`, '#7bf1a8', 2.4);
          spawnExplosion(state, target.x, target.y - 25, 92, false);
          AUDIO.play('upgrade');
          // Italy Testudo Gimmick: slaying the Roman Centurion shatters ALL enemy morale shields!
          if (state.gimmick === 'testudo') {
            state.enemyMoraleBroken = 6.5;
            for (const other of state.units) {
              if (other.side === 'enemy' && !other.dead) other.shield = 0;
            }
            showBanner(state, '百夫长阵亡！罗马军团护盾瓦解、士气崩溃！', '#7bf1a8', 2.8);
          }
        } else if (state.gimmick === 'obelisk_undead' && !target.isRevenant && target.def.role !== 'ranged' && state.sandWisps.length < 8) {
          // Egypt Undead Sandstorm Gimmick: fallen enemy frontline troops leave a resurrecting sand wisp!
          state.sandWisps.push({
            unitId: target.id,
            x: target.x,
            y: target.y,
            timer: 2.8,
            maxTimer: 2.8,
          });
        }

        if (p.era < state.maxEra && ERAS[p.era].evoXpNeeded !== null) {
          p.xp = Math.min(ERAS[p.era].evoXpNeeded, p.xp + gainedXp);
          addPopup(state, target.x, target.y - 44, `+${gainedXp} XP`, '#ffe066', target.isBoss ? 22 : 14);
        } else {
          addPopup(state, target.x, target.y - 44, `+${gainedBounty}`, '#80ed99', target.isBoss ? 22 : 14);
        }
      }
    }
  }

  function applyDamageToCastle(state, targetSide, dmg, impactX, impactY) {
    const camp = state[targetSide];
    camp.hp = Math.max(0, camp.hp - dmg);
    camp.castleHitFlash = 0.16;
    camp.castleAlertTimer = 1.35;
    addShake(state, dmg > 50 ? 7.5 : 3.2);
    addVfx(state, 'spark', impactX, impactY, { life: 0.24, size: 22, color: '#ff9f1c' });
    spawnDust(state, impactX, impactY + 25, 4, '#ead4b0');
    AUDIO.play('castleHit');

    if (camp.hp <= 0 && state.phase === 'playing') {
      state.phase = targetSide === 'enemy' ? 'victory' : 'defeat';
      spawnExplosion(state, targetSide === 'enemy' ? FIELD.rightCastleX : FIELD.leftCastleX, FIELD.roadTop - 10, 130, true);
      if (state.phase === 'victory') spawnConfetti(state);
      addShake(state, 18);
      AUDIO.stopBgm();
      AUDIO.play(state.phase === 'victory' ? 'win' : 'lose');
      return;
    }

    // Multi-threshold Boss Counterattacks on enemy fortress HP lines!
    if (targetSide === 'enemy' && state.phase === 'playing') {
      const thresholds = state.chapter.bossThresholds || [];
      thresholds.forEach((b, idx) => {
        if (state.bossTriggered[idx]) return;
        if (camp.hp <= camp.maxHp * b.hpRatio) {
          state.bossTriggered[idx] = true;
          showBanner(state, b.banner || '⚠ 敌军统领反扑！', '#ff5268', 3.0);
          spawnUnit(state, 'enemy', b.unit, true);
          for (const esc of (b.escort || [])) state.enemyQueue.push({ id: esc, boss: false });
          for (const u of state.units) {
            if (u.side === 'player' && !u.dead && FIELD.rightCastleX - u.x < 360) {
              u.vx -= 220;
              u.vz = Math.max(u.vz, 125);
            }
          }
          addShake(state, 12);
        }
      });
    }
  }

  function releaseUnitAttack(state, u) {
    const enemySide = u.side === 'player' ? 'enemy' : 'player';
    const def = u.def;
    const isRanged = def.role === 'ranged' || def.weapon === 'bomb' || def.weapon === 'musket' || def.weapon === 'cannon' || def.weapon === 'inkbolt' || def.weapon === 'inkwave';
    u.attackAnimMax = def.role === 'heavy' || u.isBoss ? 0.34 : 0.26;
    u.attackAnim = u.attackAnimMax;

    let target = state.units.find(t => t.uid === u.pendingTargetUid && !t.dead);
    const enemyCastleX = u.side === 'player' ? FIELD.rightCastleX - 58 : FIELD.leftCastleX + 58;

    if (!isRanged) {
      const isHeavy = def.role === 'heavy' || u.isBoss;
      // Distinct per-weapon tactile melee impact VFX (groundSlam for Brute, sharp lance thrust for Pikes, tinted cleave for Axes/Katanas!)
      if (def.id === 'brute') {
        addVfx(state, 'groundSlam', u.x + u.dir * 38, u.y + 2, { radius: 52, life: 0.28, color: '#d8b47c' });
        spawnDust(state, u.x + u.dir * 36, u.y + 2, 6, '#dfcaa2');
        addShake(state, 5.5);
      } else if (def.weapon === 'pike') {
        addVfx(state, 'thrust', u.x + u.dir * 38, u.y - 36, { dir: u.dir, len: 46, life: 0.16, color: '#f5ebd4' });
      } else if (def.id !== 'clubman') {
        const slashCol = def.id === 'red_samurai' ? '#e88a78' : def.id === 'axeman' ? '#f5d996' : (u.side === 'player' ? '#f5e8c8' : '#edd5c2');
        addVfx(state, 'slash', u.x + u.dir * 32, u.y - 38, {
          dir: u.dir,
          radius: isHeavy ? 42 : 28,
          color: slashCol,
          life: 0.18,
        });
      }

      const meleeHitMeta = { ranged: false, stagger: def.stagger || 0 };
      if (def.splash) {
        let hitAny = false;
        const strikeX = u.x + u.dir * (def.range * 0.65);
        for (const t of state.units) {
          if (t.side === enemySide && !t.dead && Math.hypot(t.x - strikeX, (t.y - u.y) * 1.4) <= def.splash) {
            applyDamageToUnit(state, t, def.dmg, u.dir, def.knockback, true, Boolean(def.armorPierce), def.role, meleeHitMeta);
            hitAny = true;
          }
        }
        if (Math.abs(enemyCastleX - u.x) <= def.range + 28) {
          applyDamageToCastle(state, enemySide, def.dmg, enemyCastleX, u.y - 25);
          hitAny = true;
        }
        if (hitAny) AUDIO.play('heavyHit');
      } else {
        if (!target || Math.abs(target.x - u.x) > def.range + 28) {
          let alt = null;
          let altDist = def.range + 28;
          for (const cand of state.units) {
            if (cand.side !== enemySide || cand.dead) continue;
            const d = Math.abs(cand.x - u.x);
            if (d <= altDist && Math.abs(cand.y - u.y) <= 68) {
              altDist = d;
              alt = cand;
            }
          }
          target = alt;
        }
        if (target && Math.abs(target.x - u.x) <= def.range + 28) {
          applyDamageToUnit(state, target, def.dmg, u.dir, def.knockback, isHeavy, Boolean(def.armorPierce), def.role, meleeHitMeta);
          const meleeSfx = def.weapon === 'club' ? 'woodHit' : (def.weapon === 'sword' || def.weapon === 'pike' || def.weapon === 'greataxe') ? 'sword' : (isHeavy ? 'heavyHit' : 'hit');
          AUDIO.play(meleeSfx);
        } else if (Math.abs(enemyCastleX - u.x) <= def.range + 28) {
          applyDamageToCastle(state, enemySide, def.dmg, enemyCastleX, u.y - 25);
        }
      }
      return;
    }

    const tx = target ? target.x : enemyCastleX;
    const ty = target ? target.y : u.y;
    const dist = Math.max(40, Math.hypot(tx - u.x, ty - u.y));
    const speed = def.projSpeed || 720;
    const travel = Math.max(0.1, dist / speed);

    if (def.weapon === 'musket' || def.weapon === 'cannon') {
      addVfx(state, 'muzzle', u.x + u.dir * 34, u.y - 42, { dir: u.dir, life: 0.16 });
      // Crisp rising Bakumatsu black-powder smoke puffs!
      for (let k = 0; k < 3; k++) {
        state.particles.push({
          kind: 'smoke',
          x: u.x + u.dir * (34 + k * 6),
          y: u.y - 42 - k * 3,
          vx: u.dir * (24 + k * 14),
          vy: -20 - k * 10,
          size: 6 + k * 3,
          color: k === 0 ? '#f4ecd8' : '#b8b0a4',
          life: 0.36 + k * 0.1,
          maxLife: 0.46 + k * 0.1,
        });
      }
      AUDIO.play(def.weapon === 'cannon' ? 'cannon' : 'musket');
    } else if (def.weapon === 'bomb') {
      AUDIO.play('bombThrow');
    } else if (def.weapon === 'inkbolt' || def.weapon === 'inkwave') {
      AUDIO.play('ink_chime');
    } else if (def.weapon === 'bow') {
      AUDIO.play('arrow');
    } else if (def.weapon === 'sling') {
      AUDIO.play('sling');
    } else {
      AUDIO.play('hit');
    }

    const projOriginZ = def.weapon === 'sling' ? 56
      : def.weapon === 'bow' ? 48
      : def.weapon === 'cannon' ? 42
      : def.weapon === 'bomb' ? 52 : 44;
    const projOriginX = u.x + u.dir * (def.weapon === 'cannon' ? 42 : 24);

    state.projectiles.push({
      side: u.side,
      dir: u.dir,
      weapon: def.weapon,
      startX: projOriginX,
      startY: u.y,
      startZ: projOriginZ,
      tx,
      ty,
      arc: def.projArc || 32,
      elapsed: 0,
      travel,
      angle: u.dir > 0 ? 0 : Math.PI,
      dmg: def.dmg,
      splash: def.splash || 0,
      pierce: def.pierce || 0,
      armorPierce: Boolean(def.armorPierce),
      attackerRole: def.role,
      knockback: def.knockback || 24,
      hitIds: [],
    });
  }

  // ---- Update All 3 Independent Turret Slots for Both Sides ----
  function updateTurrets(state, side, dt) {
    const camp = state[side];
    const isPlayer = side === 'player';
    const enemySide = isPlayer ? 'enemy' : 'player';
    const originX = isPlayer ? FIELD.leftCastleX + 8 : FIELD.rightCastleX - 8;

    for (let slot = 0; slot < camp.turrets.length; slot++) {
      const t = camp.turrets[slot];
      if (!t) continue;
      if (t.recoil > 0) t.recoil = Math.max(0, t.recoil - dt * 3.8);
      t.cooldown = Math.max(0, t.cooldown - dt);
      if (t.cooldown > 0) continue;

      const stats = getTurretStats(t);
      if (!stats) continue;

      let best = null;
      let bestDist = Infinity;
      for (const u of state.units) {
        if (u.side !== enemySide || u.dead) continue;
        const dist = isPlayer ? u.x - originX : originX - u.x;
        if (dist > 15 && dist <= stats.range && dist < bestDist) {
          best = u;
          bestDist = dist;
        }
      }
      if (!best) continue;

      t.cooldown = stats.rate;
      t.recoil = 1.0;

      // Match exact 50px visual turret tier spacing (getTurretSlotPos: 282 / 232 / 182)!
      const startZ = slot === 0 ? 158 : slot === 1 ? 208 : 258;
      const sxOffset = isPlayer ? 18 : -18;

      if (stats.def.weapon === 'cannon' || stats.def.weapon === 'musket') {
        addVfx(state, 'muzzle', originX + sxOffset + (isPlayer ? 24 : -24), FIELD.roadTop + 20 - startZ, {
          dir: isPlayer ? 1 : -1,
          scale: stats.def.weapon === 'cannon' ? 1.8 : 1.1,
          life: 0.2,
        });
        AUDIO.play(stats.def.weapon === 'cannon' ? 'cannon' : 'musket');
      } else if (stats.def.weapon === 'ballista' || stats.def.weapon === 'bow' || stats.def.weapon === 'inkbolt') {
        AUDIO.play('arrow');
      } else if (stats.def.weapon === 'sling') {
        AUDIO.play('sling');
      } else if (stats.def.weapon === 'catapult') {
        AUDIO.play('catapult');
      } else if (stats.def.weapon === 'bomb') {
        AUDIO.play('bombThrow');
      } else {
        AUDIO.play('hit');
      }

      // Find optional 2nd enemy in range so Lv.3 twin-shots lock smartly onto 2 targets instead of whiffing solo foes!
      let secondTarget = null;
      if (stats.shots > 1) {
        let secDist = Infinity;
        for (const u of state.units) {
          if (u.side !== enemySide || u.dead || u === best) continue;
          const dist = isPlayer ? u.x - originX : originX - u.x;
          if (dist > 15 && dist <= stats.range && dist < secDist) {
            secondTarget = u;
            secDist = dist;
          }
        }
      }

      for (let s = 0; s < stats.shots; s++) {
        const tgt = (s === 1 && secondTarget) ? secondTarget : best;
        const spreadX = s === 0 ? 0 : (secondTarget ? 0 : (stats.splash > 0 ? (isPlayer ? 34 : -34) : (isPlayer ? 12 : -12)));
        const spreadY = s === 0 ? 0 : (secondTarget ? 0 : (Math.random() - 0.5) * 18);
        const leadX = tgt.x + (isPlayer ? -10 : 10) + spreadX;
        const travel = Math.max(0.14, Math.abs(leadX - originX) / (stats.def.projSpeed || 720)) + s * 0.08;

        state.projectiles.push({
          side,
          dir: isPlayer ? 1 : -1,
          weapon: stats.def.weapon,
          startX: originX + sxOffset,
          startY: FIELD.roadTop + 20,
          startZ,
          tx: leadX,
          ty: Math.max(FIELD.roadTop + 16, Math.min(FIELD.roadBottom - 16, tgt.y + spreadY)),
          arc: (stats.def.projArc || 45) + s * 14,
          elapsed: 0,
          travel,
          dmg: stats.dmg,
          splash: stats.splash,
          pierce: stats.pierce,
          armorPierce: stats.armorPierce,
          knockback: stats.knockback,
          hitIds: [],
        });
      }
    }
  }

  function updateEnemyDirector(state, dt) {
    const ch = state.chapter;
    const e = state.enemy;

    // 6-Second Advance Enemy Evolution Telegraph so player can prepare counters & turrets!
    state.enemyTelegraph = null;
    if (state.eventCursor < ch.enemyEvents.length) {
      const nextEv = ch.enemyEvents[state.eventCursor];
      const rem = nextEv.at - state.time;
      if (nextEv.kind === 'evolve' && rem > 0 && rem <= 6.5 && nextEv.era <= state.maxEra) {
        const eraCn = ERAS[nextEv.era] ? ERAS[nextEv.era].cn : '新时代';
        state.enemyTelegraph = { text: `敌军 ${Math.ceil(rem)}s 后进化 · ${eraCn}`, urgent: rem <= 2.5 };
      }
    }

    while (state.eventCursor < ch.enemyEvents.length && ch.enemyEvents[state.eventCursor].at <= state.time) {
      const ev = ch.enemyEvents[state.eventCursor++];
      if (ev.kind === 'evolve') {
        const targetEra = Math.min(state.maxEra, ev.era);
        if (targetEra > e.era) {
          e.era = targetEra;
          e.castlePop = 1.0;
          addVfx(state, 'evoBurst', FIELD.rightCastleX, FIELD.roadTop - 15, { life: 0.9, color: '#ff595e' });
          addShake(state, 10);
          if (ev.banner) showBanner(state, ev.banner, '#ff6b6b', 2.8);
          AUDIO.play('evolve');
        }
      } else if (ev.kind === 'turret') {
        const tEra = Math.min(state.maxEra, ev.era);
        const tDef = getTurretDef(tEra, ev.turretKind || 'light');
        if (tDef) {
          e.turrets[ev.slot || 0] = {
            era: tEra,
            kind: ev.turretKind || 'light',
            level: 1,
            spent: tDef.cost,
            cooldown: 1.0,
            recoil: 0.85,
          };
        }
      }
    }

    // Fair Dynamic Counter-AI: adapts multi-unit waves from Era 0 onward if player spams one role!
    function adaptEnemyWave(rawUnits) {
      const list = rawUnits.slice();
      if (list.length < 2) return list;
      const eEraDef = ERAS[e.era];
      if (!eEraDef || !eEraDef.units || eEraDef.units.length < 3) return list;
      const pUnits = state.units.filter(u => u.side === 'player' && !u.dead);
      const pHeavy = pUnits.filter(u => u.def.role === 'heavy' || (u.def.armor || 0) >= 0.25).length;
      const pRanged = pUnits.filter(u => u.def.role === 'ranged').length;
      const pMelee = pUnits.filter(u => u.def.role === 'melee').length;
      if (pHeavy >= 2) {
        // Player stacking armored heavies/tanks -> swap last slot to era ranged/anti-armor unit!
        list[list.length - 1] = eEraDef.units[1].id;
      } else if (pRanged >= 2 && pMelee === 0) {
        // Player stacking pure backline -> swap front slot to fast frontline vanguard!
        list[0] = eEraDef.units[0].id;
      }
      return list;
    }

    while (state.waveCursor < ch.waves.length && ch.waves[state.waveCursor].at <= state.time) {
      const wave = ch.waves[state.waveCursor++];
      for (const id of adaptEnemyWave(wave.units)) state.enemyQueue.push({ id, boss: false });
    }

    // Adaptive Enemy Tech Catch-Up: if player surges ahead in Era & presses enemy castle, enemy accelerates its next evolution so battles stay Era-vs-Era!
    if (state.player.era > e.era && e.era < state.maxEra) {
      const ahead = state.player.era - e.era;
      const underPressure = e.hp < e.maxHp * 0.88;
      if (ahead >= 2 || (ahead >= 1 && underPressure)) {
        state.enemyCatchupTimer = (state.enemyCatchupTimer || 12.0) - dt * (ahead >= 2 ? 1.8 : 1.0);
        if (state.enemyCatchupTimer <= 0) {
          state.enemyCatchupTimer = 14.0;
          e.era = Math.min(state.maxEra, e.era + 1);
          e.castlePop = 1.0;
          const newEraCn = ERAS[e.era] ? ERAS[e.era].cn : '新时代';
          addVfx(state, 'evoBurst', FIELD.rightCastleX, FIELD.roadTop - 15, { life: 0.9, color: '#ff595e' });
          addShake(state, 9);
          showBanner(state, `敌军紧急进化 · ${newEraCn}！`, '#ff6b6b', 2.6);
          AUDIO.play('evolve');
          // Dispatch immediate era vanguard + ranged counter-pair!
          const curDef = ERAS[e.era];
          if (curDef && curDef.units) {
            state.enemyQueue.push({ id: curDef.units[0].id, boss: false });
            state.enemyQueue.push({ id: curDef.units[1].id, boss: false });
          }
        }
      }
    } else {
      state.enemyCatchupTimer = 12.0;
    }

    // Continuous Skirmisher Trickle Pressure (keeps battlefield lively with brisk 7-9s enemy spawns!)
    const activeEnemies = state.units.filter(u => u.side === 'enemy' && !u.dead).length;
    const eEraDef = ERAS[e.era];
    if (eEraDef && eEraDef.units && state.time > 9) {
      state.enemyTrickleTimer = (state.enemyTrickleTimer ?? 9.0) - dt;
      if (state.enemyTrickleTimer <= 0) {
        const baseInterval = Math.max(6.2, 9.6 - e.era * 0.45) * (state.hardMode ? 0.88 : 1.0);
        state.enemyTrickleTimer = baseInterval;
        const trickleCap = e.era === 0 ? 2 : 5;
        if (activeEnemies <= trickleCap && state.enemyQueue.length < 4) {
          const r = Math.random();
          const heavyCutoff = e.era === 0 ? 1.0 : 0.88;
          const pick = r < 0.52 ? eEraDef.units[0].id : r < heavyCutoff ? eEraDef.units[1].id : eEraDef.units[2].id;
          state.enemyQueue.push({ id: pick, boss: false });
        }
      }

      // Reactive Castle Defense: if player pushes deep into enemy half and outnumbers defenders, dispatch immediate counter-squad!
      state.enemyDefenseCd = Math.max(0, (state.enemyDefenseCd || 0) - dt);
      if (state.enemyDefenseCd <= 0 && activeEnemies < 10 && state.enemyQueue.length < 4) {
        const deepAttackers = state.units.filter(u => u.side === 'player' && !u.dead && u.x > FIELD.width * 0.64).length;
        if (deepAttackers >= 3 && deepAttackers > activeEnemies + 1) {
          state.enemyDefenseCd = state.hardMode ? 9.5 : 11.5;
          const counter = adaptEnemyWave([eEraDef.units[0].id, eEraDef.units[1].id]);
          for (const id of counter) state.enemyQueue.push({ id, boss: false });
        }
      }
    }

    if (state.waveCursor >= ch.waves.length) {
      state.enemyContinuousTimer -= dt;
      if (state.enemyContinuousTimer <= 0) {
        state.enemyContinuousTimer = state.hardMode ? 8.2 : 9.8;
        for (const id of adaptEnemyWave(ch.endlessWave)) state.enemyQueue.push({ id, boss: false });
      }
    }

    state.enemyQueueTimer = Math.max(0, state.enemyQueueTimer - dt);
    if (state.enemyQueue.length > 0 && state.enemyQueueTimer <= 0) {
      if (activeEnemies < 24) {
        const next = state.enemyQueue.shift();
        spawnUnit(state, 'enemy', next.id, next.boss);
        state.enemyQueueTimer = (next.boss ? 1.1 : 0.62) * (state.hardMode ? 0.86 : 1.0);
      }
    }

    // Enemy Telegraphed Era-Matched Special Barrage (Stone boulders / Bronze-Sengoku arrows / Gunpowder cannon!)
    state.enemySpecialTimer -= dt;
    if (state.enemySpecialTimer <= 0) {
      state.enemySpecialTimer = (ch.enemySpecialInterval || 42) * (state.hardMode ? 0.88 : 1.0);
      const allies = state.units.filter(u => u.side === 'player' && !u.dead);
      if (allies.length >= 2) {
        allies.sort((a, b) => b.x - a.x);
        const focus = allies[Math.min(1, allies.length - 1)];
        const count = 3;
        const bKind = e.era === 0 ? 'boulder' : (e.era <= 2 ? 'arrows' : 'cannon');
        const bText = bKind === 'boulder'
          ? '⚠ 敌军滚石齐掷预警！'
          : bKind === 'arrows'
            ? '⚠ 敌军箭雨覆盖预警！'
            : '⚠ 敌军黑火药炮击预警！';
        showBanner(state, bText, '#ff6b6b', 2.2);
        AUDIO.play('warn');
        for (let i = 0; i < count; i++) {
          state.enemyWarnings.push({
            kind: bKind,
            x: Math.max(FIELD.leftCastleX + 180, Math.min(FIELD.rightCastleX - 180, focus.x + (i - 1) * 95)),
            y: FIELD.roadTop + 44 + Math.random() * (FIELD.roadBottom - FIELD.roadTop - 56),
            radius: 68,
            timer: 2.5 + i * 0.25,
            maxTimer: 2.5 + i * 0.25,
            dmg: 45 + e.era * 24,
          });
        }
      }
    }
  }

  function step(state, rawDt) {
    const dt = Math.min(0.05, rawDt);
    if (state.phase !== 'playing') {
      state.shake = Math.max(0, state.shake - dt * 32);
      updateVisualLists(state, dt);
      return;
    }

    state.shake = Math.max(0, state.shake - dt * 38);

    if (state.hitstop > 0) {
      state.hitstop = Math.max(0, state.hitstop - dt);
      updateVisualLists(state, dt * 0.25);
      return;
    }

    state.time += dt;

    const p = state.player;
    const towerBonus = (state.centerTower && state.centerTower.owner === 'player') ? 1.35 : 1.0;
    const income = INCOME_LEVELS[p.incomeLevel].rate * state.chapter.incomeMult * towerBonus;
    p.energy = Math.min(9999, p.energy + income * dt);
    if (p.era < state.maxEra && ERAS[p.era].evoXpNeeded !== null) {
      p.xp = Math.min(ERAS[p.era].evoXpNeeded, p.xp + 0.55 * state.chapter.xpMult * dt);
    }

    for (let i = 0; i < 3; i++) {
      if (p.unitCooldowns[i] > 0) p.unitCooldowns[i] = Math.max(0, p.unitCooldowns[i] - dt);
    }
    p.specialCooldown = Math.max(0, p.specialCooldown - dt);
    p.hasteTimer = Math.max(0, p.hasteTimer - dt);
    state.aegisTimer = Math.max(0, (state.aegisTimer || 0) - dt);
    state.enemyMoraleBroken = Math.max(0, (state.enemyMoraleBroken || 0) - dt);
    p.castlePop = Math.max(0, p.castlePop - dt * 2.2);
    p.castleHitFlash = Math.max(0, p.castleHitFlash - dt);
    p.castleAlertTimer = Math.max(0, (p.castleAlertTimer || 0) - dt);

    state.enemy.castlePop = Math.max(0, state.enemy.castlePop - dt * 2.2);
    state.enemy.castleHitFlash = Math.max(0, state.enemy.castleHitFlash - dt);

    if (state.banner) {
      state.banner.timer -= dt;
      if (state.banner.timer <= 0) state.banner = null;
    }
    if (state.eraWave) {
      state.eraWave.progress += dt * 0.85;
      if (state.eraWave.progress >= 1.15) state.eraWave = null;
    }

    // Smooth camera ease if target set (supports negative/extended camTargetX on narrow cover viewports!)
    if (state.camTargetX !== null) {
      const targetX = state.camTargetX;
      state.camX += (targetX - state.camX) * Math.min(1, dt * 9);
      if (Math.abs(targetX - state.camX) < 1) {
        state.camX = targetX;
        state.camTargetX = null;
      }
    }

    updateEnemyDirector(state, dt);
    updateTurrets(state, 'player', dt);
    updateTurrets(state, 'enemy', dt);
    updateStageGimmicks(state, dt);

    // Update Pending Meta-Special Strikes (Britain Naval Broadside / India Monsoon Thunder)
    for (let i = state.pendingStrikes.length - 1; i >= 0; i--) {
      const sk = state.pendingStrikes[i];
      sk.delay -= dt;
      if (sk.delay > 0) continue;
      if (sk.kind === 'lightning') {
        addVfx(state, 'lightning', sk.x, sk.y, { life: 0.36, color: '#8ef2ff' });
        addShake(state, 7);
        AUDIO.play('heavyHit');
      } else {
        spawnExplosion(state, sk.x, sk.y, sk.radius * 0.85, true);
        AUDIO.play('explosion');
      }
      for (const u of state.units) {
        if (u.side !== 'enemy' || u.dead) continue;
        if (Math.hypot(u.x - sk.x, (u.y - sk.y) * 1.3) <= sk.radius) {
          applyDamageToUnit(state, u, sk.dmg, 1, sk.kb || 85, true, Boolean(sk.ap), 'ranged', { ranged: true, stagger: sk.stagger || 0 });
        }
      }
      if (Math.abs(FIELD.rightCastleX - 45 - sk.x) <= sk.radius) {
        applyDamageToCastle(state, 'enemy', Math.round(sk.dmg * 0.25), FIELD.rightCastleX - 45, sk.y - 20);
      }
      state.pendingStrikes.splice(i, 1);
    }

    // Update Ukiyo-e Ink Wave meta special!
    for (let i = state.inkWaves.length - 1; i >= 0; i--) {
      const wv = state.inkWaves[i];
      wv.x += wv.speed * dt;
      for (const u of state.units) {
        if (u.side !== 'enemy' || u.dead || wv.hitIds.includes(u.uid)) continue;
        if (Math.abs(u.x - wv.x) < 62) {
          wv.hitIds.push(u.uid);
          applyDamageToUnit(state, u, wv.dmg, 1, wv.knockback, true, true);
        }
      }
      if (wv.x > FIELD.rightCastleX - 40 && !wv.hitCastle) {
        wv.hitCastle = true;
        applyDamageToCastle(state, 'enemy', Math.round(wv.dmg * 0.25), FIELD.rightCastleX - 45, FIELD.roadTop + 20);
      }
      if (wv.x > FIELD.width + 120) state.inkWaves.splice(i, 1);
    }

    // Update Enemy Telegraphed Barrage Warnings
    for (let i = state.enemyWarnings.length - 1; i >= 0; i--) {
      const w = state.enemyWarnings[i];
      w.timer -= dt;
      if (w.timer <= 0) {
        if (w.kind === 'boulder') {
          addVfx(state, 'groundSlam', w.x, w.y, { radius: w.radius * 0.85, life: 0.34, color: '#d8b47c' });
          spawnDust(state, w.x, w.y, 10, '#e2cca4');
          addShake(state, 7);
          AUDIO.play('heavyHit');
        } else if (w.kind === 'arrows') {
          addVfx(state, 'spark', w.x, w.y - 12, { size: 36, life: 0.28, color: '#f2c262' });
          spawnDust(state, w.x, w.y, 6, '#e8d4ac');
          addShake(state, 4.5);
          AUDIO.play('arrow');
        } else {
          spawnExplosion(state, w.x, w.y, w.radius, false);
          AUDIO.play('explosion');
        }
        for (const u of state.units) {
          if (u.side !== 'player' || u.dead) continue;
          if (Math.hypot(u.x - w.x, (u.y - w.y) * 1.3) <= w.radius) {
            applyDamageToUnit(state, u, w.dmg, -1, 75, true, false, 'ranged', { ranged: true });
          }
        }
        state.enemyWarnings.splice(i, 1);
      }
    }

    const weatherSpeedBonus = (state.weather && state.weather.phase === 'tailwind') ? 1.22 : 1.0;
    const playerHaste = (p.hasteTimer > 0 ? 1.45 : 1.0) * weatherSpeedBonus;
    const enemySpeedMult = (state.enemyMoraleBroken || 0) > 0 ? 0.75 : 1.0;

    // Update Units
    for (const u of state.units) {
      u.hitFlash = Math.max(0, u.hitFlash - dt);
      u.attackAnim = Math.max(0, u.attackAnim - dt);

      // Regenerating Barrier Shield (Surreal Era!)
      if (!u.dead && u.maxShield > 0 && u.shield < u.maxShield) {
        if (u.shieldRegenDelay > 0) u.shieldRegenDelay = Math.max(0, u.shieldRegenDelay - dt);
        else u.shield = Math.min(u.maxShield, u.shield + u.maxShield * 0.14 * dt);
      }

      if (u.z > 0 || u.vz !== 0) {
        u.z += u.vz * dt;
        u.vz -= 780 * dt;
        if (u.z <= 0) {
          u.z = 0;
          u.vz = u.dead && Math.abs(u.vz) > 90 ? -u.vz * 0.35 : 0;
        }
      }
      if (Math.abs(u.vx) > 2) {
        u.x += u.vx * dt;
        u.vx *= Math.pow(0.012, dt);
      } else {
        u.vx = 0;
      }

      u.x = Math.max(FIELD.leftCastleX + 20, Math.min(FIELD.rightCastleX - 20, u.x));

      if (u.dead) {
        u.isMoving = false;
        u.deadTimer -= dt;
        u.tumbleAngle += u.tumbleSpeed * dt;
        continue;
      }

      const haste = u.side === 'player' ? playerHaste : enemySpeedMult;
      u.idlePhase += dt * 3.2 * haste;
      u.attackTimer = Math.max(0, u.attackTimer - dt * haste);
      u.combatHold = Math.max(0, (u.combatHold || 0) - dt);

      if (u.windup > 0) {
        u.isMoving = false;
        u.engaged = true;
        u.combatHold = 0.36;
        u.windup -= dt * haste;
        if (u.windup <= 0) releaseUnitAttack(state, u);
        continue;
      }

      const enemySide = u.side === 'player' ? 'enemy' : 'player';
      let target = null;
      let bestScore = Infinity;
      for (const other of state.units) {
        if (other.side !== enemySide || other.dead) continue;
        const dx = (other.x - u.x) * u.dir;
        if (dx < -35) continue;
        const dist = Math.hypot(other.x - u.x, (other.y - u.y) * 0.85);
        if (dist < bestScore) {
          bestScore = dist;
          target = other;
        }
      }

      const enemyCastleX = u.side === 'player' ? FIELD.rightCastleX - 58 : FIELD.leftCastleX + 58;
      const distToCastle = Math.abs(enemyCastleX - u.x);

      const isRangedRole = u.def.role === 'ranged' || u.def.range >= 140;
      // Combat engagement hysteresis (+18px X, +14px Y) prevents 30fps walk<->combat flicker from knockback or spacing!
      const hystX = (u.engaged || u.combatHold > 0) ? 18 : 0;
      const hystY = (u.engaged || u.combatHold > 0) ? 14 : 0;
      const yTol = (isRangedRole ? 165 : 56) + hystY;
      const inUnitRange = target && Math.abs(target.x - u.x) <= (u.def.range + hystX) && Math.abs(target.y - u.y) <= yTol;
      const inCastleRange = !inUnitRange && distToCastle <= (u.def.range + hystX);

      // Never snap back to walk sprite mid-strike follow-through!
      if (inUnitRange || inCastleRange || u.attackAnim > 0) {
        u.isMoving = false;
        if (inUnitRange || inCastleRange) {
          u.engaged = true;
          u.combatHold = 0.36;
        }
        // Strong readable lateral Y-lane separation so fighting armies form clean multi-row fronts (ZERO merged silhouettes!)
        for (const friend of state.units) {
          if (friend === u || friend.side !== u.side || friend.dead) continue;
          const dx = u.x - friend.x;
          const dy = u.y - friend.y;
          const d2 = dx * dx + dy * dy;
          if (d2 > 0.01 && d2 < 2400) {
            const d = Math.sqrt(d2);
            const push = ((49 - d) / 49) * 68 * dt;
            u.y += (Math.abs(dy) < 4 ? (u.uid > friend.uid ? 1 : -1) : (dy / d)) * push;
          } else if (d2 <= 0.01) {
            u.y += (u.uid % 2 === 0 ? 1 : -1) * 38 * dt;
          }
        }
        // Keep melee foes face-to-face while strictly clamping minGap <= u.def.range - 10 (NEVER pushes unit out of its own range!)
        if (target && !isRangedRole && inUnitRange) {
          const gap = (target.x - u.x) * u.dir;
          const rawMinGap = (u.def.role === 'heavy' || target.def.role === 'heavy') ? 46 : 36;
          const minGap = Math.min(Math.max(24, u.def.range - 10), rawMinGap);
          if (gap < minGap && gap > -18) {
            u.x -= u.dir * (minGap - gap) * Math.min(1, dt * 5);
          }
        }
        u.y = Math.max(FIELD.roadTop + 40, Math.min(FIELD.roadBottom - 10, u.y));

        if ((inUnitRange || inCastleRange) && u.attackTimer <= 0) {
          const wDur = u.def.weapon === 'sling' ? 0.32
            : u.def.weapon === 'bow' ? 0.30
            : u.def.weapon === 'bomb' ? 0.28
            : (u.def.role === 'heavy' || u.isBoss) ? 0.28 : 0.20;
          u.windupMax = wDur;
          u.windup = wDur;
          u.attackTimer = u.def.rate;
          u.pendingTargetUid = inUnitRange ? target.uid : null;
          u.pendingTargetCastle = inCastleRange;
        }
      } else {
        u.engaged = false;
        // Stay in grounded combat stance during brief knockback, combatHold (<0.36s), or tiny step-in (<range+26) to guarantee ZERO walk<->combat flicker!
        const knockedBack = (u.vx * u.dir) < -6;
        const nearTarget = target && Math.abs(target.x - u.x) <= (u.def.range + 26) && Math.abs(target.y - u.y) <= (yTol + 18);
        u.isMoving = !knockedBack && u.combatHold <= 0 && !nearTarget;
        u.x += u.dir * u.def.speed * haste * dt;
        const prevPhase = u.walkPhase;
        if (u.isMoving) {
          u.walkPhase += dt * (u.def.speed * haste * 0.145);
          if (Math.floor(prevPhase / Math.PI) !== Math.floor(u.walkPhase / Math.PI) && u.z <= 1 && Math.random() < 0.45) {
            spawnDust(state, u.x - u.dir * 8, u.y + 2, 1, '#eed8b0');
          }
        }

        if (target && !isRangedRole && Math.abs(target.x - u.x) < 190) {
          const dy = target.y - u.y;
          u.y += Math.sign(dy) * Math.min(Math.abs(dy), 72 * dt);
        } else if (typeof u.targetY === 'number') {
          // Smoothly fan out from the castle doorway onto the unit's assigned road lane!
          const dy = u.targetY - u.y;
          if (Math.abs(dy) > 1.5) {
            u.y += Math.sign(dy) * Math.min(Math.abs(dy), 58 * dt);
          }
        }

        for (const friend of state.units) {
          if (friend === u || friend.side !== u.side || friend.dead) continue;
          const dx = u.x - friend.x;
          const dy = u.y - friend.y;
          const d2 = dx * dx + dy * dy;
          if (d2 > 0.1 && d2 < 2300) {
            const d = Math.sqrt(d2);
            u.x += (dx / d) * 26 * dt;
            u.y += (Math.abs(dy) < 4 ? (u.uid > friend.uid ? 1 : -1) : (dy / d)) * 62 * dt;
          }
        }
        u.y = Math.max(FIELD.roadTop + 40, Math.min(FIELD.roadBottom - 10, u.y));
      }
    }

    state.units = state.units.filter(u => !u.dead || u.deadTimer > 0);

    // Update Projectiles
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const pr = state.projectiles[i];
      pr.elapsed += dt;
      const t = Math.min(1, pr.elapsed / pr.travel);
      const prevX = pr.x ?? pr.startX;
      const prevScreenY = (pr.y ?? pr.startY) - (pr.z ?? pr.startZ);
      const px = pr.startX + (pr.tx - pr.startX) * t;
      const py = pr.startY + (pr.ty - pr.startY) * t;
      const pz = pr.startZ * (1 - t) + Math.sin(t * Math.PI) * pr.arc;
      const curScreenY = py - pz;
      if (Math.hypot(px - prevX, curScreenY - prevScreenY) > 0.5) {
        pr.angle = Math.atan2(curScreenY - prevScreenY, px - prevX);
      }
      pr.x = px;
      pr.y = py;
      pr.z = pz;

      if ((pr.weapon === 'cannon' || pr.weapon === 'bomb' || pr.weapon === 'inkwave') && Math.random() < 0.68) {
        const isFuseEmber = pr.weapon === 'bomb' && Math.random() < 0.52;
        state.particles.push({
          kind: isFuseEmber ? 'spark' : 'smoke',
          x: px,
          y: py - pz,
          vx: -pr.dir * 18 + (isFuseEmber ? (Math.random() - 0.5) * 30 : 0),
          vy: -14 + (isFuseEmber ? -18 : 0),
          size: isFuseEmber ? 3.5 : (pr.weapon === 'cannon' ? 9 : 6),
          color: isFuseEmber ? '#ffad42' : (pr.weapon === 'inkwave' ? '#6ee7df' : '#f5ead6'),
          life: isFuseEmber ? 0.22 : 0.3,
          maxLife: isFuseEmber ? 0.22 : 0.3,
        });
      }

      const enemySide = pr.side === 'player' ? 'enemy' : 'player';
      if (pr.pierce > 0 && t > 0.12 && t < 0.96) {
        for (const u of state.units) {
          if (u.side !== enemySide || u.dead || pr.hitIds.includes(u.uid)) continue;
          if (Math.abs(u.x - px) < 30 && Math.abs(u.y - py) < 46 && pz < 85) {
            pr.hitIds.push(u.uid);
            applyDamageToUnit(state, u, pr.dmg, pr.dir, pr.knockback, true, pr.armorPierce, pr.attackerRole, { ranged: true });
            AUDIO.play('hit');
            pr.pierce--;
            if (pr.pierce <= 0) break;
          }
        }
      }

      if (t >= 1) {
        if (pr.weapon === 'inkwave') {
          addVfx(state, 'inkBurst', pr.tx, pr.ty - 14, { radius: Math.min(115, pr.splash || 85), color: pr.side === 'player' ? '#4ecdc4' : '#d6453a', life: 0.42 });
          addShake(state, 5.5);
          AUDIO.play('heavyHit');
        } else if (pr.weapon === 'cannon' || pr.weapon === 'bomb') {
          spawnExplosion(state, pr.tx, pr.ty, Math.min(96, pr.splash || 76), pr.weapon === 'cannon');
          AUDIO.play('explosion');
        } else if (pr.weapon === 'catapult') {
          spawnDust(state, pr.tx, pr.ty, 8, '#edd5ad');
          addShake(state, 5);
          AUDIO.play('heavyHit');
        }

        const enemyCastleX = pr.side === 'player' ? FIELD.rightCastleX - 45 : FIELD.leftCastleX + 45;
        if (pr.splash > 0) {
          for (const u of state.units) {
            if (u.side !== enemySide || u.dead) continue;
            if (Math.hypot(u.x - pr.tx, (u.y - pr.ty) * 1.25) <= pr.splash) {
              applyDamageToUnit(state, u, pr.dmg, pr.dir, pr.knockback, true, pr.armorPierce, pr.attackerRole, { ranged: true });
            }
          }
          if (Math.abs(enemyCastleX - pr.tx) <= pr.splash + 20) {
            applyDamageToCastle(state, enemySide, pr.dmg * 0.72, enemyCastleX, pr.ty - 20);
          }
        } else {
          let hit = null;
          let best = 48;
          for (const u of state.units) {
            if (u.side !== enemySide || u.dead || pr.hitIds.includes(u.uid)) continue;
            const d = Math.hypot(u.x - pr.tx, (u.y - pr.ty) * 1.2);
            if (d < best) {
              best = d;
              hit = u;
            }
          }
          if (hit) {
            applyDamageToUnit(state, hit, pr.dmg, pr.dir, pr.knockback, pr.weapon === 'musket' || pr.weapon === 'ballista' || pr.weapon === 'inkbolt', pr.armorPierce, pr.attackerRole, { ranged: true });
            if (pr.weapon === 'sling') spawnDust(state, pr.tx, pr.ty, 3, '#dec8a0');
            if (pr.weapon !== 'musket') AUDIO.play('hit');
          } else if (Math.abs(enemyCastleX - pr.tx) <= 55) {
            applyDamageToCastle(state, enemySide, pr.dmg * 0.78, enemyCastleX, pr.ty - 20);
          }
        }
        state.projectiles.splice(i, 1);
      }
    }

    updateVisualLists(state, dt);
  }

  // ---- Update All 5 Signature Country Stage Gimmicks ----
  function updateStageGimmicks(state, dt) {
    // 1. Britain: Contested Center Steam Watchtower (x = 880)
    if (state.centerTower) {
      const tw = state.centerTower;
      if (tw.recoil > 0) tw.recoil = Math.max(0, tw.recoil - dt * 4);
      let pNear = 0, eNear = 0;
      for (const u of state.units) {
        if (u.dead) continue;
        if (Math.abs(u.x - tw.x) <= 135) {
          if (u.side === 'player') pNear++; else eNear++;
        }
      }
      const net = pNear - eNear;
      if (net !== 0) {
        const prevOwner = tw.owner;
        tw.capture = Math.max(-100, Math.min(100, tw.capture + Math.sign(net) * Math.min(3, Math.abs(net)) * 22 * dt));
        if (tw.capture >= 100 && prevOwner !== 'player') {
          tw.owner = 'player';
          showBanner(state, '占领中路蒸汽哨塔！+35% 军费 & 炮火支援！', '#7bf1a8', 2.6);
          AUDIO.play('build');
        } else if (tw.capture <= -100 && prevOwner !== 'enemy') {
          tw.owner = 'enemy';
          showBanner(state, '⚠ 敌军夺取中路蒸汽哨塔！', '#ff6b6b', 2.4);
          AUDIO.play('warn');
        }
      }
      if (tw.owner !== 'neutral') {
        tw.fireCd -= dt;
        if (tw.fireCd <= 0) {
          const targetSide = tw.owner === 'player' ? 'enemy' : 'player';
          const dir = tw.owner === 'player' ? 1 : -1;
          let best = null, bestD = 470;
          for (const u of state.units) {
            if (u.side !== targetSide || u.dead) continue;
            const d = (u.x - tw.x) * dir;
            if (d > 20 && d < bestD) { best = u; bestD = d; }
          }
          if (best) {
            tw.fireCd = tw.owner === 'player' ? 1.55 : 1.95;
            tw.recoil = 1.0;
            const dmg = tw.owner === 'player' ? (32 + state.player.era * 16) : (22 + state.enemy.era * 12);
            state.projectiles.push({
              side: tw.owner, dir, weapon: 'cannon',
              startX: tw.x + dir * 20, startY: tw.y + 4, startZ: 74,
              tx: best.x, ty: best.y, arc: 48, elapsed: 0, travel: Math.max(0.18, bestD / 760),
              dmg, splash: 58, pierce: 0, armorPierce: true, knockback: 48, hitIds: [],
            });
            addVfx(state, 'muzzle', tw.x + dir * 24, tw.y - 68, { dir, scale: 1.2, life: 0.16 });
            AUDIO.play('cannon');
          }
        }
      }
    }

    // 2. India: Monsoon Weather Cycle (Tailwind -> Storm + Lightning -> Clear)
    if (state.weather) {
      const w = state.weather;
      w.timer -= dt;
      if (w.timer <= 0) {
        if (w.phase === 'tailwind') {
          w.phase = 'storm'; w.timer = 18; w.strikeCd = 3.2;
          showBanner(state, '⛈ 季风雷暴降临！天雷劈击孤军！', '#80d8ff', 2.5);
          AUDIO.play('warn');
        } else if (w.phase === 'storm') {
          w.phase = 'clear'; w.timer = 14;
        } else {
          w.phase = 'tailwind'; w.timer = 18;
          showBanner(state, '🌬 顺风季风吹起！我军移速攻速 +22%！', '#ffe078', 2.4);
          AUDIO.play('upgrade');
        }
      }
      if (w.phase === 'storm') {
        w.strikeCd -= dt;
        if (w.strikeCd <= 0) {
          w.strikeCd = 4.6;
          // Strike a random enemy (70%) or exposed unit on the field!
          const pool = state.units.filter(u => !u.dead && u.x > 260 && u.x < FIELD.width - 260);
          const enemies = pool.filter(u => u.side === 'enemy');
          const tgt = (enemies.length && Math.random() < 0.72)
            ? enemies[Math.floor(Math.random() * enemies.length)]
            : pool[Math.floor(Math.random() * pool.length)];
          if (tgt) {
            addVfx(state, 'lightning', tgt.x, tgt.y, { life: 0.34, color: '#9ef0ff' });
            addShake(state, 5.5);
            AUDIO.play('heavyHit');
            applyDamageToUnit(state, tgt, 52 + state.player.era * 22, tgt.side === 'enemy' ? 1 : -1, 45, true, true, 'ranged', { ranged: true, stagger: 0.9 });
          }
        }
      }
    }

    // 3. Italy: Roman Centurion Boss Morale Shield Aura
    if (state.gimmick === 'testudo' && (state.enemyMoraleBroken || 0) <= 0) {
      const bosses = state.units.filter(u => u.side === 'enemy' && !u.dead && u.isBoss);
      if (bosses.length > 0) {
        for (const b of bosses) {
          for (const ally of state.units) {
            if (ally.side !== 'enemy' || ally.dead) continue;
            if (Math.hypot(ally.x - b.x, ally.y - b.y) <= 175) {
              const cap = ally.isBoss ? 140 : 65;
              if ((ally.maxShield || 0) < cap) ally.maxShield = cap;
              ally.shield = Math.min(ally.maxShield, (ally.shield || 0) + 18 * dt);
            }
          }
        }
      }
    }

    // 4. Egypt: Clickable Sun Obelisk & Resurrecting Sand Wisps
    if (state.obelisk) {
      const ob = state.obelisk;
      if (ob.beamTimer > 0) ob.beamTimer = Math.max(0, ob.beamTimer - dt);
      if (!ob.ready) {
        ob.charge = Math.min(ob.maxCharge, ob.charge + dt);
        if (ob.charge >= ob.maxCharge) {
          ob.ready = true;
          addPopup(state, ob.x, ob.y - 98, '方尖碑就绪!点击激活', '#ffe066', 15);
          AUDIO.play('ink_chime');
        }
      }
      for (let i = state.sandWisps.length - 1; i >= 0; i--) {
        const w = state.sandWisps[i];
        w.timer -= dt;
        if (w.timer <= 0) {
          state.sandWisps.splice(i, 1);
          const rev = spawnUnit(state, 'enemy', w.unitId, false);
          if (rev) {
            rev.x = w.x;
            rev.y = w.y;
            rev.targetY = w.y;
            rev.isRevenant = true;
            rev.maxHp = Math.max(28, Math.round(rev.maxHp * 0.40));
            rev.hp = rev.maxHp;
            addPopup(state, rev.x, rev.y - 54, '沙灵复生!', '#f4ba52', 13);
            addVfx(state, 'spark', rev.x, rev.y - 24, { size: 22, life: 0.28, color: '#f4ba52' });
          }
        }
      }
    }

    // 5. America: Interactive Parachute Supply Crates
    if (state.gimmick === 'airdrop_blitz') {
      state.supplyTimer -= dt;
      if (state.supplyTimer <= 0 && state.supplyDrops.length < 2) {
        state.supplyTimer = 18;
        state.supplyCounter = (state.supplyCounter || 0) + 1;
        const reward = state.supplyCounter % 2 === 1 ? 'gold' : 'haste';
        state.supplyDrops.push({
          x: 420 + Math.random() * 680,
          y: FIELD.roadTop + 56 + Math.random() * 44,
          z: 340,
          reward,
          amount: 165 + state.player.era * 25,
          life: 16,
        });
        AUDIO.play('ink_chime');
      }
      for (let i = state.supplyDrops.length - 1; i >= 0; i--) {
        const cr = state.supplyDrops[i];
        if (cr.z > 0) {
          cr.z = Math.max(0, cr.z - 68 * dt);
        } else {
          cr.life -= dt;
          // Auto-collect if any friendly unit marches into the landed supply crate!
          const picker = state.units.find(u => u.side === 'player' && !u.dead && Math.abs(u.x - cr.x) < 58);
          if (picker) {
            collectSupplyDrop(state, i);
            continue;
          }
          if (cr.life <= 0) state.supplyDrops.splice(i, 1);
        }
      }
    }
  }

  function updateVisualLists(state, dt) {
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.pow(0.25, dt);
      if (pt.kind === 'spark') pt.vy += 260 * dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.confetti.length - 1; i >= 0; i--) {
      const cf = state.confetti[i];
      cf.life -= dt;
      cf.x += cf.vx * dt;
      cf.y += cf.vy * dt;
      cf.vx *= Math.pow(0.6, dt);
      cf.rot += cf.vrot * dt;
      if (cf.life <= 0 || cf.y > FIELD.height + 40) state.confetti.splice(i, 1);
    }
    for (let i = state.vfx.length - 1; i >= 0; i--) {
      const v = state.vfx[i];
      v.age += dt;
      if (v.age >= v.life) state.vfx.splice(i, 1);
    }
    for (let i = state.popups.length - 1; i >= 0; i--) {
      const pop = state.popups[i];
      pop.life -= dt;
      pop.y += pop.vy * dt;
      pop.vy *= Math.pow(0.2, dt);
      if (pop.life <= 0) state.popups.splice(i, 1);
    }
  }

  function computeStars(state) {
    if (state.phase !== 'victory') return 0;
    const hpRatio = state.player.hp / state.player.maxHp;
    if (hpRatio >= 0.7) return 3;
    if (hpRatio >= 0.35) return 2;
    return 1;
  }

  return {
    createState,
    step,
    deployUnit,
    upgradeIncome,
    getNextRackExpansion,
    expandTurretRack,
    getTurretStats,
    getTurretUpgradeCost,
    getTurretSellRefund,
    buildTurret,
    upgradeTurret,
    sellTurret,
    getTurretAction,
    getTurretCost,
    buildOrUpgradeTurret,
    canEvolve,
    evolvePlayer,
    triggerSpecial,
    interactBattlefield,
    spawnUnit,
    computeStars,
  };
})();

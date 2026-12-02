// Real-time 2.5D combat simulation engine with chapters, bosses, Lv.2 turrets, knockback & hitstop
window.EVO_ENGINE = (() => {
  'use strict';

  const { FIELD, ERAS, INCOME_LEVELS, CHAPTERS, getUnitDef } = window.EVO_DATA;
  const AUDIO = window.EVO_AUDIO;

  function createState(chapterIndex = 0, opts = null) {
    const ch = CHAPTERS[chapterIndex] || CHAPTERS[0];
    const cfg = opts || {};
    const startEra = Math.max(0, Math.min(ERAS.length - 1, Number(cfg.startEra) || 0));
    const maxEra = cfg.maxEra !== undefined
      ? Math.max(startEra, Math.min(ERAS.length - 1, Number(cfg.maxEra)))
      : ERAS.length - 1;
    const hardMode = Boolean(cfg.hardMode);
    const halfScale = maxEra < ERAS.length - 1 ? 0.80 : 1.0;
    const enemyHp = Math.round(ch.enemyHp * halfScale * (hardMode ? 1.18 : 1.0));
    const startEnergy = startEra >= 1 ? Math.max(ch.startEnergy, 75) : ch.startEnergy;
    const enemyStartEra = Math.min(maxEra, Math.max(ch.enemyStartEra, startEra));
    return {
      chapterIndex: ch.id,
      chapter: ch,
      startEra,
      maxEra,
      hardMode,
      time: 0,
      phase: 'title', // 'title' | 'playing' | 'paused' | 'victory' | 'defeat'
      hitstop: 0,
      shake: 0,
      banner: null,
      nextUid: 1,
      waveCursor: 0,
      eventCursor: 0,
      bossTriggeredByHp: false,
      enemyQueue: [],
      enemyQueueTimer: 0,
      enemyContinuousTimer: 0,
      hoverTurretRange: false,
      stats: {
        kills: 0,
        unitsSpawned: 0,
        evolutions: 0,
        bossesSlain: 0,
      },
      player: {
        era: startEra,
        hp: ch.playerHp,
        maxHp: ch.playerHp,
        energy: startEnergy,
        incomeLevel: 0,
        xp: 0,
        turretEra: -1, // -1 = none, 0 = catapult, 1 = ballista, 2 = cannon
        turretLevel: 0, // 0 = none, 1 = standard, 2 = fortified (double/heavy!)
        turretCooldown: 0,
        turretRecoil: 0,
        specialCooldown: 12,
        spawnCooldown: 0,
        castlePop: 0,
        castleHitFlash: 0,
      },
      enemy: {
        era: enemyStartEra,
        hp: enemyHp,
        maxHp: enemyHp,
        turretEra: ch.enemyStartTurret >= 0 ? Math.min(maxEra, ch.enemyStartTurret) : -1,
        turretLevel: ch.enemyStartTurret >= 0 ? 1 : 0,
        turretCooldown: 1.5,
        turretRecoil: 0,
        castlePop: 0,
        castleHitFlash: 0,
      },
      units: [],
      projectiles: [],
      skyStrikes: [],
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
    state.shake = Math.min(22, Math.max(state.shake, amount));
  }

  function addHitstop(state, seconds) {
    state.hitstop = Math.max(state.hitstop, seconds);
  }

  function addPopup(state, x, y, text, color = '#fff5cc', size = 18) {
    state.popups.push({
      x,
      y,
      vy: -52,
      text,
      color,
      size,
      life: 0.95,
      maxLife: 0.95,
    });
  }

  function addVfx(state, kind, x, y, extra = {}) {
    state.vfx.push({
      kind,
      x,
      y,
      age: 0,
      life: extra.life || 0.35,
      ...extra,
    });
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
    for (let i = 0; i < 90; i++) {
      state.confetti.push({
        x: FIELD.width * 0.15 + Math.random() * FIELD.width * 0.7,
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
    addShake(state, Math.min(14, radius * 0.14));
    if (showWord && Math.random() < 0.55) {
      addPopup(state, x, y - 55, 'BOOM!', '#ffbe0b', 22);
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
    // Never spawn enemies from eras higher than the stage's maxEra cap (e.g. Stage 1 Stone -> Bronze)!
    if (side === 'enemy' && baseDef.eraIndex > state.maxEra) {
      const capEra = ERAS[state.maxEra];
      const match = capEra.units.find(u => u.role === baseDef.role) || capEra.units[0];
      baseDef = getUnitDef(match.id) || baseDef;
    }
    const hardScale = (side === 'enemy' && state.hardMode) ? 1.08 : 1.0;
    const scaledBase = hardScale !== 1.0
      ? { ...baseDef, hp: Math.round(baseDef.hp * hardScale), dmg: Math.round(baseDef.dmg * 1.06) }
      : baseDef;
    const def = isBoss
      ? {
          ...scaledBase,
          name: `Boss ${scaledBase.name}`,
          hp: Math.round(scaledBase.hp * 2.8),
          dmg: Math.round(scaledBase.dmg * 1.45),
          scale: scaledBase.scale * 1.32,
          knockback: Math.round(scaledBase.knockback * 1.45),
          splash: Math.max(scaledBase.splash || 0, 75),
          xp: 90,
          bounty: 105,
        }
      : scaledBase;

    const isPlayer = side === 'player';
    // Step cleanly out of the ground gate arch (not elevated above doorway!)
    const x = isPlayer ? FIELD.leftCastleX + 68 : FIELD.rightCastleX - 68;
    const roadSpan = FIELD.roadBottom - FIELD.roadTop;
    const y = isBoss
      ? FIELD.roadTop + roadSpan * 0.5
      : FIELD.roadTop + 26 + Math.random() * (roadSpan - 52);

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
      z: 4,
      vx: isPlayer ? 28 : -28,
      vz: 48,
      hp: def.hp,
      maxHp: def.hp,
      attackTimer: 0.25,
      windup: 0,
      windupMax: 0.18,
      attackAnim: 0,
      attackAnimMax: 0.26,
      isMoving: false,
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

  // Player actions
  function deployUnit(state, slotIndex) {
    if (state.phase !== 'playing') return false;
    const p = state.player;
    const era = ERAS[p.era];
    const def = era.units[slotIndex];
    if (!def || p.energy < def.cost || p.spawnCooldown > 0) return false;
    const allyCount = state.units.filter(u => u.side === 'player' && !u.dead).length;
    if (allyCount >= 28) return false;

    p.energy -= def.cost;
    p.spawnCooldown = 0.26;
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
    addPopup(state, FIELD.leftCastleX + 24, FIELD.roadTop - 95, `Income Lv.${p.incomeLevel + 1}!`, '#7bf1a8', 19);
    AUDIO.play('upgrade');
    return true;
  }

  function getTurretAction(state) {
    const p = state.player;
    const eraTurret = ERAS[p.era].turret;
    if (p.turretEra < p.era) {
      const cost = p.turretEra >= 0 ? Math.round(eraTurret.cost * 0.75) : eraTurret.cost;
      return {
        mode: p.turretEra >= 0 ? 'UPG' : 'BUILD',
        name: eraTurret.name,
        cn: eraTurret.cn,
        cost,
        nextEra: p.era,
        nextLevel: 1,
      };
    }
    if (p.turretLevel < 2) {
      return {
        mode: 'LV.2',
        name: eraTurret.lv2Name,
        cn: eraTurret.lv2Cn,
        cost: eraTurret.lv2Cost,
        nextEra: p.era,
        nextLevel: 2,
      };
    }
    return null; // Maxed for current era!
  }

  function getTurretCost(state) {
    const act = getTurretAction(state);
    return act ? act.cost : null;
  }

  function buildOrUpgradeTurret(state) {
    if (state.phase !== 'playing') return false;
    const p = state.player;
    const act = getTurretAction(state);
    if (!act || p.energy < act.cost) return false;
    p.energy -= act.cost;
    p.turretEra = act.nextEra;
    p.turretLevel = act.nextLevel;
    p.turretCooldown = 0.3;
    p.turretRecoil = 1.0;
    // Place toast cleanly over castle roof, below top-left HP & Evolution bars!
    addPopup(state, FIELD.leftCastleX + 16, FIELD.roadTop - 108, `${act.name}!`, '#ffd166', 20);
    spawnDust(state, FIELD.leftCastleX, FIELD.roadTop - 95, 10, '#fff1d0');
    addShake(state, 5.5);
    AUDIO.play('build');
    return true;
  }

  function canEvolve(state) {
    const p = state.player;
    const era = ERAS[p.era];
    return p.era < state.maxEra && era.evoXpNeeded !== null && p.xp >= era.evoXpNeeded;
  }

  function evolvePlayer(state) {
    if (state.phase !== 'playing' || !canEvolve(state)) return false;
    const p = state.player;
    const needed = ERAS[p.era].evoXpNeeded;
    p.xp -= needed;
    p.era++;
    p.castlePop = 1.0;
    p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.22));
    p.specialCooldown = Math.min(p.specialCooldown, 4);
    state.stats.evolutions++;

    const newEra = ERAS[p.era];
    AUDIO.setBgmEra(p.era);
    addVfx(state, 'evoBurst', FIELD.leftCastleX, FIELD.roadTop - 15, { life: 0.95, color: newEra.accent });
    addShake(state, 16);
    addHitstop(state, 0.08);
    showBanner(state, `EVOLVED! ${newEra.name} (${newEra.cn})`, '#ffe066', 3.0);
    addPopup(state, FIELD.leftCastleX + 36, FIELD.roadTop - 115, `${newEra.name.toUpperCase()}!`, '#ffe066', 26);

    for (const u of state.units) {
      if (u.side === 'enemy' && !u.dead) {
        const dist = u.x - FIELD.leftCastleX;
        if (dist < 540) {
          const factor = 1 - dist / 540;
          applyDamageToUnit(state, u, 30 + p.era * 18, 1, 145 + factor * 165, true);
        }
      }
    }
    AUDIO.play('evolve');
    return true;
  }

  function triggerSpecial(state) {
    if (state.phase !== 'playing') return false;
    const p = state.player;
    if (p.specialCooldown > 0) return false;
    const era = ERAS[p.era];
    const spec = era.special;
    p.specialCooldown = spec.cooldown;

    showBanner(state, `${spec.name}! (${spec.cn})`, era.accent, 2.0);
    AUDIO.play('special');

    const enemies = state.units.filter(u => u.side === 'enemy' && !u.dead);
    for (let i = 0; i < spec.count; i++) {
      let tx, ty;
      if (enemies.length > 0 && Math.random() < 0.8) {
        const pick = enemies[Math.floor(Math.random() * enemies.length)];
        tx = Math.min(FIELD.rightCastleX - 30, Math.max(FIELD.leftCastleX + 120, pick.x + (Math.random() - 0.5) * 140));
        ty = FIELD.roadTop + 20 + Math.random() * (FIELD.roadBottom - FIELD.roadTop - 40);
      } else {
        tx = FIELD.leftCastleX + 220 + Math.random() * (FIELD.rightCastleX - FIELD.leftCastleX - 280);
        ty = FIELD.roadTop + 20 + Math.random() * (FIELD.roadBottom - FIELD.roadTop - 40);
      }
      state.skyStrikes.push({
        kind: spec.id,
        delay: i * (spec.id === 'arrows' ? 0.065 : 0.11),
        x: tx - 140,
        y: ty,
        z: 460 + Math.random() * 110,
        tx,
        ty,
        dmg: spec.dmg,
        knockback: spec.knockback,
        speed: spec.id === 'arrows' ? 940 : 720,
      });
    }
    return true;
  }

  function applyDamageToUnit(state, target, dmg, pushDir, knockback = 25, isHeavy = false) {
    if (target.dead) return;
    target.hp -= dmg;
    target.hitFlash = 0.14;

    const resist = target.isBoss ? 0.25 : target.def.role === 'heavy' ? 0.52 : 1.0;
    const kb = knockback * resist;
    if (kb > 8) {
      target.vx += pushDir * kb * 3.1;
      target.vz = Math.max(target.vz, Math.min(260, kb * 2.2));
    }

    addVfx(state, 'spark', target.x, target.y - 28 - target.z, {
      life: 0.22,
      size: isHeavy ? 30 : 16,
      color: isHeavy ? '#ffbe0b' : '#fff3b0',
    });

    if (isHeavy) {
      addHitstop(state, 0.032);
      addShake(state, 5.5);
      if (dmg >= 48 && Math.random() < 0.3) {
        addPopup(state, target.x, target.y - 68, 'SMASH!', '#ffdd57', 17);
      }
    }

    if (target.hp <= 0) {
      target.hp = 0;
      target.dead = true;
      target.deadTimer = 0.65;
      target.vx = pushDir * (145 + Math.random() * 85);
      target.vz = 175 + Math.random() * 75;
      target.tumbleSpeed = pushDir * (6.5 + Math.random() * 4.5);
      spawnDust(state, target.x, target.y, target.isBoss ? 14 : 5, '#f6e7c9');

      if (target.side === 'enemy') {
        state.stats.kills++;
        const p = state.player;
        const gainedBounty = Math.round(target.def.bounty);
        const gainedXp = Math.round(target.def.xp * state.chapter.xpMult);
        p.energy += gainedBounty;

        if (target.isBoss) {
          state.stats.bossesSlain++;
          showBanner(state, 'BOSS DEFEATED! +XP & ENERGY (统领已斩！)', '#7bf1a8', 2.4);
          spawnExplosion(state, target.x, target.y - 25, 92, false);
          AUDIO.play('upgrade');
        }

        if (p.era < state.maxEra && ERAS[p.era].evoXpNeeded !== null) {
          p.xp = Math.min(ERAS[p.era].evoXpNeeded, p.xp + gainedXp);
          addPopup(state, target.x, target.y - 44, `+${gainedXp} XP`, '#ffe066', target.isBoss ? 24 : 15);
        } else {
          addPopup(state, target.x, target.y - 44, `+${gainedBounty}`, '#80ed99', target.isBoss ? 24 : 15);
        }
      }
    }
  }

  function applyDamageToCastle(state, targetSide, dmg, impactX, impactY) {
    const camp = state[targetSide];
    camp.hp = Math.max(0, camp.hp - dmg);
    camp.castleHitFlash = 0.16;
    addShake(state, dmg > 45 ? 8 : 3.5);
    addVfx(state, 'spark', impactX, impactY, { life: 0.24, size: 22, color: '#ff9f1c' });
    spawnDust(state, impactX, impactY + 25, 4, '#ead4b0');

    if (camp.hp <= 0 && state.phase === 'playing') {
      state.phase = targetSide === 'enemy' ? 'victory' : 'defeat';
      spawnExplosion(state, targetSide === 'enemy' ? FIELD.rightCastleX : FIELD.leftCastleX, FIELD.roadTop - 10, 125, true);
      if (state.phase === 'victory') spawnConfetti(state);
      addShake(state, 20);
      AUDIO.stopBgm();
      AUDIO.play(state.phase === 'victory' ? 'win' : 'lose');
    } else if (targetSide === 'enemy' && !state.bossTriggeredByHp && camp.hp <= camp.maxHp * 0.55 && state.phase === 'playing') {
      // Battle-Cats style Last-Stand Boss Counterattack if player pushes enemy fortress below 55% HP early!
      const pendingBossWave = state.chapter.waves.slice(state.waveCursor).find(w => w.boss);
      if (pendingBossWave) {
        state.bossTriggeredByHp = true;
        showBanner(state, pendingBossWave.banner || '⚠ BOSS COUNTERATTACK! (敌军统领反扑！)', '#ff4d6d', 3.0);
        spawnUnit(state, 'enemy', pendingBossWave.boss, true);
        for (const id of pendingBossWave.units) state.enemyQueue.push({ id, boss: false });
        // Knock back close player troops at enemy gate to give the Boss dramatic entrance space!
        for (const u of state.units) {
          if (u.side === 'player' && !u.dead && FIELD.rightCastleX - u.x < 340) {
            u.vx -= 220;
            u.vz = Math.max(u.vz, 130);
          }
        }
        addShake(state, 12);
      }
    }
  }

  function releaseUnitAttack(state, u) {
    const enemySide = u.side === 'player' ? 'enemy' : 'player';
    const def = u.def;
    const isRanged = def.role === 'ranged' || def.weapon === 'bomb';
    u.attackAnimMax = def.role === 'heavy' || u.isBoss ? 0.34 : 0.26;
    u.attackAnim = u.attackAnimMax;

    let target = state.units.find(t => t.uid === u.pendingTargetUid && !t.dead);
    const enemyCastleX = u.side === 'player' ? FIELD.rightCastleX - 58 : FIELD.leftCastleX + 58;

    if (!isRanged) {
      const isHeavy = def.role === 'heavy' || u.isBoss;
      addVfx(state, 'slash', u.x + u.dir * 30, u.y - 32, {
        dir: u.dir,
        radius: isHeavy ? 48 : 32,
        color: u.side === 'player' ? '#ffdd57' : '#ff6b6b',
        life: 0.22,
      });

      if (def.splash) {
        let hitAny = false;
        const strikeX = u.x + u.dir * (def.range * 0.65);
        for (const t of state.units) {
          if (t.side === enemySide && !t.dead && Math.hypot(t.x - strikeX, (t.y - u.y) * 1.4) <= def.splash) {
            applyDamageToUnit(state, t, def.dmg, u.dir, def.knockback, true);
            hitAny = true;
          }
        }
        if (Math.abs(enemyCastleX - u.x) <= def.range + 28) {
          applyDamageToCastle(state, enemySide, def.dmg, enemyCastleX, u.y - 25);
          hitAny = true;
        }
        if (hitAny) AUDIO.play('heavyHit');
      } else {
        // Fallback retarget if original melee target died or was knocked back during windup!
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
          applyDamageToUnit(state, target, def.dmg, u.dir, def.knockback, isHeavy);
          AUDIO.play(isHeavy ? 'heavyHit' : 'hit');
        } else if (Math.abs(enemyCastleX - u.x) <= def.range + 28) {
          applyDamageToCastle(state, enemySide, def.dmg, enemyCastleX, u.y - 25);
          AUDIO.play('hit');
        }
      }
      return;
    }

    const tx = target ? target.x : enemyCastleX;
    const ty = target ? target.y : u.y;
    const dist = Math.max(40, Math.hypot(tx - u.x, ty - u.y));
    const travel = Math.max(0.1, dist / def.projSpeed);

    if (def.weapon === 'musket') {
      addVfx(state, 'muzzle', u.x + u.dir * 34, u.y - 38, { dir: u.dir, life: 0.14 });
      AUDIO.play('musket');
    } else if (def.weapon === 'bow') {
      AUDIO.play('arrow');
    } else {
      AUDIO.play('spawn');
    }

    state.projectiles.push({
      side: u.side,
      dir: u.dir,
      weapon: def.weapon,
      startX: u.x + u.dir * 22,
      startY: u.y,
      startZ: 36,
      tx,
      ty,
      arc: def.projArc || 50,
      elapsed: 0,
      travel,
      dmg: def.dmg,
      splash: def.splash || 0,
      pierce: 0,
      knockback: def.knockback,
      hitIds: [],
    });
  }

  function updateTurret(state, side, dt) {
    const camp = state[side];
    if (camp.turretRecoil > 0) camp.turretRecoil = Math.max(0, camp.turretRecoil - dt * 3.8);
    if (camp.turretEra < 0) return;

    camp.turretCooldown = Math.max(0, camp.turretCooldown - dt);
    if (camp.turretCooldown > 0) return;

    const turret = ERAS[camp.turretEra].turret;
    const isLv2 = camp.turretLevel >= 2;
    const isPlayer = side === 'player';
    const originX = isPlayer ? FIELD.leftCastleX + 8 : FIELD.rightCastleX - 8;
    const enemySide = isPlayer ? 'enemy' : 'player';

    let best = null;
    let bestDist = Infinity;
    for (const u of state.units) {
      if (u.side !== enemySide || u.dead) continue;
      const dist = isPlayer ? u.x - originX : originX - u.x;
      if (dist > 20 && dist <= turret.range && dist < bestDist) {
        best = u;
        bestDist = dist;
      }
    }
    if (!best) return;

    camp.turretCooldown = turret.rate * (isLv2 ? 0.86 : 1.0);
    camp.turretRecoil = 1.0;

    // Lv.2 Fortified weapons fire twin shots (Heavy Catapult, Twin Ballista, Double-Barrel Cannon!)
    const shots = isLv2 ? 2 : 1;
    const dmgScale = isLv2 ? 0.72 : 1.0; // Twin shots = ~1.44x total burst + wider coverage!

    if (turret.id === 'cannon') {
      addVfx(state, 'muzzle', originX + (isPlayer ? 44 : -44), FIELD.roadTop - 72, {
        dir: isPlayer ? 1 : -1,
        scale: isLv2 ? 2.2 : 1.8,
        life: 0.24,
      });
      spawnDust(state, originX + (isPlayer ? 38 : -38), FIELD.roadTop - 68, isLv2 ? 9 : 6, '#f6efe0');
      addShake(state, isLv2 ? 9 : 7);
      AUDIO.play('cannon');
    } else if (turret.id === 'ballista') {
      AUDIO.play('arrow');
    } else {
      AUDIO.play('hit');
    }

    for (let s = 0; s < shots; s++) {
      const spreadX = s === 0 ? 0 : (isPlayer ? 44 : -44);
      const spreadY = s === 0 ? 0 : (Math.random() - 0.5) * 34;
      const leadX = best.x + (isPlayer ? -16 : 16) + spreadX;
      const travel = Math.max(0.16, Math.abs(leadX - originX) / turret.projSpeed) + s * 0.08;

      state.projectiles.push({
        side,
        dir: isPlayer ? 1 : -1,
        weapon: turret.id,
        startX: originX + (isPlayer ? 24 : -24),
        startY: FIELD.roadTop + 20,
        startZ: 155,
        tx: leadX,
        ty: Math.max(FIELD.roadTop + 16, Math.min(FIELD.roadBottom - 16, best.y + spreadY)),
        arc: turret.projArc + s * 18,
        elapsed: 0,
        travel,
        dmg: Math.round(turret.dmg * dmgScale),
        splash: turret.splash || 0,
        pierce: turret.pierce || 0,
        knockback: turret.knockback,
        hitIds: [],
      });
    }
  }

  function updateEnemyDirector(state, dt) {
    const ch = state.chapter;
    const e = state.enemy;

    // Scripted chapter events (enemy evolutions & enemy turret upgrades!)
    while (state.eventCursor < ch.enemyEvents.length && ch.enemyEvents[state.eventCursor].at <= state.time) {
      const ev = ch.enemyEvents[state.eventCursor++];
      if (ev.kind === 'evolve') {
        const targetEra = Math.min(state.maxEra, ev.era);
        if (targetEra > e.era) {
          e.era = targetEra;
          e.castlePop = 1.0;
          addVfx(state, 'evoBurst', FIELD.rightCastleX, FIELD.roadTop - 15, { life: 0.9, color: '#ff595e' });
          addShake(state, 11);
          if (ev.banner) showBanner(state, ev.banner, '#ff6b6b', 2.8);
          AUDIO.play('evolve');
        }
      } else if (ev.kind === 'turret') {
        e.turretEra = Math.min(state.maxEra, ev.era);
        e.turretLevel = 1;
        e.turretRecoil = 0.85;
      }
    }

    // Scripted waves + Boss waves
    while (state.waveCursor < ch.waves.length && ch.waves[state.waveCursor].at <= state.time) {
      const wave = ch.waves[state.waveCursor++];
      if (wave.boss && !state.bossTriggeredByHp) {
        if (wave.banner) showBanner(state, wave.banner, '#ff4d6d', 3.0);
        state.enemyQueue.push({ id: wave.boss, boss: true });
      } else if (wave.boss) {
        state.bossTriggeredByHp = false; // Reset for Chapter 2/3's second Boss wave!
      } else if (wave.banner) {
        showBanner(state, wave.banner, '#ff6b6b', 3.0);
      }
      for (const id of wave.units) state.enemyQueue.push({ id, boss: false });
    }

    if (state.waveCursor >= ch.waves.length) {
      state.enemyContinuousTimer -= dt;
      if (state.enemyContinuousTimer <= 0) {
        state.enemyContinuousTimer = 13;
        for (const id of ch.endlessWave) state.enemyQueue.push({ id, boss: false });
      }
    }

    state.enemyQueueTimer = Math.max(0, state.enemyQueueTimer - dt);
    if (state.enemyQueue.length > 0 && state.enemyQueueTimer <= 0) {
      const activeEnemies = state.units.filter(u => u.side === 'enemy' && !u.dead).length;
      if (activeEnemies < 22) {
        const next = state.enemyQueue.shift();
        spawnUnit(state, 'enemy', next.id, next.boss);
        state.enemyQueueTimer = (next.boss ? 1.5 : 1.05) * (state.hardMode ? 0.85 : 1.0);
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
    const income = INCOME_LEVELS[p.incomeLevel].rate * state.chapter.incomeMult;
    p.energy = Math.min(999, p.energy + income * dt);
    if (p.era < state.maxEra && ERAS[p.era].evoXpNeeded !== null) {
      p.xp = Math.min(ERAS[p.era].evoXpNeeded, p.xp + 0.95 * state.chapter.xpMult * dt);
    }
    p.spawnCooldown = Math.max(0, p.spawnCooldown - dt);
    p.specialCooldown = Math.max(0, p.specialCooldown - dt);
    p.castlePop = Math.max(0, p.castlePop - dt * 2.2);
    p.castleHitFlash = Math.max(0, p.castleHitFlash - dt);

    state.enemy.castlePop = Math.max(0, state.enemy.castlePop - dt * 2.2);
    state.enemy.castleHitFlash = Math.max(0, state.enemy.castleHitFlash - dt);

    if (state.banner) {
      state.banner.timer -= dt;
      if (state.banner.timer <= 0) state.banner = null;
    }

    updateEnemyDirector(state, dt);
    updateTurret(state, 'player', dt);
    updateTurret(state, 'enemy', dt);

    for (const u of state.units) {
      u.hitFlash = Math.max(0, u.hitFlash - dt);
      u.attackAnim = Math.max(0, u.attackAnim - dt);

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

      u.idlePhase += dt * 3.2;
      u.attackTimer = Math.max(0, u.attackTimer - dt);

      if (u.windup > 0) {
        u.isMoving = false;
        u.windup -= dt;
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

      const inUnitRange = target && Math.abs(target.x - u.x) <= u.def.range && Math.abs(target.y - u.y) <= (u.def.role === 'ranged' || u.def.weapon === 'bomb' ? 160 : 54);
      const inCastleRange = !inUnitRange && distToCastle <= u.def.range;

      if (inUnitRange || inCastleRange) {
        u.isMoving = false;
        if (u.attackTimer <= 0) {
          const wDur = u.def.weapon === 'sling' ? 0.34
            : u.def.weapon === 'bow' ? 0.32
            : u.def.weapon === 'bomb' ? 0.30
            : (u.def.role === 'heavy' || u.isBoss) ? 0.28 : 0.18;
          u.windupMax = wDur;
          u.windup = wDur;
          u.attackTimer = u.def.rate;
          u.pendingTargetUid = inUnitRange ? target.uid : null;
          u.pendingTargetCastle = inCastleRange;
        }
      } else {
        u.isMoving = true;
        u.x += u.dir * u.def.speed * dt;
        const prevPhase = u.walkPhase;
        u.walkPhase += dt * (u.def.speed * 0.145);
        // Tiny footstep dust puff when a foot plants!
        if (Math.floor(prevPhase / Math.PI) !== Math.floor(u.walkPhase / Math.PI) && u.z <= 1 && Math.random() < 0.45) {
          spawnDust(state, u.x - u.dir * 8, u.y + 2, 1, '#eed8b0');
        }

        if (target && u.def.role !== 'ranged' && Math.abs(target.x - u.x) < 190) {
          const dy = target.y - u.y;
          u.y += Math.sign(dy) * Math.min(Math.abs(dy), 72 * dt);
        }

        for (const friend of state.units) {
          if (friend === u || friend.side !== u.side || friend.dead) continue;
          const dx = u.x - friend.x;
          const dy = u.y - friend.y;
          const d2 = dx * dx + dy * dy;
          if (d2 > 0.1 && d2 < 780) {
            const d = Math.sqrt(d2);
            u.x += (dx / d) * 24 * dt;
            u.y += (dy / d) * 32 * dt;
          }
        }
        u.y = Math.max(FIELD.roadTop + 18, Math.min(FIELD.roadBottom - 18, u.y));
      }
    }

    state.units = state.units.filter(u => !u.dead || u.deadTimer > 0);

    // Update projectiles
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const pr = state.projectiles[i];
      pr.elapsed += dt;
      const t = Math.min(1, pr.elapsed / pr.travel);
      const px = pr.startX + (pr.tx - pr.startX) * t;
      const py = pr.startY + (pr.ty - pr.startY) * t;
      const pz = pr.startZ * (1 - t) + Math.sin(t * Math.PI) * pr.arc;
      pr.x = px;
      pr.y = py;
      pr.z = pz;

      if ((pr.weapon === 'cannon' || pr.weapon === 'bomb') && Math.random() < 0.65) {
        state.particles.push({
          kind: 'smoke',
          x: px,
          y: py - pz,
          vx: -pr.dir * 18,
          vy: -14,
          size: pr.weapon === 'cannon' ? 9 : 6,
          color: '#f5ead6',
          life: 0.3,
          maxLife: 0.3,
        });
      }

      const enemySide = pr.side === 'player' ? 'enemy' : 'player';
      if (pr.pierce > 0 && t > 0.18 && t < 0.95) {
        for (const u of state.units) {
          if (u.side !== enemySide || u.dead || pr.hitIds.includes(u.uid)) continue;
          if (Math.abs(u.x - px) < 28 && Math.abs(u.y - py) < 42 && pz < 75) {
            pr.hitIds.push(u.uid);
            applyDamageToUnit(state, u, pr.dmg, pr.dir, pr.knockback, true);
            AUDIO.play('hit');
            pr.pierce--;
            if (pr.pierce < 0) break;
          }
        }
      }

      if (t >= 1) {
        if (pr.weapon === 'cannon' || pr.weapon === 'bomb') {
          spawnExplosion(state, pr.tx, pr.ty, pr.splash || 80, pr.weapon === 'cannon');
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
              applyDamageToUnit(state, u, pr.dmg, pr.dir, pr.knockback, true);
            }
          }
          if (Math.abs(enemyCastleX - pr.tx) <= pr.splash + 20) {
            applyDamageToCastle(state, enemySide, pr.dmg * 0.75, enemyCastleX, pr.ty - 20);
          }
        } else {
          let hit = null;
          let best = 46;
          for (const u of state.units) {
            if (u.side !== enemySide || u.dead || pr.hitIds.includes(u.uid)) continue;
            const d = Math.hypot(u.x - pr.tx, (u.y - pr.ty) * 1.2);
            if (d < best) {
              best = d;
              hit = u;
            }
          }
          if (hit) {
            applyDamageToUnit(state, hit, pr.dmg, pr.dir, pr.knockback, pr.weapon === 'musket' || pr.weapon === 'ballista');
            if (pr.weapon !== 'musket') AUDIO.play('hit');
          } else if (Math.abs(enemyCastleX - pr.tx) <= 55) {
            applyDamageToCastle(state, enemySide, pr.dmg * 0.8, enemyCastleX, pr.ty - 20);
          }
        }
        state.projectiles.splice(i, 1);
      }
    }

    // Update Era Special Sky Strikes
    for (let i = state.skyStrikes.length - 1; i >= 0; i--) {
      const s = state.skyStrikes[i];
      if (s.delay > 0) {
        s.delay -= dt;
        continue;
      }
      const dx = s.tx - s.x;
      const distZ = s.z;
      const stepZ = s.speed * dt;
      s.z -= stepZ;
      s.x += dx * Math.min(1, stepZ / Math.max(1, distZ));

      if (s.z <= 0) {
        const radius = s.kind === 'barrage' ? 105 : s.kind === 'rockslide' ? 76 : 56;
        if (s.kind === 'barrage') {
          spawnExplosion(state, s.tx, s.ty, radius, true);
          AUDIO.play('explosion');
        } else if (s.kind === 'rockslide') {
          spawnDust(state, s.tx, s.ty, 9, '#f0d7ac');
          addShake(state, 7);
          AUDIO.play('heavyHit');
        } else {
          addVfx(state, 'spark', s.tx, s.ty - 10, { life: 0.25, size: 24, color: '#ffe066' });
          AUDIO.play('arrow');
        }

        for (const u of state.units) {
          if (u.side !== 'enemy' || u.dead) continue;
          if (Math.hypot(u.x - s.tx, (u.y - s.ty) * 1.3) <= radius) {
            applyDamageToUnit(state, u, s.dmg, 1, s.knockback, true);
          }
        }
        if (Math.abs(FIELD.rightCastleX - 45 - s.tx) <= radius + 10) {
          applyDamageToCastle(state, 'enemy', s.dmg * 0.22, FIELD.rightCastleX - 45, s.ty - 20);
        }
        state.skyStrikes.splice(i, 1);
      }
    }

    updateVisualLists(state, dt);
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
    getTurretAction,
    getTurretCost,
    buildOrUpgradeTurret,
    canEvolve,
    evolvePlayer,
    triggerSpecial,
    spawnUnit,
    computeStars,
  };
})();

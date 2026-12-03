// Japan 7-Era Strategy Data — 2200px Scrollable Battlefield, Slow-Start 8-Level Economy, 3-Slot Upgradeable Turrets & Meta Specials
window.EVO_DATA = (() => {
  'use strict';

  const FIELD = {
    width: 1760,
    viewWidth: 1280,
    height: 720,
    roadTop: 392,
    roadBottom: 514,
    leftCastleX: 128,
    rightCastleX: 1632,
  };

  // True slow deliberate opening (+2.1/s -> ~10s to Lv.2 or ~7s to 1st unit) -> Steep snowballing 8-level economy (+62/s) for massive late-era battles!
  const INCOME_LEVELS = [
    { rate: 2.1,  upgradeCost: 30 },
    { rate: 4.0,  upgradeCost: 60 },
    { rate: 7.5,  upgradeCost: 105 },
    { rate: 13.5, upgradeCost: 165 },
    { rate: 21.5, upgradeCost: 245 },
    { rate: 32.0, upgradeCost: 350 },
    { rate: 45.0, upgradeCost: 480 },
    { rate: 62.0, upgradeCost: null },
  ];

  // Castle Turret Rack Expansion (starts with 1 base tier; expands UPWARD into 2nd & 3rd watchtower tiers + permanent wall HP!)
  const TURRET_RACK_EXPANSIONS = [
    null, // Slot 0 (1层底座) starts unlocked
    { slot: 1, name: '二层炮台架', cost: 110, hpBonus: 180 },
    { slot: 2, name: '三层高塔架', cost: 250, hpBonus: 280 },
  ];

  // Meta Specials unlocked OUTSIDE battle via campaign progression (ZERO special button shown until unlocked!)
  const META_SPECIALS = [
    {
      id: 'wind_rush',
      name: '维新疾风',
      shortName: '维新疾风',
      unlockBy: 'jp_1',
      unlockHint: '通关日本第一关解锁',
      cooldown: 34,
      duration: 7.0,
      desc: '全军 7 秒移速与攻速 +45%，并回复 20% 生命，一波反推利器。',
    },
    {
      id: 'ink_wave',
      name: '浮世大浪',
      shortName: '浮世大浪',
      unlockBy: 'jp_2',
      unlockHint: '通关日本第二关解锁',
      cooldown: 42,
      dmg: 145,
      knockback: 140,
      desc: '日本超现实终极大招：青金浮世绘墨浪横扫全屏，破甲破盾并强力击退！',
    },
  ];

  // Complete 7-Era Japan Roster:
  // 0: 绳文·远古 (Stone) -> 1: 弥生·青铜 (Bronze) -> 2: 战国·武士 (Feudal) -> 3: 幕末·铁炮 (Gunpowder)
  // -> 4: 大正·钢铁工业 (Industrial) -> 5: 现代·重装防卫 (Modern) -> 6: 浮世·神域幻想 (Surreal Future)
  const ERAS = [
    {
      id: 'stone',
      index: 0,
      name: 'Jomon Stone',
      cn: '绳文·远古',
      date: 'BC 1000',
      evoXpNeeded: 90,
      evoGoldCost: 45,
      castleHpBonus: 0,
      accent: '#d9a452',
      units: [
        {
          id: 'clubman', name: 'Clubman', cn: '浪木棍兵', role: 'melee',
          cost: 24, trainCd: 3.4, hp: 105, dmg: 14, rate: 0.96, range: 48, speed: 74,
          knockback: 18, xp: 16, bounty: 12, scale: 0.96, weapon: 'club', rigEra: 0,
        },
        {
          id: 'slinger', name: 'Slinger', cn: '投石猎手', role: 'ranged',
          cost: 36, trainCd: 4.5, hp: 62, dmg: 16, rate: 1.24, range: 225, speed: 68,
          knockback: 14, xp: 20, bounty: 16, scale: 0.92, weapon: 'sling', projSpeed: 540, projArc: 90, rigEra: 0,
        },
        {
          id: 'brute', name: 'Boulder Brute', cn: '巨岩力士', role: 'heavy',
          cost: 70, trainCd: 7.4, hp: 255, dmg: 30, rate: 1.48, range: 58, speed: 56,
          knockback: 66, splash: 54, xp: 34, bounty: 28, scale: 1.22, weapon: 'hammer', rigEra: 0,
        },
      ],
      turrets: {
        light: {
          id: 'stone_sling_turret', cn: '轻石弩架', kind: 'light', weapon: 'sling', spriteEra: 0,
          cost: 55, upgradeCosts: [75, 115], dmg: 18, range: 410, rate: 1.15, knockback: 22, projSpeed: 640, projArc: 62,
        },
        heavy: {
          id: 'catapult', cn: '滚木投石机', kind: 'heavy', weapon: 'catapult', spriteEra: 0,
          cost: 95, upgradeCosts: [120, 175], dmg: 44, range: 650, rate: 2.55, splash: 78, knockback: 65, projSpeed: 500, projArc: 138,
        },
      },
    },
    {
      id: 'bronze',
      index: 1,
      name: 'Yayoi Bronze',
      cn: '弥生·青铜',
      date: 'AD 300',
      evoXpNeeded: 170,
      evoGoldCost: 85,
      castleHpBonus: 180,
      accent: '#2ec4b6',
      units: [
        {
          id: 'shieldman', name: 'Bronze Shield', cn: '青铜盾兵', role: 'melee',
          cost: 38, trainCd: 2.4, hp: 205, dmg: 22, rate: 0.94, range: 52, speed: 76,
          knockback: 28, xp: 24, bounty: 20, scale: 1.0, weapon: 'sword', rigEra: 1,
        },
        {
          id: 'archer', name: 'Yumi Archer', cn: '和弓射手', role: 'ranged',
          cost: 54, trainCd: 3.4, hp: 96, dmg: 26, rate: 1.14, range: 295, speed: 75,
          knockback: 20, xp: 28, bounty: 24, scale: 0.94, weapon: 'bow', projSpeed: 660, projArc: 64, rigEra: 1,
        },
        {
          id: 'axeman', name: 'Bronze Halberd', cn: '青铜重斧', role: 'heavy',
          cost: 95, trainCd: 6.2, hp: 375, dmg: 48, rate: 1.42, range: 64, speed: 64,
          knockback: 88, splash: 66, xp: 44, bounty: 38, scale: 1.24, weapon: 'greataxe', rigEra: 1,
        },
      ],
      turrets: {
        light: {
          id: 'bronze_bow_turret', cn: '青铜连弩', kind: 'light', weapon: 'bow', spriteEra: 1,
          cost: 90, upgradeCosts: [115, 165], dmg: 28, range: 450, rate: 1.05, knockback: 24, projSpeed: 760, projArc: 34,
        },
        heavy: {
          id: 'ballista', cn: '青铜巨弩', kind: 'heavy', weapon: 'ballista', spriteEra: 1,
          cost: 145, upgradeCosts: [175, 240], dmg: 64, range: 700, rate: 2.1, pierce: 2, knockback: 52, projSpeed: 900, projArc: 20,
        },
      },
    },
    {
      id: 'feudal',
      index: 2,
      name: 'Sengoku Samurai',
      cn: '战国·武士',
      date: 'AD 1450',
      evoXpNeeded: 260,
      evoGoldCost: 135,
      castleHpBonus: 240,
      accent: '#c84b31',
      units: [
        {
          id: 'ashigaru', name: 'Ashigaru', cn: '足轻长枪', role: 'melee',
          cost: 56, trainCd: 2.5, hp: 310, dmg: 34, rate: 0.88, range: 64, speed: 84,
          knockback: 38, xp: 34, bounty: 28, scale: 1.04, weapon: 'pike', rigEra: 1, customVisual: 'samurai',
        },
        {
          id: 'samurai_bow', name: 'Samurai Bow', cn: '大弓武士', role: 'ranged',
          cost: 76, trainCd: 3.5, hp: 145, dmg: 42, rate: 1.08, range: 335, speed: 78,
          knockback: 26, xp: 40, bounty: 34, scale: 0.98, weapon: 'bow', projSpeed: 740, projArc: 52, rigEra: 1, customVisual: 'samurai',
        },
        {
          id: 'red_samurai', name: 'Red Armored Samurai', cn: '赤备大铠', role: 'heavy',
          cost: 135, trainCd: 6.4, hp: 560, dmg: 76, rate: 1.32, range: 72, speed: 74,
          knockback: 105, splash: 82, armor: 0.20, xp: 62, bounty: 54, scale: 1.26, weapon: 'greataxe', rigEra: 1, customVisual: 'samurai_heavy',
        },
      ],
      turrets: {
        light: {
          id: 'yagura_bow', cn: '天守箭楼', kind: 'light', weapon: 'bow', spriteEra: 1,
          cost: 135, upgradeCosts: [165, 225], dmg: 42, range: 485, rate: 0.92, knockback: 28, projSpeed: 840, projArc: 26,
        },
        heavy: {
          id: 'fire_arrow_rack', cn: '焙烙火矢台', kind: 'heavy', weapon: 'bomb', spriteEra: 0,
          cost: 210, upgradeCosts: [245, 325], dmg: 88, range: 740, rate: 2.25, splash: 95, knockback: 82, projSpeed: 640, projArc: 112,
        },
      },
    },
    {
      id: 'gunpowder',
      index: 3,
      name: 'Bakumatsu Gunpowder',
      cn: '幕末·铁炮',
      date: 'AD 1868',
      evoXpNeeded: 360,
      evoGoldCost: 195,
      castleHpBonus: 320,
      accent: '#e07a38',
      units: [
        {
          id: 'pikeman', name: 'Bayonet Guard', cn: '刺刀新军', role: 'melee',
          cost: 76, trainCd: 2.6, hp: 440, dmg: 48, rate: 0.86, range: 64, speed: 88,
          knockback: 46, xp: 46, bounty: 38, scale: 1.05, weapon: 'pike', rigEra: 2,
        },
        {
          id: 'musketeer', name: 'Tanegashima', cn: '种子岛铁炮', role: 'ranged',
          cost: 102, trainCd: 3.6, hp: 195, dmg: 68, rate: 1.18, range: 365, speed: 80,
          knockback: 52, armorPierce: true, xp: 54, bounty: 46, scale: 1.0, weapon: 'musket', projSpeed: 1320, projArc: 5, rigEra: 2,
        },
        {
          id: 'grenadier', name: 'Bombardier', cn: '焙烙掷弹兵', role: 'heavy',
          cost: 175, trainCd: 6.6, hp: 620, dmg: 108, rate: 1.55, range: 245, speed: 72,
          knockback: 122, splash: 102, armorPierce: true, xp: 78, bounty: 68, scale: 1.16, weapon: 'bomb', projSpeed: 460, projArc: 128, rigEra: 2,
        },
      ],
      turrets: {
        light: {
          id: 'matchlock_nest', cn: '铁炮连射台', kind: 'light', weapon: 'musket', spriteEra: 2,
          cost: 185, upgradeCosts: [225, 305], dmg: 60, range: 600, rate: 0.96, knockback: 38, armorPierce: true, projSpeed: 1340, projArc: 4,
        },
        heavy: {
          id: 'cannon', cn: '黑火药大炮', kind: 'heavy', weapon: 'cannon', spriteEra: 2,
          cost: 280, upgradeCosts: [330, 440], dmg: 128, range: 930, rate: 2.35, splash: 114, knockback: 125, armorPierce: true, projSpeed: 790, projArc: 62,
        },
      },
    },
    {
      id: 'industrial',
      index: 4,
      name: 'Taisho Steel',
      cn: '大正·钢铁工业',
      date: 'AD 1935',
      evoXpNeeded: 470,
      evoGoldCost: 270,
      castleHpBonus: 420,
      accent: '#788996',
      units: [
        {
          id: 'rifleman', name: 'Steel Rifleman', cn: '钢盔步枪兵', role: 'melee',
          cost: 102, trainCd: 2.6, hp: 590, dmg: 64, rate: 0.84, range: 145, speed: 86,
          knockback: 42, xp: 60, bounty: 52, scale: 1.02, weapon: 'musket', projSpeed: 1380, projArc: 3, rigEra: 2, customVisual: 'steel',
        },
        {
          id: 'mg_gunner', name: 'Heavy MG', cn: '重机枪手', role: 'ranged',
          cost: 138, trainCd: 3.7, hp: 270, dmg: 38, rate: 0.42, range: 390, speed: 74,
          knockback: 20, xp: 70, bounty: 60, scale: 1.02, weapon: 'musket', projSpeed: 1460, projArc: 2, rigEra: 2, customVisual: 'steel_mg',
        },
        {
          id: 'light_tank', name: 'Type-97 Tank', cn: '铁甲战车', role: 'heavy',
          cost: 240, trainCd: 7.0, hp: 1080, dmg: 145, rate: 1.65, range: 265, speed: 66,
          knockback: 130, splash: 108, armor: 0.42, armorPierce: true, xp: 105, bounty: 92, scale: 1.32, weapon: 'cannon', projSpeed: 840, projArc: 35, rigEra: 2, customVisual: 'tank',
        },
      ],
      turrets: {
        light: {
          id: 'bunker_mg', cn: '堡垒机枪塔', kind: 'light', weapon: 'musket', spriteEra: 2,
          cost: 250, upgradeCosts: [300, 410], dmg: 44, range: 640, rate: 0.48, knockback: 22, projSpeed: 1480, projArc: 2,
        },
        heavy: {
          id: 'howitzer', cn: '重型榴弹炮', kind: 'heavy', weapon: 'cannon', spriteEra: 2,
          cost: 370, upgradeCosts: [440, 580], dmg: 185, range: 980, rate: 2.45, splash: 132, knockback: 145, armorPierce: true, projSpeed: 760, projArc: 88,
        },
      },
    },
    {
      id: 'modern',
      index: 5,
      name: 'Modern Armor',
      cn: '现代·重装防卫',
      date: 'AD 2020',
      evoXpNeeded: 620,
      evoGoldCost: 360,
      castleHpBonus: 540,
      accent: '#3e8e7e',
      units: [
        {
          id: 'assault', name: 'Assault Trooper', cn: '突击步兵', role: 'melee',
          cost: 135, trainCd: 2.7, hp: 820, dmg: 88, rate: 0.72, range: 195, speed: 92,
          knockback: 45, armor: 0.18, xp: 78, bounty: 68, scale: 1.04, weapon: 'musket', projSpeed: 1520, projArc: 2, rigEra: 2, customVisual: 'modern',
        },
        {
          id: 'at_rocket', name: 'AT Rocketeer', cn: '反坦克火箭兵', role: 'ranged',
          cost: 182, trainCd: 3.9, hp: 360, dmg: 165, rate: 1.52, range: 430, speed: 78,
          knockback: 95, splash: 78, armorPierce: true, xp: 92, bounty: 80, scale: 1.02, weapon: 'bomb', projSpeed: 980, projArc: 14, rigEra: 2, customVisual: 'modern_at',
        },
        {
          id: 'mbt_tank', name: 'Main Battle Tank', cn: '主战装甲车', role: 'heavy',
          cost: 320, trainCd: 7.4, hp: 1680, dmg: 225, rate: 1.72, range: 315, speed: 70,
          knockback: 150, splash: 122, armor: 0.50, armorPierce: true, xp: 140, bounty: 122, scale: 1.38, weapon: 'cannon', projSpeed: 960, projArc: 18, rigEra: 2, customVisual: 'mbt',
        },
      ],
      turrets: {
        light: {
          id: 'autocannon', cn: '速射防空炮', kind: 'light', weapon: 'musket', spriteEra: 2,
          cost: 330, upgradeCosts: [400, 540], dmg: 76, range: 690, rate: 0.52, knockback: 35, armorPierce: true, projSpeed: 1580, projArc: 2,
        },
        heavy: {
          id: 'missile_pod', cn: '精准导弹台', kind: 'heavy', weapon: 'bomb', spriteEra: 2,
          cost: 480, upgradeCosts: [570, 740], dmg: 260, range: 1040, rate: 2.4, splash: 145, knockback: 155, armorPierce: true, projSpeed: 940, projArc: 44,
        },
      },
    },
    {
      id: 'surreal',
      index: 6,
      name: 'Ukiyo-e Surreal',
      cn: '浮世·神域幻想',
      date: 'AD 2120',
      evoXpNeeded: null,
      evoGoldCost: 0,
      castleHpBonus: 720,
      accent: '#d6453a',
      units: [
        {
          id: 'shikigami', name: 'Paper Shikigami', cn: '纸符影忍', role: 'melee',
          cost: 175, trainCd: 2.5, hp: 1120, dmg: 138, rate: 0.64, range: 82, speed: 122,
          knockback: 68, shieldMax: 240, armorPierce: true, xp: 100, bounty: 88, scale: 1.08, weapon: 'sword', rigEra: 1, customVisual: 'shikigami',
        },
        {
          id: 'onmyoji', name: 'Ink Onmyoji', cn: '墨浪阴阳师', role: 'ranged',
          cost: 240, trainCd: 3.9, hp: 520, dmg: 195, rate: 1.35, range: 470, speed: 84,
          knockback: 88, pierce: 3, armorPierce: true, shieldMax: 160, xp: 120, bounty: 105, scale: 1.06, weapon: 'inkbolt', projSpeed: 1180, projArc: 6, rigEra: 1, customVisual: 'onmyoji',
        },
        {
          id: 'origami_titan', name: 'Cloud Origami Titan', cn: '云端折纸巨神', role: 'heavy',
          cost: 410, trainCd: 7.8, hp: 2350, dmg: 325, rate: 1.68, range: 195, speed: 66,
          knockback: 175, splash: 148, shieldMax: 680, armor: 0.30, armorPierce: true, xp: 185, bounty: 160, scale: 1.46, weapon: 'inkwave', projSpeed: 720, projArc: 22, rigEra: 1, customVisual: 'origami_titan',
        },
      ],
      turrets: {
        light: {
          id: 'talisman_spire', cn: '纸符灵塔', kind: 'light', weapon: 'inkbolt', spriteEra: 1,
          cost: 440, upgradeCosts: [530, 700], dmg: 132, range: 620, rate: 0.68, pierce: 2, knockback: 52, armorPierce: true, projSpeed: 1240, projArc: 4,
        },
        heavy: {
          id: 'raijin_halo', cn: '悬浮雷鼓神环', kind: 'heavy', weapon: 'inkwave', spriteEra: 2,
          cost: 640, upgradeCosts: [760, 980], dmg: 380, range: 920, rate: 2.35, splash: 168, pierce: 2, knockback: 175, armorPierce: true, projSpeed: 980, projArc: 26,
        },
      },
    },
  ];

  // Three carefully paced Japan campaigns — deliberate slow opening (~2.0/s -> snowballing into massive late-era battles!)
  const CHAPTERS = [
    {
      id: 0,
      tag: '日本 · 第一关',
      title: 'JAPAN ACT I',
      cnTitle: '前半程 · 古代至幕末',
      subtitle: '绳文石器 → 青铜 → 战国武士 → 幕末铁炮',
      cnDesc: '从绳文部落起步，慢节奏运营产能、架设城防炮台，跨过战国天守与幕末黑火药攻破敌堡！',
      playerHp: 980,
      enemyHp: 1750,
      startEnergy: 10,
      startIncomeLevel: 0,
      incomeMult: 1.05,
      xpMult: 1.35,
      enemyStartEra: 0,
      enemyStartTurret: null,
      enemySpecialInterval: 58,
      enemySpecialKind: 'arrows',
      enemyEvents: [
        { at: 48,  kind: 'turret', slot: 0, era: 0, turretKind: 'light' },
        { at: 86,  kind: 'evolve', era: 1, banner: '敌军迈入弥生青铜时代！' },
        { at: 106, kind: 'turret', slot: 0, era: 1, turretKind: 'light' },
        { at: 146, kind: 'evolve', era: 2, banner: '敌军筑起战国天守阁！' },
        { at: 162, kind: 'turret', slot: 1, era: 2, turretKind: 'light' },
        { at: 200, kind: 'evolve', era: 3, banner: '敌军装备幕末黑火药铁炮！' },
      ],
      bossThresholds: [
        { hpRatio: 0.56, era: 2, unit: 'red_samurai', banner: '⚠ 敌军统领：赤备大铠出阵！', escort: ['ashigaru', 'samurai_bow'] },
        { hpRatio: 0.25, era: 3, unit: 'grenadier',   banner: '⚠ 敌军统领：幕末炮兵大将反扑！', escort: ['pikeman', 'musketeer'] },
      ],
      waves: [
        { at: 12,  units: ['clubman'] },
        { at: 34,  units: ['clubman', 'slinger'] },
        { at: 56,  units: ['clubman', 'clubman', 'slinger'] },
        { at: 76,  units: ['brute', 'slinger'] },
        { at: 96,  units: ['shieldman', 'shieldman', 'archer'] },
        { at: 116, units: ['shieldman', 'archer', 'axeman'] },
        { at: 136, units: ['axeman', 'shieldman', 'archer'] },
        { at: 156, units: ['ashigaru', 'ashigaru', 'samurai_bow'] },
        { at: 176, units: ['red_samurai', 'ashigaru', 'samurai_bow'] },
        { at: 196, units: ['pikeman', 'musketeer', 'grenadier'] },
      ],
      endlessWave: ['pikeman', 'musketeer'],
    },
    {
      id: 1,
      tag: '日本 · 第二关',
      title: 'JAPAN ACT II',
      cnTitle: '后半程 · 近代至浮世神域',
      subtitle: '幕末铁炮 → 钢铁工业 → 现代装甲 → 浮世神域',
      cnDesc: '直接从幕末铁炮开局！运用反坦克破甲、多格重炮火力网与浮世超现实神域攻破高甲堡垒！',
      playerHp: 1450,
      enemyHp: 2650,
      startEnergy: 55,
      startIncomeLevel: 2,
      incomeMult: 1.85,
      xpMult: 1.48,
      enemyStartEra: 3,
      enemyStartTurret: { slot: 0, era: 3, kind: 'light' },
      enemySpecialInterval: 56,
      enemySpecialKind: 'barrage',
      enemyEvents: [
        { at: 70,  kind: 'evolve', era: 4, banner: '敌军进入大正钢铁工业时代！' },
        { at: 90,  kind: 'turret', slot: 1, era: 4, turretKind: 'light' },
        { at: 132, kind: 'evolve', era: 5, banner: '敌军部署现代重装防卫阵线！' },
        { at: 152, kind: 'turret', slot: 0, era: 5, turretKind: 'heavy' },
        { at: 192, kind: 'evolve', era: 6, banner: '敌堡升华为浮世超现实神域！' },
      ],
      bossThresholds: [
        { hpRatio: 0.56, era: 4, unit: 'light_tank',    banner: '⚠ 敌军统领：重装甲战车突袭！', escort: ['rifleman', 'mg_gunner'] },
        { hpRatio: 0.25, era: 6, unit: 'origami_titan', banner: '⚠ 终极统领：云端折纸巨神降临！', escort: ['shikigami', 'onmyoji'] },
      ],
      waves: [
        { at: 14,  units: ['pikeman'] },
        { at: 36,  units: ['pikeman', 'musketeer'] },
        { at: 58,  units: ['grenadier', 'pikeman'] },
        { at: 78,  units: ['rifleman', 'rifleman', 'mg_gunner'] },
        { at: 98,  units: ['light_tank', 'rifleman', 'mg_gunner'] },
        { at: 118, units: ['light_tank', 'mg_gunner'] },
        { at: 138, units: ['assault', 'assault', 'at_rocket'] },
        { at: 160, units: ['mbt_tank', 'assault', 'at_rocket'] },
        { at: 182, units: ['mbt_tank', 'at_rocket'] },
        { at: 202, units: ['shikigami', 'onmyoji', 'origami_titan'] },
      ],
      endlessWave: ['shikigami', 'onmyoji'],
    },
    {
      id: 2,
      tag: '日本 · 困难全流程',
      title: 'JAPAN GRAND EPIC',
      cnTitle: '困难全流程 · 七代史诗',
      subtitle: '石器 → 青铜 → 战国 → 火药 → 钢铁 → 现代 → 浮世神域',
      cnDesc: '完整跨越日本七大时代！从绳文石器连升六代直通浮世超现实神域，迎接全时代 Boss 轮番压境！',
      playerHp: 1250,
      enemyHp: 3700,
      startEnergy: 15,
      startIncomeLevel: 0,
      incomeMult: 1.38,
      xpMult: 1.65,
      enemyStartEra: 0,
      enemyStartTurret: { slot: 0, era: 0, kind: 'light' },
      enemySpecialInterval: 52,
      enemySpecialKind: 'barrage',
      enemyEvents: [
        { at: 60,  kind: 'evolve', era: 1, banner: '敌军迈入弥生青铜时代！' },
        { at: 108, kind: 'evolve', era: 2, banner: '敌军筑起战国天守阁！' },
        { at: 126, kind: 'turret', slot: 0, era: 2, turretKind: 'light' },
        { at: 156, kind: 'evolve', era: 3, banner: '敌军进入幕末黑火药时代！' },
        { at: 204, kind: 'evolve', era: 4, banner: '敌军启动大正钢铁工业！' },
        { at: 222, kind: 'turret', slot: 1, era: 4, turretKind: 'light' },
        { at: 254, kind: 'evolve', era: 5, banner: '敌军展开现代装甲防线！' },
        { at: 302, kind: 'evolve', era: 6, banner: '敌堡升华为浮世超现实神域！' },
      ],
      bossThresholds: [
        { hpRatio: 0.72, era: 2, unit: 'red_samurai',   banner: '⚠ 第一统领：赤备大铠武士！', escort: ['ashigaru', 'samurai_bow'] },
        { hpRatio: 0.45, era: 4, unit: 'light_tank',    banner: '⚠ 第二统领：钢铁重装战车！', escort: ['rifleman', 'mg_gunner'] },
        { hpRatio: 0.22, era: 6, unit: 'origami_titan', banner: '⚠ 终极神将：云端折纸巨神降临！', escort: ['shikigami', 'onmyoji'] },
      ],
      waves: [
        { at: 14,  units: ['clubman'] },
        { at: 36,  units: ['clubman', 'slinger'] },
        { at: 62,  units: ['shieldman', 'archer', 'axeman'] },
        { at: 86,  units: ['axeman', 'shieldman', 'archer'] },
        { at: 112, units: ['ashigaru', 'samurai_bow', 'red_samurai'] },
        { at: 138, units: ['red_samurai', 'ashigaru', 'samurai_bow'] },
        { at: 162, units: ['pikeman', 'musketeer', 'grenadier'] },
        { at: 188, units: ['grenadier', 'pikeman', 'musketeer'] },
        { at: 212, units: ['rifleman', 'mg_gunner', 'light_tank'] },
        { at: 238, units: ['light_tank', 'rifleman', 'mg_gunner'] },
        { at: 262, units: ['assault', 'at_rocket', 'mbt_tank'] },
        { at: 288, units: ['mbt_tank', 'assault', 'at_rocket'] },
        { at: 312, units: ['shikigami', 'onmyoji', 'origami_titan'] },
      ],
      endlessWave: ['shikigami', 'onmyoji'],
    },
  ];

  function getUnitDef(id) {
    for (const era of ERAS) {
      const found = era.units.find(u => u.id === id);
      if (found) return { ...found, eraIndex: era.index };
    }
    return null;
  }

  function getTurretDef(eraIndex, kind) {
    const era = ERAS[eraIndex];
    if (!era || !era.turrets) return null;
    return era.turrets[kind] || era.turrets.light;
  }

  function getMetaSpecial(id) {
    return META_SPECIALS.find(s => s.id === id) || null;
  }

  return {
    FIELD,
    ERAS,
    INCOME_LEVELS,
    TURRET_RACK_EXPANSIONS,
    META_SPECIALS,
    CHAPTERS,
    getUnitDef,
    getTurretDef,
    getMetaSpecial,
  };
})();

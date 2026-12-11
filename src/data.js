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

  // Deliberate opening -> rich snowballing 8-level economy balanced alongside gold-funded Era Tactical Volleys!
  const INCOME_LEVELS = [
    { rate: 2.1,  upgradeCost: 30 },
    { rate: 4.0,  upgradeCost: 60 },
    { rate: 7.4,  upgradeCost: 105 },
    { rate: 12.5, upgradeCost: 165 },
    { rate: 18.5, upgradeCost: 245 },
    { rate: 25.5, upgradeCost: 350 },
    { rate: 34.5, upgradeCost: 480 },
    { rate: 46.0, upgradeCost: null },
  ];

  // Built-in 7-Era Gold-Funded Tactical Volley / Battle Order (Available in EVERY stage from minute 1!)
  const ERA_VOLLEYS = [
    { era: 0, id: 'stone_boulders',  cn: '滚石齐掷', cost: 45,  cd: 20, count: 5, dmg: 46,  splash: 74,  kb: 75,  weapon: 'catapult', color: '#d9a452', banner: '滚石齐掷！山岩轰落！' },
    { era: 1, id: 'bronze_arrows',   cn: '铜矢齐射', cost: 75,  cd: 20, count: 8, dmg: 64,  splash: 62,  kb: 52,  weapon: 'arrow',    color: '#2ec4b6', banner: '铜矢齐射！箭雨蔽日！' },
    { era: 2, id: 'sengoku_fire',    cn: '火矢齐鸣', cost: 115, cd: 20, count: 9, dmg: 92,  splash: 78,  kb: 68,  weapon: 'firearrow', color: '#d95338', banner: '战国火矢！焦土焚阵！' },
    { era: 3, id: 'gunpowder_shell', cn: '黑药炮击', cost: 165, cd: 20, count: 6, dmg: 155, splash: 98,  kb: 95,  weapon: 'cannon',   color: '#e08234', banner: '幕末炮击！黑火药洗地！' },
    { era: 4, id: 'iron_barrage',    cn: '重炮覆盖', cost: 230, cd: 20, count: 7, dmg: 220, splash: 112, kb: 115, weapon: 'cannon',   color: '#9aa8b8', banner: '钢铁重炮！榴弹覆盖！', ap: true },
    { era: 5, id: 'modern_airstrike',cn: '战术空袭', cost: 320, cd: 20, count: 8, dmg: 310, splash: 124, kb: 130, weapon: 'cannon',   color: '#6ec4e8', banner: '战术空袭！精准制导打击！', ap: true },
    { era: 6, id: 'surreal_storm',   cn: '天降神符', cost: 440, cd: 20, count: 9, dmg: 430, splash: 138, kb: 155, weapon: 'inkwave',  color: '#6ef2e6', banner: '浮世神罚！万符雷降！', ap: true },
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
          cost: 24, trainCd: 0, hp: 115, dmg: 12, rate: 1.0, range: 48, speed: 74,
          knockback: 16, xp: 16, bounty: 13, scale: 0.96, weapon: 'club', rigEra: 0,
        },
        {
          id: 'slinger', name: 'Slinger', cn: '投石猎手', role: 'ranged',
          cost: 34, trainCd: 0, hp: 68, dmg: 24, rate: 1.1, range: 235, speed: 70,
          knockback: 18, xp: 20, bounty: 17, scale: 0.96, weapon: 'sling', projSpeed: 560, projArc: 85, rigEra: 0,
        },
        {
          id: 'brute', name: 'Boulder Brute', cn: '巨岩力士', role: 'heavy',
          cost: 64, trainCd: 0, hp: 330, dmg: 38, rate: 1.42, range: 60, speed: 58,
          knockback: 72, splash: 68, xp: 34, bounty: 30, scale: 1.24, weapon: 'hammer', rigEra: 0,
        },
      ],
      turrets: {
        light: {
          id: 'stone_sling_turret', cn: '轻石弩架', kind: 'light', weapon: 'sling', spriteEra: 0,
          cost: 42, upgradeCosts: [65, 105], dmg: 20, range: 420, rate: 1.05, knockback: 22, projSpeed: 660, projArc: 58,
        },
        heavy: {
          id: 'catapult', cn: '滚木投石机', kind: 'heavy', weapon: 'catapult', spriteEra: 0,
          cost: 75, upgradeCosts: [105, 160], dmg: 48, range: 660, rate: 2.45, splash: 82, knockback: 68, projSpeed: 520, projArc: 132,
        },
      },
    },
    {
      id: 'bronze',
      index: 1,
      name: 'Yayoi Bronze',
      cn: '弥生·青铜',
      date: 'AD 300',
      evoXpNeeded: 165,
      evoGoldCost: 85,
      castleHpBonus: 180,
      accent: '#2ec4b6',
      units: [
        {
          id: 'shieldman', name: 'Bronze Shield', cn: '青铜盾兵', role: 'melee',
          cost: 38, trainCd: 0, hp: 215, dmg: 20, rate: 0.96, range: 52, speed: 76,
          knockback: 26, xp: 24, bounty: 21, scale: 1.0, weapon: 'sword', rigEra: 1,
        },
        {
          id: 'archer', name: 'Yumi Archer', cn: '和弓射手', role: 'ranged',
          cost: 52, trainCd: 0, hp: 105, dmg: 38, rate: 1.08, range: 295, speed: 75,
          knockback: 22, xp: 28, bounty: 25, scale: 0.96, weapon: 'bow', projSpeed: 680, projArc: 58, rigEra: 1,
        },
        {
          id: 'axeman', name: 'Bronze Halberd', cn: '青铜重斧', role: 'heavy',
          cost: 90, trainCd: 0, hp: 470, dmg: 58, rate: 1.38, range: 66, speed: 64,
          knockback: 90, splash: 74, xp: 44, bounty: 40, scale: 1.24, weapon: 'greataxe', rigEra: 1,
        },
      ],
      turrets: {
        light: {
          id: 'bronze_bow_turret', cn: '青铜连弩', kind: 'light', weapon: 'bow', spriteEra: 1,
          cost: 78, upgradeCosts: [105, 155], dmg: 32, range: 455, rate: 1.0, knockback: 24, projSpeed: 760, projArc: 32,
        },
        heavy: {
          id: 'ballista', cn: '青铜巨弩', kind: 'heavy', weapon: 'ballista', spriteEra: 1,
          cost: 128, upgradeCosts: [160, 225], dmg: 68, range: 700, rate: 2.05, pierce: 2, knockback: 54, projSpeed: 900, projArc: 20,
        },
      },
    },
    {
      id: 'feudal',
      index: 2,
      name: 'Sengoku Samurai',
      cn: '战国·武士',
      date: 'AD 1450',
      evoXpNeeded: 255,
      evoGoldCost: 135,
      castleHpBonus: 240,
      accent: '#c84b31',
      units: [
        {
          id: 'ashigaru', name: 'Ashigaru', cn: '足轻长枪', role: 'melee',
          cost: 56, trainCd: 0, hp: 320, dmg: 31, rate: 0.92, range: 64, speed: 84,
          knockback: 36, xp: 34, bounty: 29, scale: 1.04, weapon: 'pike', rigEra: 1, customVisual: 'samurai',
        },
        {
          id: 'samurai_bow', name: 'Samurai Bow', cn: '大弓武士', role: 'ranged',
          cost: 74, trainCd: 0, hp: 155, dmg: 58, rate: 1.06, range: 335, speed: 78,
          knockback: 28, xp: 40, bounty: 35, scale: 1.0, weapon: 'bow', projSpeed: 760, projArc: 48, rigEra: 1, customVisual: 'samurai',
        },
        {
          id: 'red_samurai', name: 'Red Armored Samurai', cn: '赤备大铠', role: 'heavy',
          cost: 130, trainCd: 0, hp: 640, dmg: 84, rate: 1.32, range: 74, speed: 74,
          knockback: 105, splash: 86, armor: 0.20, xp: 62, bounty: 56, scale: 1.26, weapon: 'greataxe', rigEra: 1, customVisual: 'samurai_heavy',
        },
      ],
      turrets: {
        light: {
          id: 'yagura_bow', cn: '天守箭楼', kind: 'light', weapon: 'bow', spriteEra: 1,
          cost: 120, upgradeCosts: [155, 215], dmg: 46, range: 485, rate: 0.90, knockback: 28, projSpeed: 840, projArc: 24,
        },
        heavy: {
          id: 'fire_arrow_rack', cn: '焙烙火矢台', kind: 'heavy', weapon: 'bomb', spriteEra: 0,
          cost: 190, upgradeCosts: [230, 310], dmg: 94, range: 740, rate: 2.2, splash: 98, knockback: 82, projSpeed: 640, projArc: 108,
        },
      },
    },
    {
      id: 'gunpowder',
      index: 3,
      name: 'Bakumatsu Gunpowder',
      cn: '幕末·铁炮',
      date: 'AD 1868',
      evoXpNeeded: 350,
      evoGoldCost: 190,
      castleHpBonus: 320,
      accent: '#e07a38',
      units: [
        {
          id: 'pikeman', name: 'Bayonet Guard', cn: '刺刀新军', role: 'melee',
          cost: 76, trainCd: 0, hp: 440, dmg: 45, rate: 0.90, range: 64, speed: 88,
          knockback: 44, xp: 46, bounty: 39, scale: 1.05, weapon: 'pike', rigEra: 2,
        },
        {
          id: 'musketeer', name: 'Tanegashima', cn: '种子岛铁炮', role: 'ranged',
          cost: 100, trainCd: 0, hp: 210, dmg: 84, rate: 1.12, range: 365, speed: 80,
          knockback: 52, armorPierce: true, xp: 54, bounty: 48, scale: 1.0, weapon: 'musket', projSpeed: 1320, projArc: 5, rigEra: 2,
        },
        {
          id: 'grenadier', name: 'Bombardier', cn: '焙烙掷弹兵', role: 'heavy',
          cost: 170, trainCd: 0, hp: 760, dmg: 118, rate: 1.48, range: 245, speed: 72,
          knockback: 122, splash: 108, armorPierce: true, xp: 78, bounty: 70, scale: 1.16, weapon: 'bomb', projSpeed: 470, projArc: 122, rigEra: 2,
        },
      ],
      turrets: {
        light: {
          id: 'matchlock_nest', cn: '铁炮连射台', kind: 'light', weapon: 'musket', spriteEra: 2,
          cost: 170, upgradeCosts: [215, 290], dmg: 64, range: 520, rate: 0.92, knockback: 38, armorPierce: true, projSpeed: 1340, projArc: 4,
        },
        heavy: {
          id: 'cannon', cn: '黑火药大炮', kind: 'heavy', weapon: 'cannon', spriteEra: 2,
          cost: 260, upgradeCosts: [315, 420], dmg: 135, range: 780, rate: 2.3, splash: 116, knockback: 125, armorPierce: true, projSpeed: 790, projArc: 58,
        },
      },
    },
    {
      id: 'industrial',
      index: 4,
      name: 'Taisho Steel',
      cn: '大正·钢铁工业',
      date: 'AD 1935',
      evoXpNeeded: 460,
      evoGoldCost: 265,
      castleHpBonus: 420,
      accent: '#788996',
      units: [
        {
          id: 'rifleman', name: 'Steel Rifleman', cn: '钢盔步枪兵', role: 'melee',
          cost: 102, trainCd: 0, hp: 590, dmg: 62, rate: 0.88, range: 145, speed: 86,
          knockback: 40, xp: 60, bounty: 54, scale: 1.02, weapon: 'musket', projSpeed: 1380, projArc: 3, rigEra: 2, customVisual: 'steel',
        },
        {
          id: 'mg_gunner', name: 'Heavy MG', cn: '重机枪手', role: 'ranged',
          cost: 135, trainCd: 0, hp: 285, dmg: 44, rate: 0.42, range: 390, speed: 74,
          knockback: 20, xp: 70, bounty: 62, scale: 1.02, weapon: 'musket', projSpeed: 1460, projArc: 2, rigEra: 2, customVisual: 'steel_mg',
        },
        {
          id: 'light_tank', name: 'Type-97 Tank', cn: '铁甲战车', role: 'heavy',
          cost: 235, trainCd: 0, hp: 920, dmg: 145, rate: 1.58, range: 265, speed: 66,
          knockback: 130, splash: 110, armor: 0.32, armorPierce: true, xp: 105, bounty: 94, scale: 1.32, weapon: 'cannon', projSpeed: 840, projArc: 32, rigEra: 2, customVisual: 'tank',
        },
      ],
      turrets: {
        light: {
          id: 'bunker_mg', cn: '堡垒机枪塔', kind: 'light', weapon: 'musket', spriteEra: 2,
          cost: 235, upgradeCosts: [285, 390], dmg: 48, range: 550, rate: 0.46, knockback: 22, projSpeed: 1480, projArc: 2,
        },
        heavy: {
          id: 'howitzer', cn: '重型榴弹炮', kind: 'heavy', weapon: 'cannon', spriteEra: 2,
          cost: 350, upgradeCosts: [420, 560], dmg: 192, range: 825, rate: 2.38, splash: 134, knockback: 145, armorPierce: true, projSpeed: 760, projArc: 82,
        },
      },
    },
    {
      id: 'modern',
      index: 5,
      name: 'Modern Armor',
      cn: '现代·重装防卫',
      date: 'AD 2020',
      evoXpNeeded: 600,
      evoGoldCost: 350,
      castleHpBonus: 540,
      accent: '#3e8e7e',
      units: [
        {
          id: 'assault', name: 'Assault Trooper', cn: '突击步兵', role: 'melee',
          cost: 135, trainCd: 0, hp: 810, dmg: 84, rate: 0.78, range: 195, speed: 92,
          knockback: 42, armor: 0.15, xp: 78, bounty: 70, scale: 1.04, weapon: 'musket', projSpeed: 1520, projArc: 2, rigEra: 2, customVisual: 'modern',
        },
        {
          id: 'at_rocket', name: 'AT Rocketeer', cn: '反坦克火箭兵', role: 'ranged',
          cost: 180, trainCd: 0, hp: 375, dmg: 195, rate: 1.40, range: 430, speed: 78,
          knockback: 95, splash: 82, armorPierce: true, xp: 92, bounty: 84, scale: 1.02, weapon: 'bomb', projSpeed: 980, projArc: 14, rigEra: 2, customVisual: 'modern_at',
        },
        {
          id: 'mbt_tank', name: 'Main Battle Tank', cn: '主战装甲车', role: 'heavy',
          cost: 315, trainCd: 0, hp: 1380, dmg: 235, rate: 1.62, range: 315, speed: 70,
          knockback: 150, splash: 124, armor: 0.38, armorPierce: true, xp: 140, bounty: 126, scale: 1.38, weapon: 'cannon', projSpeed: 960, projArc: 16, rigEra: 2, customVisual: 'mbt',
        },
      ],
      turrets: {
        light: {
          id: 'autocannon', cn: '速射防空炮', kind: 'light', weapon: 'musket', spriteEra: 2,
          cost: 310, upgradeCosts: [380, 520], dmg: 80, range: 585, rate: 0.50, knockback: 35, armorPierce: true, projSpeed: 1580, projArc: 2,
        },
        heavy: {
          id: 'missile_pod', cn: '精准导弹台', kind: 'heavy', weapon: 'bomb', spriteEra: 2,
          cost: 450, upgradeCosts: [540, 700], dmg: 270, range: 870, rate: 2.35, splash: 148, knockback: 155, armorPierce: true, projSpeed: 940, projArc: 42,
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
          cost: 175, trainCd: 0, hp: 1080, dmg: 112, rate: 0.72, range: 82, speed: 120,
          knockback: 62, shieldMax: 220, armorPierce: true, xp: 100, bounty: 90, scale: 1.08, weapon: 'sword', rigEra: 1, customVisual: 'shikigami',
        },
        {
          id: 'onmyoji', name: 'Ink Onmyoji', cn: '墨浪阴阳师', role: 'ranged',
          cost: 235, trainCd: 0, hp: 520, dmg: 230, rate: 1.28, range: 470, speed: 84,
          knockback: 88, pierce: 3, armorPierce: true, shieldMax: 160, xp: 120, bounty: 108, scale: 1.06, weapon: 'inkbolt', projSpeed: 1180, projArc: 6, rigEra: 1, customVisual: 'onmyoji',
        },
        {
          id: 'origami_titan', name: 'Cloud Origami Titan', cn: '云端折纸巨神', role: 'heavy',
          cost: 400, trainCd: 0, hp: 2250, dmg: 320, rate: 1.55, range: 195, speed: 66,
          knockback: 175, splash: 150, shieldMax: 620, armor: 0.28, armorPierce: true, xp: 185, bounty: 165, scale: 1.46, weapon: 'inkwave', projSpeed: 740, projArc: 22, rigEra: 1, customVisual: 'origami_titan',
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
      playerHp: 1320,
      enemyHp: 1620,
      startEnergy: 30,
      startIncomeLevel: 0,
      incomeMult: 1.66,
      xpMult: 1.46,
      enemyStartEra: 0,
      enemyStartTurret: null,
      enemySpecialInterval: 42,
      enemySpecialKind: 'arrows',
      enemyEvents: [
        { at: 44,  kind: 'turret', slot: 0, era: 0, turretKind: 'light' },
        { at: 78,  kind: 'evolve', era: 1, banner: '敌军迈入弥生青铜时代！' },
        { at: 96,  kind: 'turret', slot: 0, era: 1, turretKind: 'light' },
        { at: 132, kind: 'evolve', era: 2, banner: '敌军筑起战国天守阁！' },
        { at: 148, kind: 'turret', slot: 1, era: 2, turretKind: 'light' },
        { at: 186, kind: 'evolve', era: 3, banner: '敌军装备幕末黑火药铁炮！' },
        { at: 200, kind: 'turret', slot: 0, era: 3, turretKind: 'heavy' },
      ],
      bossThresholds: [
        { hpRatio: 0.62, era: 1, unit: 'axeman',      banner: '⚠ 敌军统领：青铜重斧巨汉出阵！', escort: ['archer'] },
        { hpRatio: 0.28, era: 2, unit: 'red_samurai', banner: '⚠ 敌军统领：赤备大铠武士反扑！', escort: ['samurai_bow'] },
      ],
      waves: [
        { at: 4,   units: ['clubman'] },
        { at: 17,  units: ['clubman', 'slinger'] },
        { at: 32,  units: ['clubman', 'slinger'] },
        { at: 48,  units: ['brute', 'slinger'] },
        { at: 65,  units: ['clubman', 'clubman', 'slinger'] },
        { at: 81,  units: ['shieldman', 'archer'] },
        { at: 98,  units: ['shieldman', 'shieldman', 'archer'] },
        { at: 115, units: ['axeman', 'archer'] },
        { at: 135, units: ['ashigaru', 'samurai_bow'] },
        { at: 152, units: ['red_samurai', 'samurai_bow'] },
        { at: 170, units: ['red_samurai', 'ashigaru', 'samurai_bow'] },
        { at: 188, units: ['pikeman', 'musketeer', 'grenadier'] },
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
      enemyHp: 2680,
      startEnergy: 105,
      startIncomeLevel: 2,
      incomeMult: 2.18,
      xpMult: 1.36,
      enemyStartEra: 3,
      enemyStartTurret: { slot: 0, era: 3, kind: 'light' },
      enemySpecialInterval: 42,
      enemySpecialKind: 'barrage',
      enemyEvents: [
        { at: 64,  kind: 'evolve', era: 4, banner: '敌军进入大正钢铁工业时代！' },
        { at: 84,  kind: 'turret', slot: 1, era: 4, turretKind: 'light' },
        { at: 122, kind: 'evolve', era: 5, banner: '敌军部署现代重装防卫阵线！' },
        { at: 138, kind: 'turret', slot: 0, era: 5, turretKind: 'heavy' },
        { at: 176, kind: 'evolve', era: 6, banner: '敌堡升华为浮世超现实神域！' },
      ],
      bossThresholds: [
        { hpRatio: 0.60, era: 4, unit: 'light_tank',    banner: '⚠ 敌军统领：重装甲战车突袭！', escort: ['rifleman', 'mg_gunner'] },
        { hpRatio: 0.28, era: 6, unit: 'origami_titan', banner: '⚠ 终极统领：云端折纸巨神降临！', escort: ['shikigami', 'onmyoji'] },
      ],
      waves: [
        { at: 5,   units: ['pikeman'] },
        { at: 20,  units: ['pikeman', 'musketeer'] },
        { at: 38,  units: ['grenadier', 'pikeman'] },
        { at: 54,  units: ['pikeman', 'musketeer'] },
        { at: 68,  units: ['rifleman', 'mg_gunner'] },
        { at: 86,  units: ['light_tank', 'rifleman', 'mg_gunner'] },
        { at: 104, units: ['light_tank', 'mg_gunner'] },
        { at: 125, units: ['assault', 'assault', 'at_rocket'] },
        { at: 142, units: ['mbt_tank', 'assault', 'at_rocket'] },
        { at: 160, units: ['mbt_tank', 'at_rocket'] },
        { at: 180, units: ['shikigami', 'onmyoji', 'origami_titan'] },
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
      playerHp: 1320,
      enemyHp: 4100,
      startEnergy: 30,
      startIncomeLevel: 0,
      incomeMult: 1.72,
      xpMult: 1.42,
      enemyStartEra: 0,
      enemyStartTurret: { slot: 0, era: 0, kind: 'light' },
      enemySpecialInterval: 38,
      enemySpecialKind: 'barrage',
      enemyEvents: [
        { at: 54,  kind: 'evolve', era: 1, banner: '敌军迈入弥生青铜时代！' },
        { at: 98,  kind: 'evolve', era: 2, banner: '敌军筑起战国天守阁！' },
        { at: 112, kind: 'turret', slot: 0, era: 2, turretKind: 'light' },
        { at: 142, kind: 'evolve', era: 3, banner: '敌军进入幕末黑火药时代！' },
        { at: 184, kind: 'evolve', era: 4, banner: '敌军启动大正钢铁工业！' },
        { at: 200, kind: 'turret', slot: 1, era: 4, turretKind: 'light' },
        { at: 230, kind: 'evolve', era: 5, banner: '敌军展开现代装甲防线！' },
        { at: 274, kind: 'evolve', era: 6, banner: '敌堡升华为浮世超现实神域！' },
      ],
      bossThresholds: [
        { hpRatio: 0.72, era: 2, unit: 'red_samurai',   banner: '⚠ 第一统领：赤备大铠武士！', escort: ['ashigaru', 'samurai_bow'] },
        { hpRatio: 0.45, era: 4, unit: 'light_tank',    banner: '⚠ 第二统领：钢铁重装战车！', escort: ['rifleman', 'mg_gunner'] },
        { hpRatio: 0.22, era: 6, unit: 'origami_titan', banner: '⚠ 终极神将：云端折纸巨神降临！', escort: ['shikigami', 'onmyoji'] },
      ],
      waves: [
        { at: 5,   units: ['clubman'] },
        { at: 19,  units: ['clubman', 'slinger'] },
        { at: 36,  units: ['brute', 'slinger'] },
        { at: 56,  units: ['shieldman', 'archer'] },
        { at: 76,  units: ['axeman', 'shieldman', 'archer'] },
        { at: 100, units: ['ashigaru', 'samurai_bow', 'red_samurai'] },
        { at: 122, units: ['red_samurai', 'ashigaru', 'samurai_bow'] },
        { at: 144, units: ['pikeman', 'musketeer', 'grenadier'] },
        { at: 166, units: ['grenadier', 'pikeman', 'musketeer'] },
        { at: 186, units: ['rifleman', 'mg_gunner', 'light_tank'] },
        { at: 210, units: ['light_tank', 'rifleman', 'mg_gunner'] },
        { at: 232, units: ['assault', 'at_rocket', 'mbt_tank'] },
        { at: 254, units: ['mbt_tank', 'assault', 'at_rocket'] },
        { at: 276, units: ['shikigami', 'onmyoji', 'origami_titan'] },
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

  function getEraVolley(eraIndex) {
    return ERA_VOLLEYS[Math.max(0, Math.min(ERA_VOLLEYS.length - 1, eraIndex || 0))] || ERA_VOLLEYS[0];
  }

  return {
    FIELD,
    ERAS,
    INCOME_LEVELS,
    ERA_VOLLEYS,
    TURRET_RACK_EXPANSIONS,
    META_SPECIALS,
    CHAPTERS,
    getUnitDef,
    getTurretDef,
    getMetaSpecial,
    getEraVolley,
  };
})();

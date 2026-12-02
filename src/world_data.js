// Living Full-Screen World Map Data — User's 2800x1400 Parchment Map + Progressive Discovery (Japan First!)
window.EVO_WORLD = (() => {
  'use strict';

  // Exact logical dimensions of assets/styles/pen/world_map.jpg (2:1 ultrawide parchment map!)
  const MAP_SIZE = { width: 2800, height: 1400 };

  // Campaign modes displayed in the top Battle-Cats-inspired Campaign Bar
  const CAMPAIGNS = [
    {
      id: 'main',
      label: '世界演化',
      sub: '主线 · 日本篇',
      unlocked: true,
    },
    {
      id: 'hard',
      label: '👑 困难全流程',
      sub: '通关当前国家解锁',
      unlockedByPlace: 'japan',
    },
    {
      id: 'wars',
      label: '⚔ 邻国会战',
      sub: 'BC / AD 史实战役',
      comingSoon: true,
    },
  ];

  // Progressive World Conquest Route (ONLY unlocked places + immediate next frontier are shown!)
  // Coordinates calibrated directly on user's 2800x1400 world map!
  const PLACES = [
    {
      id: 'japan',
      order: 1,
      name: '日本',
      en: 'JAPAN',
      x: 87.8,
      y: 35.6,
      implemented: true,
      stages: [
        {
          id: 'jp_1',
          slot: 1,
          label: '第一关',
          shortLabel: '前半程',
          subtitle: '前半程 · 古代篇',
          date: 'BC 1000 – AD 1543',
          eraTag: '石器 → 青铜',
          chapterIndex: 0,
          startEra: 0,
          maxEra: 1,
          hardMode: false,
          desc: '从石器时代起步，演化至青铜时代击破敌垒。',
        },
        {
          id: 'jp_2',
          slot: 2,
          label: '第二关',
          shortLabel: '后半程',
          subtitle: '后半程 · 近代篇',
          date: 'AD 1543 – AD 1868',
          eraTag: '青铜 → 火药',
          chapterIndex: 1,
          startEra: 1,
          maxEra: 2,
          hardMode: false,
          requires: ['jp_1'],
          desc: '直接从青铜时代开局，进化火药时代一举制胜！',
        },
      ],
      grandStage: {
        id: 'jp_grand',
        label: '总关卡',
        shortLabel: '困难全流程',
        subtitle: '困难 · 全时代贯通',
        date: 'BC 1000 → AD 1868',
        eraTag: '石器 → 青铜 → 火药',
        chapterIndex: 2,
        startEra: 0,
        maxEra: 2,
        hardMode: true,
        requires: ['jp_1', 'jp_2'],
        desc: '从石器一路连战至火药终局，敌军更强、节奏更猛！',
      },
    },
    { id: 'china',    order: 2, name: '华夏',   en: 'CHINA',         x: 78.6, y: 34.5, implemented: false },
    { id: 'india',    order: 3, name: '印度',   en: 'INDIA',         x: 68.5, y: 45.0, implemented: false },
    { id: 'egypt',    order: 4, name: '埃及',   en: 'EGYPT',         x: 52.8, y: 42.5, implemented: false },
    { id: 'italy',    order: 5, name: '意大利', en: 'ITALY',         x: 47.4, y: 32.8, implemented: false },
    { id: 'britain',  order: 6, name: '英国',   en: 'BRITAIN',       x: 41.2, y: 24.5, implemented: false },
    { id: 'namerica', order: 7, name: '北美',   en: 'NORTH AMERICA', x: 20.5, y: 28.5, implemented: false },
    { id: 'samerica', order: 8, name: '南美',   en: 'SOUTH AMERICA', x: 27.5, y: 63.0, implemented: false },
  ];

  return { MAP_SIZE, CAMPAIGNS, PLACES };
})();

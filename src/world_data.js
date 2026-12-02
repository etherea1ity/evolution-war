// Pure Pen-Ink World Map Data — Native Lossless 1726x887 Seamless World Map (Japan-First)
window.EVO_WORLD = (() => {
  'use strict';

  // Exact native pixel dimensions of lossless assets/styles/pen/world_map.png (horizontally seamless!)
  const MAP_SIZE = { width: 1726, height: 887 };

  const CAMPAIGNS = [
    { id: 'main', label: '主线战役', sub: '日本篇', unlocked: true },
    { id: 'hard', label: '困难全流程', sub: '通关解锁', unlockedByPlace: 'japan' },
    { id: 'wars', label: '邻国会战', sub: '筹备中', comingSoon: true },
  ];

  // Coordinates in % of native 1726x887 lossless PNG
  const PLACES = [
    {
      id: 'japan',
      order: 1,
      name: '日本',
      en: 'JAPAN',
      x: 89.2,
      y: 35.4,
      implemented: true,
      stages: [
        {
          id: 'jp_1',
          slot: 1,
          label: '第一关',
          shortLabel: '前半程',
          date: 'BC 1000 – AD 1543',
          eraTag: '石器 → 青铜',
          chapterIndex: 0,
          startEra: 0,
          maxEra: 1,
          hardMode: false,
          desc: '石器起步，演化青铜击破防线',
        },
        {
          id: 'jp_2',
          slot: 2,
          label: '第二关',
          shortLabel: '后半程',
          date: 'AD 1543 – AD 1868',
          eraTag: '青铜 → 火药',
          chapterIndex: 1,
          startEra: 1,
          maxEra: 2,
          hardMode: false,
          requires: ['jp_1'],
          desc: '青铜开局，突进火药一举制胜',
        },
      ],
      grandStage: {
        id: 'jp_grand',
        label: '总关卡',
        shortLabel: '困难全流程',
        date: 'BC 1000 → AD 1868',
        eraTag: '石器 → 青铜 → 火药',
        chapterIndex: 2,
        startEra: 0,
        maxEra: 2,
        hardMode: true,
        requires: ['jp_1', 'jp_2'],
        desc: '全时代贯通 · 困难模式',
      },
    },
    { id: 'china',    order: 2, name: '华夏',   en: 'CHINA',   x: 78.2, y: 35.8, implemented: false },
    { id: 'india',    order: 3, name: '印度',   en: 'INDIA',   x: 68.5, y: 45.0, implemented: false },
    { id: 'egypt',    order: 4, name: '埃及',   en: 'EGYPT',   x: 52.8, y: 42.5, implemented: false },
    { id: 'italy',    order: 5, name: '意大利', en: 'ITALY',   x: 47.4, y: 32.8, implemented: false },
    { id: 'britain',  order: 6, name: '英国',   en: 'BRITAIN', x: 41.2, y: 24.5, implemented: false },
    { id: 'namerica', order: 7, name: '北美',   en: 'AMERICA', x: 20.5, y: 28.5, implemented: false },
  ];

  return { MAP_SIZE, CAMPAIGNS, PLACES };
})();

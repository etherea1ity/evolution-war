// Minimalist Full-Screen World Map Data — Japan-First Vertical Slice (2 Stages + Hard Full-Run)
window.EVO_WORLD = (() => {
  'use strict';

  // World logical dimensions (matches assets/styles/pen/world_map.jpg 16:9 high-res canvas!)
  const MAP_SIZE = { width: 2560, height: 1440 };

  // Clean global conquest route: starts at 01 Japan and marches westward across the world!
  // Only Japan is playable right now; clearing Japan Stage 1 & 2 marks Japan CLEARED,
  // unlocks Japan's Hard Full-Run Grand Stage, and lights up the route to the next country!
  const PLACES = [
    {
      id: 'japan',
      order: 1,
      name: '日本',
      en: 'JAPAN',
      x: 86.8,
      y: 36.2,
      implemented: true,
      stages: [
        {
          id: 'jp_1',
          slot: 1,
          label: '第一关',
          subtitle: '前半程 · 古代篇',
          date: 'BC 1000 – AD 1543',
          eraTag: '石器 → 青铜',
          chapterIndex: 0,
          startEra: 0,
          maxEra: 1,
          hardMode: false,
          desc: '从石器时代起步，演化至青铜时代攻破防线。',
        },
        {
          id: 'jp_2',
          slot: 2,
          label: '第二关',
          subtitle: '后半程 · 近代篇',
          date: 'AD 1543 – AD 1868',
          eraTag: '青铜 → 火药',
          chapterIndex: 1,
          startEra: 1,
          maxEra: 2,
          hardMode: false,
          requires: ['jp_1'],
          desc: '直接从青铜时代开局，向火药时代突进决胜！',
        },
      ],
      grandStage: {
        id: 'jp_grand',
        label: '总关卡 · 困难全流程',
        subtitle: '全时代贯通 · 困难',
        date: 'BC 1000 → AD 1868',
        eraTag: '石器 → 青铜 → 火药',
        chapterIndex: 2,
        startEra: 0,
        maxEra: 2,
        hardMode: true,
        requires: ['jp_1', 'jp_2'],
        desc: '一口气从最早时代打穿到终局，敌军更强、节奏更猛！',
      },
    },
    { id: 'china',   order: 2, name: '华夏',   en: 'CHINA',   x: 77.5, y: 38.5, implemented: false },
    { id: 'india',   order: 3, name: '印度',   en: 'INDIA',   x: 69.5, y: 48.5, implemented: false },
    { id: 'egypt',   order: 4, name: '埃及',   en: 'EGYPT',   x: 55.2, y: 44.8, implemented: false },
    { id: 'italy',   order: 5, name: '意大利', en: 'ITALY',   x: 51.5, y: 35.0, implemented: false },
    { id: 'britain', order: 6, name: '英国',   en: 'BRITAIN', x: 45.6, y: 24.8, implemented: false },
    { id: 'namerica',order: 7, name: '北美',   en: 'NORTH AMERICA', x: 22.8, y: 33.5, implemented: false },
    { id: 'samerica',order: 8, name: '南美',   en: 'SOUTH AMERICA', x: 29.0, y: 66.5, implemented: false },
  ];

  return { MAP_SIZE, PLACES };
})();

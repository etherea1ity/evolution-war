// Pure Pen-Ink World Map Data — Native Lossless 1726x887 Map + Circular Flag Country Chain (Japan -> Britain -> India)
window.EVO_WORLD = (() => {
  'use strict';

  const MAP_SIZE = { width: 1726, height: 887 };

  // Crisp vector circular national flags (warm antique ink palette so they harmonize with parchment map!)
  const FLAG_SVGS = {
    japan: `
      <svg viewBox="0 0 64 64" class="flag-svg" aria-hidden="true">
        <circle cx="32" cy="32" r="32" fill="#fbf6ea"/>
        <circle cx="32" cy="32" r="14.5" fill="#b82328"/>
      </svg>`,
    britain: `
      <svg viewBox="0 0 64 64" class="flag-svg" aria-hidden="true">
        <rect width="64" height="64" fill="#162d6b"/>
        <path d="M0 0L64 64M64 0L0 64" stroke="#faf5e8" stroke-width="11"/>
        <path d="M0 0L64 64M64 0L0 64" stroke="#b91e27" stroke-width="4.5"/>
        <path d="M32 0V64M0 32H64" stroke="#faf5e8" stroke-width="16"/>
        <path d="M32 0V64M0 32H64" stroke="#b91e27" stroke-width="9.5"/>
      </svg>`,
    india: `
      <svg viewBox="0 0 64 64" class="flag-svg" aria-hidden="true">
        <rect width="64" height="21.5" y="0" fill="#de7f27"/>
        <rect width="64" height="21.5" y="21.5" fill="#fbf6ea"/>
        <rect width="64" height="22" y="42.5" fill="#21723a"/>
        <circle cx="32" cy="32" r="7.5" fill="none" stroke="#183276" stroke-width="2"/>
        <circle cx="32" cy="32" r="2" fill="#183276"/>
      </svg>`,
    italy: `
      <svg viewBox="0 0 64 64" class="flag-svg" aria-hidden="true">
        <rect width="21.5" height="64" x="0" fill="#227545"/>
        <rect width="21.5" height="64" x="21.5" fill="#fbf6ea"/>
        <rect width="21.5" height="64" x="42.5" fill="#b9272b"/>
      </svg>`,
    egypt: `
      <svg viewBox="0 0 64 64" class="flag-svg" aria-hidden="true">
        <rect width="64" height="21.5" y="0" fill="#b82328"/>
        <rect width="64" height="21.5" y="21.5" fill="#fbf6ea"/>
        <rect width="64" height="22" y="42.5" fill="#221e1b"/>
        <polygon points="32,25 36,33 32,39 28,33" fill="#c7952c"/>
      </svg>`,
    america: `
      <svg viewBox="0 0 64 64" class="flag-svg" aria-hidden="true">
        <rect width="64" height="64" fill="#fbf6ea"/>
        <g fill="#b5252b">
          <rect y="0" width="64" height="6"/><rect y="12" width="64" height="6"/>
          <rect y="24" width="64" height="6"/><rect y="36" width="64" height="6"/>
          <rect y="48" width="64" height="6"/><rect y="60" width="64" height="4"/>
        </g>
        <rect width="32" height="34" fill="#1a346e"/>
        <circle cx="11" cy="11" r="2" fill="#fbf6ea"/><circle cx="21" cy="11" r="2" fill="#fbf6ea"/>
        <circle cx="16" cy="18" r="2" fill="#fbf6ea"/><circle cx="11" cy="25" r="2" fill="#fbf6ea"/>
        <circle cx="21" cy="25" r="2" fill="#fbf6ea"/>
      </svg>`,
  };

  // Country progression line: Japan -> Britain -> India -> Italy -> Egypt -> America
  // Coordinates calibrated precisely on native 1726x887 lossless PNG (Japan shifted east right onto Honshu!)
  const PLACES = [
    {
      id: 'japan',
      order: 1,
      name: '日本',
      en: 'JAPAN',
      flag: 'japan',
      x: 90.6,
      y: 35.8,
      highlight: { src: 'assets/styles/pen/hl_japan.png', x: 1449, y: 195, w: 207, h: 195 },
      implemented: true,
      stages: [
        {
          id: 'jp_1',
          slot: 1,
          label: '第一关',
          shortLabel: '前半程',
          date: 'BC 1000 – AD 1868',
          eraTag: '石器 → 青铜 → 战国 → 铁炮',
          chapterIndex: 0,
          startEra: 0,
          maxEra: 3,
          hardMode: false,
          desc: '从绳文石器起步，跨越战国天守至幕末铁炮攻破防线',
        },
        {
          id: 'jp_2',
          slot: 2,
          label: '第二关',
          shortLabel: '后半程',
          date: 'AD 1868 – AD 2120',
          eraTag: '铁炮 → 钢铁 → 现代 → 浮世神域',
          chapterIndex: 1,
          startEra: 3,
          maxEra: 6,
          hardMode: false,
          requires: ['jp_1'],
          desc: '从幕末铁炮开局，突进钢铁装甲直至浮世超现实神域',
        },
      ],
      grandStage: {
        id: 'jp_grand',
        label: '总关卡',
        shortLabel: '困难全流程',
        date: 'BC 1000 → AD 2120',
        eraTag: '七大时代全贯通',
        chapterIndex: 2,
        startEra: 0,
        maxEra: 6,
        hardMode: true,
        requires: ['jp_1', 'jp_2'],
        desc: '一口气跨过七大时代，从远古打穿至浮世神域 · 困难模式',
      },
    },
    {
      id: 'britain',
      order: 2,
      name: '英国',
      en: 'BRITAIN',
      flag: 'britain',
      x: 41.2,
      y: 24.5,
      highlight: { src: 'assets/styles/pen/hl_britain.png', x: 638, y: 141, w: 138, h: 142 },
      implemented: true,
      alwaysUnlocked: true,
      stages: [
        {
          id: 'uk_1',
          slot: 1,
          label: '迷雾炮战',
          shortLabel: '蒸汽哨塔',
          date: 'AD 1680 – AD 1945',
          eraTag: '战国 → 铁炮 → 钢铁 → 现代',
          chapterIndex: 3,
          startEra: 2,
          maxEra: 5,
          hardMode: false,
          desc: '【特色：中路蒸汽哨塔】抢占战场中央哨塔获 +35% 军费与自动炮火支援，穿透雾海击溃英军铁甲舰炮！通关解锁「日不落齐射」',
        },
      ],
    },
    {
      id: 'india',
      order: 3,
      name: '印度',
      en: 'INDIA',
      flag: 'india',
      x: 68.5,
      y: 45.0,
      implemented: true,
      alwaysUnlocked: true,
      stages: [
        {
          id: 'in_1',
          slot: 1,
          label: '季风象阵',
          shortLabel: '风雨天雷',
          date: 'BC 500 – AD 1857',
          eraTag: '石器 → 青铜 → 战国 → 铁炮',
          chapterIndex: 4,
          startEra: 0,
          maxEra: 3,
          hardMode: false,
          desc: '【特色：季风雷暴周期】顺风远程增程提速、雷暴天雷劈击落单单位，顶住敌军巨兽重装象阵冲锋！通关解锁「季风天雷」',
        },
      ],
    },
    {
      id: 'italy',
      order: 4,
      name: '意大利',
      en: 'ITALY',
      flag: 'italy',
      x: 47.4,
      y: 32.8,
      implemented: true,
      alwaysUnlocked: true,
      stages: [
        {
          id: 'it_1',
          slot: 1,
          label: '罗马龟甲',
          shortLabel: '盾墙攻坚',
          date: 'BC 100 – AD 1860',
          eraTag: '青铜 → 战国 → 铁炮',
          chapterIndex: 5,
          startEra: 1,
          maxEra: 3,
          hardMode: false,
          desc: '【特色：龟甲盾阵与百夫长光环】敌方高防远程盾墙与护盾光环步步紧逼，用重装溅射、穿透箭与破甲铁炮撕开防线！通关解锁「军团圣盾」',
        },
      ],
    },
    {
      id: 'egypt',
      order: 5,
      name: '埃及',
      en: 'EGYPT',
      flag: 'egypt',
      x: 52.8,
      y: 42.5,
      implemented: true,
      alwaysUnlocked: true,
      stages: [
        {
          id: 'eg_1',
          slot: 1,
          label: '烈日沙暴',
          shortLabel: '方尖碑净化',
          date: 'BC 2000 – AD 1882',
          eraTag: '石器 → 青铜 → 战国 → 铁炮',
          chapterIndex: 6,
          startEra: 0,
          maxEra: 3,
          hardMode: false,
          desc: '【特色：可点击圣日方尖碑】阵亡敌军前排化作沙灵复生！点击战场中央充能的方尖碑降下太阳灼光一举净化！通关解锁「太阳神灼光」',
        },
      ],
    },
    {
      id: 'america',
      order: 6,
      name: '美洲',
      en: 'AMERICA',
      flag: 'america',
      x: 20.5,
      y: 28.5,
      implemented: true,
      alwaysUnlocked: true,
      stages: [
        {
          id: 'us_1',
          slot: 1,
          label: '钢铁洪流',
          shortLabel: '空投决战',
          date: 'AD 1935 – AD 2120',
          eraTag: '钢铁 → 现代 → 浮世神域',
          chapterIndex: 7,
          startEra: 4,
          maxEra: 6,
          hardMode: false,
          desc: '【特色：天降空投补给箱】点击或派兵拾取降落伞补给立得军费与狂暴！直面装甲坦克纵队与终极折纸巨神！',
        },
      ],
    },
  ];

  return { MAP_SIZE, FLAG_SVGS, PLACES };
})();

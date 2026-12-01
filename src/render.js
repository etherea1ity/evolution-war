// 4 Truly Distinct 二次元美少女 (Anime-Girl) 2.5D Rendering Engines
// NOT reskins: each engine has its own proportions (2.2H SD / 3.6H Tactical / 4.2H Painterly / 320x180 True Pixel Art),
// eye construction, hair physics, shading model, castle architecture, and world lighting!
window.EVO_RENDER = (() => {
  'use strict';

  const { FIELD, ERAS } = window.EVO_DATA;

  const STYLES = {
    sd_moe: {
      id: 'sd_moe',
      name: 'Soft Chibi SD',
      cn: '软萌Q版 (碧蓝/公连风)',
      shortCn: '软萌Q版',
      hpFrame: '#fff7f0',
    },
    tactical: {
      id: 'tactical',
      name: 'Tactical Anime',
      cn: '冷峻战术 (明日方舟风)',
      shortCn: '冷峻战术',
      hpFrame: '#161b26',
    },
    vanillaware: {
      id: 'vanillaware',
      name: 'Painterly Fantasy',
      cn: '厚涂幻想 (圣兽之王风)',
      shortCn: '唯美厚涂',
      hpFrame: '#f5e7c6',
    },
    pixel_moe: {
      id: 'pixel_moe',
      name: 'Crisp Pixel Moe',
      cn: '高清像素萌娘 (320×180)',
      shortCn: '像素萌娘',
      hpFrame: '#fff3d6',
    },
  };

  const STYLE_ORDER = ['sd_moe', 'tactical', 'vanillaware', 'pixel_moe'];
  let activeStyleId = 'sd_moe';
  const bgCaches = {};

  // Dedicated 320x180 offscreen framebuffer for True Crisp Pixel Art mode!
  const pixCanvas = document.createElement('canvas');
  pixCanvas.width = 320;
  pixCanvas.height = 180;
  const pixCtx = pixCanvas.getContext('2d');
  pixCtx.imageSmoothingEnabled = false;

  // Per-unit distinct anime-girl hair, eye & accessory identities!
  const GIRL_PROFILES = {
    player: {
      clubman:   { hair: '#f7b267', hairDark: '#c97a38', eye: '#1fa69a', outfit: '#2ec4b6', outfitDark: '#198278', trim: '#ffe066', style: 'neko' },
      slinger:   { hair: '#56cfe1', hairDark: '#2a8da8', eye: '#f48c06', outfit: '#38b6a8', outfitDark: '#1c736d', trim: '#ffd166', style: 'braid' },
      brute:     { hair: '#ff8fa3', hairDark: '#c94c68', eye: '#ffbe0b', outfit: '#22a699', outfitDark: '#13665e', trim: '#f8efd9', style: 'twin_high' },
      shieldman: { hair: '#ffe169', hairDark: '#cf9e27', eye: '#219ebc', outfit: '#219ebc', outfitDark: '#125c78', trim: '#ffd166', style: 'valkyrie' },
      archer:    { hair: '#72efdd', hairDark: '#2ea89c', eye: '#fb8500', outfit: '#1b9aaa', outfitDark: '#106270', trim: '#ffe066', style: 'twintail' },
      axeman:    { hair: '#ff758f', hairDark: '#b83755', eye: '#ffd166', outfit: '#2a9d8f', outfitDark: '#19615a', trim: '#f4c549', style: 'horned_buns' },
      pikeman:   { hair: '#e8eef5', hairDark: '#9fb0c7', eye: '#00b4d8', outfit: '#1d6fa3', outfitDark: '#114166', trim: '#ffe066', style: 'ponytail' },
      musketeer: { hair: '#b8a6f5', hairDark: '#735ec2', eye: '#06d6a0', outfit: '#168aad', outfitDark: '#0e526b', trim: '#ffd166', style: 'tricorne' },
      grenadier: { hair: '#ffd166', hairDark: '#c78c20', eye: '#ef476f', outfit: '#1f9e8c', outfitDark: '#136358', trim: '#ff758f', style: 'beret' },
    },
    enemy: {
      clubman:   { hair: '#3d2838', hairDark: '#1f121d', eye: '#ff3b5c', outfit: '#c92a42', outfitDark: '#7a1527', trim: '#ff9f43', style: 'neko' },
      slinger:   { hair: '#80203a', hairDark: '#470d1e', eye: '#ffbe0b', outfit: '#b5233a', outfitDark: '#691020', trim: '#f4a261', style: 'braid' },
      brute:     { hair: '#d9d2e0', hairDark: '#877d94', eye: '#ff2a55', outfit: '#9e1c34', outfitDark: '#570d1c', trim: '#e09f3e', style: 'twin_high' },
      shieldman: { hair: '#e0d6e8', hairDark: '#8f829c', eye: '#ff2e55', outfit: '#3b2438', outfitDark: '#1f101e', trim: '#e63946', style: 'valkyrie' },
      archer:    { hair: '#521b38', hairDark: '#260a1a', eye: '#ff595e', outfit: '#a61e34', outfitDark: '#590d1b', trim: '#ff9f1c', style: 'twintail' },
      axeman:    { hair: '#f0e6f5', hairDark: '#9e8fa8', eye: '#ff1e42', outfit: '#8c162b', outfitDark: '#4a0916', trim: '#ffbe0b', style: 'horned_buns' },
      pikeman:   { hair: '#2e2236', hairDark: '#140d1a', eye: '#ff4d6d', outfit: '#8a1c32', outfitDark: '#470c18', trim: '#e9c46a', style: 'ponytail' },
      musketeer: { hair: '#7a1f3d', hairDark: '#3d0c1d', eye: '#ffd166', outfit: '#421d33', outfitDark: '#1f0b18', trim: '#ff4d6d', style: 'tricorne' },
      grenadier: { hair: '#f5b8c8', hairDark: '#b36b80', eye: '#ff1e42', outfit: '#b01e36', outfitDark: '#610d1c', trim: '#ffe066', style: 'beret' },
    },
  };

  function getStyle() { return STYLES[activeStyleId] || STYLES.sd_moe; }
  function setStyle(id) { if (STYLES[id]) activeStyleId = id; return activeStyleId; }
  function cycleStyle() {
    activeStyleId = STYLE_ORDER[(STYLE_ORDER.indexOf(activeStyleId) + 1) % STYLE_ORDER.length];
    return activeStyleId;
  }

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  // =========================================================================
  // 1. FOUR COMPLETELY DIFFERENT 2.5D ANIME ENVIRONMENTS
  // =========================================================================
  function buildStageBackground(styleId) {
    const c = document.createElement('canvas');
    c.width = FIELD.width;
    c.height = FIELD.height;
    const ctx = c.getContext('2d');

    if (styleId === 'sd_moe') {
      // STYLE 1: BLUE ARCHIVE / PRINCESS CONNECT — Pastel Sunny Sakura Academy Valley!
      const sky = ctx.createLinearGradient(0, 0, 0, 420);
      sky.addColorStop(0, '#62b6ff');
      sky.addColorStop(0.52, '#a8dcff');
      sky.addColorStop(0.88, '#e3f4ff');
      sky.addColorStop(1, '#fff3e8');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);

      // Soft bright cumulus anime clouds (no harsh dark lines!)
      for (const [cx, cy, sc] of [[180, 122, 1.15], [560, 96, 1.35], [960, 118, 1.1], [1180, 155, 0.85]]) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.beginPath();
        ctx.arc(cx, cy, 32 * sc, 0, Math.PI * 2);
        ctx.arc(cx + 34 * sc, cy - 10 * sc, 36 * sc, 0, Math.PI * 2);
        ctx.arc(cx + 72 * sc, cy - 2 * sc, 28 * sc, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(182, 214, 248, 0.35)';
        ctx.beginPath();
        ctx.ellipse(cx + 36 * sc, cy + 16 * sc, 54 * sc, 10 * sc, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Pastel distant anime mountains + floating academy spires
      const drawHill = (pts, col1, col2) => {
        const g = ctx.createLinearGradient(0, 180, 0, 440);
        g.addColorStop(0, col1); g.addColorStop(1, col2);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(-10, 460);
        for (let i = 0; i < pts.length; i++) {
          if (i === 0) ctx.lineTo(pts[0][0], pts[0][1]);
          else {
            const p = pts[i - 1], q = pts[i];
            ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
          }
        }
        ctx.lineTo(FIELD.width + 10, 460);
        ctx.closePath();
        ctx.fill();
      };
      drawHill([[0, 290], [210, 195], [460, 275], [680, 185], [940, 265], [1160, 190], [1300, 260]], '#98c1e8', '#cde4f7');
      drawHill([[0, 360], [240, 305], [520, 355], [780, 300], [1060, 350], [1300, 315]], '#80d494', '#a7e8a2');

      // Lush pastel spring grass
      ctx.fillStyle = '#8ee089';
      ctx.fillRect(0, 395, FIELD.width, 82);

      // Fluffy Sakura Trees along the road!
      const drawSakura = (x, y, s) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(s, s);
        ctx.fillStyle = 'rgba(76, 45, 68, 0.16)';
        ctx.beginPath(); ctx.ellipse(8, 4, 34, 9, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#8c584c';
        ctx.strokeStyle = '#57332e';
        ctx.lineWidth = 2.4;
        rr(ctx, -7, -38, 14, 40, 5); ctx.fill(); ctx.stroke();
        for (const [px, py, r, col] of [[-20, -48, 22, '#ff9eb5'], [20, -46, 21, '#ffadc2'], [0, -64, 26, '#ffc8d6'], [-6, -72, 16, '#ffe5ec']]) {
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      };
      for (const [x, y, s] of [[65, 438, 1.15], [245, 432, 0.92], [440, 426, 0.78], [840, 426, 0.78], [1035, 432, 0.92], [1215, 438, 1.15]]) {
        drawSakura(x, y, s);
      }

      // Clean creamy sunlit cobblestone walkway!
      ctx.fillStyle = '#e0be96';
      ctx.fillRect(0, FIELD.roadTop - 6, FIELD.width, FIELD.roadBottom - FIELD.roadTop + 26);
      const road = ctx.createLinearGradient(0, FIELD.roadTop, 0, FIELD.roadBottom + 16);
      road.addColorStop(0, '#fff2dc');
      road.addColorStop(0.55, '#fce5c2');
      road.addColorStop(1, '#ecc79a');
      ctx.fillStyle = road;
      ctx.fillRect(0, FIELD.roadTop, FIELD.width, FIELD.roadBottom - FIELD.roadTop + 16);

      // Soft warm flower/stone tiles
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      for (let i = 0; i < 20; i++) {
        rr(ctx, ((i * 179 + 60) % 1160) + 60, FIELD.roadTop + 18 + ((i * 53) % 105), 34, 10, 5);
        ctx.fill();
      }

      // Foreground spring grass
      const fg = ctx.createLinearGradient(0, FIELD.roadBottom + 16, 0, FIELD.height);
      fg.addColorStop(0, '#78cf7e'); fg.addColorStop(1, '#4ca36e');
      ctx.fillStyle = fg;
      ctx.fillRect(0, FIELD.roadBottom + 16, FIELD.width, FIELD.height - FIELD.roadBottom);

    } else if (styleId === 'tactical') {
      // STYLE 2: ARKNIGHTS / GIRLS' FRONTLINE — Cool Industrial-Tactical Dusk!
      const sky = ctx.createLinearGradient(0, 0, 0, 440);
      sky.addColorStop(0, '#0d131f');
      sky.addColorStop(0.55, '#1d293d');
      sky.addColorStop(0.88, '#384c63');
      sky.addColorStop(1, '#617a8c');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);

      // Subtle futuristic tactical grid & horizon radar arcs in sky
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.08)';
      ctx.lineWidth = 1;
      for (let x = 0; x < FIELD.width; x += 64) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 450); ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(640, 460, 260, Math.PI, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(640, 460, 390, Math.PI, Math.PI * 2); ctx.stroke();

      // Sleek silhouetted ruined skyscrapers / tactical ridges
      ctx.fillStyle = '#182233';
      const skyline = [[0, 310, 90], [90, 250, 70], [160, 290, 110], [270, 220, 65], [335, 315, 130], [465, 275, 85], [550, 330, 180], [730, 260, 80], [810, 310, 110], [920, 215, 70], [990, 285, 120], [1110, 240, 85], [1195, 300, 90]];
      for (const [bx, by, bw] of skyline) {
        ctx.fillRect(bx, by, bw - 3, 470 - by);
        // Tiny glowing amber/cyan tactical beacon dots
        ctx.fillStyle = (bx % 2 === 0) ? 'rgba(0, 229, 255, 0.45)' : 'rgba(255, 190, 11, 0.45)';
        ctx.fillRect(bx + 12, by + 16, 12, 3);
        ctx.fillStyle = '#182233';
      }

      // Steel barricade wall behind road
      ctx.fillStyle = '#243042';
      ctx.fillRect(0, 405, FIELD.width, 65);
      // Yellow/black caution stripes along tactical highway curb!
      ctx.fillStyle = '#171d29';
      ctx.fillRect(0, FIELD.roadTop - 12, FIELD.width, 12);
      ctx.fillStyle = '#ffbe0b';
      for (let sx = 0; sx < FIELD.width; sx += 44) {
        ctx.beginPath();
        ctx.moveTo(sx, FIELD.roadTop - 12);
        ctx.lineTo(sx + 20, FIELD.roadTop - 12);
        ctx.lineTo(sx + 10, FIELD.roadTop);
        ctx.lineTo(sx - 10, FIELD.roadTop);
        ctx.closePath();
        ctx.fill();
      }

      // Cool slate asphalt tactical battlefield road with crisp lane telemetry lines
      const road = ctx.createLinearGradient(0, FIELD.roadTop, 0, FIELD.roadBottom + 20);
      road.addColorStop(0, '#374354');
      road.addColorStop(0.5, '#465466');
      road.addColorStop(1, '#2a3442');
      ctx.fillStyle = road;
      ctx.fillRect(0, FIELD.roadTop, FIELD.width, FIELD.roadBottom - FIELD.roadTop + 18);

      ctx.strokeStyle = 'rgba(0, 229, 255, 0.25)';
      ctx.lineWidth = 2;
      ctx.setLineDash([28, 22]);
      ctx.beginPath();
      ctx.moveTo(0, (FIELD.roadTop + FIELD.roadBottom) / 2);
      ctx.lineTo(FIELD.width, (FIELD.roadTop + FIELD.roadBottom) / 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Foreground steel deck
      ctx.fillStyle = '#141a24';
      ctx.fillRect(0, FIELD.roadBottom + 18, FIELD.width, FIELD.height - FIELD.roadBottom);

    } else if (styleId === 'vanillaware') {
      // STYLE 3: VANILLAWARE / UNICORN OVERLORD — Golden-Hour Painterly Woodland Ruins!
      const sky = ctx.createLinearGradient(0, 0, 0, 440);
      sky.addColorStop(0, '#2a3254');
      sky.addColorStop(0.4, '#6b5375');
      sky.addColorStop(0.75, '#d68a59');
      sky.addColorStop(1, '#ffe29a');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);

      // Luminous golden sunset mist behind ancient hills
      const sun = ctx.createRadialGradient(640, 340, 25, 640, 340, 440);
      sun.addColorStop(0, 'rgba(255, 247, 196, 0.92)');
      sun.addColorStop(0.4, 'rgba(255, 198, 112, 0.42)');
      sun.addColorStop(1, 'rgba(255, 160, 80, 0)');
      ctx.fillStyle = sun;
      ctx.fillRect(0, 0, FIELD.width, 490);

      // Layered painterly woodland hills
      const paintHill = (pts, col) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(-20, 480);
        for (let i = 0; i < pts.length; i++) {
          if (i === 0) ctx.lineTo(pts[0][0], pts[0][1]);
          else {
            const p = pts[i - 1], q = pts[i];
            ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
          }
        }
        ctx.lineTo(FIELD.width + 20, 480);
        ctx.closePath();
        ctx.fill();
      };
      paintHill([[0, 270], [220, 175], [460, 260], [660, 215], [900, 170], [1140, 250], [1300, 200]], 'rgba(84, 62, 92, 0.65)');
      paintHill([[0, 340], [180, 265], [400, 330], [640, 295], [880, 330], [1100, 265], [1300, 320]], 'rgba(54, 68, 58, 0.85)');

      // Ancient ruined stone aqueduct arches in the glowing mist!
      ctx.fillStyle = 'rgba(72, 56, 68, 0.52)';
      ctx.fillRect(280, 315, 720, 18);
      for (let ax = 300; ax <= 940; ax += 90) {
        ctx.fillRect(ax, 333, 24, 95);
        ctx.beginPath();
        ctx.arc(ax + 57, 365, 33, Math.PI, Math.PI * 2);
        ctx.lineTo(ax + 90, 333);
        ctx.lineTo(ax + 24, 333);
        ctx.closePath();
        ctx.fill();
      }

      // Rich mossy forest floor
      const moss = ctx.createLinearGradient(0, 395, 0, 480);
      moss.addColorStop(0, '#3a5743'); moss.addColorStop(1, '#637a47');
      ctx.fillStyle = moss;
      ctx.fillRect(0, 395, FIELD.width, 85);

      // Sun-dappled warm golden woodland road
      const road = ctx.createLinearGradient(0, FIELD.roadTop - 8, 0, FIELD.roadBottom + 24);
      road.addColorStop(0, '#a37146');
      road.addColorStop(0.28, '#deb076');
      road.addColorStop(0.65, '#f0ca8e');
      road.addColorStop(1, '#8c5e3a');
      ctx.fillStyle = road;
      ctx.fillRect(0, FIELD.roadTop - 6, FIELD.width, FIELD.roadBottom - FIELD.roadTop + 26);

      // Warm diagonal Tyndall sunbeams pouring across the woodland stage!
      const beamG = ctx.createLinearGradient(420, 0, 740, 620);
      beamG.addColorStop(0, 'rgba(255, 242, 184, 0.24)');
      beamG.addColorStop(1, 'rgba(255, 224, 140, 0.0)');
      ctx.fillStyle = beamG;
      for (const bx of [260, 520, 780]) {
        ctx.beginPath();
        ctx.moveTo(bx, 0); ctx.lineTo(bx + 120, 0);
        ctx.lineTo(bx + 320, 620); ctx.lineTo(bx + 160, 620);
        ctx.closePath();
        ctx.fill();
      }

      // Deep foreground silhouette foliage
      ctx.fillStyle = '#232e28';
      ctx.fillRect(0, FIELD.roadBottom + 18, FIELD.width, FIELD.height - FIELD.roadBottom);

    } else {
      // STYLE 4: TRUE 320x180 CRISP PIXEL ART BACKGROUND (rendered at 1/4 res then nearest-neighbor scaled!)
      const p = document.createElement('canvas');
      p.width = 320; p.height = 180;
      const g = p.getContext('2d');
      g.imageSmoothingEnabled = false;

      // Pixel-banded retro anime sunset sky with checkerboard dithering!
      const bands = ['#203562', '#355c99', '#5e88c9', '#99c2eb', '#f5d6b8'];
      for (let i = 0; i < bands.length; i++) {
        g.fillStyle = bands[i];
        g.fillRect(0, i * 20, 320, 22);
        if (i < bands.length - 1) {
          g.fillStyle = bands[i + 1];
          for (let x = 0; x < 320; x += 2) g.fillRect(x, (i + 1) * 20 - 2 + (x % 4 === 0 ? 1 : 0), 1, 1);
        }
      }
      // Crisp pixel clouds
      g.fillStyle = '#fff9f0';
      for (const [cx, cy] of [[42, 26], [148, 20], [250, 28]]) {
        g.fillRect(cx, cy, 34, 8); g.fillRect(cx + 6, cy - 5, 20, 6); g.fillRect(cx - 4, cy + 3, 42, 5);
      }
      // Crisp blocky pixel mountains
      g.fillStyle = '#476891';
      for (const [mx, mh] of [[40, 48], [115, 58], [195, 52], [275, 46]]) {
        for (let y = 0; y < mh; y += 2) {
          g.fillRect(mx - y, 102 - mh + y, y * 2, 2);
        }
      }
      // Pixel grass & bushes
      g.fillStyle = '#4da65b'; g.fillRect(0, 98, 320, 22);
      g.fillStyle = '#368049';
      for (let x = 8; x < 320; x += 28) { g.fillRect(x, 96, 12, 6); g.fillRect(x + 2, 93, 8, 3); }
      // Pixel cobblestone road (y = 118..154 in 320x180 space!)
      g.fillStyle = '#c49056'; g.fillRect(0, 117, 320, 39);
      g.fillStyle = '#edd098'; g.fillRect(0, 119, 320, 34);
      g.fillStyle = '#d6ae70';
      for (let i = 0; i < 40; i++) g.fillRect((i * 37) % 312, 122 + (i * 11) % 28, 7, 2);
      g.fillStyle = '#6b4226';
      g.fillRect(0, 118, 320, 1); g.fillRect(0, 154, 320, 1);
      // Foreground pixel grass
      g.fillStyle = '#2d6e46'; g.fillRect(0, 155, 320, 25);
      g.fillStyle = '#1e4a34'; g.fillRect(0, 168, 320, 12);

      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(p, 0, 0, 1280, 720);
    }
    return c;
  }

  // =========================================================================
  // 2. TRUE ANIME-GIRL SKELETAL ENGINE — 3 DISTINCT NON-PIXEL PROPORTIONS + 1 TRUE PIXEL ENGINE!
  // =========================================================================

  // Draws flowing anime hair strands & era headwear with spring physics!
  function drawAnimeHairBack(ctx, prof, spec, sway, hit) {
    const col = hit ? '#ffffff' : prof.hair;
    const dark = hit ? '#ffffff' : prof.hairDark;
    const stroke = spec.outline;
    const hr = spec.hr;

    ctx.fillStyle = col;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = spec.lw;

    if (prof.style === 'twintail' || prof.style === 'twin_high' || prof.style === 'beret') {
      // Sweeping bouncy twin-tails flowing behind her!
      const len = spec.hairLen * 1.15;
      for (const sgn of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(sgn * hr * 0.72, -hr * 1.1);
        ctx.quadraticCurveTo(sgn * hr * 1.3 - sway * 0.9, -hr * 0.1, sgn * hr * 0.9 - sway * 1.4, len);
        ctx.quadraticCurveTo(sgn * hr * 0.4 - sway * 0.6, len * 0.5, sgn * hr * 0.45, -hr * 0.9);
        ctx.closePath();
        ctx.fillStyle = sgn < 0 ? dark : col;
        ctx.fill();
        if (spec.lw > 0) ctx.stroke();
      }
    } else if (prof.style === 'ponytail' || prof.style === 'braid') {
      // Long athletic ponytail / braid whipping behind!
      ctx.beginPath();
      ctx.moveTo(-hr * 0.65, -hr * 1.25);
      ctx.quadraticCurveTo(-hr * 1.5 - sway, -hr * 0.2, -hr * 1.1 - sway * 1.5, spec.hairLen * 1.1);
      ctx.quadraticCurveTo(-hr * 0.3 - sway * 0.6, spec.hairLen * 0.3, -hr * 0.3, -hr * 0.9);
      ctx.closePath();
      ctx.fill();
      if (spec.lw > 0) ctx.stroke();
    } else if (prof.style === 'valkyrie' || prof.style === 'tricorne') {
      // Flowing long princess/valkyrie waist-length hair!
      ctx.beginPath();
      ctx.moveTo(-hr * 0.95, -hr * 1.1);
      ctx.quadraticCurveTo(-hr * 1.3 - sway * 0.8, 0, -hr * 0.95 - sway * 1.2, spec.hairLen * 1.2);
      ctx.lineTo(hr * 0.45 - sway * 0.6, spec.hairLen * 1.05);
      ctx.quadraticCurveTo(hr * 0.9, -hr * 0.2, hr * 0.85, -hr * 1.0);
      ctx.closePath();
      ctx.fill();
      if (spec.lw > 0) ctx.stroke();
    } else {
      // Fluffy bob hair
      ctx.beginPath();
      ctx.arc(-1, -hr * 0.95, hr * 1.08, Math.PI * 0.72, Math.PI * 2.22);
      ctx.lineTo(hr * 0.8, 2);
      ctx.lineTo(-hr * 1.0, 2);
      ctx.closePath();
      ctx.fill();
      if (spec.lw > 0) ctx.stroke();
    }
  }

  function drawAnimeHeadFront(ctx, prof, spec, sway, hit) {
    const hr = spec.hr;
    const stroke = spec.outline;
    const fc = (c) => (hit ? '#ffffff' : c);

    // 1. Face contour (soft round chibi for SD, sharp pointed anime chin for Tactical & Vanillaware!)
    ctx.beginPath();
    if (spec.chinPoint > 0) {
      ctx.moveTo(-hr * 0.88, -hr * 1.0);
      ctx.arc(0, -hr * 1.0, hr * 0.88, Math.PI, Math.PI * 2);
      ctx.quadraticCurveTo(hr * 0.88, -hr * 0.2, hr * 0.16, 1 + spec.chinPoint);
      ctx.quadraticCurveTo(-hr * 0.72, -hr * 0.15, -hr * 0.88, -hr * 1.0);
    } else {
      ctx.arc(0, -hr * 0.92, hr * 0.96, 0, Math.PI * 2);
    }
    ctx.fillStyle = fc('#ffebd9');
    ctx.fill();
    if (spec.lw > 0) { ctx.strokeStyle = stroke; ctx.lineWidth = spec.lw; ctx.stroke(); }

    // 2. Signature Style-Specific Anime Eyes + Blush!
    if (!hit) {
      const eyeY = -hr * 0.78;
      const ex1 = hr * 0.12;
      const ex2 = hr * 0.62;
      if (spec.mode === 'sd_moe') {
        // Huge multi-layered sparkling Blue Archive / Priconne chibi eyes!
        for (const [ex, ew] of [[ex1, 4.4], [ex2, 3.6]]) {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.ellipse(ex, eyeY, ew, 5.2, 0, 0, Math.PI * 2); ctx.fill();
          const ig = ctx.createLinearGradient(ex, eyeY - 4, ex, eyeY + 5);
          ig.addColorStop(0, '#24182b'); ig.addColorStop(0.55, prof.eye); ig.addColorStop(1, '#fff0b8');
          ctx.fillStyle = ig;
          ctx.beginPath(); ctx.ellipse(ex + 0.4, eyeY + 0.4, ew * 0.82, 4.3, 0, 0, Math.PI * 2); ctx.fill();
          // Upper thick curved anime eyelash
          ctx.strokeStyle = '#3b2133'; ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.arc(ex, eyeY - 0.8, ew + 0.4, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
          // Twin bright white star highlights!
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(ex - 1.0, eyeY - 1.5, 1.7, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(ex + 1.4, eyeY + 1.8, 0.9, 0, Math.PI * 2); ctx.fill();
        }
        // Soft rosy pink anime cheek blushes + cute smile!
        ctx.fillStyle = 'rgba(255, 118, 152, 0.42)';
        ctx.beginPath(); ctx.ellipse(ex1 - 2.5, eyeY + 5.6, 3.4, 1.8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(ex2 + 1.5, eyeY + 5.6, 2.8, 1.6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#9e4c5c'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(hr * 0.36, eyeY + 6.4, 2.2, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();

      } else if (spec.mode === 'tactical') {
        // Cool determined Arknights sharp narrow anime eyes!
        for (const [ex, ew] of [[ex1 + 0.5, 3.6], [ex2 + 0.2, 2.9]]) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(ex - ew * 0.7, eyeY - 2.2, ew * 1.4, 4.2);
          ctx.fillStyle = prof.eye;
          ctx.fillRect(ex - ew * 0.45, eyeY - 2.0, ew * 0.95, 3.8);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(ex - 1.2, eyeY - 1.6, 1.5, 1.5);
          // Sharp upper liner angled determinedly
          ctx.strokeStyle = '#121722'; ctx.lineWidth = 2.0;
          ctx.beginPath(); ctx.moveTo(ex - ew, eyeY - 2.6); ctx.lineTo(ex + ew, eyeY - 1.8); ctx.stroke();
        }
      } else {
        // Vanillaware delicate soft painterly eyes with warm glow
        for (const [ex, ew] of [[ex1 + 0.4, 3.3], [ex2, 2.6]]) {
          ctx.fillStyle = '#472a28';
          ctx.beginPath(); ctx.ellipse(ex, eyeY, ew * 0.85, 3.5, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = prof.eye;
          ctx.beginPath(); ctx.arc(ex + 0.3, eyeY + 0.6, ew * 0.65, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff8e0';
          ctx.beginPath(); ctx.arc(ex - 0.8, eyeY - 1.0, 1.3, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    // 3. Front Anime Bangs (layered spiky bangs + glossy angel-ring hair highlight!)
    ctx.fillStyle = fc(prof.hair);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = spec.lw;
    ctx.beginPath();
    ctx.arc(0, -hr * 1.05, hr * 1.03, Math.PI * 0.95, Math.PI * 2.05);
    ctx.lineTo(hr * 0.95, -hr * 0.75);
    ctx.lineTo(hr * 0.62, -hr * 1.15);
    ctx.lineTo(hr * 0.35, -hr * 0.78);
    ctx.lineTo(hr * 0.05, -hr * 1.18);
    ctx.lineTo(-hr * 0.25, -hr * 0.75);
    ctx.lineTo(-hr * 0.58, -hr * 1.12);
    ctx.lineTo(-hr * 0.96, -hr * 0.65);
    ctx.closePath();
    ctx.fill();
    if (spec.lw > 0) ctx.stroke();

    // Glossy anime hair shine halo (天使光环!)
    if (!hit) {
      ctx.strokeStyle = spec.mode === 'vanillaware' ? 'rgba(255, 240, 175, 0.75)' : 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = spec.mode === 'sd_moe' ? 3.2 : 2.0;
      ctx.beginPath();
      ctx.arc(0, -hr * 1.12, hr * 0.72, Math.PI * 1.18, Math.PI * 1.82);
      ctx.stroke();
    }

    // 4. Era & Character Iconic Accessories (Cat Ears / Valkyrie Wings / Horned Crown / Tricorne / Beret!)
    if (prof.style === 'neko') {
      // Cute fluffy cat ears!
      for (const sgn of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(sgn * hr * 0.3, -hr * 1.85);
        ctx.lineTo(sgn * hr * 0.85, -hr * 2.55);
        ctx.lineTo(sgn * hr * 0.95, -hr * 1.65);
        ctx.closePath();
        ctx.fillStyle = fc(prof.hair); ctx.fill(); if (spec.lw > 0) ctx.stroke();
        if (!hit) {
          ctx.fillStyle = '#ff9eb5';
          ctx.beginPath();
          ctx.moveTo(sgn * hr * 0.45, -hr * 1.88);
          ctx.lineTo(sgn * hr * 0.78, -hr * 2.34);
          ctx.lineTo(sgn * hr * 0.82, -hr * 1.76);
          ctx.closePath(); ctx.fill();
        }
      }
    } else if (prof.style === 'valkyrie') {
      // Golden Valkyrie Wing Tiara!
      ctx.fillStyle = fc(prof.trim);
      ctx.beginPath();
      ctx.moveTo(-hr * 0.7, -hr * 1.5);
      ctx.lineTo(-hr * 1.45, -hr * 2.25);
      ctx.lineTo(-hr * 0.9, -hr * 1.25);
      ctx.closePath();
      ctx.fill(); if (spec.lw > 0) ctx.stroke();
      // Forehead golden circlet
      ctx.fillRect(-hr * 0.75, -hr * 1.55, hr * 1.5, 3.2);
    } else if (prof.style === 'horned_buns') {
      // Cute battle tiara with golden horns
      ctx.fillStyle = fc(prof.trim);
      for (const sgn of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(sgn * hr * 0.55, -hr * 1.75);
        ctx.quadraticCurveTo(sgn * hr * 1.25, -hr * 2.15, sgn * hr * 0.95, -hr * 2.55);
        ctx.lineTo(sgn * hr * 0.35, -hr * 1.85);
        ctx.closePath();
        ctx.fill(); if (spec.lw > 0) ctx.stroke();
      }
    } else if (prof.style === 'tricorne') {
      // Stylish officer tricorne hat + fluttering feather!
      ctx.fillStyle = fc(prof.outfitDark);
      ctx.beginPath();
      ctx.moveTo(-hr * 1.25, -hr * 1.55);
      ctx.lineTo(0, -hr * 2.45);
      ctx.lineTo(hr * 1.25, -hr * 1.55);
      ctx.closePath();
      ctx.fill(); if (spec.lw > 0) ctx.stroke();
      ctx.fillStyle = fc(prof.trim);
      ctx.beginPath();
      ctx.moveTo(-hr * 0.4, -hr * 2.1);
      ctx.quadraticCurveTo(-hr * 1.3 - sway * 0.5, -hr * 2.8, -hr * 0.5, -hr * 2.75);
      ctx.fill();
    } else if (prof.style === 'beret') {
      // Cute artillery beret + side ribbon!
      ctx.fillStyle = fc(prof.outfitDark);
      ctx.beginPath();
      ctx.ellipse(-2, -hr * 1.9, hr * 1.15, hr * 0.48, -0.18, 0, Math.PI * 2);
      ctx.fill(); if (spec.lw > 0) ctx.stroke();
      ctx.fillStyle = fc(prof.trim);
      ctx.beginPath(); ctx.arc(hr * 0.65, -hr * 1.75, 4, 0, Math.PI * 2); ctx.fill();
    } else if (prof.style === 'twintail' || prof.style === 'braid') {
      // Big cute hair ribbon bow!
      ctx.fillStyle = fc(prof.trim);
      ctx.beginPath();
      ctx.moveTo(-hr * 0.6, -hr * 1.45);
      ctx.lineTo(-hr * 1.15, -hr * 1.85);
      ctx.lineTo(-hr * 1.15, -hr * 1.1);
      ctx.closePath();
      ctx.fill(); if (spec.lw > 0) ctx.stroke();
    }
  }

  function drawGirlWeapon(ctx, id, prof, spec, pose) {
    const fc = (c) => (pose.hit ? '#ffffff' : c);
    ctx.strokeStyle = spec.outline;
    ctx.lineWidth = spec.lw;

    if (id === 'clubman') {
      // Tribal bone/wood club with ribbon wrap!
      ctx.fillStyle = fc('#a86f42');
      ctx.beginPath();
      ctx.moveTo(-2.5, 2); ctx.lineTo(-5.5, -24); ctx.quadraticCurveTo(0, -32, 6, -24); ctx.lineTo(2.5, 2);
      ctx.closePath(); ctx.fill(); if (spec.lw > 0) ctx.stroke();
      ctx.fillStyle = fc(prof.trim);
      ctx.fillRect(-3.5, -10, 7, 4);
    } else if (id === 'slinger') {
      const spin = pose.w > 0 ? pose.w * Math.PI * 4.5 : -0.6;
      ctx.save(); ctx.rotate(spin);
      ctx.strokeStyle = fc(prof.trim); ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -24); ctx.stroke();
      ctx.fillStyle = fc('#96a3b5');
      ctx.beginPath(); ctx.arc(0, -26, 5.5, 0, Math.PI * 2); ctx.fill();
      if (spec.lw > 0) { ctx.strokeStyle = spec.outline; ctx.lineWidth = spec.lw; ctx.stroke(); }
      ctx.restore();
    } else if (id === 'brute') {
      // Oversized Anime Giant Hammer!
      ctx.fillStyle = fc('#7d4e2d');
      rr(ctx, -2.5, -42, 5, 46, 2); ctx.fill(); if (spec.lw > 0) ctx.stroke();
      ctx.fillStyle = fc('#96a2b3');
      rr(ctx, -16, -58, 32, 20, 6); ctx.fill(); if (spec.lw > 0) ctx.stroke();
      ctx.fillStyle = fc(prof.trim);
      ctx.fillRect(-16, -51, 32, 6);
    } else if (id === 'shieldman') {
      // Radiant Anime Rapier / Valkyrie Blade
      ctx.fillStyle = fc('#fff1a8');
      ctx.beginPath();
      ctx.moveTo(-2, 4); ctx.lineTo(-3, -30); ctx.lineTo(0, -38); ctx.lineTo(3, -30); ctx.lineTo(2, 4);
      ctx.closePath(); ctx.fill(); if (spec.lw > 0) ctx.stroke();
      ctx.fillStyle = fc(prof.trim);
      rr(ctx, -8, -2, 16, 4.5, 2); ctx.fill(); if (spec.lw > 0) ctx.stroke();
    } else if (id === 'axeman') {
      // Huge gleaming Anime Crescent Battle-Axe!
      ctx.fillStyle = fc('#6e4228');
      rr(ctx, -2.5, -48, 5, 52, 2); ctx.fill(); if (spec.lw > 0) ctx.stroke();
      ctx.fillStyle = fc(prof.trim);
      ctx.beginPath();
      ctx.moveTo(-20, -48); ctx.quadraticCurveTo(0, -34, 20, -48);
      ctx.lineTo(18, -22); ctx.quadraticCurveTo(0, -33, -18, -22);
      ctx.closePath(); ctx.fill(); if (spec.lw > 0) ctx.stroke();
    } else if (id === 'pikeman') {
      // Gleaming Noble Halberd Lance + Ribbon!
      ctx.save(); ctx.rotate(Math.PI * 0.48);
      ctx.fillStyle = fc('#8c5838');
      rr(ctx, -2.2, -56, 4.4, 68, 2); ctx.fill(); if (spec.lw > 0) ctx.stroke();
      ctx.fillStyle = fc('#e6f0fa');
      ctx.beginPath(); ctx.moveTo(0, -72); ctx.lineTo(7, -50); ctx.lineTo(-7, -50); ctx.closePath();
      ctx.fill(); if (spec.lw > 0) ctx.stroke();
      ctx.fillStyle = fc(prof.trim);
      ctx.beginPath(); ctx.moveTo(0, -50); ctx.lineTo(-10, -40); ctx.lineTo(-4, -36); ctx.closePath(); ctx.fill();
      ctx.restore();
    } else if (id === 'musketeer') {
      ctx.save(); ctx.rotate(Math.PI * 0.5 - pose.s * 0.35);
      ctx.fillStyle = fc('#8c5432'); rr(ctx, -3.5, -14, 7, 22, 3); ctx.fill(); if (spec.lw > 0) ctx.stroke();
      ctx.fillStyle = fc('#4a5468'); rr(ctx, -2.2, -44, 4.4, 34, 2); ctx.fill(); if (spec.lw > 0) ctx.stroke();
      ctx.restore();
    } else if (id === 'grenadier') {
      ctx.fillStyle = fc('#2b2638');
      ctx.beginPath(); ctx.arc(0, -11, 10, 0, Math.PI * 2); ctx.fill(); if (spec.lw > 0) ctx.stroke();
      ctx.fillStyle = '#ff9f1c';
      ctx.beginPath(); ctx.arc(4, -23, 4.5 + Math.sin(performance.now() * 0.03) * 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff6bd';
      ctx.beginPath(); ctx.arc(4, -23, 2.4, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Draws an articulated Anime-Girl with style-specific proportions (2.2H SD / 3.6H Tactical / 4.2H Painterly)!
  function drawAnimeGirlFigure(ctx, id, side, styleId, pose) {
    const prof = GIRL_PROFILES[side][id] || GIRL_PROFILES[side].clubman;
    const fc = (c) => (pose.hit ? '#ffffff' : c);

    // RADICALLY DIFFERENT ANATOMY SPECS PER STYLE!
    const spec = styleId === 'sd_moe'
      ? { mode: 'sd_moe', hr: 15.5, torsoW: 15, torsoH: 15, skirtH: 11, skirtW: 24, legLen: 8.5, legW: 4.8, armLen: 11, hairLen: 18, chinPoint: 0, outline: '#4a2b3f', lw: 2.2 }
      : styleId === 'tactical'
      ? { mode: 'tactical', hr: 11.2, torsoW: 13.5, torsoH: 19, skirtH: 14, skirtW: 21, legLen: 14.5, legW: 4.2, armLen: 14, hairLen: 24, chinPoint: 2.5, outline: '#141926', lw: 1.5 }
      : { mode: 'vanillaware', hr: 10.6, torsoW: 13, torsoH: 20, skirtH: 19, skirtW: 26, legLen: 15.5, legW: 4.0, armLen: 14.5, hairLen: 30, chinPoint: 2.2, outline: 'rgba(56, 32, 24, 0.55)', lw: 1.3 };

    const moving = pose.moving;
    const walk = pose.walk;
    const idle = pose.idle;
    const w = pose.w;
    const s = pose.s;

    const stride = moving ? Math.sin(walk) : 0;
    const liftA = moving ? Math.max(0, -Math.cos(walk)) * 0.55 : 0;
    const liftB = moving ? Math.max(0, Math.cos(walk)) * 0.55 : 0;
    const hipBob = moving ? Math.abs(Math.sin(walk)) * (spec.mode === 'sd_moe' ? 5.5 : 4.0) : Math.sin(idle) * 1.4;
    const torsoLean = (moving ? 0.14 : 0.04) - w * 0.26 + s * 0.30 - (pose.hit ? 0.22 : 0);
    const sway = Math.sin(walk * 1.2 + idle * 1.4) * (moving ? 6.5 : 2.5) + s * 7;

    let frontArmAngle = moving ? -stride * 0.55 : -0.15;
    let backArmAngle = moving ? stride * 0.55 : 0.15;
    let weaponThrustX = 0;

    if (id === 'clubman' || id === 'brute' || id === 'axeman') {
      frontArmAngle = -0.35 - w * 1.75 + s * 1.65;
      backArmAngle = id === 'clubman' ? 0.45 - w * 0.4 + s * 0.3 : frontArmAngle + 0.16;
    } else if (id === 'slinger') {
      frontArmAngle = w > 0 ? -2.25 : -0.4 + s * 1.5;
      backArmAngle = 0.65 - w * 0.4;
    } else if (id === 'shieldman') {
      frontArmAngle = -0.25 - w * 1.15 + s * 1.35;
      backArmAngle = -0.45 - w * 0.25 + s * 0.3;
    } else if (id === 'archer') {
      backArmAngle = -1.35;
      frontArmAngle = -1.35 + w * 0.35;
    } else if (id === 'pikeman') {
      frontArmAngle = -0.15 - w * 0.15 + s * 0.08;
      weaponThrustX = -w * 11 + s * 22;
      backArmAngle = -0.55;
    } else if (id === 'musketeer') {
      frontArmAngle = -0.2 - s * 0.28;
      backArmAngle = -0.75 - s * 0.18;
      weaponThrustX = -s * 6;
    } else if (id === 'grenadier') {
      frontArmAngle = -0.55 - w * 1.45 + s * 1.45;
      backArmAngle = 0.45;
    }

    const totalLegH = spec.legLen * 1.85;
    ctx.save();
    ctx.translate(0, -totalLegH - hipBob);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // 1. BACK FLOWING ANIME HAIR (behind torso & cape!)
    ctx.save();
    ctx.rotate(torsoLean);
    ctx.translate(1, -spec.torsoH - 1);
    drawAnimeHairBack(ctx, prof, spec, sway, pose.hit);
    ctx.restore();

    // 2. BACK CAPE / TACTICAL COAT TAIL
    if (spec.mode === 'tactical' || spec.mode === 'vanillaware' || id === 'brute' || id === 'archer') {
      ctx.save();
      ctx.rotate(torsoLean);
      ctx.fillStyle = fc(prof.outfitDark);
      ctx.strokeStyle = spec.outline;
      ctx.lineWidth = spec.lw;
      ctx.beginPath();
      ctx.moveTo(-4, -spec.torsoH + 3);
      ctx.quadraticCurveTo(-18 - sway * 0.8, 0, -15 - sway * 1.2, spec.skirtH + 6);
      ctx.lineTo(-2 - sway * 0.4, spec.skirtH + 4);
      ctx.lineTo(2, -spec.torsoH + 6);
      ctx.closePath();
      ctx.fill();
      if (spec.lw > 0) ctx.stroke();
      ctx.restore();
    }

    // 3. BACK LEG (thigh + knee-high stocking/boot!)
    const drawGirlLeg = (xOff, hipAng, kneeAng, isFront) => {
      ctx.save();
      ctx.translate(xOff, 2);
      ctx.rotate(hipAng);
      ctx.fillStyle = fc('#ffe4cf');
      ctx.strokeStyle = spec.outline; ctx.lineWidth = spec.lw;
      rr(ctx, -spec.legW / 2, -1, spec.legW, spec.legLen + 2, spec.legW / 2);
      ctx.fill(); if (spec.lw > 0) ctx.stroke();

      ctx.translate(0, spec.legLen);
      ctx.rotate(kneeAng);
      ctx.fillStyle = fc(isFront ? prof.outfitDark : '#2b2436');
      rr(ctx, -spec.legW / 2, -1, spec.legW, spec.legLen + 2, spec.legW / 2);
      ctx.fill(); if (spec.lw > 0) ctx.stroke();
      ctx.restore();
    };
    drawGirlLeg(-3.5, -stride * 0.65 - (w > 0 ? 0.2 : 0), Math.max(0, liftB * 1.05 + (stride > 0 ? 0.25 : 0.05)), false);

    // 4. BACK ARM (+ Bow for Sun Archer!)
    ctx.save();
    ctx.rotate(torsoLean);
    ctx.translate(3, -spec.torsoH + 4);
    ctx.rotate(backArmAngle);
    ctx.fillStyle = fc('#ffebd9');
    ctx.strokeStyle = spec.outline; ctx.lineWidth = spec.lw;
    rr(ctx, -2.4, -1, 4.8, spec.armLen + 2, 2.4);
    ctx.fill(); if (spec.lw > 0) ctx.stroke();

    if (id === 'archer') {
      const pull = w * 13;
      ctx.translate(0, spec.armLen + 1);
      ctx.rotate(1.35);
      ctx.strokeStyle = fc('#fff5cc'); ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(6 - pull * 0.2, -19); ctx.lineTo(-2 - pull, 0); ctx.lineTo(6 - pull * 0.2, 19); ctx.stroke();
      ctx.strokeStyle = fc(prof.trim); ctx.lineWidth = 3.8;
      ctx.beginPath(); ctx.moveTo(6 - pull * 0.2, -19); ctx.quadraticCurveTo(22, 0, 6 - pull * 0.2, 19); ctx.stroke();
      if (w > 0.05 || !moving) {
        ctx.strokeStyle = fc('#ffe066'); ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(-2 - pull, 0); ctx.lineTo(24 - pull * 0.6, 0); ctx.stroke();
      }
    }
    ctx.restore();

    // 5. FRONT LEG
    drawGirlLeg(3.5, stride * 0.65 + (s > 0 ? 0.3 : 0), Math.max(0, liftA * 1.05 + (stride < 0 ? 0.25 : 0.05)), true);

    // 6. TORSO + PLEATED BATTLE SKIRT / DRESS!
    ctx.save();
    ctx.rotate(torsoLean);

    // Fluttering pleated anime skirt / gown
    const skirtSwing = stride * 3.5;
    ctx.fillStyle = fc(prof.outfit);
    ctx.strokeStyle = spec.outline; ctx.lineWidth = spec.lw;
    ctx.beginPath();
    ctx.moveTo(-spec.torsoW * 0.48, -4);
    ctx.lineTo(spec.torsoW * 0.48, -4);
    ctx.lineTo(spec.skirtW * 0.52 + skirtSwing, spec.skirtH);
    ctx.quadraticCurveTo(0, spec.skirtH + 4, -spec.skirtW * 0.52 + skirtSwing, spec.skirtH);
    ctx.closePath();
    ctx.fill();
    if (spec.lw > 0) ctx.stroke();

    // Cute white/gold skirt hem trim!
    if (!pose.hit) {
      ctx.strokeStyle = prof.trim;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-spec.skirtW * 0.45 + skirtSwing, spec.skirtH - 2);
      ctx.quadraticCurveTo(0, spec.skirtH + 2, spec.skirtW * 0.45 + skirtSwing, spec.skirtH - 2);
      ctx.stroke();
    }

    // Upper bodice / armor tunic
    ctx.fillStyle = fc(spec.mode === 'tactical' ? prof.outfitDark : prof.outfit);
    rr(ctx, -spec.torsoW / 2, -spec.torsoH, spec.torsoW, spec.torsoH - 1, 5);
    ctx.fill();
    if (spec.lw > 0) ctx.stroke();

    // Cute collar ribbon / tactical scarf!
    ctx.fillStyle = fc(prof.trim);
    ctx.beginPath();
    ctx.moveTo(-4, -spec.torsoH + 2);
    ctx.lineTo(5, -spec.torsoH + 2);
    ctx.lineTo(2, -spec.torsoH + 8);
    ctx.closePath();
    ctx.fill();

    // Vanillaware warm golden-hour rim light along leading silhouette!
    if (spec.mode === 'vanillaware' && !pose.hit) {
      ctx.strokeStyle = 'rgba(255, 240, 170, 0.72)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(spec.torsoW * 0.48, -spec.torsoH + 2);
      ctx.lineTo(spec.skirtW * 0.5 + skirtSwing, spec.skirtH);
      ctx.stroke();
    }

    // 7. HEAD (FRONT FACE, EYES, BANGS & ACCESSORY!)
    ctx.save();
    ctx.translate(1, -spec.torsoH - 1);
    ctx.rotate(-torsoLean * 0.42 + (pose.hit ? -0.32 : 0));
    drawAnimeHeadFront(ctx, prof, spec, sway, pose.hit);
    ctx.restore();

    // 8. FRONT SHIELD (Aegis Maiden!)
    if (id === 'shieldman') {
      ctx.save();
      ctx.translate(10 - w * 2 + s * 4, -spec.torsoH * 0.45);
      ctx.rotate(-0.08 + s * 0.15);
      ctx.fillStyle = fc(prof.trim);
      ctx.strokeStyle = spec.outline; ctx.lineWidth = spec.lw;
      ctx.beginPath(); ctx.ellipse(0, 0, 9.5, 14, 0, 0, Math.PI * 2); ctx.fill();
      if (spec.lw > 0) ctx.stroke();
      ctx.fillStyle = fc(prof.outfit);
      ctx.beginPath(); ctx.ellipse(0, 0, 5.5, 8.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // 9. FRONT WEAPON ARM + WEAPON!
    ctx.save();
    ctx.translate(-2 + weaponThrustX, -spec.torsoH + 4);
    ctx.rotate(frontArmAngle);
    ctx.fillStyle = fc('#ffebd9');
    ctx.strokeStyle = spec.outline; ctx.lineWidth = spec.lw;
    rr(ctx, -2.5, -1, 5, spec.armLen + 2, 2.5);
    ctx.fill(); if (spec.lw > 0) ctx.stroke();
    ctx.translate(0, spec.armLen + 1);
    if (id !== 'archer') {
      ctx.rotate(-0.35);
      drawGirlWeapon(ctx, id, prof, spec, pose);
    }
    ctx.restore();

    ctx.restore(); // End Torso
    ctx.restore(); // End Hip
  }

  // =========================================================================
  // 3. STYLE 4 DEDICATED TRUE PIXEL-ART ENGINE (320×180 PIXEL BUFFER!)
  // =========================================================================
  function drawPixelGirl(g, u) {
    const prof = GIRL_PROFILES[u.side][u.id] || GIRL_PROFILES[u.side].clubman;
    const px = Math.round(u.x / 4);
    const py = Math.round((u.y - u.z) / 4);
    const dir = u.dir;
    const hit = u.hitFlash > 0;
    const fc = (c) => (hit ? '#ffffff' : c);
    const step = u.isMoving ? Math.floor(u.walkPhase / 1.5) % 2 : 0;
    const w = u.windup > 0 ? 1 : 0;
    const s = u.attackAnim > 0 ? 1 : 0;

    // Ground shadow
    g.fillStyle = 'rgba(20, 14, 30, 0.35)';
    g.fillRect(px - 6, Math.round(u.y / 4) - 1, 12, 2);

    g.save();
    g.translate(px, py);
    g.scale(dir, 1);

    // 1px dark outline silhouette base
    g.fillStyle = '#1b1424';
    g.fillRect(-6, -18, 12, 11); // head outline
    g.fillRect(-5, -8, 10, 6);   // dress outline
    g.fillRect(step ? -4 : -3, -2, 3, 3); // back leg
    g.fillRect(step ? 2 : 1, -2, 3, 3);   // front leg

    // Flowing pixel twin-tails / hair back!
    g.fillStyle = fc(prof.hairDark);
    g.fillRect(-8 - step, -15, 3, 9);
    g.fillStyle = fc(prof.hair);
    g.fillRect(-7 - step, -16, 3, 7);

    // Cute pixel pleated skirt & bodice
    g.fillStyle = fc(prof.outfit);
    g.fillRect(-4, -7, 8, 5);
    g.fillStyle = fc(prof.trim);
    g.fillRect(-4, -3, 8, 1);

    // Pixel head + big sparkling 2x2 anime eyes!
    g.fillStyle = fc('#ffebd9');
    g.fillRect(-4, -16, 9, 8);
    g.fillStyle = fc(prof.hair);
    g.fillRect(-5, -18, 10, 4);
    g.fillRect(-5, -15, 3, 4);

    if (!hit) {
      g.fillStyle = prof.eye;
      g.fillRect(0, -13, 2, 2);
      g.fillRect(3, -13, 2, 2);
      g.fillStyle = '#ffffff';
      g.fillRect(0, -13, 1, 1);
      g.fillRect(3, -13, 1, 1);
      // Cat ears / crown pixels
      if (prof.style === 'neko') {
        g.fillStyle = prof.hair;
        g.fillRect(-4, -20, 2, 2); g.fillRect(2, -20, 2, 2);
      } else {
        g.fillStyle = prof.trim;
        g.fillRect(-3, -19, 6, 1);
      }
    }

    // Crisp animated pixel weapon!
    const wx = s ? 7 : w ? -2 : 4;
    const wy = s ? -8 : w ? -16 : -10;
    g.fillStyle = fc(prof.trim);
    if (u.id === 'pikeman') {
      g.fillStyle = fc('#dce6f2'); g.fillRect(wx - 2, wy + 2, 12, 2);
    } else if (u.id === 'musketeer') {
      g.fillStyle = fc('#4a5468'); g.fillRect(wx, wy + 2, 8, 2);
    } else if (u.id === 'archer') {
      g.fillStyle = fc(prof.trim); g.fillRect(5, -13, 2, 7);
    } else if (u.id === 'brute' || u.id === 'axeman') {
      g.fillStyle = fc('#7d4e2d'); g.fillRect(wx, wy, 2, 9);
      g.fillStyle = fc(u.id === 'brute' ? '#96a2b3' : prof.trim); g.fillRect(wx - 2, wy - 4, 6, 5);
    } else {
      g.fillRect(wx, wy, 3, 8);
    }

    g.restore();
  }

  function drawPixelCastle(g, state, side) {
    const camp = state[side];
    const isPlayer = side === 'player';
    const x = Math.round((isPlayer ? FIELD.leftCastleX : FIELD.rightCastleX) / 4);
    const y = Math.round((FIELD.roadTop + 108) / 4);
    const main = isPlayer ? '#e8d8be' : '#5e566e';
    const dark = isPlayer ? '#b59f80' : '#3a3447';
    const flag = isPlayer ? '#2ec4b6' : '#e63946';

    g.fillStyle = 'rgba(20, 14, 30, 0.35)';
    g.fillRect(x - 24, y - 2, 48, 5);

    // Pixel fortress silhouette by era
    g.fillStyle = '#1b1424';
    g.fillRect(x - 22, y - 38, 44, 38);
    g.fillStyle = camp.castleHitFlash > 0 ? '#ffffff' : main;
    g.fillRect(x - 20, y - 36, 40, 35);
    g.fillStyle = dark;
    g.fillRect(isPlayer ? x - 20 : x + 6, y - 36, 14, 35);

    if (camp.era >= 1) {
      g.fillStyle = isPlayer ? '#ffd166' : '#ff595e';
      g.fillRect(x - 21, y - 30, 42, 3);
    }
    if (camp.era >= 2) {
      g.fillStyle = main;
      for (let cx = -20; cx <= 16; cx += 8) g.fillRect(x + cx, y - 41, 5, 5);
    }
    // Arch gate
    g.fillStyle = '#191224';
    g.fillRect(x + (isPlayer ? 2 : -12), y - 16, 10, 16);
    // Flag
    g.fillStyle = flag;
    g.fillRect(x + (isPlayer ? -14 : 6), y - 48, 10, 5);

    // Mounted pixel turret on roof!
    if (camp.turretEra >= 0) {
      const rx = x + (isPlayer ? -Math.round(camp.turretRecoil * 3) : Math.round(camp.turretRecoil * 3));
      const ry = y - 42;
      g.fillStyle = camp.turretEra === 2 ? '#363b4a' : camp.turretEra === 1 ? '#ffd166' : '#8c5838';
      g.fillRect(rx - 8, ry - 4, 16, 6);
      g.fillStyle = '#ffe066';
      g.fillRect(rx + (isPlayer ? 6 : -8), ry - 3, 3, 3);
    }
  }

  // =========================================================================
  // 4. STYLE-NATIVE CASTLES & ARTICULATED TURRETS FOR STYLES 1–3
  // =========================================================================
  function drawMechanicalTurret(ctx, turretEra, side, recoil, time, styleId, level = 1) {
    const dir = side === 'player' ? 1 : -1;
    const isPlayer = side === 'player';
    const scale = level >= 2 ? 1.14 : 1.0;
    const stroke = styleId === 'sd_moe' ? '#4a2b3f' : styleId === 'tactical' ? '#121826' : '#3a221c';
    const lw = styleId === 'tactical' ? 1.8 : 2.2;
    const metal = isPlayer ? '#ffd166' : '#9c8ca8';
    const wood = styleId === 'tactical' ? '#4f5d75' : '#9c663b';

    ctx.save();
    ctx.scale(dir * scale, scale);
    ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.lineCap = 'round';

    if (turretEra === 0) {
      const armAngle = -0.82 + recoil * 1.48;
      ctx.save();
      ctx.translate(-4, -10); ctx.rotate(armAngle);
      ctx.fillStyle = '#6e4222'; rr(ctx, -4, -42, 8, 44, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = wood; ctx.beginPath(); ctx.arc(0, -43, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (recoil < 0.25) {
        ctx.fillStyle = '#8b95a5'; ctx.beginPath(); ctx.arc(0, -46, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = wood; rr(ctx, -26, -8, 52, 10, 3); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-14, -8); ctx.lineTo(4, -34); ctx.lineTo(18, -8); ctx.closePath(); ctx.fill(); ctx.stroke();
      for (const wx of [-14, 15]) {
        ctx.fillStyle = '#6e4222'; ctx.beginPath(); ctx.arc(wx, 4, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    } else if (turretEra === 1) {
      const tension = Math.max(0, 1 - recoil * 2.2);
      ctx.fillStyle = '#8a6220';
      ctx.beginPath(); ctx.moveTo(-16, 6); ctx.lineTo(-8, -22); ctx.lineTo(8, -22); ctx.lineTo(16, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = metal; rr(ctx, -24, -30, 52, 11, 4); ctx.fill(); ctx.stroke();
      const tipX = 16 - tension * 7, midX = 12 - tension * 22;
      ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(tipX, -44); ctx.lineTo(midX, -24); ctx.lineTo(tipX, -4); ctx.stroke();
      ctx.strokeStyle = metal; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(tipX, -44); ctx.quadraticCurveTo(32, -24, tipX, -4); ctx.stroke();
      if (recoil < 0.35) {
        ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(midX, -24); ctx.lineTo(42, -24); ctx.stroke();
      }
    } else {
      const kick = recoil * 14;
      ctx.save(); ctx.translate(-kick * 0.45, 0);
      ctx.fillStyle = wood;
      ctx.beginPath(); ctx.moveTo(-26, 4); ctx.lineTo(-20, -12); ctx.lineTo(20, -14); ctx.lineTo(24, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.translate(-kick * 0.65, -20); ctx.rotate(-0.18 - recoil * 0.14);
      ctx.fillStyle = '#33394a';
      ctx.beginPath(); ctx.moveTo(-24, -12); ctx.lineTo(34, -8); ctx.lineTo(34, 8); ctx.lineTo(-24, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = metal;
      for (const bx of [-8, 12, 30]) { rr(ctx, bx, -11, 6, 22, 2); ctx.fill(); ctx.stroke(); }
      const sp = 4.5 + Math.sin(time * 32) * 2;
      ctx.fillStyle = '#ff9f1c'; ctx.beginPath(); ctx.arc(-24, -22, sp + 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff6bd'; ctx.beginPath(); ctx.arc(-24, -22, sp * 0.55, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#6e4222'; ctx.beginPath(); ctx.arc(-2, 4, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawAnimeCastle(ctx, state, side, styleId) {
    const camp = state[side];
    const isPlayer = side === 'player';
    const baseX = isPlayer ? FIELD.leftCastleX : FIELD.rightCastleX;
    const baseY = FIELD.roadTop + 108;
    const dir = isPlayer ? 1 : -1;
    const era = camp.era;
    const pop = camp.castlePop;
    const scaleY = 1 + Math.sin(pop * Math.PI * 2.6) * pop * 0.28;
    const scaleX = 1 - Math.sin(pop * Math.PI * 2.6) * pop * 0.16;

    const stroke = styleId === 'sd_moe' ? '#4a2b3f' : styleId === 'tactical' ? '#121826' : '#3a221c';
    const lw = styleId === 'tactical' ? 2.0 : 2.8;
    const stone = styleId === 'sd_moe'
      ? (isPlayer ? '#fff4e6' : '#63536e')
      : styleId === 'tactical'
      ? (isPlayer ? '#5c6e85' : '#3b3342')
      : (isPlayer ? '#e6cfa8' : '#574659');
    const stoneDark = styleId === 'sd_moe'
      ? (isPlayer ? '#e8d0b8' : '#45384f')
      : styleId === 'tactical'
      ? (isPlayer ? '#3c4a5e' : '#26202b')
      : (isPlayer ? '#b89b72' : '#3b2e3d');
    const accent = isPlayer ? (styleId === 'tactical' ? '#00e5ff' : '#2ec4b6') : '#e63946';
    const gold = isPlayer ? '#ffd166' : '#ff8c42';

    ctx.save();
    ctx.translate(baseX, baseY);
    ctx.fillStyle = 'rgba(20, 16, 30, 0.28)';
    ctx.beginPath(); ctx.ellipse(isPlayer ? 8 : -8, 4, 104, 26, 0, 0, Math.PI * 2); ctx.fill();

    ctx.scale(scaleX, scaleY);
    if (camp.castleHitFlash > 0) ctx.translate((Math.random() - 0.5) * 7, 0);
    const fc = (c) => (camp.castleHitFlash > 0 ? '#ffffff' : c);
    ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = 'round';

    const gateX = dir * 14;
    let roofY = -154;

    if (era === 0) {
      // Era 0 Castle (Pastel Megalith Shrine / Tactical Bunker / Painterly Ruins!)
      roofY = -152;
      ctx.fillStyle = fc(stone);
      rr(ctx, -84, -142, 168, 142, styleId === 'sd_moe' ? 20 : 6);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = fc(stoneDark);
      rr(ctx, -88, -154, 176, 34, styleId === 'sd_moe' ? 14 : 4);
      ctx.fill(); ctx.stroke();
    } else if (era === 1) {
      // Era 1 Bronze Academy / Sun Sanctuary
      roofY = -168;
      ctx.fillStyle = fc(stone); rr(ctx, -88, -118, 176, 118, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = fc(stone); rr(ctx, -68, -166, 136, 52, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = fc(gold); ctx.fillRect(-88, -120, 176, 12); ctx.strokeRect(-88, -120, 176, 12);
    } else {
      // Era 2 Royal Gunpowder Palace / Bastion
      roofY = -152;
      ctx.fillStyle = fc(stoneDark); rr(ctx, -96, -176, 50, 176, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = fc(stone); rr(ctx, 46, -168, 50, 168, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = fc(stone); rr(ctx, -56, -144, 112, 144, 4); ctx.fill(); ctx.stroke();
      // Spire roofs in SD Moe & Vanillaware!
      if (styleId !== 'tactical') {
        ctx.fillStyle = fc(accent);
        ctx.beginPath(); ctx.moveTo(-102, -176); ctx.lineTo(-71, -214); ctx.lineTo(-40, -176); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(40, -168); ctx.lineTo(71, -206); ctx.lineTo(102, -168); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    }

    // Arch gate
    ctx.fillStyle = '#1b1424';
    ctx.beginPath(); ctx.arc(gateX, -34, 29, Math.PI, 0); ctx.lineTo(gateX + 29, 0); ctx.lineTo(gateX - 29, 0); ctx.closePath(); ctx.fill();

    // Glowing crystal/sun crest & banner!
    ctx.fillStyle = fc(accent);
    const bx = -dir * 50;
    ctx.beginPath(); ctx.moveTo(bx - 12, -104); ctx.lineTo(bx + 12, -104); ctx.lineTo(bx + 10, -48); ctx.lineTo(bx, -34); ctx.lineTo(bx - 10, -48); ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Tactical glowing holographic ring on Arknights fortress!
    if (styleId === 'tactical') {
      ctx.strokeStyle = accent; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(0, -154, 58, 12, 0, 0, Math.PI * 2); ctx.stroke();
    }

    // Mounted Mechanical Castle Weapon!
    if (camp.turretEra >= 0) {
      ctx.save(); ctx.translate(dir * 2, roofY);
      drawMechanicalTurret(ctx, camp.turretEra, side, camp.turretRecoil, state.time, styleId, camp.turretLevel);
      ctx.restore();
      if (camp.turretLevel >= 2) {
        ctx.save(); ctx.translate(dir * 2, roofY + 18);
        ctx.fillStyle = '#ffe066'; ctx.strokeStyle = '#1b1122'; ctx.lineWidth = 2.5;
        rr(ctx, -28, -10, 56, 20, 10); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#1b1122'; ctx.font = '900 11px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('★★ LV.2', 0, 0); ctx.restore();
      }
    } else if (isPlayer && state.phase === 'playing') {
      const cost = window.EVO_ENGINE.getTurretCost(state);
      if (cost !== null && camp.energy >= cost) {
        ctx.save(); ctx.translate(0, roofY - 22); ctx.globalAlpha = 0.78 + Math.sin(state.time * 6) * 0.22;
        ctx.fillStyle = '#ffe066'; ctx.strokeStyle = '#1b1122'; ctx.lineWidth = 3;
        rr(ctx, -46, -14, 92, 26, 13); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#1b1122'; ctx.font = '900 12px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(`+ ${ERAS[era].turret.name}`, 0, -1); ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawCastleHpBar(ctx, state, side, style) {
    const camp = state[side];
    const isPlayer = side === 'player';
    const baseX = isPlayer ? FIELD.leftCastleX : FIELD.rightCastleX;
    const baseY = FIELD.roadTop + 108;
    const hpRatio = Math.max(0, camp.hp / camp.maxHp);

    ctx.save();
    ctx.translate(baseX, baseY - 252);
    ctx.fillStyle = style.hpFrame; ctx.strokeStyle = '#181322'; ctx.lineWidth = 3;
    rr(ctx, -66, -10, 132, 18, 9); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#251e30'; rr(ctx, -61, -6, 122, 10, 5); ctx.fill();
    ctx.fillStyle = isPlayer ? '#2ec4b6' : '#e63946'; rr(ctx, -61, -6, Math.max(0, 122 * hpRatio), 10, 5); ctx.fill();
    ctx.fillStyle = '#fff9eb'; ctx.strokeStyle = '#181322'; ctx.lineWidth = 4;
    ctx.font = '800 13px system-ui, sans-serif'; ctx.textAlign = 'center';
    const label = `${Math.ceil(camp.hp)} / ${camp.maxHp}`;
    ctx.strokeText(label, 0, -16); ctx.fillText(label, 0, -16);
    ctx.restore();
  }

  function drawUnit(ctx, u, styleId) {
    const scale = u.def.scale * (styleId === 'sd_moe' ? 1.18 : 1.12);
    const w = u.windup > 0 ? 1 - u.windup / Math.max(0.05, u.windupMax) : 0;
    const s = u.attackAnim > 0 ? u.attackAnim / Math.max(0.05, u.attackAnimMax) : 0;

    ctx.save();
    ctx.translate(u.x, u.y);

    if (u.isBoss && !u.dead) {
      const pulse = 1 + Math.sin(performance.now() * 0.008) * 0.12;
      ctx.strokeStyle = '#ffbe0b'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(0, 2, 42 * pulse, 13 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
    }

    const shadowScale = Math.max(0.4, 1 - u.z / 260);
    ctx.fillStyle = 'rgba(28, 18, 36, 0.25)';
    ctx.beginPath(); ctx.ellipse(3, 2, 20 * scale * shadowScale, 6.5 * scale * shadowScale, 0, 0, Math.PI * 2); ctx.fill();

    ctx.translate(0, -u.z);
    let deathShrink = 1;
    if (u.dead) {
      deathShrink = u.deadTimer < 0.16 ? Math.max(0.05, u.deadTimer / 0.16) : 1;
      ctx.translate(0, -26 * scale); ctx.rotate(u.tumbleAngle); ctx.translate(0, 26 * scale);
    }

    ctx.scale(u.dir * scale * deathShrink, scale * deathShrink);
    drawAnimeGirlFigure(ctx, u.id, u.side, styleId, {
      moving: u.isMoving && !u.dead, walk: u.walkPhase, idle: u.idlePhase,
      w: u.dead ? 0 : w, s: u.dead ? 0 : s, hit: u.hitFlash > 0,
    });
    ctx.restore();

    if (!u.dead && (u.isBoss || u.hp < u.maxHp)) {
      const bw = (u.isBoss ? 72 : 36) * Math.min(1.25, u.def.scale);
      const bh = u.isBoss ? 7 : 4;
      const barY = u.y - u.z - 84 * scale - (u.isBoss ? 12 : 2);
      if (u.isBoss) {
        ctx.save(); ctx.font = '900 13px system-ui, sans-serif'; ctx.textAlign = 'center';
        ctx.strokeStyle = '#181224'; ctx.lineWidth = 4; ctx.strokeText('👑 BOSS', u.x, barY - 6);
        ctx.fillStyle = '#ffe066'; ctx.fillText('👑 BOSS', u.x, barY - 6); ctx.restore();
      }
      ctx.fillStyle = '#181224'; ctx.fillRect(u.x - bw / 2 - 1.5, barY - 1.5, bw + 3, bh + 3);
      ctx.fillStyle = '#2d2536'; ctx.fillRect(u.x - bw / 2, barY, bw, bh);
      ctx.fillStyle = u.isBoss ? '#ff9f1c' : u.side === 'player' ? '#38d9a9' : '#ff595e';
      ctx.fillRect(u.x - bw / 2, barY, bw * Math.max(0, u.hp / u.maxHp), bh);
    }
  }

  function drawProjectilesAndFx(ctx, state) {
    for (const pr of state.projectiles) {
      const x = pr.x ?? pr.startX, y = (pr.y ?? pr.startY) - (pr.z ?? pr.startZ);
      ctx.save(); ctx.translate(x, y);
      if (pr.weapon === 'cannon') {
        ctx.fillStyle = '#ff9f1c'; ctx.beginPath(); ctx.arc(-pr.dir * 10, 0, 14, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#242230'; ctx.strokeStyle = '#fff5cc'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else if (pr.weapon === 'bomb') {
        ctx.fillStyle = '#22202e'; ctx.strokeStyle = '#fff5cc'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(0, 0, 8.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffdd57'; ctx.beginPath(); ctx.arc(-pr.dir * 5, -8, 4.5, 0, Math.PI * 2); ctx.fill();
      } else if (pr.weapon === 'catapult' || pr.weapon === 'sling') {
        const r = pr.weapon === 'catapult' ? 11 : 6;
        ctx.fillStyle = '#8d99ae'; ctx.strokeStyle = '#24182b'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else if (pr.weapon === 'ballista') {
        ctx.strokeStyle = '#ffdd57'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(-pr.dir * 26, 0); ctx.lineTo(pr.dir * 18, 0); ctx.stroke();
      } else if (pr.weapon === 'musket') {
        ctx.strokeStyle = '#fff3b0'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(-pr.dir * 32, 0); ctx.lineTo(pr.dir * 8, 0); ctx.stroke();
      } else {
        ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.moveTo(-pr.dir * 14, 0); ctx.lineTo(pr.dir * 13, 0); ctx.stroke();
      }
      ctx.restore();
    }

    for (const s of state.skyStrikes) {
      if (s.delay > 0) continue;
      ctx.fillStyle = 'rgba(255, 110, 60, 0.28)';
      ctx.beginPath(); ctx.ellipse(s.tx, s.ty, 24, 9, 0, 0, Math.PI * 2); ctx.fill();
      const y = s.y - s.z;
      ctx.save(); ctx.translate(s.x, y);
      if (s.kind === 'barrage') {
        ctx.fillStyle = '#ff6b35'; ctx.beginPath(); ctx.arc(-8, -10, 15, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#292734'; ctx.strokeStyle = '#fff5cc'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else if (s.kind === 'rockslide') {
        ctx.fillStyle = '#8b929e'; ctx.strokeStyle = '#181224'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else {
        ctx.rotate(1.15); ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(14, 0); ctx.stroke();
      }
      ctx.restore();
    }

    for (const pt of state.particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size * (pt.kind === 'smoke' ? 1.45 - alpha * 0.4 : alpha), 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    for (const v of state.vfx) {
      const t = v.age / v.life;
      ctx.save(); ctx.translate(v.x, v.y);
      if (v.kind === 'slash') {
        ctx.scale(v.dir || 1, 1); ctx.globalAlpha = 1 - t;
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 9 * (1 - t);
        ctx.beginPath(); ctx.arc(-8, 0, v.radius, -1.0, 0.9); ctx.stroke();
        ctx.strokeStyle = v.color; ctx.lineWidth = 4.5 * (1 - t); ctx.stroke();
      } else if (v.kind === 'spark') {
        ctx.globalAlpha = 1 - t; const r = v.size * (0.5 + t * 0.75);
        ctx.fillStyle = v.color; ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4, rad = i % 2 === 0 ? r : r * 0.36;
          ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath(); ctx.fill();
      } else if (v.kind === 'muzzle') {
        ctx.scale(v.dir || 1, 1); const sc = (v.scale || 1) * (1 - t * 0.5);
        ctx.fillStyle = '#fff1a8'; ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(26 * sc, -10 * sc); ctx.lineTo(16 * sc, 0); ctx.lineTo(30 * sc, 0); ctx.lineTo(16 * sc, 3 * sc); ctx.lineTo(24 * sc, 11 * sc);
        ctx.closePath(); ctx.fill();
      } else if (v.kind === 'explosion') {
        ctx.globalAlpha = Math.max(0, 1 - t * t); const r = v.radius * (0.4 + Math.sin(t * Math.PI * 0.65) * 0.88);
        for (const [rrad, col] of [[r * 1.05, '#ff6b35'], [r * 0.65, '#ffe066'], [r * 0.32, '#ffffff']]) {
          ctx.fillStyle = col; ctx.beginPath();
          for (let i = 0; i < 14; i++) {
            const a = (i * Math.PI * 2) / 14 + t * 0.4, rad = i % 2 === 0 ? rrad : rrad * 0.55;
            ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
          }
          ctx.closePath(); ctx.fill();
        }
      } else if (v.kind === 'evoBurst') {
        ctx.globalAlpha = Math.max(0, 1 - t); const r = 85 + t * 400;
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 14 * (1 - t);
        ctx.beginPath(); ctx.ellipse(0, 95, r, r * 0.34, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = v.color || '#ffe066'; ctx.lineWidth = 7 * (1 - t); ctx.stroke();
      }
      ctx.restore();
    }

    for (const pop of state.popups) {
      const alpha = Math.min(1, (pop.life / pop.maxLife) * 1.4);
      ctx.save(); ctx.globalAlpha = alpha;
      ctx.font = `900 ${pop.size}px system-ui, sans-serif`; ctx.textAlign = 'center';
      ctx.strokeStyle = '#181224'; ctx.lineWidth = 5; ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color; ctx.fillText(pop.text, pop.x, pop.y); ctx.restore();
    }
  }

  function render(ctx, state) {
    const style = getStyle();
    if (!bgCaches[style.id]) bgCaches[style.id] = buildStageBackground(style.id);

    ctx.save();
    if (state.shake > 0.2) ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);

    if (style.id === 'pixel_moe') {
      // TRUE 320x180 PIXEL-ART RENDERING PIPELINE!
      pixCtx.imageSmoothingEnabled = false;
      pixCtx.drawImage(bgCaches.pixel_moe, 0, 0, 320, 180);
      drawPixelCastle(pixCtx, state, 'player');
      drawPixelCastle(pixCtx, state, 'enemy');
      const sorted = [...state.units].sort((a, b) => a.y - b.y);
      for (const u of sorted) drawPixelGirl(pixCtx, u);

      // Pixel projectiles & explosions inside the 320x180 buffer!
      for (const pr of state.projectiles) {
        const px = Math.round((pr.x ?? pr.startX) / 4);
        const py = Math.round(((pr.y ?? pr.startY) - (pr.z ?? pr.startZ)) / 4);
        pixCtx.fillStyle = pr.weapon === 'cannon' ? '#ff6b35' : '#ffe066';
        pixCtx.fillRect(px - 2, py - 2, 4, 4);
      }
      for (const v of state.vfx) {
        if (v.kind === 'explosion' || v.kind === 'spark') {
          const px = Math.round(v.x / 4), py = Math.round(v.y / 4);
          const r = v.kind === 'explosion' ? 12 : 4;
          pixCtx.fillStyle = '#ff6b35'; pixCtx.fillRect(px - r, py - r, r * 2, r * 2);
          pixCtx.fillStyle = '#ffe066'; pixCtx.fillRect(px - r / 2, py - r / 2, r, r);
        }
      }

      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(pixCanvas, 0, 0, FIELD.width, FIELD.height);
      ctx.imageSmoothingEnabled = true;

      drawCastleHpBar(ctx, state, 'player', style);
      drawCastleHpBar(ctx, state, 'enemy', style);
      for (const pop of state.popups) {
        ctx.save(); ctx.globalAlpha = Math.min(1, (pop.life / pop.maxLife) * 1.4);
        ctx.font = `900 ${pop.size}px monospace`; ctx.textAlign = 'center';
        ctx.strokeStyle = '#181224'; ctx.lineWidth = 5; ctx.strokeText(pop.text, pop.x, pop.y);
        ctx.fillStyle = pop.color; ctx.fillText(pop.text, pop.x, pop.y); ctx.restore();
      }
    } else {
      // 1. Style-native 2.5D Environment
      ctx.drawImage(bgCaches[style.id], 0, 0);

      // Atmospheric drifting particles per style (Sakura petals / Tactical rain / Golden fireflies!)
      const tNow = performance.now() * 0.001;
      ctx.save();
      if (style.id === 'sd_moe') {
        for (let i = 0; i < 20; i++) {
          const px = ((i * 157 + tNow * (34 + (i % 4) * 12)) % (FIELD.width + 60)) - 30;
          const py = ((i * 89 + tNow * (22 + (i % 3) * 8)) % 560) + 40;
          ctx.save(); ctx.translate(px, py); ctx.rotate(tNow * 2 + i);
          ctx.fillStyle = 'rgba(255, 182, 206, 0.85)';
          ctx.beginPath(); ctx.ellipse(0, 0, 5.5, 3, 0, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      } else if (style.id === 'tactical') {
        ctx.strokeStyle = 'rgba(140, 210, 240, 0.22)'; ctx.lineWidth = 1.4;
        for (let i = 0; i < 28; i++) {
          const rx = ((i * 193 - tNow * 240) % FIELD.width + FIELD.width) % FIELD.width;
          const ry = ((i * 97 + tNow * 420) % 620);
          ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 8, ry + 18); ctx.stroke();
        }
      } else {
        for (let i = 0; i < 18; i++) {
          const fx = ((i * 173 + tNow * (14 + (i % 4) * 5)) % (FIELD.width + 60)) - 30;
          const fy = 110 + ((i * 97) % 340) + Math.sin(tNow * 1.8 + i) * 14;
          ctx.fillStyle = `rgba(255, 236, 168, ${0.32 + Math.sin(tNow * 2.6 + i) * 0.24})`;
          ctx.beginPath(); ctx.arc(fx, fy, 2.5 + (i % 3), 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();

      if (state.hoverTurretRange && state.phase === 'playing') {
        const turret = ERAS[state.player.era].turret;
        const rx = FIELD.leftCastleX + 8, ry = (FIELD.roadTop + FIELD.roadBottom) * 0.5;
        ctx.save();
        ctx.fillStyle = 'rgba(255, 224, 102, 0.14)'; ctx.strokeStyle = 'rgba(255, 224, 102, 0.85)';
        ctx.lineWidth = 3; ctx.setLineDash([10, 7]);
        ctx.beginPath(); ctx.ellipse(rx, ry, turret.range, 88, 0, -Math.PI * 0.5, Math.PI * 0.5);
        ctx.lineTo(rx, ry); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      }

      drawAnimeCastle(ctx, state, 'player', style.id);
      drawAnimeCastle(ctx, state, 'enemy', style.id);

      const sorted = [...state.units].sort((a, b) => a.y - b.y);
      for (const u of sorted) drawUnit(ctx, u, style.id);

      drawProjectilesAndFx(ctx, state);
      drawCastleHpBar(ctx, state, 'player', style);
      drawCastleHpBar(ctx, state, 'enemy', style);
    }

    // Victory Confetti & Banner (shared across all 4 engines)
    if (state.confetti && state.confetti.length > 0) {
      for (const cf of state.confetti) {
        ctx.save(); ctx.translate(cf.x, cf.y); ctx.rotate(cf.rot);
        ctx.fillStyle = cf.color; ctx.fillRect(-cf.size / 2, -cf.size * 0.35, cf.size, cf.size * 0.7);
        ctx.restore();
      }
    }

    if (state.banner) {
      const b = state.banner;
      const enter = Math.min(1, (b.duration - b.timer) * 6);
      const exit = Math.min(1, b.timer * 3);
      ctx.save(); ctx.globalAlpha = Math.min(enter, exit);
      ctx.translate(FIELD.width / 2, 108 - (1 - enter) * 18);
      ctx.font = '900 25px system-ui, sans-serif';
      const w = Math.max(320, ctx.measureText(b.text).width + 64);
      ctx.fillStyle = style.hpFrame; ctx.strokeStyle = '#181224'; ctx.lineWidth = 4;
      rr(ctx, -w / 2, -26, w, 52, 16); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#21192e'; rr(ctx, -w / 2 + 5, -21, w - 10, 42, 12); ctx.fill();
      ctx.fillStyle = b.color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(b.text, 0, 1); ctx.restore();
    }

    ctx.restore();
  }

  function drawPortrait(canvas, unitId, side = 'player') {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (activeStyleId === 'pixel_moe') {
      const p = document.createElement('canvas'); p.width = 24; p.height = 24;
      const g = p.getContext('2d'); g.imageSmoothingEnabled = false;
      drawPixelGirl(g, { id: unitId, side, x: 48, y: 88, z: 0, dir: 1, isMoving: false, walkPhase: 0, windup: 0, attackAnim: 0, hitFlash: 0 });
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(p, 0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = true;
      return true;
    }
    ctx.save();
    ctx.translate(canvas.width * 0.48, canvas.height * 0.90);
    const sc = activeStyleId === 'sd_moe' ? 0.92 : 0.80;
    ctx.scale(sc, sc);
    drawAnimeGirlFigure(ctx, unitId, side, activeStyleId, {
      moving: false, walk: 0.4, idle: 0.2, w: 0, s: 0, hit: false,
    });
    ctx.restore();
    return true;
  }

  return {
    render,
    drawPortrait,
    onReady: fn => fn(),
    STYLES,
    STYLE_ORDER,
    getStyle,
    setStyle,
    cycleStyle,
  };
})();

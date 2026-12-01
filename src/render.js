// Multi-Style 2.5D Articulated Skeletal Renderer
// 4 radically distinct art styles (switchable live!) + true 12-part limb/weapon animations + moving castle turrets!
window.EVO_RENDER = (() => {
  'use strict';

  const { FIELD, ERAS } = window.EVO_DATA;

  const STYLES = {
    miniature: {
      id: 'miniature',
      name: 'Miniature 3D',
      cn: '极简微缩',
      stroke: 'rgba(22, 34, 48, 0.22)',
      strokeW: 1.1,
      outlineUnits: false, // Clean 3D-lit miniature — NO black cartoon outlines!
      headScale: 1.0,
      eyeStyle: 'minimal',
      shadowColor: 'rgba(18, 34, 52, 0.30)',
      player: { cloth: '#1ea896', clothDark: '#127368', clothHi: '#56dec8', metal: '#e8c05a', metalDark: '#b38328', skin: '#f5c79c', wood: '#9c663b', woodDark: '#6b4222', stone: '#e2d7c5', stoneDark: '#b3a38c', accent: '#ffe169' },
      enemy:  { cloth: '#d9414e', clothDark: '#94222f', clothHi: '#ff707a', metal: '#72798a', metalDark: '#474c59', skin: '#e8b388', wood: '#6e4934', woodDark: '#472d1f', stone: '#686e7d', stoneDark: '#434854', accent: '#ff9f43' },
      hpFrame: '#f5f0e6',
    },
    shadow: {
      id: 'shadow',
      name: 'Shadow Ink',
      cn: '皮影光影',
      stroke: '#09070f',
      strokeW: 2.0,
      outlineUnits: false,
      isShadow: true,
      headScale: 0.96,
      eyeStyle: 'glow',
      shadowColor: 'rgba(10, 4, 16, 0.45)',
      player: { cloth: '#141926', clothDark: '#0b0e17', clothHi: '#2ef2d4', metal: '#1d2738', metalDark: '#0d131f', skin: '#171c2b', wood: '#171c26', woodDark: '#0c1017', stone: '#181e2c', stoneDark: '#0d111a', accent: '#2ef2d4', glow: '#5affea' },
      enemy:  { cloth: '#1c1118', clothDark: '#0e070c', clothHi: '#ff3b5c', metal: '#24141c', metalDark: '#12080d', skin: '#1f1219', wood: '#1f1218', woodDark: '#12090e', stone: '#1f131b', stoneDark: '#11090e', accent: '#ff425e', glow: '#ff6b57' },
      hpFrame: '#1c1528',
    },
    fairytale: {
      id: 'fairytale',
      name: 'Dark Storybook',
      cn: '暗黑童话',
      stroke: '#1b1122',
      strokeW: 2.8,
      outlineUnits: true,
      paperRim: '#f3e5c7',
      headScale: 1.22, // Expressive quirky dark-storybook proportions!
      eyeStyle: 'storybook',
      shadowColor: 'rgba(18, 10, 26, 0.36)',
      player: { cloth: '#228b80', clothDark: '#145954', clothHi: '#4cc9b8', metal: '#d9a441', metalDark: '#8c601c', skin: '#f2cfa8', wood: '#875432', woodDark: '#522f1b', stone: '#b8a28c', stoneDark: '#7a6554', accent: '#f7c954' },
      enemy:  { cloth: '#b82d3f', clothDark: '#701827', clothHi: '#e65564', metal: '#6a5f75', metalDark: '#3f3747', skin: '#e0b394', wood: '#5c3c2d', woodDark: '#382118', stone: '#5e5269', stoneDark: '#393042', accent: '#ff7d52' },
      hpFrame: '#f3e5c7',
    },
    cel: {
      id: 'cel',
      name: 'Cel Action',
      cn: '赛璐璐动作',
      stroke: '#182036',
      strokeW: 2.4,
      outlineUnits: true,
      headScale: 1.06,
      eyeStyle: 'anime',
      shadowColor: 'rgba(24, 42, 68, 0.28)',
      player: { cloth: '#00b4d8', clothDark: '#0077b6', clothHi: '#90e0ef', metal: '#ffd166', metalDark: '#d49a2a', skin: '#ffcfb0', wood: '#a86938', woodDark: '#73421f', stone: '#e5e0d8', stoneDark: '#b3aba0', accent: '#ffe66d' },
      enemy:  { cloth: '#ef233c', clothDark: '#a4161a', clothHi: '#ff6b7a', metal: '#6c757d', metalDark: '#3d444d', skin: '#f5be9b', wood: '#7a4b32', woodDark: '#4f2c1b', stone: '#5c6373', stoneDark: '#363b47', accent: '#ff9f1c' },
      hpFrame: '#ffffff',
    },
    inkwash: {
      id: 'inkwash',
      name: 'Ink Wash',
      cn: '水墨丹青',
      stroke: '#1c1b18',
      strokeW: 2.7,
      outlineUnits: true,
      isInkWash: true,
      headScale: 1.0,
      eyeStyle: 'minimal',
      shadowColor: 'rgba(28, 27, 24, 0.22)',
      player: { cloth: '#2d7d7a', clothDark: '#1d4d4f', clothHi: '#71b3ab', metal: '#c9a24b', metalDark: '#7a5d22', skin: '#efe2c6', wood: '#6e5239', woodDark: '#3e2d20', stone: '#d6ccb4', stoneDark: '#8f8672', accent: '#d9483b' },
      enemy:  { cloth: '#b5342a', clothDark: '#6b1d18', clothHi: '#de6a5a', metal: '#474542', metalDark: '#242321', skin: '#e8d8bc', wood: '#574233', woodDark: '#2b2019', stone: '#5e5a54', stoneDark: '#33302c', accent: '#e85d3f' },
      hpFrame: '#f2e8cf',
    },
    neon: {
      id: 'neon',
      name: 'Neon Cyber',
      cn: '霓虹赛博',
      stroke: '#00f5ff',
      strokeW: 2.2,
      outlineUnits: true,
      isNeon: true,
      isShadow: true,
      headScale: 0.98,
      eyeStyle: 'glow',
      shadowColor: 'rgba(0, 245, 255, 0.16)',
      player: { cloth: '#0c162b', clothDark: '#060c1a', clothHi: '#00f5ff', metal: '#132440', metalDark: '#081224', skin: '#0f1c33', wood: '#101d36', woodDark: '#080e1c', stone: '#0e1930', stoneDark: '#070d1c', accent: '#00f5ff', glow: '#72ffff', neonEdge: '#00f5ff' },
      enemy:  { cloth: '#260a1e', clothDark: '#140410', clothHi: '#ff2a85', metal: '#330e26', metalDark: '#1a0614', skin: '#2b0b20', wood: '#290d1f', woodDark: '#14050f', stone: '#260b1d', stoneDark: '#12040e', accent: '#ff2a85', glow: '#ff70b8', neonEdge: '#ff2a85' },
      hpFrame: '#140a26',
    },
    sketch: {
      id: 'sketch',
      name: 'Notebook Sketch',
      cn: '手绘草图',
      stroke: '#1f4485',
      strokeW: 2.1,
      outlineUnits: true,
      isSketch: true,
      headScale: 1.12,
      eyeStyle: 'storybook',
      shadowColor: 'rgba(31, 68, 133, 0.18)',
      player: { cloth: 'rgba(46, 196, 182, 0.58)', clothDark: 'rgba(26, 138, 128, 0.65)', clothHi: 'rgba(128, 237, 224, 0.55)', metal: 'rgba(255, 209, 102, 0.68)', metalDark: 'rgba(214, 158, 46, 0.68)', skin: '#fbf4e4', wood: 'rgba(186, 134, 84, 0.55)', woodDark: 'rgba(128, 86, 48, 0.6)', stone: 'rgba(208, 214, 224, 0.65)', stoneDark: 'rgba(154, 166, 186, 0.65)', accent: '#ff9f1c', pen: '#1b4793' },
      enemy:  { cloth: 'rgba(239, 71, 111, 0.56)', clothDark: 'rgba(176, 36, 68, 0.64)', clothHi: 'rgba(255, 133, 161, 0.55)', metal: 'rgba(140, 148, 166, 0.62)', metalDark: 'rgba(92, 98, 115, 0.65)', skin: '#faeee6', wood: 'rgba(166, 108, 86, 0.55)', woodDark: 'rgba(110, 68, 52, 0.6)', stone: 'rgba(178, 166, 174, 0.62)', stoneDark: 'rgba(122, 110, 120, 0.65)', accent: '#e63946', pen: '#b5232e' },
      hpFrame: '#fbf7ec',
    },
    stainedglass: {
      id: 'stainedglass',
      name: 'Stained Glass',
      cn: '彩绘玻璃',
      stroke: '#0d0a12',
      strokeW: 3.4,
      outlineUnits: true,
      isGlass: true,
      headScale: 1.02,
      eyeStyle: 'glow',
      shadowColor: 'rgba(10, 6, 18, 0.42)',
      player: { cloth: '#00c9a7', clothDark: '#007a6e', clothHi: '#7efce6', metal: '#ffc300', metalDark: '#b87d00', skin: '#ffd6a5', wood: '#c97b2b', woodDark: '#7a4412', stone: '#3b82b8', stoneDark: '#1d4973', accent: '#ffe66d', glow: '#ffffff' },
      enemy:  { cloth: '#e6194b', clothDark: '#8a0a2c', clothHi: '#ff6b93', metal: '#9b5de5', metalDark: '#571f99', skin: '#f5b895', wood: '#9e2a2b', woodDark: '#540b0e', stone: '#5e2b7a', stoneDark: '#301045', accent: '#ff9f1c', glow: '#ffe66d' },
      hpFrame: '#1a1426',
    },
  };

  const STYLE_ORDER = ['miniature', 'shadow', 'fairytale', 'cel', 'inkwash', 'neon', 'sketch', 'stainedglass'];
  let activeStyleId = 'miniature';
  let activePaintSide = 'player';
  const bgCaches = {};

  function getStyle() {
    return STYLES[activeStyleId] || STYLES.miniature;
  }

  function setStyle(id) {
    if (STYLES[id]) activeStyleId = id;
    return activeStyleId;
  }

  function cycleStyle() {
    const idx = STYLE_ORDER.indexOf(activeStyleId);
    activeStyleId = STYLE_ORDER[(idx + 1) % STYLE_ORDER.length];
    return activeStyleId;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  // =========================================================================
  // 1. FOUR COMPLETELY DISTINCT 2.5D STAGE ENVIRONMENTS (cached per style)
  // =========================================================================
  function buildStageBackground(styleId) {
    const c = document.createElement('canvas');
    c.width = FIELD.width;
    c.height = FIELD.height;
    const ctx = c.getContext('2d');

    if (styleId === 'miniature') {
      // CLEAN SUNLIT MINIATURE 3D VALLEY (Bad North / Thronefall feel — NO black outlines!)
      const sky = ctx.createLinearGradient(0, 0, 0, 390);
      sky.addColorStop(0, '#6bb6d6');
      sky.addColorStop(0.55, '#a8daf0');
      sky.addColorStop(1, '#e6f2ea');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);

      // Soft sculpted clouds
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      for (const [cx, cy, s] of [[220, 92, 1.1], [620, 74, 1.3], [1020, 108, 1.0]]) {
        ctx.beginPath();
        ctx.arc(cx, cy, 28 * s, 0, Math.PI * 2);
        ctx.arc(cx + 28 * s, cy - 8 * s, 32 * s, 0, Math.PI * 2);
        ctx.arc(cx + 60 * s, cy, 24 * s, 0, Math.PI * 2);
        ctx.fill();
      }

      // Faceted low-poly mountains (light face + cool shadow face!)
      const drawPolyPeaks = (peaks, lit, shade) => {
        for (const [x, peakY, halfW] of peaks) {
          ctx.fillStyle = lit;
          ctx.beginPath();
          ctx.moveTo(x - halfW, 430);
          ctx.lineTo(x, peakY);
          ctx.lineTo(x + 14, 430);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = shade;
          ctx.beginPath();
          ctx.moveTo(x, peakY);
          ctx.lineTo(x + halfW, 430);
          ctx.lineTo(x + 14, 430);
          ctx.closePath();
          ctx.fill();
        }
      };
      drawPolyPeaks([[170, 145, 230], [500, 120, 260], [840, 138, 250], [1160, 150, 220]], '#9dc4d1', '#77a4b8');
      drawPolyPeaks([[70, 230, 190], [340, 210, 210], [670, 200, 230], [990, 215, 210], [1230, 240, 170]], '#73b3a2', '#528f85');

      // Lush miniature lawn bank
      const grass = ctx.createLinearGradient(0, 355, 0, 480);
      grass.addColorStop(0, '#6bbf74');
      grass.addColorStop(1, '#84cc72');
      ctx.fillStyle = grass;
      ctx.fillRect(0, 355, FIELD.width, 130);

      // Sculpted warm sandstone road with clean 3D bevel edge
      ctx.fillStyle = '#c4a984';
      ctx.fillRect(0, FIELD.roadTop - 6, FIELD.width, FIELD.roadBottom - FIELD.roadTop + 26);
      const road = ctx.createLinearGradient(0, FIELD.roadTop, 0, FIELD.roadBottom + 14);
      road.addColorStop(0, '#f3e1be');
      road.addColorStop(0.5, '#ebd1a2');
      road.addColorStop(1, '#d9ba86');
      ctx.fillStyle = road;
      ctx.fillRect(0, FIELD.roadTop, FIELD.width, FIELD.roadBottom - FIELD.roadTop + 14);

      // Subtle sandstone tiles
      ctx.fillStyle = 'rgba(255, 250, 235, 0.35)';
      for (let i = 0; i < 24; i++) {
        const tx = ((i * 183 + 50) % 1180) + 50;
        const ty = FIELD.roadTop + 16 + ((i * 61) % 110);
        roundRect(ctx, tx, ty, 38 + (i % 3) * 14, 11, 5);
        ctx.fill();
      }

      // Foreground emerald lawn
      const fg = ctx.createLinearGradient(0, FIELD.roadBottom + 16, 0, FIELD.height);
      fg.addColorStop(0, '#62b56b');
      fg.addColorStop(1, '#3d7d57');
      ctx.fillStyle = fg;
      ctx.fillRect(0, FIELD.roadBottom + 16, FIELD.width, FIELD.height - FIELD.roadBottom);

      // Sculpted low-poly miniature trees (lit left half + cool shadowed right half + angled ground shadow!)
      const drawMiniTree = (x, y, s, warm) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(s, s);
        ctx.fillStyle = 'rgba(24, 48, 56, 0.22)';
        ctx.beginPath();
        ctx.ellipse(14, 4, 28, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#7d5233';
        ctx.fillRect(-5, -24, 10, 26);
        const lit = warm ? '#f5b841' : '#49a87a';
        const shd = warm ? '#d98a2b' : '#2f7a5c';
        for (const [ty, w, h] of [[-18, 28, 34], [-40, 22, 30], [-60, 16, 26]]) {
          ctx.fillStyle = lit;
          ctx.beginPath();
          ctx.moveTo(0, ty - h);
          ctx.lineTo(-w, ty);
          ctx.lineTo(0, ty + 3);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = shd;
          ctx.beginPath();
          ctx.moveTo(0, ty - h);
          ctx.lineTo(w, ty);
          ctx.lineTo(0, ty + 3);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      };
      for (const [x, y, s, w] of [[50, 425, 1.15, 0], [125, 418, 0.9, 1], [275, 422, 0.85, 0], [405, 412, 0.72, 1], [540, 410, 0.68, 0], [745, 410, 0.7, 1], [895, 418, 0.82, 0], [1035, 420, 0.92, 1], [1200, 425, 1.12, 0]]) {
        drawMiniTree(x, y, s, w);
      }
      drawMiniTree(58, 705, 1.35, 0);
      drawMiniTree(135, 718, 1.05, 1);
      drawMiniTree(1155, 718, 1.05, 1);
      drawMiniTree(1228, 705, 1.35, 0);

    } else if (styleId === 'shadow') {
      // DRAMATIC SHADOW-INK & SUNSET GLOW (Patapon / Limbo / Ori sunset theater!)
      const sky = ctx.createLinearGradient(0, 0, 0, 460);
      sky.addColorStop(0, '#1e102e');
      sky.addColorStop(0.35, '#591e42');
      sky.addColorStop(0.72, '#c84b31');
      sky.addColorStop(1, '#ffbe55');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);

      // Giant glowing storybook sun setting behind the pass!
      const sunGlow = ctx.createRadialGradient(640, 320, 40, 640, 320, 380);
      sunGlow.addColorStop(0, 'rgba(255, 244, 186, 0.95)');
      sunGlow.addColorStop(0.28, 'rgba(255, 185, 92, 0.55)');
      sunGlow.addColorStop(1, 'rgba(255, 110, 64, 0)');
      ctx.fillStyle = sunGlow;
      ctx.fillRect(0, 0, FIELD.width, 480);

      ctx.fillStyle = '#fff5cc';
      ctx.beginPath();
      ctx.arc(640, 320, 82, 0, Math.PI * 2);
      ctx.fill();

      // Misty layered silhouette mountain ridges
      const drawSil = (pts, col) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(-20, 480);
        for (const [mx, my] of pts) ctx.lineTo(mx, my);
        ctx.lineTo(FIELD.width + 20, 480);
        ctx.closePath();
        ctx.fill();
      };
      drawSil([[0, 280], [180, 170], [390, 260], [560, 210], [720, 245], [940, 155], [1140, 240], [1300, 195]], 'rgba(66, 22, 52, 0.58)');
      drawSil([[0, 345], [140, 260], [320, 325], [480, 285], [640, 345], [820, 275], [1020, 330], [1200, 260], [1300, 310]], 'rgba(34, 14, 36, 0.82)');

      // Silhouette trees along horizon
      ctx.fillStyle = '#180c1f';
      ctx.fillRect(0, 415, FIELD.width, 65);
      for (let x = 25; x < FIELD.width; x += 48) {
        if (x > 460 && x < 820) continue; // Keep central glowing sun pass clear!
        const h = 55 + ((x * 37) % 65);
        ctx.beginPath();
        ctx.moveTo(x, 422 - h);
        ctx.lineTo(x + 22, 426);
        ctx.lineTo(x - 22, 426);
        ctx.closePath();
        ctx.fill();
      }

      // Sunset-lit reflective warm amber battlefield road (high contrast for dark ink silhouettes!)
      const road = ctx.createLinearGradient(0, FIELD.roadTop, 0, FIELD.roadBottom + 20);
      road.addColorStop(0, '#c96f3a');
      road.addColorStop(0.25, '#f2a855');
      road.addColorStop(0.65, '#f7c46c');
      road.addColorStop(1, '#a84f32');
      ctx.fillStyle = road;
      ctx.fillRect(0, FIELD.roadTop - 4, FIELD.width, FIELD.roadBottom - FIELD.roadTop + 24);

      // Foreground deep shadow silhouettes
      ctx.fillStyle = '#110817';
      ctx.fillRect(0, FIELD.roadBottom + 16, FIELD.width, FIELD.height - FIELD.roadBottom);
      for (const [tx, ty, th] of [[40, 720, 155], [110, 720, 110], [1170, 720, 115], [1240, 720, 160]]) {
        ctx.beginPath();
        ctx.moveTo(tx, ty - th);
        ctx.lineTo(tx + 44, ty);
        ctx.lineTo(tx - 44, ty);
        ctx.closePath();
        ctx.fill();
      }

    } else if (styleId === 'fairytale') {
      // DARK FAIRY-TALE STORYBOOK (Don't Starve / Cult of the Lamb moody theatrical stage!)
      const sky = ctx.createLinearGradient(0, 0, 0, 430);
      sky.addColorStop(0, '#130e1f');
      sky.addColorStop(0.5, '#261d3b');
      sky.addColorStop(1, '#4c3b5c');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);

      // Pale storybook crescent moon
      ctx.fillStyle = '#f7e9c6';
      ctx.beginPath();
      ctx.arc(640, 128, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e1630';
      ctx.beginPath();
      ctx.arc(658, 118, 38, 0, Math.PI * 2);
      ctx.fill();

      // Moody purple storybook hills with sketchy ink outlines
      const hill = (pts, fill) => {
        ctx.fillStyle = fill;
        ctx.strokeStyle = '#140c1c';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(-10, 460);
        for (const [hx, hy] of pts) ctx.lineTo(hx, hy);
        ctx.lineTo(FIELD.width + 10, 460);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      };
      hill([[0, 290], [220, 195], [460, 285], [640, 240], [880, 185], [1120, 270], [1300, 210]], '#2d2442');
      hill([[0, 355], [180, 290], [420, 345], [640, 315], [890, 350], [1100, 285], [1300, 335]], '#382f4c');

      // Dark moss ground
      ctx.fillStyle = '#3c4a3d';
      ctx.fillRect(0, 395, FIELD.width, 80);

      // Gnarled twisted dark-storybook trees + warm lanterns!
      const drawGothicTree = (x, y, s, lean) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(s, s);
        ctx.strokeStyle = '#160d1e';
        ctx.lineWidth = 3.2;
        ctx.fillStyle = '#473036';
        ctx.beginPath();
        ctx.moveTo(-10, 0);
        ctx.quadraticCurveTo(lean * 8, -32, lean * 14 - 5, -62);
        ctx.lineTo(lean * 14 + 5, -62);
        ctx.quadraticCurveTo(lean * 8 + 8, -32, 10, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Swirly crown
        for (const [cx, cy, r, col] of [[lean * 14 - 16, -68, 22, '#2a4a43'], [lean * 14 + 16, -64, 20, '#33594f'], [lean * 14, -84, 24, '#3d695c']]) {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      };
      for (const [x, y, s, l] of [[70, 445, 1.1, 1], [230, 438, 0.9, -1], [410, 432, 0.8, 1], [860, 435, 0.85, -1], [1040, 440, 0.95, 1], [1215, 446, 1.1, -1]]) {
        drawGothicTree(x, y, s, l);
      }

      // Warm lantern-lit parchment/earth stage road
      const road = ctx.createLinearGradient(0, FIELD.roadTop - 6, 0, FIELD.roadBottom + 20);
      road.addColorStop(0, '#9e7856');
      road.addColorStop(0.25, '#cfa87e');
      road.addColorStop(0.7, '#d9b58a');
      road.addColorStop(1, '#856044');
      ctx.fillStyle = road;
      ctx.fillRect(0, FIELD.roadTop - 6, FIELD.width, FIELD.roadBottom - FIELD.roadTop + 26);

      // Sketchy ink road border & cross-hatch pebbles
      ctx.strokeStyle = '#1b1122';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(0, FIELD.roadTop - 5); ctx.lineTo(FIELD.width, FIELD.roadTop - 5);
      ctx.moveTo(0, FIELD.roadBottom + 16); ctx.lineTo(FIELD.width, FIELD.roadBottom + 16);
      ctx.stroke();

      // Foreground deep forest floor + warm theater vignette
      ctx.fillStyle = '#252d2b';
      ctx.fillRect(0, FIELD.roadBottom + 18, FIELD.width, FIELD.height - FIELD.roadBottom);
      const vig = ctx.createRadialGradient(640, 420, 320, 640, 420, 760);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(12,6,20,0.48)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    } else if (styleId === 'cel') {
      // CRISP CEL-SHADED ACTION (Castle Crashers / Fire Emblem Chibi bright adventure vibe!)
      const sky = ctx.createLinearGradient(0, 0, 0, 400);
      sky.addColorStop(0, '#2a85e4');
      sky.addColorStop(0.65, '#6ec5ff');
      sky.addColorStop(1, '#caf0f8');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);

      // Bold cel-shaded clouds with clean single outer outline (no internal arc lines!)
      for (const [cx, cy, s] of [[200, 126, 1.05], [650, 108, 1.15], [1070, 134, 0.95]]) {
        const drawCloudPath = () => {
          ctx.beginPath();
          ctx.arc(cx, cy, 26 * s, Math.PI, Math.PI * 2);
          ctx.arc(cx + 28 * s, cy - 10 * s, 30 * s, Math.PI, Math.PI * 2);
          ctx.arc(cx + 58 * s, cy, 21 * s, Math.PI, Math.PI * 2);
          ctx.lineTo(cx + 79 * s, cy + 5 * s);
          ctx.lineTo(cx - 26 * s, cy + 5 * s);
          ctx.closePath();
        };
        // Stroke outer halo first, then solid white fill on top to mask interior overlaps!
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#182036';
        ctx.lineWidth = 6.5;
        drawCloudPath();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        drawCloudPath();
        ctx.fill();
      }

      // Vibrant cel-shaded hills
      const celHill = (pts, col) => {
        ctx.fillStyle = col;
        ctx.strokeStyle = '#182036';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-10, 450);
        for (const [hx, hy] of pts) ctx.lineTo(hx, hy);
        ctx.lineTo(FIELD.width + 10, 450);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      };
      celHill([[0, 270], [210, 175], [430, 250], [680, 165], [920, 240], [1160, 170], [1300, 235]], '#68a6d9');
      celHill([[0, 355], [240, 295], [520, 345], [820, 285], [1080, 340], [1300, 305]], '#52b788');

      // Bright grass verge
      ctx.fillStyle = '#74c655';
      ctx.fillRect(0, 395, FIELD.width, 80);

      // Clean adventure dirt path with crisp 2-tone cel highlight
      ctx.fillStyle = '#e8c170';
      ctx.fillRect(0, FIELD.roadTop - 6, FIELD.width, FIELD.roadBottom - FIELD.roadTop + 26);
      ctx.fillStyle = '#f5d78e';
      ctx.fillRect(0, FIELD.roadTop + 10, FIELD.width, FIELD.roadBottom - FIELD.roadTop - 16);
      ctx.strokeStyle = '#182036';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(0, FIELD.roadTop - 5); ctx.lineTo(FIELD.width, FIELD.roadTop - 5);
      ctx.moveTo(0, FIELD.roadBottom + 18); ctx.lineTo(FIELD.width, FIELD.roadBottom + 18);
      ctx.stroke();

      // Foreground emerald band
      ctx.fillStyle = '#40916c';
      ctx.fillRect(0, FIELD.roadBottom + 20, FIELD.width, FIELD.height - FIELD.roadBottom);

    } else if (styleId === 'inkwash') {
      // CHINESE INK WASH SCROLL (水墨丹青 — Rice paper, misty sumi-e mountains & vermilion seal!)
      const paper = ctx.createLinearGradient(0, 0, 0, FIELD.height);
      paper.addColorStop(0, '#f3ead6');
      paper.addColorStop(0.6, '#eadcc0');
      paper.addColorStop(1, '#dfd0b0');
      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);

      // Fine aged rice-paper horizontal fibers
      ctx.fillStyle = 'rgba(115, 92, 62, 0.05)';
      for (let i = 0; i < 65; i++) {
        const fx = (i * 197) % FIELD.width;
        const fy = (i * 73) % FIELD.height;
        ctx.fillRect(fx, fy, 90 + (i % 5) * 40, 1.5);
      }

      // Giant pale vermilion red sun + traditional square calligraphy seal stamp ("战")
      ctx.fillStyle = 'rgba(196, 56, 44, 0.22)';
      ctx.beginPath();
      ctx.arc(640, 165, 76, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(1155, 136);
      ctx.fillStyle = '#b83227';
      roundRect(ctx, -20, -20, 40, 40, 4);
      ctx.fill();
      ctx.strokeStyle = '#f3ead6';
      ctx.lineWidth = 2;
      ctx.strokeRect(-15, -15, 30, 30);
      ctx.fillStyle = '#f3ead6';
      ctx.font = '900 22px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('战', 0, 2);
      ctx.restore();

      // 3 Dreamy layered sumi-e ink mountain washes with mist fading at their bases!
      const drawWashRange = (pts, topCol, botCol) => {
        const g = ctx.createLinearGradient(0, 120, 0, 440);
        g.addColorStop(0, topCol);
        g.addColorStop(0.75, botCol);
        g.addColorStop(1, 'rgba(234, 220, 192, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(-20, 460);
        ctx.lineTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) {
          const prev = pts[i - 1];
          const cur = pts[i];
          const mx = (prev[0] + cur[0]) / 2;
          ctx.quadraticCurveTo(prev[0], prev[1], mx, (prev[1] + cur[1]) / 2);
        }
        ctx.lineTo(FIELD.width + 20, 460);
        ctx.closePath();
        ctx.fill();
      };
      drawWashRange([[0, 240], [180, 120], [380, 230], [560, 135], [760, 240], [970, 115], [1160, 220], [1300, 170]], 'rgba(42, 58, 66, 0.30)', 'rgba(65, 86, 92, 0.08)');
      drawWashRange([[0, 310], [150, 210], [340, 295], [510, 235], [690, 325], [880, 210], [1080, 290], [1300, 240]], 'rgba(32, 46, 52, 0.52)', 'rgba(42, 58, 62, 0.14)');

      // Windswept calligraphic ink-brush pine branches in upper corners
      const drawInkBranch = (x, y, dir) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(dir, 1);
        ctx.strokeStyle = '#24221e';
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-10, 60);
        ctx.quadraticCurveTo(60, 20, 150, 35);
        ctx.stroke();
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(55, 32);
        ctx.quadraticCurveTo(95, -5, 130, 6);
        ctx.stroke();
        for (const [nx, ny, nr] of [[95, 18, 22], [135, 30, 26], [125, 4, 18], [62, 22, 20]]) {
          ctx.fillStyle = 'rgba(28, 42, 38, 0.78)';
          ctx.beginPath();
          ctx.ellipse(nx, ny, nr * 1.4, nr * 0.55, -0.1, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      };
      drawInkBranch(0, 285, 1);
      drawInkBranch(FIELD.width, 295, -1);

      // Earthy wash scroll battlefield road framed by sweeping ink brush borders
      const road = ctx.createLinearGradient(0, FIELD.roadTop - 8, 0, FIELD.roadBottom + 24);
      road.addColorStop(0, 'rgba(186, 158, 114, 0.45)');
      road.addColorStop(0.5, 'rgba(218, 194, 150, 0.65)');
      road.addColorStop(1, 'rgba(166, 138, 98, 0.48)');
      ctx.fillStyle = road;
      ctx.fillRect(0, FIELD.roadTop - 6, FIELD.width, FIELD.roadBottom - FIELD.roadTop + 26);

      ctx.strokeStyle = 'rgba(28, 27, 24, 0.75)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(0, FIELD.roadTop - 4);
      ctx.quadraticCurveTo(420, FIELD.roadTop - 10, 840, FIELD.roadTop - 3);
      ctx.quadraticCurveTo(1080, FIELD.roadTop + 2, FIELD.width, FIELD.roadTop - 5);
      ctx.moveTo(0, FIELD.roadBottom + 16);
      ctx.quadraticCurveTo(500, FIELD.roadBottom + 21, 960, FIELD.roadBottom + 13);
      ctx.lineTo(FIELD.width, FIELD.roadBottom + 18);
      ctx.stroke();

    } else if (styleId === 'neon') {
      // SYNTHWAVE / NEON CYBER ARCADE (霓虹赛博 — Retro sunset sun + 3D perspective laser grid!)
      const sky = ctx.createLinearGradient(0, 0, 0, 470);
      sky.addColorStop(0, '#05020d');
      sky.addColorStop(0.48, '#14062b');
      sky.addColorStop(0.84, '#360a4a');
      sky.addColorStop(1, '#7a105c');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);

      // Tiny cyber stars
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      for (let i = 0; i < 42; i++) {
        ctx.fillRect((i * 193) % FIELD.width, (i * 67) % 270, 2, 2);
      }

      // Retro segmented neon Synthwave Sun (clipped cleanly to circle!)
      ctx.save();
      ctx.beginPath();
      ctx.arc(640, 265, 108, 0, Math.PI * 2);
      ctx.clip();
      const sunG = ctx.createLinearGradient(0, 150, 0, 340);
      sunG.addColorStop(0, '#fff275');
      sunG.addColorStop(0.5, '#ff6b35');
      sunG.addColorStop(1, '#ff1e8e');
      ctx.fillStyle = sunG;
      ctx.fillRect(520, 150, 240, 230);
      // Horizontal retro slice bars across lower half of sun
      ctx.fillStyle = '#25073d';
      for (let sy = 250; sy < 375; sy += 14) {
        ctx.fillRect(520, sy, 240, 3 + (sy - 250) * 0.06);
      }
      ctx.restore();

      // Wireframe neon polygon mountains!
      const drawWirePeaks = (pts, edgeCol, fillCol) => {
        ctx.fillStyle = fillCol;
        ctx.strokeStyle = edgeCol;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-10, 470);
        for (const [mx, my] of pts) ctx.lineTo(mx, my);
        ctx.lineTo(FIELD.width + 10, 470);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Wireframe vertical facets
        ctx.strokeStyle = edgeCol;
        ctx.globalAlpha = 0.32;
        for (let i = 1; i < pts.length - 1; i++) {
          ctx.beginPath();
          ctx.moveTo(pts[i][0], pts[i][1]);
          ctx.lineTo(pts[i][0] + 22, 470);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      };
      drawWirePeaks([[0, 340], [160, 225], [340, 330], [500, 250], [640, 355], [790, 240], [960, 325], [1130, 210], [1300, 320]], '#ff2a85', '#130524');
      drawWirePeaks([[0, 405], [120, 335], [270, 395], [440, 340], [640, 415], [840, 335], [1030, 395], [1200, 330], [1300, 390]], '#00f5ff', '#0a0417');

      // Deep cyber floor + 3D perspective neon laser-grid road!
      ctx.fillStyle = '#090314';
      ctx.fillRect(0, FIELD.roadTop - 6, FIELD.width, FIELD.height - FIELD.roadTop + 10);

      // Glowing magenta horizon line
      ctx.strokeStyle = '#ff2a85';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, FIELD.roadTop - 4); ctx.lineTo(FIELD.width, FIELD.roadTop - 4);
      ctx.moveTo(0, FIELD.roadBottom + 16); ctx.lineTo(FIELD.width, FIELD.roadBottom + 16);
      ctx.stroke();

      // Perspective grid lines converging toward (640, 330)!
      ctx.strokeStyle = 'rgba(0, 245, 255, 0.34)';
      ctx.lineWidth = 1.6;
      for (let gx = -500; gx <= FIELD.width + 500; gx += 110) {
        ctx.beginPath();
        ctx.moveTo(640 + (gx - 640) * 0.42, FIELD.roadTop - 4);
        ctx.lineTo(gx, FIELD.height);
        ctx.stroke();
      }
      for (let gy = FIELD.roadTop + 14; gy < FIELD.height; gy += 28) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(FIELD.width, gy);
        ctx.stroke();
      }

    } else if (styleId === 'sketch') {
      // GRAPH-PAPER NOTEBOOK SKETCH (手绘草图 — Graph grid, margin line, blue-pen doodles!)
      ctx.fillStyle = '#fbf7ec';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);

      // Subtle cyan graph paper squares (28px grid)
      ctx.strokeStyle = 'rgba(92, 164, 214, 0.24)';
      ctx.lineWidth = 1;
      for (let x = 0; x < FIELD.width; x += 28) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, FIELD.height); ctx.stroke();
      }
      for (let y = 0; y < FIELD.height; y += 28) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(FIELD.width, y); ctx.stroke();
      }

      // Red vertical notebook margin rule & 3 binder punch holes on left!
      ctx.strokeStyle = 'rgba(224, 92, 92, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(56, 0); ctx.lineTo(56, FIELD.height); ctx.stroke();
      for (const hy of [140, 360, 580]) {
        ctx.fillStyle = '#e5dfd0';
        ctx.strokeStyle = 'rgba(130, 120, 105, 0.5)';
        ctx.beginPath(); ctx.arc(28, hy, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }

      // Hand-doodled pen mountains & clouds (double sketchy lines!)
      const sketchPoly = (pts, col, fill) => {
        if (fill) {
          ctx.fillStyle = fill;
          ctx.beginPath();
          ctx.moveTo(pts[0][0], 450);
          for (const [x, y] of pts) ctx.lineTo(x, y);
          ctx.lineTo(pts[pts.length - 1][0], 450);
          ctx.closePath();
          ctx.fill();
        }
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.2;
        for (const off of [0, 2.5]) {
          ctx.beginPath();
          for (let i = 0; i < pts.length; i++) {
            const [x, y] = pts[i];
            if (i === 0) ctx.moveTo(x, y + off);
            else ctx.lineTo(x + off * 0.6, y - off * 0.5);
          }
          ctx.stroke();
        }
      };
      sketchPoly([[0, 290], [190, 155], [390, 265], [610, 140], [830, 260], [1050, 150], [1280, 250]], '#2b579a', 'rgba(130, 178, 224, 0.14)');
      sketchPoly([[0, 360], [150, 285], [340, 345], [530, 275], [750, 350], [960, 280], [1160, 340], [1280, 300]], '#1f4485', 'rgba(116, 198, 157, 0.16)');

      // Sketched doodle sun in upper-center (safely inside cover viewport!)
      ctx.strokeStyle = '#d98a16';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(640, 152, 26, 0, Math.PI * 2); ctx.stroke();
      for (let a = 0; a < 10; a++) {
        const ang = (a * Math.PI * 2) / 10;
        ctx.beginPath();
        ctx.moveTo(640 + Math.cos(ang) * 33, 152 + Math.sin(ang) * 33);
        ctx.lineTo(640 + Math.cos(ang) * 45, 152 + Math.sin(ang) * 45);
        ctx.stroke();
      }

      // Highlighter-washed notebook road with sketchy blue-pen borders & diagonal hatch shading
      ctx.fillStyle = 'rgba(244, 208, 114, 0.34)';
      ctx.fillRect(0, FIELD.roadTop - 4, FIELD.width, FIELD.roadBottom - FIELD.roadTop + 22);
      ctx.strokeStyle = '#1f4485';
      ctx.lineWidth = 2.6;
      for (const ry of [FIELD.roadTop - 4, FIELD.roadBottom + 18]) {
        ctx.beginPath(); ctx.moveTo(0, ry); ctx.lineTo(FIELD.width, ry); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, ry + 2.5); ctx.lineTo(FIELD.width, ry + 1.5); ctx.stroke();
      }
      // Diagonal pencil hatch strokes below road edge
      ctx.strokeStyle = 'rgba(31, 68, 133, 0.28)';
      ctx.lineWidth = 1.6;
      for (let hx = 10; hx < FIELD.width; hx += 18) {
        ctx.beginPath();
        ctx.moveTo(hx, FIELD.roadBottom + 19);
        ctx.lineTo(hx - 10, FIELD.roadBottom + 36);
        ctx.stroke();
      }

    } else if (styleId === 'stainedglass') {
      // CATHEDRAL STAINED GLASS MOSAIC (彩绘玻璃 — Radiant leaded jewel-toned panes + sunbeams!)
      ctx.fillStyle = '#0f0b18';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);

      // Build crisp leaded stained-glass triangular/polygon mosaic panes across sky & hills!
      const cols = 14;
      const rows = 8;
      const cw = FIELD.width / cols;
      const ch = FIELD.height / rows;
      const pts = [];
      for (let r = 0; r <= rows; r++) {
        const rowPts = [];
        for (let c = 0; c <= cols; c++) {
          const jx = (c === 0 || c === cols) ? 0 : Math.sin(r * 7.3 + c * 3.1) * 26;
          const jy = (r === 0 || r === rows) ? 0 : Math.cos(r * 4.7 + c * 5.9) * 18;
          rowPts.push([c * cw + jx, r * ch + jy]);
        }
        pts.push(rowPts);
      }

      const skyJewels = ['#1a3a8a', '#2452b8', '#3c2d8a', '#5a2887', '#1a6b8c', '#c97b18', '#e6a825'];
      const hillJewels = ['#0f5e52', '#177e66', '#1e4d6b', '#2a7f62'];
      const roadJewels = ['#d99b26', '#ebb434', '#c97b22', '#f2c94c', '#b86b1d'];
      const fgJewels = ['#1d1130', '#2b1745', '#122938', '#1a3842'];

      const drawPane = (tri, r, c, seed) => {
        const avgY = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
        const avgX = (tri[0][0] + tri[1][0] + tri[2][0]) / 3;
        let pal;
        if (avgY < 320) {
          // Warm glowing rose-window burst near upper center!
          const distSun = Math.hypot(avgX - 640, avgY - 170);
          pal = distSun < 190 ? ['#ffbe0b', '#fb5607', '#ff9f1c', '#ffe66d'] : skyJewels;
        } else if (avgY < FIELD.roadTop - 6) {
          pal = hillJewels;
        } else if (avgY < FIELD.roadBottom + 20) {
          pal = roadJewels;
        } else {
          pal = fgJewels;
        }
        const isRoadPane = avgY >= FIELD.roadTop - 6 && avgY < FIELD.roadBottom + 20;
        const col = pal[(r * 5 + c * 3 + seed) % pal.length];
        ctx.fillStyle = col;
        // Soften lead seams inside the road band so small units always pop with 100% clarity!
        ctx.strokeStyle = isRoadPane ? 'rgba(48, 28, 12, 0.32)' : '#0d0a12';
        ctx.lineWidth = isRoadPane ? 2.0 : 4;
        ctx.beginPath();
        ctx.moveTo(tri[0][0], tri[0][1]);
        ctx.lineTo(tri[1][0], tri[1][1]);
        ctx.lineTo(tri[2][0], tri[2][1]);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Subtle glass sheen inside pane
        ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
        ctx.beginPath();
        ctx.moveTo(tri[0][0], tri[0][1]);
        ctx.lineTo((tri[0][0] + tri[1][0]) / 2, (tri[0][1] + tri[1][1]) / 2);
        ctx.lineTo((tri[0][0] + tri[2][0]) / 2, (tri[0][1] + tri[2][1]) / 2);
        ctx.closePath();
        ctx.fill();
      };

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const p00 = pts[r][c], p10 = pts[r][c + 1], p01 = pts[r + 1][c], p11 = pts[r + 1][c + 1];
          drawPane([p00, p10, p11], r, c, 0);
          drawPane([p00, p11, p01], r, c, 1);
        }
      }

      // Radiant cathedral rose-window rings & diagonal golden sunbeams!
      ctx.strokeStyle = '#0d0a12';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(640, 175, 118, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(640, 175, 64, 0, Math.PI * 2); ctx.stroke();

      const beam = ctx.createLinearGradient(640, 80, 640, FIELD.roadBottom);
      beam.addColorStop(0, 'rgba(255, 238, 170, 0.24)');
      beam.addColorStop(1, 'rgba(255, 238, 170, 0.0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(540, 80); ctx.lineTo(740, 80);
      ctx.lineTo(960, FIELD.roadBottom); ctx.lineTo(320, FIELD.roadBottom);
      ctx.closePath();
      ctx.fill();

      // Thick leaded road dividers
      ctx.strokeStyle = '#0d0a12';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, FIELD.roadTop - 4); ctx.lineTo(FIELD.width, FIELD.roadTop - 4);
      ctx.moveTo(0, FIELD.roadBottom + 18); ctx.lineTo(FIELD.width, FIELD.roadBottom + 18);
      ctx.stroke();
    }

    return c;
  }

  // Helper to fill + style-specific stroke/glow/sketch treatment!
  function paint(ctx, style, fillCol, strokeOverride) {
    ctx.fillStyle = fillCol;
    ctx.fill();
    if (style.isNeon) {
      const edge = strokeOverride || style[activePaintSide].neonEdge;
      ctx.save();
      ctx.shadowColor = edge;
      ctx.shadowBlur = 9;
      ctx.strokeStyle = edge;
      ctx.lineWidth = style.strokeW;
      ctx.stroke();
      ctx.restore();
    } else if (style.isSketch) {
      const pen = strokeOverride || style[activePaintSide].pen;
      ctx.strokeStyle = pen;
      ctx.lineWidth = style.strokeW;
      ctx.stroke();
    } else if (style.outlineUnits || strokeOverride) {
      ctx.strokeStyle = strokeOverride || style.stroke;
      ctx.lineWidth = style.strokeW;
      ctx.stroke();
    } else if (style.strokeW > 0 && !style.isShadow) {
      ctx.strokeStyle = style.stroke;
      ctx.lineWidth = style.strokeW;
      ctx.stroke();
    }
  }

  // =========================================================================
  // 2. ARTICULATED MECHANICAL CASTLE TURRETS (Catapult / Ballista / Cannon!)
  // =========================================================================
  function drawMechanicalTurret(ctx, turretEra, side, recoil, time, style, level = 1) {
    activePaintSide = side;
    const pal = style[side];
    const dir = side === 'player' ? 1 : -1;
    const scale = level >= 2 ? 1.14 : 1.0;

    ctx.save();
    ctx.scale(dir * scale, scale);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (turretEra === 0) {
      // WOOD CATAPULT: Real swinging arm! (recoil 1 -> arm snapped forward; recoil 0 -> loaded back!)
      const armAngle = -0.82 + recoil * 1.48;

      // Shadow under frame
      ctx.fillStyle = style.shadowColor;
      ctx.beginPath();
      ctx.ellipse(0, 6, 30, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rear wheel
      ctx.beginPath();
      ctx.arc(-16, 2, 9, 0, Math.PI * 2);
      paint(ctx, style, pal.woodDark);

      // Swinging throwing arm (pivots cleanly at base!)
      ctx.save();
      ctx.translate(-4, -10);
      ctx.rotate(armAngle);
      roundRect(ctx, -4, -44, 8, 46, 3);
      paint(ctx, style, pal.woodDark);
      // Cup
      ctx.beginPath();
      ctx.arc(0, -45, 9, 0, Math.PI * 2);
      paint(ctx, style, pal.wood);
      // Loaded boulder (visible while wound back!)
      if (recoil < 0.25) {
        ctx.beginPath();
        ctx.arc(0, -48, 8.5, 0, Math.PI * 2);
        paint(ctx, style, style.isShadow ? pal.accent : '#8b95a5');
      }
      ctx.restore();

      // A-Frame beam
      ctx.beginPath();
      ctx.moveTo(-26, 2);
      ctx.lineTo(26, 2);
      ctx.lineTo(26, -8);
      ctx.lineTo(-26, -8);
      ctx.closePath();
      paint(ctx, style, pal.wood);

      ctx.beginPath();
      ctx.moveTo(-14, -8);
      ctx.lineTo(4, -36);
      ctx.lineTo(18, -8);
      ctx.lineTo(10, -8);
      ctx.lineTo(3, -24);
      ctx.lineTo(-6, -8);
      ctx.closePath();
      paint(ctx, style, pal.wood);

      // Front wheels
      for (const wx of [-14, 15]) {
        ctx.beginPath();
        ctx.arc(wx, 4, 8.5, 0, Math.PI * 2);
        paint(ctx, style, pal.wood);
        ctx.beginPath();
        ctx.arc(wx, 4, 3, 0, Math.PI * 2);
        paint(ctx, style, pal.metal);
      }

    } else if (turretEra === 1) {
      // BRONZE BALLISTA: Flexing bow limbs + drawn string + glowing bolt!
      const tension = Math.max(0, 1 - recoil * 2.2); // 1 = taut ready, 0 = just fired!

      ctx.fillStyle = style.shadowColor;
      ctx.beginPath();
      ctx.ellipse(0, 8, 24, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Pedestal
      ctx.beginPath();
      ctx.moveTo(-16, 6);
      ctx.lineTo(-8, -22);
      ctx.lineTo(8, -22);
      ctx.lineTo(16, 6);
      ctx.closePath();
      paint(ctx, style, pal.metalDark);

      // Rail stock
      roundRect(ctx, -26, -30, 56, 11, 4);
      paint(ctx, style, pal.metal);

      // Bowstring flexing!
      const tipX = 16 - tension * 7;
      const midX = 12 - tension * 22;
      ctx.strokeStyle = style.isShadow ? pal.glow : '#fff3c4';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(tipX, -46);
      ctx.lineTo(midX, -24);
      ctx.lineTo(tipX, -2);
      ctx.stroke();

      // Curved bronze bow limbs
      ctx.strokeStyle = pal.metal;
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(tipX, -46);
      ctx.quadraticCurveTo(32, -24, tipX, -2);
      ctx.stroke();
      if (style.outlineUnits) {
        ctx.strokeStyle = style.stroke;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Loaded glowing bolt
      if (recoil < 0.35) {
        ctx.strokeStyle = pal.accent;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(midX, -24);
        ctx.lineTo(42, -24);
        ctx.stroke();
        ctx.fillStyle = '#fff5b8';
        ctx.beginPath();
        ctx.moveTo(46, -24);
        ctx.lineTo(36, -29);
        ctx.lineTo(36, -19);
        ctx.closePath();
        ctx.fill();
      }

    } else {
      // BLACK-POWDER CANNON: Recoiling iron barrel + rolling spoked wheel + live fuse spark!
      const kick = recoil * 14;

      ctx.fillStyle = style.shadowColor;
      ctx.beginPath();
      ctx.ellipse(0, 8, 30, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(-kick * 0.45, 0);

      // Wooden gun carriage
      ctx.beginPath();
      ctx.moveTo(-28, 4);
      ctx.lineTo(-22, -12);
      ctx.lineTo(20, -14);
      ctx.lineTo(24, 4);
      ctx.closePath();
      paint(ctx, style, pal.wood);

      // Iron barrel (slides back further on recoil!)
      ctx.save();
      ctx.translate(-kick * 0.65, -20);
      ctx.rotate(-0.18 - recoil * 0.14);
      ctx.beginPath();
      ctx.moveTo(-24, -12);
      ctx.lineTo(34, -8);
      ctx.lineTo(34, 8);
      ctx.lineTo(-24, 12);
      ctx.closePath();
      paint(ctx, style, style.isShadow ? '#151824' : '#383d4d');

      // Top highlight on barrel
      ctx.fillStyle = style.isShadow ? pal.accent : 'rgba(255,255,255,0.22)';
      ctx.fillRect(-18, -9, 46, 4);

      // Brass/gold reinforcement rings
      for (const bx of [-8, 12, 31]) {
        roundRect(ctx, bx, -11, 6, 22, 2);
        paint(ctx, style, pal.metal);
      }

      // Live sparking fuse at rear!
      ctx.strokeStyle = '#d4b483';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-22, -9);
      ctx.quadraticCurveTo(-28, -18, -24, -22);
      ctx.stroke();

      const sp = 4.5 + Math.sin(time * 32) * 2.2;
      ctx.fillStyle = '#ff9f1c';
      ctx.beginPath();
      ctx.arc(-24, -23, sp + 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff5b8';
      ctx.beginPath();
      ctx.arc(-24, -23, sp * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Rolling spoked wheel
      ctx.save();
      ctx.translate(-2, 4);
      ctx.rotate(-kick * 0.08);
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      paint(ctx, style, pal.woodDark);
      ctx.beginPath();
      ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
      paint(ctx, style, style.isShadow ? '#0d0914' : '#4a2f1d');
      ctx.strokeStyle = pal.wood;
      ctx.lineWidth = 3;
      for (let a = 0; a < 4; a++) {
        const ang = (a * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * -12, Math.sin(ang) * -12);
        ctx.lineTo(Math.cos(ang) * 12, Math.sin(ang) * 12);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      paint(ctx, style, pal.metal);
      ctx.restore();

      ctx.restore();
    }

    ctx.restore();
  }

  // =========================================================================
  // 3. STYLE-NATIVE EVOLVING CASTLES (Stone / Bronze / Gunpowder)
  // =========================================================================
  function drawCastle(ctx, state, side, style) {
    activePaintSide = side;
    const camp = state[side];
    const pal = style[side];
    const isPlayer = side === 'player';
    const baseX = isPlayer ? FIELD.leftCastleX : FIELD.rightCastleX;
    const baseY = FIELD.roadTop + 108;
    const dir = isPlayer ? 1 : -1;
    const era = camp.era;

    const pop = camp.castlePop;
    const scaleY = 1 + Math.sin(pop * Math.PI * 2.6) * pop * 0.28;
    const scaleX = 1 - Math.sin(pop * Math.PI * 2.6) * pop * 0.16;

    ctx.save();
    ctx.translate(baseX, baseY);

    // Grounded 2.5D shadow
    ctx.fillStyle = style.shadowColor;
    ctx.beginPath();
    ctx.ellipse(isPlayer ? 10 : -10, 4, 108, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(scaleX, scaleY);
    if (camp.castleHitFlash > 0) ctx.translate((Math.random() - 0.5) * 7, 0);

    const flashCol = (c) => (camp.castleHitFlash > 0 ? '#ffffff' : c);
    const gateX = dir * 14;
    let roofY = -152;

    if (era === 0) {
      // STONE AGE MEGALITH FORTRESS
      roofY = -154;
      // Side shadowed 3D face
      ctx.beginPath();
      ctx.moveTo(-88, 0);
      ctx.lineTo(-76, -122);
      ctx.lineTo(-42, -148);
      ctx.lineTo(44, -148);
      ctx.lineTo(78, -118);
      ctx.lineTo(88, 0);
      ctx.closePath();
      paint(ctx, style, flashCol(pal.stone));

      // Shaded right/back stone plane for 3D depth!
      ctx.beginPath();
      ctx.moveTo(-dir * 88, 0);
      ctx.lineTo(-dir * 76, -122);
      ctx.lineTo(-dir * 42, -148);
      ctx.lineTo(-dir * 18, -148);
      ctx.lineTo(-dir * 32, 0);
      ctx.closePath();
      ctx.fillStyle = flashCol(pal.stoneDark);
      ctx.fill();

      // Heavy overhanging flat megalith roof slab
      ctx.beginPath();
      ctx.moveTo(-86, -110);
      ctx.lineTo(-56, -156);
      ctx.lineTo(56, -156);
      ctx.lineTo(86, -110);
      ctx.closePath();
      paint(ctx, style, flashCol(pal.stoneDark));

      // Flat sunlit top rim
      if (style.isShadow) {
        ctx.strokeStyle = pal.accent;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-56, -156);
        ctx.lineTo(56, -156);
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(255,250,230,0.26)';
        ctx.fillRect(-52, -154, 104, 10);
      }

      // Clean semicircular cave gate
      ctx.fillStyle = '#140e1a';
      ctx.beginPath();
      ctx.arc(gateX, -32, 30, Math.PI, 0);
      ctx.lineTo(gateX + 30, 0);
      ctx.lineTo(gateX - 30, 0);
      ctx.closePath();
      ctx.fill();

      // Timber gate lintel
      roundRect(ctx, gateX - 40, -72, 80, 12, 4);
      paint(ctx, style, flashCol(pal.wood));

      // Torches
      const flk = 5.5 + Math.sin(state.time * 18) * 1.8;
      for (const tx of [gateX - 38, gateX + 38]) {
        ctx.fillStyle = pal.woodDark;
        ctx.fillRect(tx - 3.5, -66, 7, 20);
        ctx.fillStyle = '#ff9f1c';
        ctx.beginPath();
        ctx.arc(tx, -72, flk + 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff5b8';
        ctx.beginPath();
        ctx.arc(tx, -72, flk * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }

    } else if (era === 1) {
      // BRONZE AGE STEPPED SUN TEMPLE FORTRESS
      roofY = -168;
      roundRect(ctx, -90, -118, 180, 118, 5);
      paint(ctx, style, flashCol(pal.stone));

      // Shadowed side wing for 3D volume
      ctx.fillStyle = flashCol(pal.stoneDark);
      ctx.fillRect(isPlayer ? -90 : 34, -118, 56, 118);

      // Upper temple terrace
      roundRect(ctx, -68, -166, 136, 50, 4);
      paint(ctx, style, flashCol(pal.stone));

      // Golden bronze frieze band
      ctx.beginPath();
      ctx.rect(-88, -120, 176, 14);
      paint(ctx, style, flashCol(style.isShadow ? pal.accent : pal.metal));

      // Corner bronze spires
      for (const sx of [-84, -44, 44, 84]) {
        ctx.beginPath();
        ctx.moveTo(sx - 9, -118);
        ctx.lineTo(sx, -138);
        ctx.lineTo(sx + 9, -118);
        ctx.closePath();
        paint(ctx, style, flashCol(style.isShadow ? pal.accent : pal.metal));
      }

      // Bronze double doors
      roundRect(ctx, gateX - 28, -78, 56, 78, 3);
      paint(ctx, style, flashCol(pal.woodDark));
      ctx.strokeStyle = style.isShadow ? pal.accent : pal.metal;
      ctx.lineWidth = 3;
      ctx.strokeRect(gateX - 22, -72, 19, 66);
      ctx.strokeRect(gateX + 3, -72, 19, 66);

    } else {
      // GUNPOWDER AGE STONE & IRON BASTION
      roofY = -152;
      // Twin side towers
      roundRect(ctx, -98, -178, 52, 178, 4);
      paint(ctx, style, flashCol(pal.stoneDark));
      roundRect(ctx, 46, -170, 52, 170, 4);
      paint(ctx, style, flashCol(pal.stone));

      // Central fortified bastion wall
      roundRect(ctx, -56, -144, 112, 144, 3);
      paint(ctx, style, flashCol(pal.stone));

      // Crenellations along towers & wall
      for (const cx of [-96, -78, -60, -40, -14, 12, 48, 66, 84]) {
        const ty = cx < -50 ? -192 : cx > 42 ? -184 : -158;
        roundRect(ctx, cx, ty, 14, 16, 2);
        paint(ctx, style, flashCol(pal.stone));
      }

      // Iron portcullis gate
      ctx.fillStyle = '#15121d';
      ctx.beginPath();
      ctx.arc(gateX, -40, 30, Math.PI, 0);
      ctx.lineTo(gateX + 30, 0);
      ctx.lineTo(gateX - 30, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = style.isShadow ? pal.accent : '#8b95a6';
      ctx.lineWidth = 3;
      for (let gx = -18; gx <= 18; gx += 12) {
        ctx.beginPath();
        ctx.moveTo(gateX + gx, -66);
        ctx.lineTo(gateX + gx, 0);
        ctx.stroke();
      }
    }

    // Hanging faction banners + fluttering roof flag!
    const bannerCol = style.isShadow ? pal.accent : pal.cloth;
    const bx = -dir * 52;
    ctx.beginPath();
    ctx.moveTo(bx - 12, -104);
    ctx.lineTo(bx + 12, -104);
    ctx.lineTo(bx + 10, -48);
    ctx.lineTo(bx, -34);
    ctx.lineTo(bx - 10, -48);
    ctx.closePath();
    paint(ctx, style, bannerCol);

    const wave = Math.sin(state.time * 6.5 + (isPlayer ? 0 : 2)) * 5;
    const fx = isPlayer ? -70 : 70;
    const fy = era === 2 ? -230 : -202;
    ctx.strokeStyle = style.isShadow ? pal.accent : pal.woodDark;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(fx, fy + 48);
    ctx.lineTo(fx, fy);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.quadraticCurveTo(fx + dir * 24, fy + 5 + wave, fx + dir * 44, fy + 10 - wave);
    ctx.lineTo(fx + dir * 35, fy + 18);
    ctx.lineTo(fx + dir * 44, fy + 26 - wave);
    ctx.quadraticCurveTo(fx + dir * 22, fy + 24 + wave, fx, fy + 23);
    ctx.closePath();
    paint(ctx, style, bannerCol);

    // Damage smoke when castle below 45% HP
    if (camp.hp < camp.maxHp * 0.45 && Math.random() < 0.16 && state.phase === 'playing') {
      state.particles.push({
        kind: 'smoke',
        x: baseX + (Math.random() - 0.5) * 70,
        y: baseY - 120 - Math.random() * 45,
        vx: (Math.random() - 0.5) * 18,
        vy: -42 - Math.random() * 24,
        size: 13 + Math.random() * 12,
        color: '#463f4d',
        life: 0.78,
        maxLife: 0.78,
      });
    }

    // Mounted Mechanical Castle Weapon!
    if (camp.turretEra >= 0) {
      ctx.save();
      ctx.translate(dir * 2, roofY);
      drawMechanicalTurret(ctx, camp.turretEra, side, camp.turretRecoil, state.time, style, camp.turretLevel);
      ctx.restore();

      if (camp.turretLevel >= 2) {
        ctx.save();
        ctx.translate(dir * 2, roofY + 18);
        ctx.fillStyle = '#ffe066';
        ctx.strokeStyle = '#1b1122';
        ctx.lineWidth = 2.5;
        roundRect(ctx, -28, -10, 56, 20, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#1b1122';
        ctx.font = '900 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('★★ LV.2', 0, 0);
        ctx.restore();
      }
    } else if (isPlayer && state.phase === 'playing') {
      const cost = window.EVO_ENGINE.getTurretCost(state);
      if (cost !== null && camp.energy >= cost) {
        const pulse = 0.78 + Math.sin(state.time * 6) * 0.22;
        ctx.save();
        ctx.translate(0, roofY - 22);
        ctx.globalAlpha = pulse;
        ctx.fillStyle = '#ffe066';
        ctx.strokeStyle = '#1b1122';
        ctx.lineWidth = 3;
        roundRect(ctx, -46, -14, 92, 26, 13);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#1b1122';
        ctx.font = '900 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`+ ${ERAS[era].turret.name}`, 0, -1);
        ctx.restore();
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
    ctx.fillStyle = style.hpFrame;
    ctx.strokeStyle = '#181322';
    ctx.lineWidth = 3;
    roundRect(ctx, -66, -10, 132, 18, 9);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#251e30';
    roundRect(ctx, -61, -6, 122, 10, 5);
    ctx.fill();

    ctx.fillStyle = isPlayer ? '#2ec4b6' : '#e63946';
    roundRect(ctx, -61, -6, Math.max(0, 122 * hpRatio), 10, 5);
    ctx.fill();

    ctx.fillStyle = '#fff9eb';
    ctx.strokeStyle = '#181322';
    ctx.lineWidth = 4;
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const label = `${Math.ceil(camp.hp)} / ${camp.maxHp}`;
    ctx.strokeText(label, 0, -16);
    ctx.fillText(label, 0, -16);
    ctx.restore();
  }

  // =========================================================================
  // 4. TRUE 12-PART ARTICULATED SKELETAL CHARACTER RIG (ALL 9 UNIT TYPES!)
  // =========================================================================
  function drawLimbSegment(ctx, len, width, col, style) {
    roundRect(ctx, -width / 2, -2, width, len + 4, width / 2);
    paint(ctx, style, col);
  }

  function drawArticulatedWeapon(ctx, id, side, pal, style, pose) {
    const w = pose.w; // Windup 0..1
    const s = pose.s; // Strike 0..1
    const hit = pose.hit;
    const fc = (c) => (hit ? '#ffffff' : c);

    if (id === 'clubman') {
      // Knobby wooden club
      ctx.beginPath();
      ctx.moveTo(-3, 2);
      ctx.lineTo(-5, -24);
      ctx.quadraticCurveTo(0, -32, 6, -24);
      ctx.lineTo(3, 2);
      ctx.closePath();
      paint(ctx, style, fc(style.isShadow ? pal.accent : pal.wood));
      // Spikes / knots
      if (!style.isShadow) {
        ctx.fillStyle = fc(pal.woodDark);
        ctx.beginPath();
        ctx.arc(-4, -20, 2.5, 0, Math.PI * 2);
        ctx.arc(4, -15, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === 'slinger') {
      // Spinning leather sling! Actually whirls 360° overhead during windup!
      const spinAngle = w > 0 ? w * Math.PI * 4.5 : -0.6;
      ctx.save();
      ctx.rotate(spinAngle);
      ctx.strokeStyle = fc(style.isShadow ? pal.accent : pal.wood);
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -24);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -26, 5.5, 0, Math.PI * 2);
      paint(ctx, style, fc(style.isShadow ? pal.glow : '#8d99ae'));
      ctx.restore();
    } else if (id === 'brute') {
      // Massive stone war-hammer!
      roundRect(ctx, -3, -38, 6, 42, 3);
      paint(ctx, style, fc(pal.woodDark));
      roundRect(ctx, -14, -52, 28, 18, 5);
      paint(ctx, style, fc(style.isShadow ? pal.accent : '#8b95a5'));
      if (!style.isShadow) {
        ctx.fillStyle = fc('rgba(255,255,255,0.28)');
        ctx.fillRect(-11, -50, 22, 5);
      }
    } else if (id === 'shieldman') {
      // Gleaming Bronze Gladius sword
      ctx.beginPath();
      ctx.moveTo(-2, 4);
      ctx.lineTo(-3, -28);
      ctx.lineTo(0, -35);
      ctx.lineTo(4, -28);
      ctx.lineTo(3, 4);
      ctx.closePath();
      paint(ctx, style, fc(style.isShadow ? pal.glow : pal.metal));
      roundRect(ctx, -7, -2, 14, 4, 2);
      paint(ctx, style, fc(pal.metalDark));
    } else if (id === 'axeman') {
      // Giant double-bladed bronze/iron greataxe
      roundRect(ctx, -3, -44, 6, 48, 3);
      paint(ctx, style, fc(pal.woodDark));
      ctx.beginPath();
      ctx.moveTo(-19, -44);
      ctx.quadraticCurveTo(0, -32, 19, -44);
      ctx.lineTo(17, -20);
      ctx.quadraticCurveTo(0, -30, -17, -20);
      ctx.closePath();
      paint(ctx, style, fc(style.isShadow ? pal.accent : pal.metal));
    } else if (id === 'pikeman') {
      // Long steel halberd/pike pointing forward!
      ctx.save();
      ctx.rotate(Math.PI * 0.48);
      roundRect(ctx, -2.5, -52, 5, 62, 2);
      paint(ctx, style, fc(pal.wood));
      ctx.beginPath();
      ctx.moveTo(0, -68);
      ctx.lineTo(7, -48);
      ctx.lineTo(-7, -48);
      ctx.closePath();
      paint(ctx, style, fc(style.isShadow ? pal.glow : '#dce6f2'));
      // Halberd side axe blade
      ctx.beginPath();
      ctx.moveTo(2, -48);
      ctx.quadraticCurveTo(14, -44, 12, -34);
      ctx.lineTo(2, -38);
      ctx.closePath();
      paint(ctx, style, fc(style.isShadow ? pal.accent : '#b8c7d9'));
      ctx.restore();
    } else if (id === 'musketeer') {
      // Flintlock Musket pointing forward!
      ctx.save();
      ctx.rotate(Math.PI * 0.5 - s * 0.35);
      roundRect(ctx, -4, -14, 8, 22, 3);
      paint(ctx, style, fc(pal.wood));
      roundRect(ctx, -2.5, -42, 5, 32, 2);
      paint(ctx, style, fc(style.isShadow ? pal.accent : '#464e61'));
      ctx.restore();
    } else if (id === 'grenadier') {
      // Sizzling lit black-powder bomb!
      ctx.beginPath();
      ctx.arc(0, -10, 10, 0, Math.PI * 2);
      paint(ctx, style, fc('#232230'));
      ctx.fillStyle = '#ff9f1c';
      ctx.beginPath();
      ctx.arc(4, -22, 4.5 + Math.sin(performance.now() * 0.03) * 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff5b8';
      ctx.beginPath();
      ctx.arc(4, -22, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawSkeletonFigure(ctx, id, side, style, pose) {
    activePaintSide = side;
    const pal = style[side];
    const hit = pose.hit;
    const fc = (c) => (hit ? '#ffffff' : c);

    const moving = pose.moving;
    const walk = pose.walk;
    const idle = pose.idle;
    const w = pose.w; // Windup progress 0..1
    const s = pose.s; // Strike follow-through 1..0

    // Leg stride kinematics (alternating knee bend when walking; planted wide combat stance when attacking!)
    const stride = moving ? Math.sin(walk) : 0;
    const liftA = moving ? Math.max(0, -Math.cos(walk)) * 0.55 : 0;
    const liftB = moving ? Math.max(0, Math.cos(walk)) * 0.55 : 0;

    const hipBob = moving ? Math.abs(Math.sin(walk)) * 4.5 : Math.sin(idle) * 1.4;
    const torsoLean = (moving ? 0.14 : 0.04) - w * 0.28 + s * 0.32 - (hit ? 0.22 : 0);

    // Per-weapon arm kinematics!
    let frontArmAngle = moving ? -stride * 0.55 : -0.15;
    let backArmAngle = moving ? stride * 0.55 : 0.15;
    let weaponThrustX = 0;

    if (id === 'clubman' || id === 'brute' || id === 'axeman') {
      // Dramatic overhead raise -> downward slam!
      frontArmAngle = -0.35 - w * 1.75 + s * 1.65;
      backArmAngle = id === 'clubman' ? 0.4 - w * 0.4 + s * 0.3 : frontArmAngle + 0.18;
    } else if (id === 'slinger') {
      frontArmAngle = w > 0 ? -2.25 : -0.4 + s * 1.5;
      backArmAngle = 0.65 - w * 0.4;
    } else if (id === 'shieldman') {
      frontArmAngle = -0.25 - w * 1.15 + s * 1.35;
      backArmAngle = -0.45 - w * 0.25 + s * 0.3; // Shield arm braces forward!
    } else if (id === 'archer') {
      backArmAngle = -1.35; // Bow arm held straight ahead
      frontArmAngle = -1.35 + w * 0.35; // Draw arm pulls string back!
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

    const isHeavy = id === 'brute' || id === 'axeman';
    const torsoW = isHeavy ? 24 : 18;
    const torsoH = isHeavy ? 25 : 22;
    const legLen = 11;

    ctx.save();
    ctx.translate(0, -22 - hipBob);

    // 1. FLOWING CAPE / CLOAK (Secondary cloth animation trailing behind!)
    if (id === 'archer' || id === 'axeman' || id === 'brute' || id === 'musketeer' || style.id === 'fairytale') {
      const flutter = Math.sin(walk * 1.3 + idle * 1.4) * (moving ? 9 : 4) + s * 8;
      ctx.beginPath();
      ctx.moveTo(-6, -torsoH + 4);
      ctx.quadraticCurveTo(-22 - flutter * 0.6, -6, -18 - flutter, 16);
      ctx.lineTo(-4 - flutter * 0.4, 14);
      ctx.lineTo(2, -torsoH + 8);
      ctx.closePath();
      paint(ctx, style, fc(style.isShadow ? pal.clothDark : pal.clothDark));
    }

    // 2. BACK LEG (hip -> thigh -> knee -> shin + boot!)
    ctx.save();
    ctx.translate(-4, 0);
    const hipB = -stride * 0.65 - (w > 0 ? 0.25 : 0);
    const kneeB = Math.max(0, liftB * 1.1 + (stride > 0 ? 0.25 : 0.05));
    ctx.rotate(hipB);
    drawLimbSegment(ctx, legLen, 7, fc(pal.clothDark), style);
    ctx.translate(0, legLen);
    ctx.rotate(kneeB);
    drawLimbSegment(ctx, legLen, 6.5, fc(pal.woodDark), style);
    ctx.restore();

    // 3. BACK ARM (or Bow Arm for Archer!)
    ctx.save();
    ctx.translate(4, -torsoH + 5);
    ctx.rotate(torsoLean);
    ctx.save();
    ctx.rotate(backArmAngle);
    drawLimbSegment(ctx, 14, 6.5, fc(pal.skin), style);
    if (id === 'archer') {
      // Curved Bow + Flexing String drawn back by front hand!
      const pull = w * 13;
      ctx.translate(0, 15);
      ctx.rotate(1.35);
      // Bowstring
      ctx.strokeStyle = fc(style.isShadow ? pal.glow : '#fff3c4');
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(6 - pull * 0.2, -19);
      ctx.lineTo(-2 - pull, 0);
      ctx.lineTo(6 - pull * 0.2, 19);
      ctx.stroke();
      // Curved bow wood
      ctx.strokeStyle = fc(style.isShadow ? pal.accent : pal.wood);
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(6 - pull * 0.2, -19);
      ctx.quadraticCurveTo(21, 0, 6 - pull * 0.2, 19);
      ctx.stroke();
      // Glowing arrow nocked during windup!
      if (w > 0.05 || !moving) {
        ctx.strokeStyle = fc(pal.accent);
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(-2 - pull, 0);
        ctx.lineTo(24 - pull * 0.6, 0);
        ctx.stroke();
      }
    }
    ctx.restore();
    ctx.restore();

    // 4. FRONT LEG (hip -> thigh -> knee -> shin + boot!)
    ctx.save();
    ctx.translate(4, 0);
    const hipF = stride * 0.65 + (s > 0 ? 0.35 : 0);
    const kneeF = Math.max(0, liftA * 1.1 + (stride < 0 ? 0.25 : 0.05));
    ctx.rotate(hipF);
    drawLimbSegment(ctx, legLen, 7, fc(pal.cloth), style);
    ctx.translate(0, legLen);
    ctx.rotate(kneeF);
    drawLimbSegment(ctx, legLen, 6.5, fc(pal.wood), style);
    ctx.restore();

    // 5. TORSO (with 3D/Cel highlight shading & belt!)
    ctx.save();
    ctx.rotate(torsoLean);
    roundRect(ctx, -torsoW / 2, -torsoH, torsoW, torsoH + 3, 7);
    const torsoCol = (id === 'shieldman' || id === 'archer') ? pal.metal : (id === 'pikeman' ? '#95a5b8' : pal.cloth);
    paint(ctx, style, fc(torsoCol));

    // Sunlit highlight side (gives crisp Miniature 3D & Cel-Shaded depth!)
    if (!style.isShadow && !hit) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      roundRect(ctx, -torsoW / 2 + 2, -torsoH + 2, torsoW * 0.45, torsoH - 5, 4);
      ctx.fill();
    } else if (style.isShadow && !hit) {
      // Rim glow along leading chest edge!
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(torsoW / 2 - 1, -torsoH + 3);
      ctx.lineTo(torsoW / 2 - 1, -2);
      ctx.stroke();
    }

    // Belt / Sash
    ctx.fillStyle = fc(style.isShadow ? pal.accent : pal.metal);
    ctx.fillRect(-torsoW / 2 + 1, -7, torsoW - 2, 4.5);

    // 6. HEAD + EXPRESSIVE EYES + ERA HELMET / HAT!
    ctx.save();
    ctx.translate(1, -torsoH - 2);
    ctx.rotate(-torsoLean * 0.45 + (hit ? -0.35 : 0));
    const hs = style.headScale;
    const hr = (isHeavy ? 11.5 : 10) * hs;

    ctx.beginPath();
    ctx.arc(0, -hr * 0.85, hr, 0, Math.PI * 2);
    paint(ctx, style, fc(pal.skin));

    // Hair / Helmet by Era & Unit
    const hy = -hr * 0.85;
    if (id === 'clubman' || id === 'slinger' || id === 'brute') {
      // Wild caveman hair
      ctx.beginPath();
      ctx.arc(-1, hy - 3, hr + 1.5, Math.PI * 0.85, Math.PI * 2.1);
      paint(ctx, style, fc(style.isShadow ? '#0c0914' : '#3d251e'));
      if (id === 'slinger') {
        ctx.fillStyle = fc(pal.accent);
        ctx.fillRect(-hr, hy - 5, hr * 2, 4);
      }
    } else if (id === 'shieldman' || id === 'archer' || id === 'axeman') {
      // Bronze helmet + flowing crest plume!
      ctx.beginPath();
      ctx.arc(0, hy - 2, hr + 1.8, Math.PI * 0.95, Math.PI * 2.05);
      ctx.lineTo(hr + 1, hy + 4);
      ctx.lineTo(-hr, hy + 4);
      ctx.closePath();
      paint(ctx, style, fc(pal.metal));

      if (id === 'axeman') {
        // Viking/Bronze horns!
        for (const hdir of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(hdir * (hr - 2), hy - 6);
          ctx.quadraticCurveTo(hdir * (hr + 11), hy - 12, hdir * (hr + 7), hy - 20);
          ctx.lineTo(hdir * (hr - 3), hy - 11);
          ctx.closePath();
          paint(ctx, style, fc(style.isShadow ? pal.accent : '#f5ebd6'));
        }
      } else {
        // Plume crest fluttering with movement!
        const pWave = Math.sin(walk + idle) * 3;
        ctx.beginPath();
        ctx.moveTo(-hr * 0.9, hy - hr + 2);
        ctx.quadraticCurveTo(0, hy - hr - 15 + pWave, hr * 0.85, hy - hr - 3);
        ctx.quadraticCurveTo(0, hy - hr - 2, -hr * 0.9, hy - hr + 2);
        paint(ctx, style, fc(style.isShadow ? pal.accent : pal.cloth));
      }
    } else if (id === 'pikeman') {
      // Steel Morion helmet
      ctx.beginPath();
      ctx.arc(0, hy - 3, hr + 2, Math.PI, Math.PI * 2);
      ctx.lineTo(hr + 6, hy - 1);
      ctx.lineTo(-hr - 6, hy - 1);
      ctx.closePath();
      paint(ctx, style, fc(style.isShadow ? pal.metal : '#8e9eb0'));
    } else if (id === 'musketeer') {
      // Tricorne hat + fluttering gold feather!
      ctx.beginPath();
      ctx.moveTo(-hr - 7, hy - 4);
      ctx.lineTo(0, hy - hr - 10);
      ctx.lineTo(hr + 7, hy - 4);
      ctx.closePath();
      paint(ctx, style, fc('#231d2e'));
      ctx.beginPath();
      ctx.moveTo(-4, hy - hr - 6);
      ctx.quadraticCurveTo(-18, hy - hr - 16, -6, hy - hr - 17);
      paint(ctx, style, fc(pal.accent));
    } else if (id === 'grenadier') {
      // Tall Grenadier Mitre Cap
      roundRect(ctx, -hr * 0.82, hy - hr - 16, hr * 1.64, 18, 6);
      paint(ctx, style, fc('#231d2e'));
      ctx.fillStyle = fc(pal.accent);
      ctx.fillRect(-hr * 0.45, hy - hr - 10, hr * 0.9, 6);
    }

    // Style-specific eyes (makes each of the 4 art styles feel totally unique!)
    if (!hit) {
      if (style.eyeStyle === 'glow') {
        // Glowing shadow-theater eye!
        ctx.fillStyle = pal.glow;
        ctx.beginPath();
        ctx.ellipse(hr * 0.42, hy, 3.2, 2.2, -0.15, 0, Math.PI * 2);
        ctx.fill();
      } else if (style.eyeStyle === 'storybook') {
        // Expressive big dark-fairy-tale eyes!
        ctx.fillStyle = '#fff9eb';
        ctx.strokeStyle = style.stroke;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(hr * 0.35, hy + 1, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#181022';
        ctx.beginPath();
        ctx.arc(hr * 0.44, hy + 1, 1.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (style.eyeStyle === 'anime') {
        ctx.fillStyle = '#182036';
        ctx.fillRect(hr * 0.28, hy - 1.5, 3.2, 4.5);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(hr * 0.35, hy - 1, 1.3, 1.5);
      } else {
        // Minimal clean Bad North style dot eye
        ctx.fillStyle = '#1c2636';
        ctx.beginPath();
        ctx.arc(hr * 0.42, hy + 0.5, 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore(); // End Head

    // 7. FRONT SHIELD (for Bronze Shieldman — clearly braces in front!)
    if (id === 'shieldman') {
      ctx.save();
      ctx.translate(10 - w * 2 + s * 4, -torsoH + 12);
      ctx.rotate(-0.08 + s * 0.15);
      ctx.beginPath();
      ctx.ellipse(0, 0, 9.5, 14.5, 0, 0, Math.PI * 2);
      paint(ctx, style, fc(style.isShadow ? pal.metalDark : pal.metal));
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.5, 8.5, 0, 0, Math.PI * 2);
      paint(ctx, style, fc(style.isShadow ? pal.accent : pal.cloth));
      ctx.restore();
    }

    // 8. FRONT WEAPON ARM + WEAPON (Real articulated shoulder -> hand -> weapon pivot!)
    ctx.save();
    ctx.translate(-2 + weaponThrustX, -torsoH + 5);
    ctx.rotate(frontArmAngle);
    drawLimbSegment(ctx, 13, 6.8, fc(id === 'pikeman' || id === 'musketeer' || id === 'grenadier' ? pal.cloth : pal.skin), style);

    ctx.translate(0, 13);
    if (id !== 'archer') {
      ctx.rotate(-0.35);
      drawArticulatedWeapon(ctx, id, side, pal, style, pose);
    }
    ctx.restore(); // End Front Arm

    ctx.restore(); // End Torso
    ctx.restore(); // End Hip
  }

  function drawUnit(ctx, u, style) {
    const scale = u.def.scale * 1.15;
    const w = u.windup > 0 ? 1 - u.windup / Math.max(0.05, u.windupMax) : 0;
    const s = u.attackAnim > 0 ? u.attackAnim / Math.max(0.05, u.attackAnimMax) : 0;

    ctx.save();
    ctx.translate(u.x, u.y);

    // Boss pulsing aura ring
    if (u.isBoss && !u.dead) {
      const pulse = 1 + Math.sin(performance.now() * 0.008) * 0.12;
      ctx.strokeStyle = '#ffbe0b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 2, 42 * pulse, 13 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Grounded 2.5D drop shadow
    const shadowScale = Math.max(0.4, 1 - u.z / 260);
    ctx.fillStyle = style.shadowColor;
    ctx.beginPath();
    ctx.ellipse(4, 2, 22 * scale * shadowScale, 7 * scale * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, -u.z);
    let deathShrink = 1;
    if (u.dead) {
      // Keep opaque while tumbling so skeletal joints never show translucent overlaps; pop-shrink at the end!
      deathShrink = u.deadTimer < 0.16 ? Math.max(0.05, u.deadTimer / 0.16) : 1;
      ctx.translate(0, -26 * scale);
      ctx.rotate(u.tumbleAngle);
      ctx.translate(0, 26 * scale);
    }

    ctx.scale(u.dir * scale * deathShrink, scale * deathShrink);
    drawSkeletonFigure(ctx, u.id, u.side, style, {
      moving: u.isMoving && !u.dead,
      walk: u.walkPhase,
      idle: u.idlePhase,
      w: u.dead ? 0 : w,
      s: u.dead ? 0 : s,
      hit: u.hitFlash > 0,
    });
    ctx.restore();

    // Boss Crown & HP Bar
    if (!u.dead && (u.isBoss || u.hp < u.maxHp)) {
      const bw = (u.isBoss ? 72 : 36) * Math.min(1.25, u.def.scale);
      const bh = u.isBoss ? 7 : 4;
      const barY = u.y - u.z - 76 * scale - (u.isBoss ? 12 : 2);
      if (u.isBoss) {
        ctx.save();
        ctx.font = '900 13px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#181224';
        ctx.lineWidth = 4;
        ctx.strokeText('👑 BOSS', u.x, barY - 6);
        ctx.fillStyle = '#ffe066';
        ctx.fillText('👑 BOSS', u.x, barY - 6);
        ctx.restore();
      }
      ctx.fillStyle = '#181224';
      ctx.fillRect(u.x - bw / 2 - 1.5, barY - 1.5, bw + 3, bh + 3);
      ctx.fillStyle = '#2d2536';
      ctx.fillRect(u.x - bw / 2, barY, bw, bh);
      ctx.fillStyle = u.isBoss ? '#ff9f1c' : u.side === 'player' ? '#38d9a9' : '#ff595e';
      ctx.fillRect(u.x - bw / 2, barY, bw * Math.max(0, u.hp / u.maxHp), bh);
    }
  }

  // =========================================================================
  // 5. PROJECTILES, EFFECTS & MAIN RENDER LOOP
  // =========================================================================
  function drawProjectiles(ctx, state, style) {
    const rimCol = style.isShadow ? '#ffe066' : '#fff7e0';
    for (const pr of state.projectiles) {
      const x = pr.x ?? pr.startX;
      const y = (pr.y ?? pr.startY) - (pr.z ?? pr.startZ);

      ctx.save();
      ctx.translate(x, y);
      if (pr.weapon === 'cannon') {
        ctx.fillStyle = '#ff9f1c';
        ctx.beginPath();
        ctx.arc(-pr.dir * 10, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#242230';
        ctx.strokeStyle = rimCol;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (pr.weapon === 'bomb') {
        ctx.fillStyle = '#22202e';
        ctx.strokeStyle = rimCol;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffdd57';
        ctx.beginPath();
        ctx.arc(-pr.dir * 5, -8, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (pr.weapon === 'catapult' || pr.weapon === 'sling') {
        const r = pr.weapon === 'catapult' ? 11 : 6;
        ctx.fillStyle = style.isShadow ? '#ffe066' : '#7f8794';
        ctx.strokeStyle = '#181224';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (pr.weapon === 'ballista') {
        ctx.strokeStyle = '#ffdd57';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(-pr.dir * 26, 0);
        ctx.lineTo(pr.dir * 18, 0);
        ctx.stroke();
      } else if (pr.weapon === 'musket') {
        ctx.strokeStyle = '#fff3b0';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-pr.dir * 32, 0);
        ctx.lineTo(pr.dir * 8, 0);
        ctx.stroke();
      } else {
        ctx.strokeStyle = style.isShadow ? '#5affea' : '#181224';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-pr.dir * 14, 0);
        ctx.lineTo(pr.dir * 13, 0);
        ctx.stroke();
        ctx.fillStyle = '#ffe066';
        ctx.beginPath();
        ctx.arc(pr.dir * 13, 0, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    for (const s of state.skyStrikes) {
      if (s.delay > 0) continue;
      ctx.fillStyle = 'rgba(255, 110, 60, 0.28)';
      ctx.beginPath();
      ctx.ellipse(s.tx, s.ty, 24, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      const y = s.y - s.z;
      ctx.save();
      ctx.translate(s.x, y);
      if (s.kind === 'barrage') {
        ctx.fillStyle = '#ff6b35';
        ctx.beginPath();
        ctx.arc(-8, -10, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#292734';
        ctx.strokeStyle = '#fff5cc';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (s.kind === 'rockslide') {
        ctx.fillStyle = '#8b929e';
        ctx.strokeStyle = '#181224';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.rotate(1.15);
        ctx.strokeStyle = '#ffe066';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-18, 0);
        ctx.lineTo(14, 0);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawEffects(ctx, state) {
    for (const pt of state.particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * (pt.kind === 'smoke' ? 1.45 - alpha * 0.4 : alpha), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const v of state.vfx) {
      const t = v.age / v.life;
      ctx.save();
      ctx.translate(v.x, v.y);

      if (v.kind === 'slash') {
        ctx.scale(v.dir || 1, 1);
        ctx.globalAlpha = 1 - t;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 9 * (1 - t);
        ctx.beginPath();
        ctx.arc(-8, 0, v.radius, -1.0, 0.9);
        ctx.stroke();
        ctx.strokeStyle = v.color;
        ctx.lineWidth = 4.5 * (1 - t);
        ctx.stroke();
      } else if (v.kind === 'spark') {
        ctx.globalAlpha = 1 - t;
        const r = v.size * (0.5 + t * 0.75);
        ctx.fillStyle = v.color;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          const rad = i % 2 === 0 ? r : r * 0.36;
          ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
      } else if (v.kind === 'muzzle') {
        ctx.scale(v.dir || 1, 1);
        const sc = (v.scale || 1) * (1 - t * 0.5);
        ctx.fillStyle = '#fff1a8';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(26 * sc, -10 * sc);
        ctx.lineTo(16 * sc, 0);
        ctx.lineTo(30 * sc, 0);
        ctx.lineTo(16 * sc, 3 * sc);
        ctx.lineTo(24 * sc, 11 * sc);
        ctx.closePath();
        ctx.fill();
      } else if (v.kind === 'explosion') {
        ctx.globalAlpha = Math.max(0, 1 - t * t);
        const r = v.radius * (0.4 + Math.sin(t * Math.PI * 0.65) * 0.88);
        const drawStar = (rad, col) => {
          ctx.fillStyle = col;
          ctx.beginPath();
          for (let i = 0; i < 14; i++) {
            const a = (i * Math.PI * 2) / 14 + t * 0.4;
            const rr = i % 2 === 0 ? rad : rad * 0.55;
            ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
          }
          ctx.closePath();
          ctx.fill();
        };
        drawStar(r * 1.05, '#ff6b35');
        drawStar(r * 0.65, '#ffe066');
        drawStar(r * 0.32, '#ffffff');
      } else if (v.kind === 'evoBurst') {
        ctx.globalAlpha = Math.max(0, 1 - t);
        const r = 85 + t * 400;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 14 * (1 - t);
        ctx.beginPath();
        ctx.ellipse(0, 95, r, r * 0.34, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = v.color || '#ffe066';
        ctx.lineWidth = 7 * (1 - t);
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 224, 102, 0.5)';
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI) / 6 + t * 0.3;
          ctx.beginPath();
          ctx.moveTo(0, -30);
          ctx.lineTo(Math.cos(a - 0.08) * r * 0.9, -30 + Math.sin(a - 0.08) * r * 0.9);
          ctx.lineTo(Math.cos(a + 0.08) * r * 0.9, -30 + Math.sin(a + 0.08) * r * 0.9);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.restore();
    }

    for (const pop of state.popups) {
      const alpha = Math.min(1, (pop.life / pop.maxLife) * 1.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${pop.size}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#181224';
      ctx.lineWidth = 5;
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }
  }

  function render(ctx, state) {
    const style = getStyle();
    if (!bgCaches[style.id]) bgCaches[style.id] = buildStageBackground(style.id);

    ctx.save();
    if (state.shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    }

    // 1. Style-native 2.5D Environment
    ctx.drawImage(bgCaches[style.id], 0, 0);

    // Chapter atmospheric lighting glaze
    if (state.chapter && state.chapter.atmosphere) {
      ctx.fillStyle = state.chapter.atmosphere;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }

    // Ambient floating fireflies / embers
    const tNow = performance.now() * 0.001;
    ctx.save();
    for (let i = 0; i < 16; i++) {
      const fx = ((i * 173 + tNow * (12 + (i % 4) * 5)) % (FIELD.width + 60)) - 30;
      const fy = 110 + ((i * 97) % 290) + Math.sin(tNow * 1.8 + i) * 14;
      const alpha = 0.24 + Math.sin(tNow * 2.6 + i * 1.7) * 0.2;
      ctx.fillStyle = style.isShadow
        ? `rgba(255, 196, 86, ${Math.max(0.08, alpha * 1.4)})`
        : `rgba(255, 240, 180, ${Math.max(0.05, alpha)})`;
      ctx.beginPath();
      ctx.arc(fx, fy, 2 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Castle Turret Range Preview Arc on Hover
    if (state.hoverTurretRange && state.phase === 'playing') {
      const turret = ERAS[state.player.era].turret;
      const rx = FIELD.leftCastleX + 8;
      const ry = (FIELD.roadTop + FIELD.roadBottom) * 0.5;
      ctx.save();
      ctx.fillStyle = 'rgba(255, 224, 102, 0.14)';
      ctx.strokeStyle = 'rgba(255, 224, 102, 0.85)';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 7]);
      ctx.beginPath();
      ctx.ellipse(rx, ry, turret.range, 88, 0, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.lineTo(rx, ry);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 2. Style-native Castles + Mechanical Turrets
    drawCastle(ctx, state, 'player', style);
    drawCastle(ctx, state, 'enemy', style);

    // 3. Y-Sorted Articulated 2.5D Skeletal Warriors!
    const sorted = [...state.units].sort((a, b) => a.y - b.y);
    for (const u of sorted) {
      drawUnit(ctx, u, style);
    }

    // 4. Projectiles & Sky Strikes
    drawProjectiles(ctx, state, style);

    // 4.5 Castle HP Bars drawn above units so tall weapons never obscure HP!
    drawCastleHpBar(ctx, state, 'player', style);
    drawCastleHpBar(ctx, state, 'enemy', style);

    // 5. Combat Sparks, Explosions & Popups
    drawEffects(ctx, state);

    // 6. Victory Confetti
    if (state.confetti && state.confetti.length > 0) {
      for (const cf of state.confetti) {
        ctx.save();
        ctx.translate(cf.x, cf.y);
        ctx.rotate(cf.rot);
        ctx.fillStyle = cf.color;
        ctx.fillRect(-cf.size / 2, -cf.size * 0.35, cf.size, cf.size * 0.7);
        ctx.restore();
      }
    }

    // 7. Big Center Banner
    if (state.banner) {
      const b = state.banner;
      const enter = Math.min(1, (b.duration - b.timer) * 6);
      const exit = Math.min(1, b.timer * 3);
      const alpha = Math.min(enter, exit);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(FIELD.width / 2, 108 - (1 - enter) * 18);
      ctx.font = '900 25px system-ui, sans-serif';
      const w = Math.max(320, ctx.measureText(b.text).width + 64);
      ctx.fillStyle = style.hpFrame;
      ctx.strokeStyle = '#181224';
      ctx.lineWidth = 4;
      roundRect(ctx, -w / 2, -26, w, 52, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#21192e';
      roundRect(ctx, -w / 2 + 5, -21, w - 10, 42, 12);
      ctx.fill();

      ctx.fillStyle = b.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(b.text, 0, 1);
      ctx.restore();
    }

    ctx.restore();
  }

  // Draws the active art style's articulated character right onto the HUD unit cards!
  function drawPortrait(canvas, unitId, side = 'player') {
    const ctx = canvas.getContext('2d');
    const style = getStyle();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (style.isShadow || style.isGlass) {
      const grad = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2, 4, canvas.width / 2, canvas.height / 2, 36);
      if (style.isNeon) {
        grad.addColorStop(0, 'rgba(0, 245, 255, 0.25)');
        grad.addColorStop(1, 'rgba(12, 6, 30, 0.92)');
      } else if (style.isGlass) {
        grad.addColorStop(0, 'rgba(255, 214, 102, 0.45)');
        grad.addColorStop(1, 'rgba(22, 34, 88, 0.85)');
      } else {
        grad.addColorStop(0, 'rgba(255, 190, 92, 0.75)');
        grad.addColorStop(1, 'rgba(89, 30, 66, 0.35)');
      }
      ctx.fillStyle = grad;
      roundRect(ctx, 4, 4, canvas.width - 8, canvas.height - 8, 10);
      ctx.fill();
    }
    ctx.save();
    ctx.translate(canvas.width * 0.45, canvas.height * 0.90);
    ctx.scale(0.84, 0.84);
    drawSkeletonFigure(ctx, unitId, side, style, {
      moving: false,
      walk: 0.4,
      idle: 0.2,
      w: unitId === 'slinger' ? 0 : 0.15,
      s: 0,
      hit: false,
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

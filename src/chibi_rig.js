// Pure 03-钢笔线描 (Antique Fountain-Pen & Watercolor) 7-Era Unit Rig
// Supports all 21 Japan units: Stone, Bronze, Sengoku Samurai, Bakumatsu Gunpowder, Taisho Industrial Tanks, Modern Armor, and Ukiyo-e Surreal Future!
window.EVO_CHIBI = (() => {
  'use strict';

  const INK = '#241b17';
  const BONE = '#efe0c0';
  const WOOD = '#8e5a38';
  const WOOD_LT = '#bd8253';
  const METAL = '#aeb7c2';
  const METAL_DK = '#626b78';
  const GOLD = '#dfad45';
  const GOLD_LT = '#f6d87a';
  const PAPER = '#f6ecd4';
  const PAPER_SH = '#dfd0af';
  const VERMILION = '#c94034';
  const CYAN_INK = '#3daea4';
  const CYAN_LT = '#8be8df';

  // Exact bounding boxes in assets/styles/pen/rig_skins.png (transparent background!)
  // 0: Player Stone | 1: Player Bronze | 2: Player Gunpowder | 3: Enemy Crimson
  const HEADS = [
    [74, 122, 433, 412],
    [511, 77, 828, 406],
    [965, 127, 1257, 415],
    [1350, 109, 1678, 425],
  ];
  const BODIES = [
    [120, 527, 386, 826],
    [536, 523, 807, 828],
    [975, 521, 1236, 821],
    [1363, 523, 1673, 818],
  ];

  const PALETTES = {
    p0: { skin: '#e6a872', light: '#f6c696', cloth: '#2e9c92', clothDk: '#1e6e68', leg: '#7a523e', boot: '#4a3335' },
    p1: { skin: '#e2a46d', light: '#f4c18f', cloth: '#2c8f88', clothDk: '#1c6360', leg: '#926142', boot: '#47363e' },
    p2: { skin: '#d9a77e', light: '#efc59e', cloth: '#397387', clothDk: '#244d5d', leg: '#56596b', boot: '#34323f' },
    e0: { skin: '#df9c68', light: '#f2ba88', cloth: '#c23c42', clothDk: '#85242a', leg: '#68443d', boot: '#3e2933' },
    e1: { skin: '#d4966a', light: '#ebb68b', cloth: '#be3a40', clothDk: '#822329', leg: '#5c4b5c', boot: '#382a3a' },
    e2: { skin: '#c49678', light: '#e0b79b', cloth: '#b0353b', clothDk: '#741e25', leg: '#514858', boot: '#2f2736' },
  };

  const penSkinImg = new Image();
  let penSkinReady = false;
  const readyCbs = [];

  // Hand-Inked Distinct-Face Transparent PNG Sprites ("一兵一脸" — ALL 21/21 units across all 7 eras!)
  // Carefully calibrated heights so ALL 21 units share unified proportions relative to castle doorways:
  //   Standard infantry ~86-96px | Heavy champions ~108-118px | Tanks ~86-98px | Origami Titan ~128px
  const UNIT_SPRITE_MANIFEST = {
    // True 8-Frame Hand-Inked Sprite Sheets (mode: 'anim': Row 0 = 4-frame Walk, Row 1 = 4-frame Combat Ready + Attack!)
    // Era 0 (绳文·远古)
    clubman:       { src: 'assets/styles/pen/anim_clubman.png',        mode: 'anim', cols: 4, rows: 2, h: 152, oy: 8 },
    slinger:       { src: 'assets/styles/pen/anim_slinger.png',        mode: 'anim', cols: 4, rows: 2, h: 154, oy: 8 },
    brute:         { src: 'assets/styles/pen/anim_brute.png',          mode: 'anim', cols: 4, rows: 2, h: 146, oy: 8 },
    // Era 1 (弥生·青铜) — Upgraded to True 8-Frame Walk + Attack Animation Sheets!
    shieldman:     { src: 'assets/styles/pen/anim_shieldman.png',      mode: 'anim', cols: 4, rows: 2, h: 152, oy: 8 },
    archer:        { src: 'assets/styles/pen/anim_archer.png',         mode: 'anim', cols: 4, rows: 2, h: 156, oy: 8 },
    axeman:        { src: 'assets/styles/pen/anim_axeman.png',         mode: 'anim', cols: 4, rows: 2, h: 142, oy: 8 },
    // Era 2 (战国·武士) — Upgraded to True 8-Frame Walk + Attack Animation Sheets!
    ashigaru:      { src: 'assets/styles/pen/anim_ashigaru.png',       mode: 'anim', cols: 4, rows: 2, h: 148, oy: 8 },
    samurai_bow:   { src: 'assets/styles/pen/anim_samurai_bow.png',    mode: 'anim', cols: 4, rows: 2, h: 154, oy: 8 },
    red_samurai:   { src: 'assets/styles/pen/anim_red_samurai.png',    mode: 'anim', cols: 4, rows: 2, h: 144, oy: 8 },
    // Era 3 (幕末·铁炮) — Upgraded to True 8-Frame Walk + Attack Animation Sheets (12/12 Stage 1 Units 100% Animated!)
    pikeman:       { src: 'assets/styles/pen/anim_pikeman.png',        mode: 'anim', cols: 4, rows: 2, h: 148, oy: 8 },
    musketeer:     { src: 'assets/styles/pen/anim_musketeer.png',      mode: 'anim', cols: 4, rows: 2, h: 148, oy: 8 },
    grenadier:     { src: 'assets/styles/pen/anim_grenadier.png',      mode: 'anim', cols: 4, rows: 2, h: 144, oy: 8 },
    // Era 4–6 Full-body & vehicle hand-inked PNG sprites
    rifleman:      { src: 'assets/styles/pen/unit_rifleman.png',       mode: 'full', h: 102, oy: 4  },
    mg_gunner:     { src: 'assets/styles/pen/unit_mg_gunner.png',      mode: 'full', h: 94,  oy: 4  },
    light_tank:    { src: 'assets/styles/pen/unit_light_tank.png',     mode: 'tank', h: 78,  oy: 2  },
    mbt_tank:      { src: 'assets/styles/pen/unit_mbt_tank.png',       mode: 'tank', h: 84,  oy: 2  },
    shikigami:     { src: 'assets/styles/pen/unit_shikigami.png',      mode: 'float', h: 100, oy: -4 },
    onmyoji:       { src: 'assets/styles/pen/unit_onmyoji.png',        mode: 'float', h: 108, oy: -2 },
    origami_titan: { src: 'assets/styles/pen/unit_origami_titan.png',  mode: 'float', h: 110, oy: -6 },
    // Distinct-face upper-body hand-inked PNGs aligned accurately over crosshatched tactical boots
    assault:       { src: 'assets/styles/pen/unit_assault.png',        mode: 'bust', h: 90, oy: -4, hipOx: -3  },
    at_rocket:     { src: 'assets/styles/pen/unit_at_rocket.png',      mode: 'full', h: 94, oy: 4   },
  };

  const unitImgs = {};
  const unitEnemyCache = {};
  const unitMetrics = {};
  let pendingUnitImgs = Object.keys(UNIT_SPRITE_MANIFEST).length;

  // Measure TRUE non-transparent bounding box & head-top fraction once on load (for exact HP bar heights & crisp card portraits!)
  function measureSpriteMetrics(img, meta) {
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    if (!w || !h) return null;
    const isAnim = meta.mode === 'anim';
    const fw = isAnim ? Math.floor(w / (meta.cols || 4)) : w;
    const fh = isAnim ? Math.floor(h / (meta.rows || 2)) : h;

    function scanRegion(rx, ry, rw, rh) {
      const c = document.createElement('canvas');
      c.width = rw; c.height = rh;
      const g = c.getContext('2d');
      g.drawImage(img, rx, ry, rw, rh, 0, 0, rw, rh);
      try {
        const d = g.getImageData(0, 0, rw, rh).data;
        let minX = rw, minY = rh, maxX = -1, maxY = -1;
        for (let y = 0; y < rh; y++) {
          for (let x = 0; x < rw; x++) {
            if (d[(y * rw + x) * 4 + 3] > 36) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }
        if (maxX >= minX && maxY >= minY) {
          return { x: rx + minX, y: ry + minY, w: maxX - minX + 1, h: maxY - minY + 1, localMinY: minY, localMaxY: maxY };
        }
      } catch {
        // Fallback for restricted canvas origins
      }
      return { x: rx, y: ry, w: rw, h: rh, localMinY: 0, localMaxY: rh - 1 };
    }

    // For anim sheets: walk height from Row 0 Col 0, heroic card portrait from Row 1 Col 0 (Combat Ready Stance!)
    const standBox = scanRegion(0, 0, fw, fh);
    const portRaw = isAnim ? scanRegion(0, fh, fw, fh) : standBox;
    const visTopFrac = standBox.localMinY / fh;
    const visHeightFrac = (fh - standBox.localMinY) / fh;

    // Smart portrait framing: for tall full-body warriors (height > 1.05 * width), frame upper 76% (head + torso + weapon)
    // For wider stances (shieldman, tanks, wide weapons), keep full tight silhouette so nothing is ever awkwardly cropped!
    let pBox = { sx: portRaw.x, sy: portRaw.y, sw: portRaw.w, sh: portRaw.h };
    if (meta.mode === 'full' || meta.mode === 'anim') {
      const aspect = portRaw.h / Math.max(1, portRaw.w);
      if (aspect > 1.08) {
        pBox.sh = Math.round(portRaw.h * 0.78);
      }
    }
    return { visTopFrac, visHeightFrac, pBox };
  }

  // Clean subtle enemy distinction: ONLY shift teal/olive cloth headbands & armor accents to muted crimson!
  // For armored vehicles (light_tank / mbt_tank), keep natural warm steel-slate armor (NO bright red hull!)
  function buildEnemyAccentCanvas(img, uid) {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    const isVehicle = uid === 'light_tank' || uid === 'mbt_tank';
    try {
      const id = g.getImageData(0, 0, c.width, c.height);
      const d = id.data;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 24) continue;
        const r = d[i], gr = d[i + 1], b = d[i + 2];
        if (isVehicle) {
          // Shift military green hull subtly into warm antique charcoal-ochre steel (100% natural, never red!)
          if (gr > r + 4 && r < 185) {
            const lum = 0.3 * r + 0.59 * gr + 0.11 * b;
            d[i]     = Math.min(205, Math.round(lum * 1.04 + 6));
            d[i + 1] = Math.min(195, Math.round(lum * 0.94));
            d[i + 2] = Math.min(185, Math.round(lum * 0.86));
          }
        } else if ((gr > r + 10 || b > r + 14) && r < 175) {
          // Target ONLY cool teal/cyan/olive-green team cloth accents (never warm skin/wood/cream!)
          const lum = 0.3 * r + 0.59 * gr + 0.11 * b;
          d[i]     = Math.min(205, Math.round(lum * 1.24 + 28));
          d[i + 1] = Math.min(130, Math.round(lum * 0.56));
          d[i + 2] = Math.min(126, Math.round(lum * 0.52));
        }
      }
      g.putImageData(id, 0, 0);
    } catch {
      // Offline file:// fallback: keep 100% natural untouched sprite (ZERO ugly red wash!)
    }
    return c;
  }

  for (const [uid, meta] of Object.entries(UNIT_SPRITE_MANIFEST)) {
    const im = new Image();
    im.onload = () => {
      unitImgs[uid] = im;
      unitEnemyCache[uid] = buildEnemyAccentCanvas(im, uid);
      unitMetrics[uid] = measureSpriteMetrics(im, meta);
      pendingUnitImgs--;
      if (pendingUnitImgs <= 0) readyCbs.forEach(fn => fn());
    };
    im.onerror = () => {
      pendingUnitImgs--;
      if (pendingUnitImgs <= 0) readyCbs.forEach(fn => fn());
    };
    im.src = meta.src;
  }

  penSkinImg.onload = () => {
    penSkinReady = true;
    readyCbs.forEach(fn => fn());
  };
  penSkinImg.onerror = () => {
    penSkinReady = false;
    readyCbs.forEach(fn => fn());
  };
  penSkinImg.src = 'assets/styles/pen/rig_skins.png';

  function onReady(fn) {
    readyCbs.push(fn);
    if (penSkinReady && pendingUnitImgs <= 0) fn();
  }

  // Reusable small offscreen canvas for crisp solid-white hit flash silhouette!
  const flashCanvas = document.createElement('canvas');
  flashCanvas.width = 280;
  flashCanvas.height = 280;
  const flashCtx = flashCanvas.getContext('2d');

  const pt = (x, y) => ({ x, y });
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function poly(ctx, pts, fill, stroke = INK, lw = 2.8) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i) ctx.lineTo(pts[i].x, pts[i].y);
      else ctx.moveTo(pts[i].x, pts[i].y);
    }
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.stroke();
    }
  }

  function strokePts(ctx, pts, color, lw) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i) ctx.lineTo(pts[i].x, pts[i].y);
      else ctx.moveTo(pts[i].x, pts[i].y);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.stroke();
  }

  function dot(ctx, x, y, r, fill, stroke = INK, lw = 2.4) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.stroke();
    }
  }

  function hatchLines(ctx, x1, y1, x2, y2, count, color = 'rgba(36,27,23,0.28)', lw = 1.3) {
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const sx = x1 + (x2 - x1) * t;
      ctx.moveTo(sx, y1);
      ctx.lineTo(sx - 5, y2);
    }
    ctx.stroke();
  }

  function drawLimb(ctx, a, b, c, w, color, hi) {
    strokePts(ctx, [a, b, c], INK, w + 4.8);
    strokePts(ctx, [a, b, c], color, w);
    if (hi) strokePts(ctx, [pt(b.x - 1, b.y - 1), pt(c.x - 1, c.y - 1)], hi, Math.max(1.8, w * 0.26));
  }

  function drawPart(ctx, box, cx, bottomY, height, stretchX = 1) {
    if (!penSkinReady || !penSkinImg.complete || !penSkinImg.naturalWidth) return false;
    const [l, t, r, b] = box;
    const w = ((r - l) * height) / (b - t) * stretchX;
    ctx.drawImage(penSkinImg, l, t, r - l, b - t, cx - w * 0.5, bottomY - height, w, height);
    return true;
  }

  function drawScarf(ctx, nx, ny, pal, time, uid, moving) {
    const wave = Math.sin(time * (moving ? 11 : 4.2) + uid * 1.7);
    const wave2 = Math.cos(time * (moving ? 9 : 3.5) + uid * 1.1);
    const tailLen = moving ? 28 : 20;
    poly(ctx, [
      pt(nx - 4, ny - 5),
      pt(nx - tailLen * 0.65, ny - 2 + wave * 5),
      pt(nx - tailLen, ny + 4 + wave2 * 6),
      pt(nx - tailLen * 0.8, ny + 12 + wave * 5),
      pt(nx - 6, ny + 6),
    ], pal.cloth, INK, 2.8);
    strokePts(ctx, [
      pt(nx - 8, ny + 1),
      pt(nx - tailLen * 0.68, ny + 4 + wave * 4),
    ], pal.clothDk, 2.0);
  }

  // Era 2 Sengoku Sashimono Clan Banner on back!
  function drawSashimonoBanner(ctx, x, y, isPlayer, heavy, time, uid) {
    const sway = Math.sin(time * 5.2 + uid * 1.3) * 3.5;
    const poleH = heavy ? 86 : 72;
    const bw = heavy ? 22 : 18;
    const bh = heavy ? 42 : 34;
    // Bamboo pole
    strokePts(ctx, [pt(x, y), pt(x - 6, y - poleH)], INK, 5.2);
    strokePts(ctx, [pt(x, y), pt(x - 6, y - poleH)], WOOD_LT, 2.2);
    // Horizontal cross-rod
    strokePts(ctx, [pt(x - 6, y - poleH + 3), pt(x - 6 - bw, y - poleH + 5)], INK, 3.6);
    // Hanging vertical cloth banner
    const bg = isPlayer ? (heavy ? '#288a82' : '#f4ebd4') : (heavy ? '#a82a30' : '#d6534e');
    poly(ctx, [
      pt(x - 6, y - poleH + 4),
      pt(x - 6 - bw, y - poleH + 6),
      pt(x - 8 - bw + sway, y - poleH + 6 + bh),
      pt(x - 7 + sway * 0.6, y - poleH + 4 + bh),
    ], bg, INK, 2.4);
    // Clan mon crest circle inside banner
    dot(ctx, x - 6 - bw * 0.5 + sway * 0.35, y - poleH + 6 + bh * 0.44, heavy ? 5.2 : 4.2,
      isPlayer ? (heavy ? GOLD_LT : VERMILION) : GOLD_LT, INK, 1.5);
  }

  function drawShield(ctx, x, y, unitId, side, pal, braced) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(braced ? -0.06 : 0.10);
    const isPlayer = side === 'player';
    if (unitId === 'shieldman') {
      if (isPlayer) {
        poly(ctx, [pt(-15, -18), pt(15, -18), pt(16, 6), pt(0, 23), pt(-15, 8)], GOLD, INK, 3.2);
        poly(ctx, [pt(-10, -13), pt(10, -13), pt(11, 4), pt(0, 16), pt(-10, 5)], pal.cloth, INK, 2.0);
        strokePts(ctx, [pt(-6, -4), pt(0, 2), pt(6, -4)], GOLD_LT, 2.8);
        dot(ctx, 0, -4, 4.0, GOLD_LT, INK, 1.8);
      } else {
        dot(ctx, 0, 0, 18, pal.cloth, INK, 3.4);
        dot(ctx, 0, 0, 13, pal.clothDk, GOLD, 2.0);
        dot(ctx, 0, 0, 5.2, METAL, INK, 2.2);
        poly(ctx, [pt(13, -3), pt(23, 0), pt(13, 3)], METAL, INK, 1.8);
      }
    } else if (unitId === 'pikeman') {
      dot(ctx, 0, 0, 13, METAL_DK, INK, 3.0);
      dot(ctx, 0, 0, 9, pal.cloth, METAL, 1.8);
      dot(ctx, 0, 0, 3.2, METAL, INK, 1.6);
    }
    ctx.restore();
  }

  function drawWeapon(ctx, weapon, customVisual, near, far, angle, wind, strike, time, side, pal) {
    ctx.save();
    const isPlayer = side === 'player';

    if (customVisual === 'modern_at') {
      // Shoulder-fired Anti-Tank Rocket Launcher tube
      ctx.translate(near.x - 4, near.y - 8);
      ctx.rotate(angle - strike * 0.14);
      poly(ctx, [pt(-34, -6), pt(42, -6), pt(42, 6), pt(-34, 6)], '#586759', INK, 2.8);
      poly(ctx, [pt(38, -8), pt(48, -9), pt(48, 9), pt(38, 8)], METAL_DK, INK, 2.4);
      poly(ctx, [pt(-38, -8), pt(-30, -6), pt(-30, 6), pt(-38, 8)], '#3f453f', INK, 2.4);
      // Warhead tip peeking out front
      poly(ctx, [pt(47, -5), pt(58, 0), pt(47, 5)], VERMILION, INK, 2.0);
      ctx.restore();
      return;
    }

    if (customVisual === 'steel_mg') {
      // Heavy tripod/hip-cradled Industrial Machine Gun
      ctx.translate(near.x, near.y - 2);
      ctx.rotate(angle);
      poly(ctx, [pt(-18, -5), pt(26, -6), pt(26, 6), pt(-18, 6)], METAL_DK, INK, 2.8);
      strokePts(ctx, [pt(24, -2), pt(58, -2)], INK, 9.5);
      strokePts(ctx, [pt(24, -2), pt(58, -2)], METAL, 4.4);
      // Cooling fins
      for (let fx = 30; fx <= 48; fx += 6) {
        strokePts(ctx, [pt(fx, -7), pt(fx, 3)], INK, 2.2);
      }
      // Brass ammo belt hanging
      poly(ctx, [pt(2, 6), pt(12, 6), pt(10, 20), pt(0, 18)], GOLD, INK, 2.0);
      ctx.restore();
      return;
    }

    if (weapon === 'club') {
      ctx.translate(near.x, near.y);
      ctx.rotate(angle);
      poly(ctx, [
        pt(-8, -3), pt(8, -5), pt(30, -11), pt(40, -6),
        pt(42, 3), pt(32, 10), pt(8, 5), pt(-8, 3),
      ], WOOD, INK, 3.2);
      strokePts(ctx, [pt(12, -3), pt(33, -6)], WOOD_LT, 2.6);
      dot(ctx, 29, 3, 2.4, '#623a22', null);
      dot(ctx, 35, -3, 2.2, '#623a22', null);
    } else if (weapon === 'maul' || weapon === 'hammer') {
      ctx.translate(near.x, near.y);
      ctx.rotate(angle);
      strokePts(ctx, [pt(-16, 0), pt(38, 0)], INK, 9.0);
      strokePts(ctx, [pt(-16, 0), pt(38, 0)], WOOD, 4.6);
      poly(ctx, [
        pt(25, -16), pt(45, -18), pt(53, -9), pt(52, 10),
        pt(44, 17), pt(24, 14), pt(21, 3), pt(22, -9),
      ], '#8d929e', INK, 3.0);
      poly(ctx, [pt(28, -13), pt(43, -14), pt(48, -7), pt(28, -5)], '#b5bac6', null);
      strokePts(ctx, [pt(31, -13), pt(39, 13)], '#7c5334', 3.2);
      strokePts(ctx, [pt(40, -13), pt(32, 13)], '#7c5334', 3.2);
    } else if (weapon === 'sling') {
      const spin = time * 12 + wind * 8.5;
      const rad = wind > 0.05 ? 24 : 14;
      const sx = near.x + Math.cos(spin) * rad;
      const sy = near.y + Math.sin(spin) * (wind > 0.05 ? rad * 0.85 : 12);
      if (wind > 0.15) {
        ctx.beginPath();
        ctx.arc(near.x, near.y, rad, spin - 1.9, spin);
        ctx.strokeStyle = 'rgba(255, 232, 165, 0.72)';
        ctx.lineWidth = 3.0;
        ctx.stroke();
      }
      if (strike < 0.35) {
        strokePts(ctx, [near, pt(sx, sy)], INK, 4.8);
        strokePts(ctx, [near, pt(sx, sy)], '#e5b884', 2.2);
        dot(ctx, sx, sy, 5.8, '#9ba2b0', INK, 2.6);
      }
    } else if (weapon === 'sword') {
      ctx.translate(near.x, near.y);
      ctx.rotate(angle);
      strokePts(ctx, [pt(-10, 0), pt(6, 0)], INK, 8.0);
      strokePts(ctx, [pt(-10, 0), pt(6, 0)], WOOD, 4.0);
      strokePts(ctx, [pt(5, -9), pt(5, 9)], INK, 7.0);
      strokePts(ctx, [pt(5, -9), pt(5, 9)], GOLD, 3.2);
      poly(ctx, [pt(7, -4.5), pt(38, -3.5), pt(48, 0), pt(36, 4), pt(7, 4.5)], isPlayer ? GOLD_LT : '#d5dce6', INK, 2.8);
      strokePts(ctx, [pt(10, 0), pt(38, 0)], '#ffffff', 1.6);
    } else if (weapon === 'bow') {
      const gx = far.x;
      const gy = far.y;
      const pull = wind * 15;
      const bowH = customVisual === 'samurai' ? 34 : 28;
      const top = pt(gx - 6 - pull * 0.35, gy - bowH);
      const bot = pt(gx - 5 - pull * 0.35, gy + bowH);
      ctx.beginPath();
      ctx.moveTo(top.x, top.y);
      ctx.quadraticCurveTo(gx + 22 - pull * 0.18, gy, bot.x, bot.y);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 9.0;
      ctx.stroke();
      ctx.strokeStyle = customVisual === 'samurai' ? VERMILION : (isPlayer ? GOLD : WOOD_LT);
      ctx.lineWidth = 4.2;
      ctx.stroke();
      const strMid = wind > 0.05 ? near : pt(gx - 6, gy);
      strokePts(ctx, [top, strMid, bot], '#f5e4c3', 1.9);
      if (wind > 0.05 && strike < 0.1) {
        const tipX = gx + 22;
        strokePts(ctx, [strMid, pt(tipX, gy)], '#f6d47a', 2.8);
        poly(ctx, [pt(tipX - 4, gy - 4), pt(tipX + 9, gy), pt(tipX - 4, gy + 4)], isPlayer ? GOLD_LT : METAL, INK, 1.8);
      }
    } else if (weapon === 'greataxe') {
      ctx.translate(near.x, near.y);
      ctx.rotate(angle);
      if (customVisual === 'samurai_heavy') {
        // Massive Naginata / Odachi Greatblade for Red Armored Samurai!
        strokePts(ctx, [pt(-24, 0), pt(34, 0)], INK, 9.2);
        strokePts(ctx, [pt(-24, 0), pt(34, 0)], VERMILION, 4.4);
        poly(ctx, [pt(30, -5), pt(66, -12), pt(76, -3), pt(62, 5), pt(30, 4)], '#eef3f8', INK, 3.0);
        strokePts(ctx, [pt(36, -3), pt(66, -7)], '#ffffff', 2.0);
        dot(ctx, 30, 0, 5.2, GOLD, INK, 2.2);
      } else {
        strokePts(ctx, [pt(-22, 0), pt(46, 0)], INK, 9.6);
        strokePts(ctx, [pt(-22, 0), pt(46, 0)], WOOD, 4.6);
        const bladeCol = isPlayer ? GOLD : '#c9d0dc';
        const bladeEdge = isPlayer ? GOLD_LT : '#ffffff';
        poly(ctx, [pt(24, -6), pt(34, -23), pt(48, -19), pt(46, -5)], bladeCol, INK, 3.0);
        poly(ctx, [pt(24, 6), pt(34, 23), pt(48, 19), pt(46, 5)], bladeCol, INK, 3.0);
        strokePts(ctx, [pt(36, -19), pt(45, -16)], bladeEdge, 2.2);
        strokePts(ctx, [pt(36, 19), pt(45, 16)], bladeEdge, 2.2);
        dot(ctx, 36, 0, 5.0, pal.cloth, INK, 2.2);
      }
    } else if (weapon === 'pike') {
      ctx.translate(near.x, near.y);
      ctx.rotate(angle);
      strokePts(ctx, [pt(-32, 0), pt(58, 0)], INK, 8.6);
      strokePts(ctx, [pt(-32, 0), pt(58, 0)], customVisual === 'samurai' ? '#6d442b' : WOOD, 4.2);
      poly(ctx, [pt(50, -4.5), pt(78, 0), pt(50, 4.5)], '#dce3ee', INK, 2.8);
      if (customVisual !== 'samurai') {
        poly(ctx, [pt(40, -4), pt(50, -16), pt(58, -8), pt(46, -2)], METAL, INK, 2.6);
      } else {
        // Red tassel below yari spearhead
        poly(ctx, [pt(44, 3), pt(52, 3), pt(50, 14), pt(42, 12)], VERMILION, INK, 1.8);
      }
    } else if (weapon === 'musket') {
      ctx.translate(near.x, near.y - 4);
      ctx.rotate(angle);
      if (customVisual === 'modern') {
        // Compact tactical assault rifle
        poly(ctx, [pt(-18, -2), pt(28, -4), pt(28, 4), pt(-18, 6)], '#3e444a', INK, 2.8);
        poly(ctx, [pt(6, 4), pt(14, 4), pt(17, 16), pt(9, 16)], '#2d3238', INK, 2.2);
        strokePts(ctx, [pt(26, -2), pt(50, -2)], INK, 7.2);
        strokePts(ctx, [pt(26, -2), pt(50, -2)], METAL, 3.0);
        // Scope on top
        poly(ctx, [pt(-2, -10), pt(16, -10), pt(16, -4), pt(-2, -4)], '#2b3036', INK, 2.0);
      } else {
        poly(ctx, [pt(-22, 1), pt(16, -4), pt(42, -3), pt(42, 3), pt(-6, 5), pt(-22, 11)], WOOD, INK, 3.0);
        strokePts(ctx, [pt(2, -5), pt(54, -5)], INK, 8.2);
        strokePts(ctx, [pt(2, -5), pt(54, -5)], METAL_DK, 4.2);
        strokePts(ctx, [pt(6, -6), pt(50, -6)], METAL, 1.6);
      }
    } else if (weapon === 'bomb') {
      ctx.translate(near.x, near.y);
      dot(ctx, 6, -4, 11, '#2b2a38', INK, 3.0);
      dot(ctx, 2, -8, 3.2, '#595870', null);
      strokePts(ctx, [pt(10, -14), pt(15, -21), pt(20, -19)], '#d8b47c', 2.8);
      const spR = 4.2 + Math.sin(time * 28) * 1.6;
      dot(ctx, 20, -19, spR + 2.0, '#ff7b24', null);
      dot(ctx, 20, -19, spR * 0.72, '#fff199', null);
    }
    ctx.restore();
  }

  function drawRoleHeadAccent(ctx, unitId, customVisual, side, hx, hy, pal) {
    const isPlayer = side === 'player';
    if (customVisual === 'samurai' || customVisual === 'samurai_heavy') {
      // Kabuto war helmet + curved golden crescent crest (前立)
      const helmCol = customVisual === 'samurai_heavy' ? VERMILION : (isPlayer ? '#325a66' : '#852328');
      poly(ctx, [
        pt(hx - 24, hy - 22), pt(hx - 20, hy - 39), pt(hx, hy - 44),
        pt(hx + 20, hy - 38), pt(hx + 24, hy - 21), pt(hx + 16, hy - 25), pt(hx - 16, hy - 25),
      ], helmCol, INK, 2.8);
      // Golden crescent horns
      poly(ctx, [
        pt(hx + 2, hy - 35), pt(hx - 10, hy - 55), pt(hx - 2, hy - 44),
        pt(hx + 8, hy - 42), pt(hx + 22, hy - 54), pt(hx + 11, hy - 34),
      ], GOLD_LT, INK, 2.4);
      if (customVisual === 'samurai_heavy') {
        // Extra crimson neck guard (錣)
        poly(ctx, [pt(hx - 25, hy - 19), pt(hx - 16, hy - 23), pt(hx - 18, hy - 10), pt(hx - 28, hy - 9)], VERMILION, INK, 2.2);
      }
      return;
    }

    if (customVisual === 'steel' || customVisual === 'steel_mg') {
      // Type-90 Rounded Steel Helmet (钢盔) with subtle star emblem
      poly(ctx, [
        pt(hx - 23, hy - 22), pt(hx - 18, hy - 39), pt(hx + 2, hy - 42),
        pt(hx + 20, hy - 36), pt(hx + 24, hy - 21), pt(hx - 23, hy - 21),
      ], isPlayer ? '#637164' : '#5e4c4a', INK, 2.8);
      dot(ctx, hx + 8, hy - 30, 3.2, GOLD_LT, INK, 1.4);
      return;
    }

    if (customVisual === 'modern' || customVisual === 'modern_at') {
      // Modern composite tactical helmet + tinted visor goggles
      poly(ctx, [
        pt(hx - 22, hy - 21), pt(hx - 18, hy - 40), pt(hx + 4, hy - 42),
        pt(hx + 21, hy - 35), pt(hx + 22, hy - 22), pt(hx - 22, hy - 21),
      ], isPlayer ? '#3c5e58' : '#58383d', INK, 2.8);
      // Tinted tactical visor
      poly(ctx, [pt(hx + 3, hy - 26), pt(hx + 21, hy - 26), pt(hx + 19, hy - 17), pt(hx + 4, hy - 17)],
        isPlayer ? CYAN_LT : '#ff8a7a', INK, 2.0);
      return;
    }

    if (unitId === 'axeman') {
      poly(ctx, [pt(hx - 4, hy - 35), pt(hx - 14, hy - 47), pt(hx - 7, hy - 45), pt(hx + 2, hy - 36)], BONE, INK, 2.4);
      poly(ctx, [pt(hx + 8, hy - 35), pt(hx + 19, hy - 46), pt(hx + 13, hy - 45), pt(hx + 5, hy - 36)], BONE, INK, 2.4);
    } else if (unitId === 'musketeer') {
      poly(ctx, [
        pt(hx - 8, hy - 34), pt(hx - 24, hy - 44), pt(hx - 19, hy - 35), pt(hx - 4, hy - 29),
      ], isPlayer ? GOLD_LT : '#ff595e', INK, 2.4);
    } else if (!isPlayer && unitId === 'clubman') {
      poly(ctx, [pt(hx - 15, hy - 24), pt(hx + 14, hy - 26), pt(hx + 13, hy - 20), pt(hx - 15, hy - 18)], pal.cloth, INK, 2.2);
    }
  }

  function drawBossCrown(ctx, hx, hy) {
    poly(ctx, [
      pt(hx - 14, hy - 38), pt(hx - 16, hy - 54), pt(hx - 6, hy - 46),
      pt(hx + 1, hy - 58), pt(hx + 9, hy - 46), pt(hx + 18, hy - 53), pt(hx + 15, hy - 38),
    ], GOLD, INK, 2.8);
    dot(ctx, hx + 1, hy - 44, 3.2, '#d93843', INK, 1.5);
  }

  // =========================================================================
  // HAND-INKED FOUNTAIN-PEN VEHICLES & SURREAL UKIYO-E UNITS!
  // =========================================================================
  function drawTankVehicle(ctx, opts, isMBT) {
    const { side, moving, walkPhase, strike, time, isBoss } = opts;
    const isPlayer = side === 'player';
    const hullCol = isMBT
      ? (isPlayer ? '#5d736a' : '#73494a')
      : (isPlayer ? '#7d7a64' : '#7a584d');
    const hullDark = isMBT
      ? (isPlayer ? '#3e524b' : '#4e2e30')
      : (isPlayer ? '#575342' : '#533932');
    const stripeCol = isPlayer ? CYAN_INK : VERMILION;
    const bounce = moving ? Math.abs(Math.sin(walkPhase * 1.4)) * 2.4 : Math.sin(time * 3) * 0.7;
    const recoil = strike * 9;

    ctx.save();
    ctx.translate(0, -bounce);

    // 1. Caterpillar Tracks + Roadwheels
    const trW = isMBT ? 56 : 46;
    const trH = isMBT ? 20 : 21;
    poly(ctx, [
      pt(-trW, -trH + 2), pt(-trW + 8, -trH - 3), pt(trW - 8, -trH - 3), pt(trW, -trH + 2),
      pt(trW - 6, 0), pt(-trW + 6, 0),
    ], '#35312e', INK, 3.0);
    const wheelCount = isMBT ? 5 : 4;
    for (let i = 0; i < wheelCount; i++) {
      const wx = -trW + 14 + (i * (trW * 2 - 28)) / (wheelCount - 1);
      dot(ctx, wx, -10, isMBT ? 7.2 : 6.8, '#8d887d', INK, 2.2);
      const spA = walkPhase * 1.5 + i;
      strokePts(ctx, [pt(wx - Math.cos(spA) * 4, -10 - Math.sin(spA) * 4), pt(wx + Math.cos(spA) * 4, -10 + Math.sin(spA) * 4)], INK, 1.8);
    }

    // 2. Sloped Armored Hull + Crosshatching
    if (isMBT) {
      poly(ctx, [
        pt(-52, -20), pt(-48, -36), pt(22, -37), pt(54, -27), pt(52, -18), pt(-50, -18),
      ], hullCol, INK, 3.0);
      // Reactive armor side skirts
      poly(ctx, [pt(-42, -28), pt(34, -28), pt(32, -16), pt(-40, -16)], hullDark, INK, 2.2);
      // Team stripe
      poly(ctx, [pt(-26, -34), pt(-8, -34), pt(-4, -22), pt(-22, -22)], stripeCol, INK, 1.8);
      hatchLines(ctx, -38, -26, 26, -17, 7);
    } else {
      poly(ctx, [
        pt(-44, -20), pt(-42, -39), pt(16, -40), pt(44, -31), pt(44, -19), pt(-42, -19),
      ], hullCol, INK, 3.0);
      poly(ctx, [pt(-34, -33), pt(18, -33), pt(18, -22), pt(-34, -22)], hullDark, INK, 2.0);
      poly(ctx, [pt(-22, -37), pt(-8, -37), pt(-8, -23), pt(-22, -23)], stripeCol, INK, 1.8);
      hatchLines(ctx, -30, -32, 16, -23, 6);
    }

    // 3. Whip Antenna (MBT) or Exhaust Pipe (Type-97)
    if (isMBT) {
      const sway = Math.sin(time * 7) * 5;
      strokePts(ctx, [pt(-34, -46), pt(-40 + sway, -84)], INK, 2.0);
      dot(ctx, -40 + sway, -84, 2.5, stripeCol, INK, 1.2);
    } else {
      poly(ctx, [pt(-48, -36), pt(-40, -36), pt(-40, -25), pt(-48, -25)], METAL_DK, INK, 2.2);
    }

    // 4. Main Gun Barrel (Recoils on Fire!)
    const gunY = isMBT ? -46 : -48;
    const gunLen = isMBT ? 78 : 54;
    ctx.save();
    ctx.translate(-recoil, 0);
    strokePts(ctx, [pt(12, gunY), pt(12 + gunLen, gunY - 2)], INK, isMBT ? 10.5 : 10);
    strokePts(ctx, [pt(12, gunY), pt(12 + gunLen, gunY - 2)], METAL, isMBT ? 5.2 : 4.8);
    // Muzzle brake / bore evacuator
    if (isMBT) {
      poly(ctx, [pt(40, gunY - 6), pt(54, gunY - 6), pt(54, gunY + 2), pt(40, gunY + 2)], hullDark, INK, 2.0);
    }
    poly(ctx, [pt(10 + gunLen, gunY - 6), pt(18 + gunLen, gunY - 6), pt(18 + gunLen, gunY + 2), pt(10 + gunLen, gunY + 2)], METAL_DK, INK, 2.2);
    ctx.restore();

    // 5. Armored Turret Cupola
    if (isMBT) {
      poly(ctx, [
        pt(-34, -36), pt(-28, -54), pt(14, -55), pt(32, -46), pt(24, -36),
      ], hullCol, INK, 3.0);
      poly(ctx, [pt(-14, -54), pt(6, -54), pt(4, -60), pt(-12, -60)], hullDark, INK, 2.2);
      // Clan emblem circle on turret
      dot(ctx, -6, -45, 5.5, isPlayer ? PAPER : GOLD_LT, INK, 1.8);
      dot(ctx, -6, -45, 2.5, isPlayer ? VERMILION : '#822329', null);
    } else {
      poly(ctx, [
        pt(-24, -39), pt(-20, -58), pt(14, -58), pt(22, -46), pt(18, -39),
      ], hullCol, INK, 3.0);
      poly(ctx, [pt(-12, -58), pt(6, -58), pt(4, -65), pt(-10, -65)], hullDark, INK, 2.2);
      dot(ctx, -2, -48, 5, GOLD_LT, INK, 1.6);
    }

    if (isBoss) drawBossCrown(ctx, -2, -40);
    ctx.restore();
  }

  // Era 6 Surreal 1: Paper Shikigami Shadow Ninja (纸符影忍)
  function drawShikigami(ctx, opts) {
    const { side, moving, wind, strike, time, uid, isBoss } = opts;
    const isPlayer = side === 'player';
    const accent = isPlayer ? CYAN_INK : VERMILION;
    const accentLt = isPlayer ? CYAN_LT : '#ff8c7a';
    const hover = 10 + Math.sin(time * 5.2 + uid) * 5;
    const lean = (moving ? 8 : 2) + strike * 14 - wind * 8;

    ctx.save();
    ctx.translate(0, -hover);

    // Floating inked paper trail ribbons
    for (let i = 0; i < 2; i++) {
      const wave = Math.sin(time * 8 + uid + i * 2.1) * 7;
      poly(ctx, [
        pt(lean - 8, -42 + i * 10),
        pt(lean - 36, -38 + i * 10 + wave),
        pt(lean - 44, -28 + i * 10 + wave),
        pt(lean - 12, -30 + i * 10),
      ], i === 0 ? PAPER : accent, INK, 2.2);
    }

    // Tapered folded-paper cloak body (no bulky boots — gliding shadow!)
    poly(ctx, [
      pt(lean - 16, -50), pt(lean + 14, -50), pt(lean + 20, -8),
      pt(lean + 4, -14), pt(lean - 8, -4), pt(lean - 22, -16),
    ], isPlayer ? '#2b3b42' : '#4a2328', INK, 2.8);
    // White-gold parchment sash & fold lines
    poly(ctx, [pt(lean - 12, -36), pt(lean + 14, -36), pt(lean + 12, -26), pt(lean - 14, -26)], accent, INK, 2.2);
    strokePts(ctx, [pt(lean - 4, -48), pt(lean - 6, -12)], PAPER_SH, 1.8);

    // Origami Fox/Oni Mask Head
    poly(ctx, [
      pt(lean - 16, -68), pt(lean - 14, -84), pt(lean - 4, -74),
      pt(lean + 6, -74), pt(lean + 15, -84), pt(lean + 17, -66),
      pt(lean + 12, -50), pt(lean - 12, -50),
    ], PAPER, INK, 2.8);
    // Painted eye slits & crimson forehead mark
    strokePts(ctx, [pt(lean - 6, -62), pt(lean + 1, -60)], accent, 3.0);
    strokePts(ctx, [pt(lean + 6, -60), pt(lean + 13, -62)], accent, 3.0);
    dot(ctx, lean + 3, -70, 3.2, VERMILION, null);

    // Glowing Ink Katana Slash Blade
    ctx.save();
    ctx.translate(lean + 10, -34);
    ctx.rotate(-0.45 - wind * 1.15 + strike * 1.35);
    poly(ctx, [pt(-10, -2.5), pt(46, -3), pt(56, 0), pt(44, 3), pt(-10, 2.5)], PAPER, INK, 2.6);
    strokePts(ctx, [pt(4, 0), pt(46, 0)], accentLt, 2.2);
    ctx.restore();

    // 2 Orbiting Calligraphy Talismans (御札)
    for (let k = 0; k < 2; k++) {
      const a = time * 3.8 + k * Math.PI + uid;
      const tx = lean + Math.cos(a) * 32;
      const ty = -42 + Math.sin(a) * 14;
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(Math.sin(a) * 0.25);
      poly(ctx, [pt(-5, -10), pt(5, -10), pt(5, 10), pt(-5, 10)], PAPER, INK, 2.0);
      strokePts(ctx, [pt(0, -6), pt(0, 6)], VERMILION, 1.8);
      ctx.restore();
    }

    if (isBoss) drawBossCrown(ctx, lean + 1, -48);
    ctx.restore();
  }

  // Era 6 Surreal 2: Ink Onmyoji (墨浪阴阳师)
  function drawOnmyoji(ctx, opts) {
    const { side, wind, strike, time, uid, isBoss } = opts;
    const isPlayer = side === 'player';
    const accent = isPlayer ? CYAN_INK : VERMILION;
    const accentLt = isPlayer ? CYAN_LT : '#ff8c7a';
    const hover = 7 + Math.sin(time * 3.6 + uid) * 4;
    const lean = -wind * 5 + strike * 8;

    ctx.save();
    ctx.translate(0, -hover);

    // Flowing Heian Robes (狩衣)
    poly(ctx, [
      pt(lean - 22, -48), pt(lean + 18, -48), pt(lean + 26, -6), pt(lean - 26, -6),
    ], PAPER, INK, 2.8);
    poly(ctx, [pt(lean - 18, -46), pt(lean + 14, -46), pt(lean + 10, -24), pt(lean - 14, -24)], accent, INK, 2.2);
    // Wide sleeves
    poly(ctx, [pt(lean - 22, -44), pt(lean - 34, -24), pt(lean - 16, -20)], PAPER_SH, INK, 2.4);

    // Head + Tall Antique Eboshi Court Hat (乌帽子)
    dot(ctx, lean, -58, 13, '#f3cca0', INK, 2.6);
    poly(ctx, [
      pt(lean - 14, -64), pt(lean - 10, -94), pt(lean + 8, -90), pt(lean + 14, -64),
    ], '#2a2428', INK, 2.8);
    strokePts(ctx, [pt(lean - 11, -66), pt(lean + 12, -66)], GOLD, 2.8);

    // Giant Calligraphy Brush Staff + Swirling Ink Orb
    ctx.save();
    ctx.translate(lean + 18, -38);
    ctx.rotate(0.18 - wind * 0.45 + strike * 0.55);
    strokePts(ctx, [pt(0, 26), pt(0, -34)], INK, 7.2);
    strokePts(ctx, [pt(0, 26), pt(0, -34)], WOOD_LT, 3.0);
    // Brush tip dripping cyan/crimson ink
    poly(ctx, [pt(-6, -34), pt(0, -52), pt(6, -34)], accent, INK, 2.4);
    ctx.restore();

    // Floating Pentagram / Ink Ring Seal in front when casting
    const ringR = 13 + wind * 8 + strike * 6;
    ctx.strokeStyle = accentLt;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(lean + 30, -48, ringR, 0, Math.PI * 2);
    ctx.stroke();
    dot(ctx, lean + 30 + Math.cos(time * 6) * ringR, -48 + Math.sin(time * 6) * ringR, 3.2, GOLD_LT, INK, 1.4);

    if (isBoss) drawBossCrown(ctx, lean, -56);
    ctx.restore();
  }

  // Era 6 Surreal 3: Cloud Origami Titan (云端折纸巨神)
  function drawOrigamiTitan(ctx, opts) {
    const { side, wind, strike, time, uid, isBoss } = opts;
    const isPlayer = side === 'player';
    const accent = isPlayer ? CYAN_INK : VERMILION;
    const accentLt = isPlayer ? CYAN_LT : '#ff8c7a';
    const hover = 14 + Math.sin(time * 2.8 + uid) * 6;

    ctx.save();
    ctx.translate(0, -hover);

    // 1. Swirling Ukiyo-e Cloud Ring underneath
    ctx.fillStyle = PAPER;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    for (let i = -2; i <= 2; i++) {
      const cx = i * 16 + Math.sin(time * 3 + i) * 3;
      const cy = -4 + Math.abs(i) * 2;
      dot(ctx, cx, cy, 11 - Math.abs(i) * 1.2, PAPER, INK, 2.2);
    }

    // 2. Raijin Drum / Golden Sun-Ink Halo behind shoulders
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.arc(-4, -68, 42, -Math.PI * 0.88, Math.PI * 0.12);
    ctx.stroke();
    for (let d = 0; d < 5; d++) {
      const a = -Math.PI * 0.82 + d * 0.56 + Math.sin(time * 2) * 0.08;
      const dx = -4 + Math.cos(a) * 42;
      const dy = -68 + Math.sin(a) * 42;
      dot(ctx, dx, dy, 6.2, PAPER, INK, 2.2);
      dot(ctx, dx, dy, 2.6, VERMILION, null);
    }

    // 3. Faceted Folded-Paper Origami Torso (Clean Geometric Parchment!)
    poly(ctx, [
      pt(0, -10), pt(-26, -38), pt(-32, -74), pt(0, -86), pt(32, -74), pt(26, -38),
    ], PAPER, INK, 3.0);
    // Shaded fold facet
    poly(ctx, [pt(0, -10), pt(0, -86), pt(32, -74), pt(26, -38)], PAPER_SH, INK, 2.0);
    // Vermilion shrine rope (注连绳) & accent crest on chest
    poly(ctx, [pt(-24, -64), pt(24, -64), pt(18, -52), pt(-18, -52)], accent, INK, 2.4);
    poly(ctx, [pt(0, -72), pt(10, -58), pt(0, -44), pt(-10, -58)], GOLD_LT, INK, 2.2);

    // 4. Origami Crane-Crown Head
    poly(ctx, [
      pt(-16, -84), pt(-22, -106), pt(-6, -98), pt(0, -116),
      pt(8, -98), pt(22, -104), pt(16, -84),
    ], PAPER, INK, 2.8);
    // Glowing slit eyes
    strokePts(ctx, [pt(-8, -92), pt(-1, -90)], accentLt, 3.2);
    strokePts(ctx, [pt(3, -90), pt(11, -92)], accentLt, 3.2);

    // 5. Detached Floating Origami Gauntlets (Punch/Wave Cast Animation!)
    const castX = strike * 26 - wind * 14;
    const castY = -wind * 12;
    poly(ctx, [
      pt(24 + castX, -62 + castY), pt(48 + castX, -52 + castY),
      pt(44 + castX, -34 + castY), pt(22 + castX, -42 + castY),
    ], PAPER, INK, 2.8);
    poly(ctx, [
      pt(30 + castX, -55 + castY), pt(44 + castX, -50 + castY), pt(34 + castX, -41 + castY),
    ], accent, INK, 1.8);

    if (isBoss) drawBossCrown(ctx, 0, -82);
    ctx.restore();
  }

  function computeArms(weapon, sh, wind, strike, walk, time) {
    const x = sh.x;
    const y = sh.y;
    if (weapon === 'bow') {
      const grip = pt(x + 28 + wind * 4, y - 2);
      const drawHand = pt(x + 12 - wind * 20 - strike * 6, y - 2);
      return { near: drawHand, far: grip, angle: 0 };
    }
    if (weapon === 'musket') {
      return {
        near: pt(x + 6 - strike * 9, y + 6 - wind * 5),
        far: pt(x + 24 - strike * 9, y + 3 - wind * 5),
        angle: -strike * 0.24,
      };
    }
    if (weapon === 'sling') {
      return {
        near: pt(x + 4 - wind * 8 + strike * 26, y - 4 - wind * 20 + strike * 8),
        far: pt(x - 10 - walk * 5, y + 12),
        angle: 0,
      };
    }
    if (weapon === 'bomb') {
      return {
        near: pt(x + 6 - wind * 16 + strike * 26, y - 4 - wind * 18 + strike * 10),
        far: pt(x - 10, y + 12),
        angle: 0,
      };
    }
    if (weapon === 'maul' || weapon === 'hammer' || weapon === 'greataxe') {
      return {
        near: pt(x + 10 - wind * 12 + strike * 24, y + 8 - wind * 32 + strike * 14),
        far: pt(x + 20 - wind * 14 + strike * 22, y + 12 - wind * 30 + strike * 14),
        angle: -0.22 - wind * 1.45 + strike * 1.15,
      };
    }
    if (weapon === 'pike') {
      return {
        near: pt(x + 6 - wind * 16 + strike * 30, y + 8 + walk * 3),
        far: pt(x + 22 - wind * 8 + strike * 16, y + 12),
        angle: -0.06 - walk * 0.08 + strike * 0.06,
      };
    }
    if (weapon === 'sword') {
      return {
        near: pt(x + 8 - wind * 14 + strike * 24, y + 10 - wind * 18 + strike * 8),
        far: pt(x + 20, y + 12),
        angle: -0.35 - wind * 1.05 + strike * 1.18,
      };
    }
    return {
      near: pt(x + 8 + walk * 8 - wind * 14 + strike * 24, y + 9 - wind * 24 + strike * 12),
      far: pt(x - 8 - walk * 8, y + 13),
      angle: -0.28 - wind * 1.32 + strike * 1.22,
    };
  }

  function drawHandInkedSpriteUnit(ctx, opts, meta, img) {
    const { side, weapon, moving, walkPhase, idlePhase, wind, strike, fall, time, uid, isBoss } = opts;
    const isPlayer = side === 'player';
    const srcImg = (!isPlayer && unitEnemyCache[opts.unitId]) ? unitEnemyCache[opts.unitId] : img;
    const walk = moving && fall === 0 ? Math.sin(walkPhase) : 0;
    const stepBounce = moving && fall === 0 ? Math.abs(walk) : 0;
    const isRangedWeapon = weapon === 'sling' || weapon === 'bow' || weapon === 'musket' || weapon === 'cannon' || weapon === 'bomb' || weapon === 'inkbolt' || weapon === 'inkwave';

    // Priority A: True Multi-Frame Hand-Inked Sprite Sheet Animation (mode: 'anim': Row 0 = Walk 0..3, Row 1 = Combat Ready + Attack!)
    if (meta.mode === 'anim') {
      const cols = meta.cols || 4;
      const rows = meta.rows || 2;
      const fw = srcImg.width / cols;
      const fh = srcImg.height / rows;

      // Curated smooth stride sequences for ALL 12/12 Japan Stage 1 8-frame animated warriors!
      const WALK_SEQ = {
        clubman:     [0, 1, 2, 1],
        slinger:     [0, 1, 2, 3],
        brute:       [0, 1, 3, 1],
        shieldman:   [0, 1, 2, 3],
        archer:      [0, 1, 2, 3],
        axeman:      [0, 1, 2, 3],
        ashigaru:    [0, 1, 2, 3],
        samurai_bow: [0, 1, 2, 3],
        red_samurai: [0, 1, 2, 3],
        pikeman:     [0, 1, 2, 3],
        musketeer:   [0, 1, 2, 3],
        grenadier:   [0, 1, 2, 3],
      };

      let row = 1;
      let col = 0;
      if (fall > 0.01) {
        row = 1;
        col = 3;
      } else if (strike > 0.01) {
        // Strike goes 1 -> 0: 1.0..0.38 = Peak Impact Frame 2, 0.38..0.01 = Follow-Through Frame 3!
        row = 1;
        col = strike > 0.38 ? 2 : 3;
      } else if (wind > 0.01) {
        // Wind goes 0 -> 1: 0.01..0.38 = Combat Ready/Start Frame 0, 0.38..1.0 = Peak Overhead Backswing Frame 1!
        row = 1;
        col = wind < 0.38 ? 0 : 1;
      } else if (moving) {
        // Smooth alternating stride cycle locked cleanly to walkPhase!
        row = 0;
        const seq = WALK_SEQ[opts.unitId] || [0, 1, 2, 3];
        const cycle = (((walkPhase * 0.85) / (Math.PI * 2)) % 1 + 1) % 1;
        col = seq[Math.floor(cycle * seq.length) % seq.length];
      } else {
        // Grounded Combat Ready Stance (Row 1 Col 0: BOTH feet firmly planted! NEVER snaps back to running frame!)
        row = 1;
        col = 0;
      }

      // Subtle footfall dust puff on stride plant frames
      if (moving && fall === 0 && row === 0 && (col === 0 || col === 2) && stepBounce > 0.78) {
        ctx.save();
        ctx.globalAlpha = (stepBounce - 0.78) * 1.1;
        ctx.fillStyle = '#c4ab84';
        ctx.beginPath();
        ctx.arc(-8, -2, 2.5, 0, Math.PI * 2);
        ctx.arc(-14, -4, 1.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const dh = meta.h;
      const dw = (fw / fh) * dh;
      const isHeavyAnim = opts.unitId === 'brute' || opts.unitId === 'axeman' || opts.unitId === 'red_samurai' || opts.unitId === 'grenadier';
      const walkBob = (moving && fall === 0 && row === 0) ? stepBounce * (isHeavyAnim ? 2.4 : 3.4) : 0;
      const walkTilt = (moving && fall === 0 && row === 0) ? (0.025 + walk * (isHeavyAnim ? 0.022 : 0.032)) : 0;
      const breath = (!moving && wind === 0 && strike === 0 && fall === 0) ? Math.sin(idlePhase) * 0.014 : 0;
      const microLunge = (!isRangedWeapon && strike > 0.35) ? strike * 4.5 : 0;

      ctx.save();
      ctx.translate(microLunge, -walkBob + (meta.oy || 0));
      if (walkTilt !== 0) ctx.rotate(walkTilt);
      ctx.scale(1 - breath, 1 + breath);
      // Anchor at exact normalized torso-center X (132 / 280 = 0.4714) for ZERO horizontal frame jitter!
      ctx.drawImage(srcImg, col * fw, row * fh, fw, fh, -dw * 0.4714, -dh, dw, dh);
      if (isBoss) drawBossCrown(ctx, 0, -dh * 0.72);
      ctx.restore();
      return;
    }

    let bob = 0;
    let tilt = 0;
    let lungeX = 0;
    let dynScX = 1;
    let dynScY = 1;

    if (meta.mode === 'tank') {
      bob = moving ? Math.abs(Math.sin(walkPhase * 1.6)) * 2.2 : Math.sin(time * 3.2) * 0.6;
      tilt = -strike * 0.065;
      lungeX = -strike * 10; // Heavy tank barrel recoil!
      dynScX = 1 - strike * 0.04;
      dynScY = 1 + strike * 0.03;
    } else if (meta.mode === 'float') {
      bob = 6 + Math.sin(time * 3.6 + uid) * 5.0;
      tilt = (moving ? 0.08 : 0) - wind * 0.14 + strike * 0.18;
      lungeX = strike * 14 - wind * 7;
      dynScX = 1 + strike * 0.08 - wind * 0.05;
      dynScY = 1 - strike * 0.06 + wind * 0.05;
    } else {
      // Grounded 2-phase weight-transfer marching stride (natural foot-plant cadence, ZERO stiff pogo hopping!)
      const strideBob = moving && fall === 0 ? stepBounce * 3.8 : Math.sin(idlePhase) * 1.3;
      const strideSurge = moving && fall === 0 ? Math.sin(walkPhase * 2) * 1.6 : 0;
      const walkLean = moving && fall === 0 ? 0.036 + walk * 0.038 : 0;
      bob = strideBob;
      if (isRangedWeapon) {
        tilt = walkLean - wind * 0.14 - strike * 0.12;
        lungeX = strideSurge - wind * 4 - strike * 8; // Ranged kickback recoil on shot!
        dynScX = 1 - wind * 0.05 + strike * 0.06 + (moving ? (0.5 - stepBounce) * 0.032 : 0);
        dynScY = 1 + wind * 0.05 - strike * 0.05 + (moving ? (stepBounce - 0.5) * 0.038 : 0);
      } else {
        tilt = walkLean - wind * 0.20 + strike * 0.24; // Grounded melee backswing -> forward cleave!
        lungeX = strideSurge - wind * 8 + strike * 16;
        dynScX = 1 - wind * 0.06 + strike * 0.10 + (moving ? (0.5 - stepBounce) * 0.035 : 0);
        dynScY = 1 + wind * 0.06 - strike * 0.08 + (moving ? (stepBounce - 0.5) * 0.042 : 0);
      }
    }

    // Subtle ground footfall dust flecks on energetic march stride peaks!
    if (moving && fall === 0) {
      if (meta.mode === 'tank') {
        ctx.save();
        for (let k = 0; k < 3; k++) {
          const ph = ((time * 3.8 + uid * 0.7 + k * 0.33) % 1);
          const dx = -22 - ph * 26 + k * 6;
          const dy = -2 - ph * 8;
          ctx.globalAlpha = (1 - ph) * 0.38;
          ctx.fillStyle = '#c8b08a';
          ctx.beginPath();
          ctx.arc(dx, dy, 2.2 + ph * 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
        // Subtle rear engine exhaust wisp
        const eph = (time * 2.1 + uid * 0.4) % 1;
        ctx.globalAlpha = (1 - eph) * 0.30;
        ctx.fillStyle = '#8b8378';
        ctx.beginPath();
        ctx.arc(-36 - eph * 18, -32 - eph * 18, 3.0 + eph * 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (meta.mode !== 'float' && stepBounce > 0.78) {
        ctx.save();
        ctx.globalAlpha = (stepBounce - 0.78) * 1.4;
        ctx.fillStyle = '#c4ab84';
        ctx.beginPath();
        ctx.arc(-10 - walk * 6, -2, 3.0, 0, Math.PI * 2);
        ctx.arc(-16 - walk * 8, -4, 2.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // For distinct-face upper-body portraits ('bust'), render finely crosshatched samurai hakama / tactical trousers (NO thick cartoon sticks!)
    const isSamuraiBust = meta.mode === 'bust' && (opts.unitId === 'ashigaru' || opts.unitId === 'samurai_bow' || opts.unitId === 'red_samurai');
    if (meta.mode === 'bust') {
      const clothA = isSamuraiBust
        ? (opts.unitId === 'red_samurai' ? '#7a2b28' : isPlayer ? '#445956' : '#634342')
        : (isPlayer ? '#556456' : '#66514d');
      const clothB = isSamuraiBust ? '#363330' : '#3f4740';
      const bootCol = '#2d231d';

      const hipOx = meta.hipOx || 0;
      for (const leg of [-1, 1]) {
        const reach = leg * walk * 10;
        const lift = Math.max(0, Math.cos(walkPhase) * leg) * (moving && fall === 0 ? 7.0 : 0);
        const hipX = hipOx + lungeX + leg * 5;
        const hipY = (isSamuraiBust ? -24 : -15) - bob * 0.45;
        const kneeX = hipX + reach * 0.55 + 1.5;
        const kneeY = (isSamuraiBust ? -12 : -8) - lift * 0.45;
        const footX = hipX + reach + (isRangedWeapon ? 0 : strike * 4);
        const footY = -2 - lift;
        const col = leg < 0 ? clothB : clothA;

        // Tapered hakama / trouser leg aligned right under torso center
        poly(ctx, [
          pt(hipX - 6, hipY), pt(hipX + 6, hipY),
          pt(kneeX + 5.2, kneeY), pt(footX + 3.4, footY - 3),
          pt(footX - 3.4, footY - 3), pt(kneeX - 4.8, kneeY),
        ], col, INK, 1.6);
        strokePts(ctx, [pt(hipX, hipY + 3), pt(kneeX, kneeY), pt(footX, footY - 4)], 'rgba(36,27,23,0.34)', 1.0);
        // Refined sandal / tactical boot
        poly(ctx, [
          pt(footX - 4, footY - 4), pt(footX + 4, footY - 4),
          pt(footX + 8.5, footY), pt(footX + 8.5, footY + 2.4), pt(footX - 4.8, footY + 2.4),
        ], bootCol, INK, 1.5);
      }
    }

    // Era 6 Surreal floating calligraphy talismans orbiting gently behind the sprite!
    if (meta.mode === 'float') {
      ctx.save();
      const talCount = opts.unitId === 'origami_titan' ? 3 : 2;
      for (let t = 0; t < talCount; t++) {
        const ang = time * 2.1 + uid * 1.1 + (t * Math.PI * 2) / talCount;
        const tx = Math.cos(ang) * (opts.unitId === 'origami_titan' ? 38 : 28);
        const ty = -54 - bob * 0.5 + Math.sin(ang * 1.4) * 14;
        ctx.save();
        ctx.translate(tx, ty);
        ctx.rotate(Math.sin(ang) * 0.25);
        poly(ctx, [pt(-3.5, -8), pt(3.5, -8), pt(3.5, 8), pt(-3.5, 8)], PAPER, INK, 1.4);
        strokePts(ctx, [pt(0, -4.5), pt(0, 4.5)], isPlayer ? CYAN_INK : VERMILION, 1.4);
        ctx.restore();
      }
      ctx.restore();
    }

    // Draw the actual finely crosshatched hand-inked PNG with springy combat motion!
    const dh = meta.h;
    const dw = (srcImg.width / srcImg.height) * dh;
    ctx.save();
    ctx.translate(lungeX, -bob + (meta.oy || 0));
    ctx.rotate(tilt);
    ctx.scale(dynScX, dynScY);
    ctx.drawImage(srcImg, -dw * 0.5, -dh, dw, dh);

    // Subtle hand-inked faction turret pennant on tanks (natural steel hull + tiny team flag!)
    if (meta.mode === 'tank') {
      const fx = -dw * 0.14;
      const fy = -dh * 0.86;
      const wave = Math.sin(time * 8 + uid) * 2.5;
      strokePts(ctx, [pt(fx, fy + 8), pt(fx - 2, fy - 18)], INK, 1.8);
      poly(ctx, [
        pt(fx - 2, fy - 17), pt(fx - 18, fy - 14 + wave),
        pt(fx - 15, fy - 10 + wave * 0.7), pt(fx - 2, fy - 8),
      ], isPlayer ? '#2b8a80' : '#a82d26', INK, 1.4);
    }

    // Live per-weapon animated combat overlays (eliminates "static sliding card" feel!)
    if (weapon === 'sling' && wind > 0.10) {
      // Overhead spinning leather sling whirl blur!
      const spin = time * 18 + uid;
      ctx.save();
      ctx.translate(4, -dh + 10);
      ctx.strokeStyle = 'rgba(44, 34, 28, 0.52)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.ellipse(0, 0, 19, 7, -0.14, spin, spin + Math.PI * 1.45);
      ctx.stroke();
      ctx.fillStyle = '#7c756c';
      ctx.beginPath();
      ctx.arc(Math.cos(spin + Math.PI * 1.45) * 19, Math.sin(spin + Math.PI * 1.45) * 7, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (weapon === 'bow' && (wind > 0.16 || strike > 0.15)) {
      // Bowstring draw tension glint OR release twang ripple!
      ctx.save();
      ctx.translate(dw * 0.34, -dh * 0.58);
      if (wind > 0.16) {
        ctx.strokeStyle = 'rgba(246, 226, 168, 0.72)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-4, -14);
        ctx.lineTo(-4 - wind * 9, 0);
        ctx.lineTo(-4, 14);
        ctx.stroke();
      } else {
        ctx.strokeStyle = 'rgba(42, 33, 27, 0.45)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(4, 0, 10 + (1 - strike) * 10, -0.7, 0.7);
        ctx.stroke();
      }
      ctx.restore();
    } else if (weapon === 'bomb' && (wind > 0.08 || strike > 0.18)) {
      // Glowing lit ceramic 焙烙玉 bomb fuse in grenadier's forward hand!
      const bx = dw * 0.34 + strike * 10;
      const by = -dh * 0.58 - wind * 10;
      dot(ctx, bx, by, 5.2, '#4a3d36', INK, 1.8);
      const spk = 0.6 + Math.sin(time * 36) * 0.4;
      dot(ctx, bx + 4, by - 6, 2.8 * spk, '#f3b952', '#c84b31', 1.2);
    } else if ((weapon === 'musket' || weapon === 'cannon') && strike > 0.24) {
      // Crisp hand-inked muzzle spark + drifting watercolor gunsmoke curl!
      const mx = meta.mode === 'tank' ? dw * 0.52 : dw * 0.46;
      const my = meta.mode === 'tank' ? -dh * 0.64 : -dh * 0.56;
      ctx.save();
      ctx.globalAlpha = Math.min(1, strike * 1.15);
      // Warm parchment-gold tapered flash cone
      poly(ctx, [
        pt(mx, my - 2), pt(mx + 14 * strike, my - 8 * strike),
        pt(mx + 22 * strike, my), pt(mx + 14 * strike, my + 8 * strike), pt(mx, my + 2),
      ], '#f7e1a0', '#b8682e', 1.4);
      // Soft charcoal watercolor smoke puff
      ctx.fillStyle = 'rgba(130, 122, 114, 0.42)';
      ctx.beginPath();
      ctx.arc(mx + 12 + (1 - strike) * 16, my - 5 - (1 - strike) * 10, 5 + (1 - strike) * 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (!isRangedWeapon && strike > 0.14) {
      // Tapered sumi-e calligraphy crescent motion smear on melee cleave/thrust!
      ctx.save();
      ctx.globalAlpha = Math.min(0.82, strike * 0.92);
      const r = (opts.unitId === 'brute' || opts.unitId === 'axeman' || opts.unitId === 'red_samurai') ? 44 : 34;
      ctx.translate(dw * 0.18, -dh * 0.52);
      ctx.beginPath();
      ctx.arc(0, 0, r, -1.05, 0.55);
      ctx.arc(-5, 2, r * 0.78, 0.55, -1.05, true);
      ctx.closePath();
      ctx.fillStyle = isPlayer ? 'rgba(248, 240, 218, 0.78)' : 'rgba(240, 224, 210, 0.74)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(38, 28, 23, 0.58)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    if (isBoss) drawBossCrown(ctx, 0, -dh + 32);
    ctx.restore();
  }

  function renderChibiCore(ctx, opts) {
    const {
      unitId, side, rigEra, customVisual, weapon, isBoss,
      moving, walkPhase, idlePhase, wind, strike,
      fall, time, uid,
    } = opts;

    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Priority 1: Use authentic distinct-face hand-inked PNG sprite whenever available!
    const spriteMeta = UNIT_SPRITE_MANIFEST[unitId];
    const spriteImg = unitImgs[unitId];
    if (spriteMeta && spriteImg && spriteImg.complete && spriteImg.naturalWidth > 0) {
      drawHandInkedSpriteUnit(ctx, opts, spriteMeta, spriteImg);
      return;
    }

    // Fallback for remaining articulated units (axeman, pikeman, grenadier, mg_gunner)
    if (customVisual === 'tank') { drawTankVehicle(ctx, opts, false); return; }
    if (customVisual === 'mbt') { drawTankVehicle(ctx, opts, true); return; }
    if (customVisual === 'shikigami') { drawShikigami(ctx, opts); return; }
    if (customVisual === 'onmyoji') { drawOnmyoji(ctx, opts); return; }
    if (customVisual === 'origami_titan') { drawOrigamiTitan(ctx, opts); return; }

    const isPlayer = side === 'player';
    const rIdx = clamp(rigEra ?? 0, 0, 2);
    const skinIdx = isPlayer ? rIdx : (rIdx === 0 ? 0 : 3);
    const pal = PALETTES[(isPlayer ? 'p' : 'e') + rIdx];

    const walk = moving && fall === 0 ? Math.sin(walkPhase) : 0;
    const bob = moving && fall === 0 ? Math.abs(walk) * 4.2 : Math.sin(idlePhase) * 1.6;
    const isHeavy = unitId === 'brute' || unitId === 'axeman' || unitId === 'grenadier' || customVisual === 'samurai_heavy';
    const lean = (moving ? 5 : 0) - wind * 7 + strike * (weapon === 'musket' || weapon === 'bow' ? -6 : 11);
    const yBody = -bob;
    const shoulder = pt(lean + 2, -55 + yBody);
    const { near, far, angle } = computeArms(weapon, shoulder, wind, strike, walk, time);

    // 1. Flowing team scarf OR Sengoku Sashimono Clan Banner behind torso!
    if (customVisual === 'samurai' || customVisual === 'samurai_heavy') {
      drawSashimonoBanner(ctx, lean - 10, -40 + yBody, isPlayer, customVisual === 'samurai_heavy', time, uid);
    } else {
      drawScarf(ctx, lean - 6, -54 + yBody, pal, time, uid, moving);
    }

    // 2. Articulated striding legs & boots!
    for (const leg of [-1, 1]) {
      const reach = leg * walk * (isHeavy ? 11 : 14);
      const lift = Math.max(0, Math.cos(walkPhase) * leg) * (moving && fall === 0 ? 11 : 0);
      const foot = pt(leg * 10 + reach + strike * 5, -lift - 4);
      const knee = pt(leg * 8 + reach * 0.58 + 5, -18 - lift * 0.55 + yBody * 0.3);
      const hip = pt(lean + leg * 4, -31 + yBody);
      drawLimb(ctx, hip, pt((hip.x + knee.x) * 0.5, (hip.y + knee.y) * 0.5), knee, isHeavy ? 12.2 : 10.2, pal.leg);
      drawLimb(ctx, knee, pt((knee.x + foot.x) * 0.5, (knee.y + foot.y) * 0.5), foot, isHeavy ? 9.2 : 7.8, leg < 0 ? pal.boot : pal.leg);
      poly(ctx, [
        pt(foot.x - 5, foot.y - 5), pt(foot.x + 4, foot.y - 5), pt(foot.x + 12, foot.y),
        pt(foot.x + 12, foot.y + 4), pt(foot.x - 6, foot.y + 4),
      ], pal.boot, INK, 2.6);
    }

    // 3. Back arm
    const farStart = pt(shoulder.x - 6, shoulder.y + 3);
    drawLimb(ctx, farStart, pt((farStart.x + far.x) * 0.5 - 3, (farStart.y + far.y) * 0.5 + 6), far, isHeavy ? 9.8 : 8.0, pal.leg);

    // 4. Quiver on back for Archers
    if (weapon === 'bow') {
      poly(ctx, [pt(lean - 22, -62 + yBody), pt(lean - 12, -64 + yBody), pt(lean - 10, -38 + yBody), pt(lean - 19, -38 + yBody)], WOOD, INK, 2.4);
      strokePts(ctx, [pt(lean - 19, -63 + yBody), pt(lean - 22, -73 + yBody)], GOLD_LT, 2.2);
      strokePts(ctx, [pt(lean - 15, -63 + yBody), pt(lean - 16, -74 + yBody)], GOLD_LT, 2.2);
    }

    // 5. Hand-inked Chibi Torso from rig_skins.png!
    drawPart(ctx, BODIES[skinIdx], lean - 2, -23 + yBody, isHeavy ? 42 : 37, isHeavy ? 1.22 : 1.05);

    // Era-specific armor plates over torso
    if (customVisual === 'samurai_heavy') {
      poly(ctx, [pt(lean - 16, -50 + yBody), pt(lean + 14, -50 + yBody), pt(lean + 16, -28 + yBody), pt(lean - 18, -28 + yBody)], VERMILION, INK, 2.4);
      strokePts(ctx, [pt(lean - 15, -42 + yBody), pt(lean + 13, -42 + yBody)], GOLD, 2.2);
      strokePts(ctx, [pt(lean - 16, -35 + yBody), pt(lean + 14, -35 + yBody)], GOLD, 2.2);
    } else if (!isPlayer && rIdx === 0) {
      poly(ctx, [
        pt(lean - 14, -42 + yBody), pt(lean + 12, -40 + yBody),
        pt(lean + 13, -31 + yBody), pt(lean - 15, -33 + yBody),
      ], pal.cloth, INK, 2.2);
    }

    // 6. Hand-inked 2.2-head Chibi Head from rig_skins.png + Era Helmet!
    const headSize = isHeavy ? 45 : 44;
    const headBaseY = -54 + yBody;
    drawPart(ctx, HEADS[skinIdx], lean + 2, headBaseY, headSize, 1.02);
    drawRoleHeadAccent(ctx, unitId, customVisual, side, lean + 2, headBaseY, pal);
    if (isBoss) drawBossCrown(ctx, lean + 2, headBaseY - 4);

    // 7. Front Shield
    if (unitId === 'shieldman' || unitId === 'pikeman') {
      drawShield(ctx, far.x - 1, far.y + 4, unitId, side, pal, wind > 0.1);
    }

    // 8. Weapon + Animated Strike!
    drawWeapon(ctx, weapon, customVisual, near, far, angle, wind, strike, time, side, pal);

    // 9. Front Arm & Hand
    const elbow = pt((shoulder.x + near.x) * 0.5 - 3, (shoulder.y + near.y) * 0.5 + (weapon === 'bow' ? 7 : 6));
    drawLimb(ctx, shoulder, elbow, near, isHeavy ? 11.2 : 9.0, pal.skin, pal.light);
    dot(ctx, near.x, near.y, isHeavy ? 5.4 : 4.4, pal.light, INK, 2.2);
    if (weapon === 'bow' || weapon === 'musket' || weapon === 'maul' || weapon === 'hammer' || weapon === 'greataxe') {
      dot(ctx, far.x, far.y, 4.2, pal.light, INK, 2.0);
    }
  }

  function drawUnit(ctx, u, state) {
    const dir = u.side === 'player' ? 1 : -1;
    const roadT = clamp((u.y - 392) / (514 - 392), 0, 1);
    const persp = 0.88 + roadT * 0.20;
    const baseScale = 0.90 * u.def.scale * persp * (u.isBoss ? 1.14 : 1.0);
    const spriteMeta = UNIT_SPRITE_MANIFEST[u.def.id];
    const isAnimSheet = Boolean(spriteMeta && spriteMeta.mode === 'anim');

    const wind = u.windup > 0 && u.windupMax > 0 ? clamp(1 - u.windup / u.windupMax, 0, 1) : 0;
    const strike = u.attackAnim > 0 && u.attackAnimMax > 0 ? clamp(u.attackAnim / u.attackAnimMax, 0, 1) : 0;
    const fall = u.dead ? clamp(1 - (u.deadTimer || 0) / 0.52, 0, 1) : 0;
    const alpha = u.dead ? clamp((u.deadTimer || 0) / 0.30, 0, 1) : 1;

    const opts = {
      unitId: u.def.id,
      side: u.side,
      rigEra: u.def.rigEra ?? Math.min(2, u.def.eraIndex ?? 0),
      customVisual: u.def.customVisual || null,
      weapon: u.def.weapon,
      isBoss: !!u.isBoss,
      moving: !!u.isMoving,
      walkPhase: u.walkPhase || 0,
      idlePhase: u.idlePhase || 0,
      wind,
      strike,
      fall,
      time: state.time || 0,
      uid: u.uid || 1,
    };

    ctx.save();
    ctx.globalAlpha = alpha;
    // Soft eased physical hit recoil (ZERO harsh jitter or white flash!)
    const hitRaw = (!u.dead && u.hitFlash > 0) ? Math.min(1, u.hitFlash / 0.12) : 0;
    const hitKick = hitRaw * hitRaw;
    ctx.translate(u.x - dir * hitKick * 2.4, u.y - (u.z || 0));

    // Japan Haste aura (维新疾风) golden wind swirl behind player units!
    if (u.side === 'player' && !u.dead && state.player && state.player.hasteTimer > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(123, 241, 168, 0.55)';
      ctx.lineWidth = 2.4;
      const wOff = ((state.time * 90 + u.uid * 17) % 30);
      ctx.beginPath();
      ctx.moveTo(-26 - wOff, -24);
      ctx.lineTo(-4 - wOff * 0.4, -24);
      ctx.moveTo(-22 - wOff * 0.8, -44);
      ctx.lineTo(-2 - wOff * 0.3, -44);
      ctx.stroke();
      ctx.restore();
    }

    // Never artificially squash/stretch hand-drawn multi-frame animation sheets!
    const sqX = isAnimSheet ? 1 : (1 + strike * 0.08 - wind * 0.04);
    const sqY = isAnimSheet ? 1 : (1 - strike * 0.05 + wind * 0.04);
    ctx.scale(dir * baseScale * sqX, baseScale * sqY);

    const airTilt = u.z > 4 ? -Math.min(0.28, u.z * 0.006) : 0;
    const hitTilt = -hitKick * 0.075;
    ctx.rotate(airTilt + hitTilt - Math.min(1, fall * 1.25) * 1.32);

    renderChibiCore(ctx, opts);

    // Translucent cyan barrier aura ring when unit has active Barrier Shield (Era 6 Surreal!)
    if (!u.dead && u.shield > 0) {
      ctx.save();
      const pulse = 0.55 + Math.sin((state.time || 0) * 5 + u.uid) * 0.18;
      ctx.strokeStyle = `rgba(92, 225, 214, ${pulse})`;
      ctx.fillStyle = 'rgba(92, 225, 214, 0.09)';
      ctx.lineWidth = 2.6;
      const r = u.def.customVisual === 'origami_titan' ? 62 : 46;
      ctx.beginPath();
      ctx.ellipse(0, -52, r * 0.78, r, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  // Exact screen-space Y of the top of a unit's head/helmet so HP bars ALWAYS float cleanly above every unit!
  function getUnitHeadTopY(u) {
    const roadT = clamp((u.y - 392) / (514 - 392), 0, 1);
    const persp = 0.88 + roadT * 0.20;
    const baseScale = 0.90 * u.def.scale * persp * (u.isBoss ? 1.14 : 1.0);
    const meta = UNIT_SPRITE_MANIFEST[u.def.id];
    const metrics = unitMetrics[u.def.id];
    if (meta) {
      const visFrac = metrics ? metrics.visHeightFrac : (meta.mode === 'anim' ? 0.68 : 1.0);
      const floatPad = meta.mode === 'float' ? 12 : 0;
      const visH = meta.h * visFrac - (meta.oy || 0) + floatPad;
      return u.y - (u.z || 0) - visH * baseScale;
    }
    return u.y - (u.z || 0) - 88 * baseScale;
  }

  function drawPortrait(canvas, unitId, side = 'player') {
    if (!canvas) return false;
    const def = window.EVO_DATA.getUnitDef(unitId);
    if (!def) return false;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Tight auto-measured portrait framing (ALL 21/21 units fill the ornate card boldly, uniformly & centered!)
    const sp = unitImgs[unitId];
    const spMeta = UNIT_SPRITE_MANIFEST[unitId];
    if (sp && sp.complete && sp.naturalWidth > 0) {
      const m = unitMetrics[unitId];
      let sx = 0, sy = 0, sw = sp.naturalWidth, sh = sp.naturalHeight;
      if (m && m.pBox) {
        ({ sx, sy, sw, sh } = m.pBox);
      } else if (spMeta && spMeta.mode === 'anim') {
        const fw = sp.naturalWidth / (spMeta.cols || 4);
        const fh = sp.naturalHeight / (spMeta.rows || 2);
        sx = fw * 0.14; sy = fh + fh * 0.24; sw = fw * 0.72; sh = fh * 0.64;
      }

      const padX = spMeta && spMeta.mode === 'tank' ? 5 : 4;
      const padTop = spMeta && spMeta.mode === 'tank' ? 6 : 3;
      const padBot = spMeta && spMeta.mode === 'tank' ? 6 : 2;
      const sc = Math.min((w - padX * 2) / Math.max(1, sw), (h - padTop - padBot) / Math.max(1, sh));
      const dw = sw * sc;
      const dh = sh * sc;
      const dx = (w - dw) * 0.5;
      // Tanks & wide floating icons center vertically; warriors anchor cleanly along the bottom nameplate edge!
      const dy = (spMeta && (spMeta.mode === 'tank' || (sh / Math.max(1, sw) < 0.78)))
        ? (h - dh) * 0.52
        : (h - dh - padBot + 2);
      ctx.drawImage(sp, sx, sy, sw, sh, dx, dy, dw, dh);
      return true;
    }

    ctx.save();
    const cv = def.customVisual || null;
    let sc = (h / 118) * (def.id === 'brute' || def.id === 'axeman' || cv === 'samurai_heavy' ? 0.88 : 0.94);
    let ox = w * 0.48;
    let oy = h * 0.93;
    if (cv === 'tank' || cv === 'mbt') {
      sc = (w / 148) * 0.86;
      ox = w * 0.44;
      oy = h * 0.82;
    } else if (cv === 'origami_titan') {
      sc = (h / 138) * 0.84;
      ox = w * 0.50;
      oy = h * 0.96;
    } else if (cv === 'shikigami' || cv === 'onmyoji') {
      sc = (h / 124) * 0.90;
      ox = w * 0.46;
      oy = h * 0.94;
    }
    ctx.translate(ox, oy);
    ctx.scale(sc, sc);
    renderChibiCore(ctx, {
      unitId: def.id,
      side,
      rigEra: def.rigEra ?? Math.min(2, def.eraIndex ?? 0),
      customVisual: cv,
      weapon: def.weapon,
      isBoss: false,
      moving: false,
      walkPhase: 0.4,
      idlePhase: 0,
      wind: def.weapon === 'bow' ? 0.45 : 0.1,
      strike: 0,
      fall: 0,
      time: 1.2,
      uid: 3,
    });
    ctx.restore();
    return true;
  }

  return { onReady, drawUnit, drawPortrait, getUnitHeadTopY };
})();

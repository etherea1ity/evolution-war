// Hand-Inked 2.2-Head Articulated Chibi Warrior Rig (ZERO white borders, full walk/windup/strike/recoil animations!)
window.EVO_CHIBI = (() => {
  'use strict';

  const INK = '#1e1620';
  const BONE = '#f2d9ad';
  const WOOD = '#9c623b';
  const WOOD_LT = '#c98856';
  const METAL = '#b4bcc9';
  const METAL_DK = '#6e7688';
  const GOLD = '#f0be4d';
  const GOLD_LT = '#ffe28a';

  // Exact bounding boxes in assets/handink/rig_skins.png (1774x887, transparent background!)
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
    p0: { skin: '#e6a56e', light: '#f6c391', cloth: '#2da69a', clothDk: '#1e7670', leg: '#7b4f3e', boot: '#4a323b' },
    p1: { skin: '#e2a36c', light: '#f4c08d', cloth: '#2b9c94', clothDk: '#1c6b6a', leg: '#986342', boot: '#4b3846' },
    p2: { skin: '#d8a67c', light: '#efc49b', cloth: '#3b7b92', clothDk: '#245266', leg: '#56586e', boot: '#333142' },
    e0: { skin: '#df9c68', light: '#f2ba88', cloth: '#c83b41', clothDk: '#8a232a', leg: '#68443d', boot: '#3e2933' },
    e1: { skin: '#d4966a', light: '#ebb68b', cloth: '#c83b41', clothDk: '#8a232a', leg: '#5c4b5c', boot: '#382a3a' },
    e2: { skin: '#c49678', light: '#e0b79b', cloth: '#b9343b', clothDk: '#7a1f26', leg: '#514858', boot: '#2f2736' },
  };

  const skinImg = new Image();
  let skinReady = false;
  const readyCbs = [];

  skinImg.onload = () => {
    skinReady = true;
    readyCbs.forEach(fn => fn());
  };
  skinImg.onerror = () => {
    skinReady = false;
    readyCbs.forEach(fn => fn());
  };
  skinImg.src = 'assets/handink/rig_skins.png';

  function onReady(fn) {
    readyCbs.push(fn);
    if (skinReady) fn();
  }

  // Reusable small offscreen canvas for crisp solid-white hit flash silhouette!
  const flashCanvas = document.createElement('canvas');
  flashCanvas.width = 240;
  flashCanvas.height = 240;
  const flashCtx = flashCanvas.getContext('2d');

  const pt = (x, y) => ({ x, y });
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function poly(ctx, pts, fill, stroke = INK, lw = 3.2) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i) ctx.lineTo(pts[i].x, pts[i].y);
      else ctx.moveTo(pts[i].x, pts[i].y);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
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

  function dot(ctx, x, y, r, fill, stroke = INK, lw = 2.6) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.stroke();
    }
  }

  function drawLimb(ctx, a, b, c, w, color, hi) {
    strokePts(ctx, [a, b, c], INK, w + 5.2);
    strokePts(ctx, [a, b, c], color, w);
    if (hi) strokePts(ctx, [pt(b.x - 1, b.y - 1), pt(c.x - 1, c.y - 1)], hi, Math.max(2, w * 0.28));
  }

  function drawPart(ctx, box, cx, bottomY, height, stretchX = 1) {
    if (!skinReady) return;
    const [l, t, r, b] = box;
    const w = ((r - l) * height) / (b - t) * stretchX;
    ctx.drawImage(skinImg, l, t, r - l, b - t, cx - w * 0.5, bottomY - height, w, height);
  }

  function drawScarf(ctx, nx, ny, pal, time, uid, moving) {
    const wave = Math.sin(time * (moving ? 11 : 4.2) + uid * 1.7);
    const wave2 = Math.cos(time * (moving ? 9 : 3.5) + uid * 1.1);
    const tailLen = moving ? 30 : 21;
    poly(ctx, [
      pt(nx - 4, ny - 5),
      pt(nx - tailLen * 0.65, ny - 2 + wave * 5),
      pt(nx - tailLen, ny + 4 + wave2 * 6),
      pt(nx - tailLen * 0.8, ny + 12 + wave * 5),
      pt(nx - 6, ny + 6),
    ], pal.cloth, INK, 3.0);
    strokePts(ctx, [
      pt(nx - 8, ny + 1),
      pt(nx - tailLen * 0.68, ny + 4 + wave * 4),
    ], pal.clothDk, 2.2);
  }

  function drawShield(ctx, x, y, unitId, side, pal, braced) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(braced ? -0.06 : 0.10);
    const isPlayer = side === 'player';
    if (unitId === 'shieldman') {
      if (isPlayer) {
        // Ornate Bronze Kite Shield with Teal Chevron
        poly(ctx, [pt(-15, -18), pt(15, -18), pt(16, 6), pt(0, 23), pt(-15, 8)], GOLD, INK, 3.4);
        poly(ctx, [pt(-10, -13), pt(10, -13), pt(11, 4), pt(0, 16), pt(-10, 5)], pal.cloth, INK, 2.2);
        strokePts(ctx, [pt(-6, -4), pt(0, 2), pt(6, -4)], GOLD_LT, 3.0);
        dot(ctx, 0, -4, 4.2, GOLD_LT, INK, 2.0);
      } else {
        // Spiked Crimson Round War Shield
        dot(ctx, 0, 0, 18, pal.cloth, INK, 3.6);
        dot(ctx, 0, 0, 13, pal.clothDk, GOLD, 2.2);
        dot(ctx, 0, 0, 5.5, METAL, INK, 2.4);
        poly(ctx, [pt(13, -3), pt(23, 0), pt(13, 3)], METAL, INK, 2.0);
      }
    } else if (unitId === 'pikeman') {
      // Steel Buckler
      dot(ctx, 0, 0, 14, METAL_DK, INK, 3.2);
      dot(ctx, 0, 0, 9.5, pal.cloth, METAL, 2.0);
      dot(ctx, 0, 0, 3.5, METAL, INK, 1.8);
    }
    ctx.restore();
  }

  function drawWeapon(ctx, weapon, near, far, angle, wind, strike, time, side, pal) {
    ctx.save();
    if (weapon === 'club') {
      ctx.translate(near.x, near.y);
      ctx.rotate(angle);
      poly(ctx, [
        pt(-8, -3), pt(8, -5), pt(30, -11), pt(40, -6),
        pt(42, 3), pt(32, 10), pt(8, 5), pt(-8, 3),
      ], WOOD, INK, 3.4);
      strokePts(ctx, [pt(12, -3), pt(33, -6)], WOOD_LT, 2.8);
      dot(ctx, 29, 3, 2.6, '#623a22', null);
      dot(ctx, 35, -3, 2.4, '#623a22', null);
    } else if (weapon === 'maul') {
      ctx.translate(near.x, near.y);
      ctx.rotate(angle);
      strokePts(ctx, [pt(-18, 0), pt(42, 0)], INK, 11);
      strokePts(ctx, [pt(-18, 0), pt(42, 0)], WOOD, 5.5);
      // Giant carved stone hammer head
      poly(ctx, [
        pt(28, -19), pt(50, -21), pt(59, -11), pt(58, 12),
        pt(48, 20), pt(27, 17), pt(23, 5), pt(24, -10),
      ], '#8c94a3', INK, 3.6);
      poly(ctx, [pt(32, -15), pt(48, -16), pt(53, -8), pt(31, -6)], '#bcc4d2', null);
      // Rope binding
      strokePts(ctx, [pt(34, -14), pt(44, 14)], '#d49d5a', 4.0);
      strokePts(ctx, [pt(44, -14), pt(34, 14)], '#d49d5a', 4.0);
    } else if (weapon === 'sling') {
      const spin = time * 12 + wind * 8.5;
      const rad = wind > 0.05 ? 24 : 14;
      const sx = near.x + Math.cos(spin) * rad;
      const sy = near.y + Math.sin(spin) * (wind > 0.05 ? rad * 0.85 : 12);
      if (wind > 0.15) {
        ctx.beginPath();
        ctx.arc(near.x, near.y, rad, spin - 1.9, spin);
        ctx.strokeStyle = 'rgba(255, 232, 165, 0.72)';
        ctx.lineWidth = 3.2;
        ctx.stroke();
      }
      if (strike < 0.35) {
        strokePts(ctx, [near, pt(sx, sy)], INK, 5.2);
        strokePts(ctx, [near, pt(sx, sy)], '#e5b884', 2.4);
        dot(ctx, sx, sy, 6.2, '#9ba2b0', INK, 2.8);
      }
    } else if (weapon === 'sword') {
      ctx.translate(near.x, near.y);
      ctx.rotate(angle);
      strokePts(ctx, [pt(-10, 0), pt(6, 0)], INK, 8.5);
      strokePts(ctx, [pt(-10, 0), pt(6, 0)], WOOD, 4.2);
      strokePts(ctx, [pt(5, -9), pt(5, 9)], INK, 7.5);
      strokePts(ctx, [pt(5, -9), pt(5, 9)], GOLD, 3.5);
      poly(ctx, [pt(7, -5), pt(34, -4), pt(44, 0), pt(34, 4), pt(7, 5)], side === 'player' ? GOLD_LT : '#d5dce6', INK, 3.0);
      strokePts(ctx, [pt(10, 0), pt(36, 0)], '#ffffff', 1.8);
    } else if (weapon === 'bow') {
      const gx = far.x;
      const gy = far.y;
      const pull = wind * 15;
      const top = pt(gx - 6 - pull * 0.35, gy - 28);
      const bot = pt(gx - 5 - pull * 0.35, gy + 28);
      ctx.beginPath();
      ctx.moveTo(top.x, top.y);
      ctx.quadraticCurveTo(gx + 22 - pull * 0.18, gy, bot.x, bot.y);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 9.5;
      ctx.stroke();
      ctx.strokeStyle = side === 'player' ? GOLD : WOOD_LT;
      ctx.lineWidth = 4.6;
      ctx.stroke();
      const strMid = wind > 0.05 ? near : pt(gx - 6, gy);
      strokePts(ctx, [top, strMid, bot], '#f5e4c3', 2.0);
      if (wind > 0.05 && strike < 0.1) {
        const tipX = gx + 20;
        strokePts(ctx, [strMid, pt(tipX, gy)], '#f6d47a', 3.0);
        poly(ctx, [pt(tipX - 4, gy - 4), pt(tipX + 9, gy), pt(tipX - 4, gy + 4)], side === 'player' ? GOLD_LT : METAL, INK, 2.0);
      }
    } else if (weapon === 'greataxe') {
      ctx.translate(near.x, near.y);
      ctx.rotate(angle);
      strokePts(ctx, [pt(-22, 0), pt(46, 0)], INK, 10);
      strokePts(ctx, [pt(-22, 0), pt(46, 0)], WOOD, 4.8);
      const bladeCol = side === 'player' ? GOLD : '#c9d0dc';
      const bladeEdge = side === 'player' ? GOLD_LT : '#ffffff';
      // Twin-blade battle axe
      poly(ctx, [pt(24, -6), pt(34, -23), pt(48, -19), pt(46, -5)], bladeCol, INK, 3.2);
      poly(ctx, [pt(24, 6), pt(34, 23), pt(48, 19), pt(46, 5)], bladeCol, INK, 3.2);
      strokePts(ctx, [pt(36, -19), pt(45, -16)], bladeEdge, 2.4);
      strokePts(ctx, [pt(36, 19), pt(45, 16)], bladeEdge, 2.4);
      dot(ctx, 36, 0, 5.2, pal.cloth, INK, 2.4);
    } else if (weapon === 'pike') {
      ctx.translate(near.x, near.y);
      ctx.rotate(angle);
      strokePts(ctx, [pt(-30, 0), pt(54, 0)], INK, 9);
      strokePts(ctx, [pt(-30, 0), pt(54, 0)], WOOD, 4.4);
      // Halberd spike + crescent axe blade
      poly(ctx, [pt(46, -5), pt(72, 0), pt(46, 5)], '#dce3ee', INK, 3.0);
      poly(ctx, [pt(38, -4), pt(48, -17), pt(56, -8), pt(44, -2)], METAL, INK, 2.8);
    } else if (weapon === 'musket') {
      ctx.translate(near.x, near.y - 4);
      ctx.rotate(angle);
      poly(ctx, [pt(-22, 1), pt(16, -4), pt(42, -3), pt(42, 3), pt(-6, 5), pt(-22, 11)], WOOD, INK, 3.2);
      strokePts(ctx, [pt(2, -5), pt(54, -5)], INK, 8.5);
      strokePts(ctx, [pt(2, -5), pt(54, -5)], METAL_DK, 4.5);
      strokePts(ctx, [pt(6, -6), pt(50, -6)], METAL, 1.8);
    } else if (weapon === 'bomb') {
      ctx.translate(near.x, near.y);
      dot(ctx, 6, -4, 11.5, '#2b2a38', INK, 3.2);
      dot(ctx, 2, -8, 3.5, '#595870', null);
      // Fuse + flickering golden spark!
      strokePts(ctx, [pt(10, -14), pt(15, -21), pt(20, -19)], '#d8b47c', 3.0);
      const spR = 4.5 + Math.sin(time * 28) * 1.8;
      dot(ctx, 20, -19, spR + 2.2, '#ff7b24', null);
      dot(ctx, 20, -19, spR * 0.75, '#fff199', null);
    }
    ctx.restore();
  }

  // Extra charming role headgear / beard details drawn in exact hand-inked style so every unit is instantly distinct!
  function drawRoleHeadAccent(ctx, unitId, side, hx, hy, pal) {
    const isPlayer = side === 'player';
    if (unitId === 'slinger' || (unitId === 'archer' && !isPlayer)) {
      // Cute hooded scarf (Ref A teal-hooded slinger & Ref B crimson-hooded archer!)
      poly(ctx, [
        pt(hx - 23, hy - 3),
        pt(hx - 20, hy - 34),
        pt(hx + 2, hy - 41),
        pt(hx + 18, hy - 30),
        pt(hx + 9, hy - 22),
        pt(hx - 8, hy - 20),
        pt(hx - 12, hy - 2),
      ], pal.cloth, INK, 3.4);
      strokePts(ctx, [pt(hx - 14, hy - 28), pt(hx + 4, hy - 33)], pal.clothDk, 2.4);
    } else if (unitId === 'brute') {
      // Wild beard + shaggy fur collar!
      poly(ctx, [
        pt(hx + 2, hy - 14),
        pt(hx + 19, hy - 13),
        pt(hx + 18, hy - 1),
        pt(hx + 8, hy + 5),
        pt(hx - 3, hy - 1),
      ], '#2a1f28', INK, 2.8);
    } else if (unitId === 'axeman') {
      // Bold Viking/Warlord twin horns on helm!
      poly(ctx, [pt(hx - 6, hy - 34), pt(hx - 18, hy - 48), pt(hx - 10, hy - 46), pt(hx + 2, hy - 36)], BONE, INK, 2.8);
      poly(ctx, [pt(hx + 10, hy - 34), pt(hx + 24, hy - 47), pt(hx + 17, hy - 46), pt(hx + 6, hy - 36)], BONE, INK, 2.8);
    } else if (unitId === 'musketeer') {
      // Jaunty feather plume on helmet/hat!
      poly(ctx, [
        pt(hx - 8, hy - 35),
        pt(hx - 28, hy - 46),
        pt(hx - 22, hy - 36),
        pt(hx - 4, hy - 30),
      ], isPlayer ? GOLD_LT : '#ff595e', INK, 2.6);
    } else if (unitId === 'grenadier') {
      // Tall Grenadier miter cap badge!
      poly(ctx, [
        pt(hx - 11, hy - 31),
        pt(hx - 5, hy - 54),
        pt(hx + 11, hy - 50),
        pt(hx + 15, hy - 31),
      ], pal.cloth, INK, 3.2);
      poly(ctx, [pt(hx - 4, hy - 35), pt(hx + 2, hy - 46), pt(hx + 9, hy - 35)], GOLD, INK, 2.0);
    } else if (!isPlayer && unitId === 'clubman') {
      // Crimson tribal headband for Stone Age enemy clubman
      poly(ctx, [pt(hx - 16, hy - 25), pt(hx + 15, hy - 27), pt(hx + 14, hy - 20), pt(hx - 16, hy - 18)], pal.cloth, INK, 2.6);
    }
  }

  function drawBossCrown(ctx, hx, hy) {
    poly(ctx, [
      pt(hx - 14, hy - 38),
      pt(hx - 16, hy - 54),
      pt(hx - 6, hy - 46),
      pt(hx + 1, hy - 58),
      pt(hx + 9, hy - 46),
      pt(hx + 18, hy - 53),
      pt(hx + 15, hy - 38),
    ], GOLD, INK, 3.0);
    dot(ctx, hx + 1, hy - 44, 3.2, '#e63946', INK, 1.6);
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
    if (weapon === 'maul' || weapon === 'greataxe') {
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
    // club
    return {
      near: pt(x + 8 + walk * 8 - wind * 14 + strike * 24, y + 9 - wind * 24 + strike * 12),
      far: pt(x - 8 - walk * 8, y + 13),
      angle: -0.28 - wind * 1.32 + strike * 1.22,
    };
  }

  function renderChibiCore(ctx, opts) {
    const {
      unitId, side, eraIndex, weapon, isBoss,
      moving, walkPhase, idlePhase, wind, strike,
      fall, time, uid, warmRim,
    } = opts;

    const isPlayer = side === 'player';
    const skinIdx = isPlayer ? clamp(eraIndex, 0, 2) : (eraIndex === 0 ? 0 : 3);
    const pal = PALETTES[(isPlayer ? 'p' : 'e') + clamp(eraIndex, 0, 2)];

    const walk = moving && fall === 0 ? Math.sin(walkPhase) : 0;
    const bob = moving && fall === 0 ? Math.abs(walk) * 4.2 : Math.sin(idlePhase) * 1.6;
    const isHeavy = unitId === 'brute' || unitId === 'axeman' || unitId === 'grenadier';
    const lean = (moving ? 5 : 0) - wind * 7 + strike * (weapon === 'musket' || weapon === 'bow' ? -6 : 11);
    const yBody = -bob;
    const shoulder = pt(lean + 2, -55 + yBody);
    const { near, far, angle } = computeArms(weapon, shoulder, wind, strike, walk, time);

    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // 1. Flowing team scarf behind torso
    drawScarf(ctx, lean - 6, -54 + yBody, pal, time, uid, moving);

    // 2. Articulated striding legs & boots!
    for (const leg of [-1, 1]) {
      const reach = leg * walk * (isHeavy ? 11 : 14);
      const lift = Math.max(0, Math.cos(walkPhase) * leg) * (moving && fall === 0 ? 11 : 0);
      const foot = pt(leg * 10 + reach + strike * 5, -lift - 4);
      const knee = pt(leg * 8 + reach * 0.58 + 5, -18 - lift * 0.55 + yBody * 0.3);
      const hip = pt(lean + leg * 4, -31 + yBody);
      drawLimb(ctx, hip, pt((hip.x + knee.x) * 0.5, (hip.y + knee.y) * 0.5), knee, isHeavy ? 12.5 : 10.5, pal.leg);
      drawLimb(ctx, knee, pt((knee.x + foot.x) * 0.5, (knee.y + foot.y) * 0.5), foot, isHeavy ? 9.5 : 8, leg < 0 ? pal.boot : pal.leg);
      poly(ctx, [
        pt(foot.x - 5, foot.y - 5),
        pt(foot.x + 4, foot.y - 5),
        pt(foot.x + 12, foot.y),
        pt(foot.x + 12, foot.y + 4),
        pt(foot.x - 6, foot.y + 4),
      ], pal.boot, INK, 2.8);
    }

    // 3. Back arm
    const farStart = pt(shoulder.x - 6, shoulder.y + 3);
    drawLimb(ctx, farStart, pt((farStart.x + far.x) * 0.5 - 3, (farStart.y + far.y) * 0.5 + 6), far, isHeavy ? 10 : 8.2, pal.leg);

    // 4. Quiver on back for Archers
    if (weapon === 'bow') {
      poly(ctx, [pt(lean - 22, -62 + yBody), pt(lean - 12, -64 + yBody), pt(lean - 10, -38 + yBody), pt(lean - 19, -38 + yBody)], WOOD, INK, 2.6);
      strokePts(ctx, [pt(lean - 19, -63 + yBody), pt(lean - 22, -73 + yBody)], GOLD_LT, 2.5);
      strokePts(ctx, [pt(lean - 15, -63 + yBody), pt(lean - 16, -74 + yBody)], GOLD_LT, 2.5);
    }

    // 5. Hand-inked Chibi Torso from rig_skins.png!
    drawPart(ctx, BODIES[skinIdx], lean - 2, -23 + yBody, isHeavy ? 42 : 37, isHeavy ? 1.24 : 1.06);

    // Crimson sash/armor tint band on Enemy Stone Age torso so they read immediately as Crimson army!
    if (!isPlayer && eraIndex === 0) {
      poly(ctx, [
        pt(lean - 14, -42 + yBody),
        pt(lean + 12, -40 + yBody),
        pt(lean + 13, -31 + yBody),
        pt(lean - 15, -33 + yBody),
      ], pal.cloth, INK, 2.4);
    }

    // 6. Hand-inked 2.2-head Chibi Head from rig_skins.png!
    const headSize = isHeavy ? 45 : 44;
    const headBaseY = -54 + yBody;
    drawPart(ctx, HEADS[skinIdx], lean + 2, headBaseY, headSize, 1.02);
    drawRoleHeadAccent(ctx, unitId, side, lean + 2, headBaseY, pal);
    if (isBoss) drawBossCrown(ctx, lean + 2, headBaseY - 4);

    // 7. Front Shield (if Shieldman or Pikeman)
    if (unitId === 'shieldman' || unitId === 'pikeman') {
      drawShield(ctx, far.x - 1, far.y + 4, unitId, side, pal, wind > 0.1);
    }

    // 8. Weapon + Animated Strike Smear!
    drawWeapon(ctx, weapon, near, far, angle, wind, strike, time, side, pal);

    // 9. Front Arm & Hand gripping weapon
    const elbow = pt((shoulder.x + near.x) * 0.5 - 3, (shoulder.y + near.y) * 0.5 + (weapon === 'bow' ? 7 : 6));
    drawLimb(ctx, shoulder, elbow, near, isHeavy ? 11.5 : 9.2, pal.skin, pal.light);
    dot(ctx, near.x, near.y, isHeavy ? 5.6 : 4.6, pal.light, INK, 2.4);
    if (weapon === 'bow' || weapon === 'musket' || weapon === 'maul' || weapon === 'greataxe') {
      dot(ctx, far.x, far.y, 4.4, pal.light, INK, 2.2);
    }

    // Subtle warm firelight rim glow in moonlit mode when near the glowing cave!
    if (warmRim > 0.05) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = warmRim * 0.28;
      ctx.fillStyle = '#ff9838';
      ctx.beginPath();
      ctx.ellipse(lean, -46 + yBody, 24, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawUnit(ctx, u, state, theme) {
    const dir = u.side === 'player' ? 1 : -1;
    // Perspective scale across our wide battlefield road (slightly smaller at back, bolder in front!)
    const roadT = clamp((u.y - 434) / (594 - 434), 0, 1);
    const persp = 0.88 + roadT * 0.22;
    const baseScale = 0.86 * u.def.scale * persp * (u.isBoss ? 1.18 : 1.0);

    const wind = u.windup > 0 && u.windupMax > 0 ? clamp(1 - u.windup / u.windupMax, 0, 1) : 0;
    const strike = u.attackAnim > 0 && u.attackAnimMax > 0 ? clamp(u.attackAnim / u.attackAnimMax, 0, 1) : 0;
    const fall = u.dead ? clamp(1 - u.deathTimer / 0.55, 0, 1) : 0;
    const alpha = u.dead ? clamp(u.deathTimer / 0.35, 0, 1) : 1;

    // Warm doorway firelight rim on Moonlit stage when close to either glowing castle gate!
    let warmRim = 0;
    if (theme === 'moonlit') {
      const distL = Math.abs(u.x - 210);
      const distR = Math.abs(u.x - 1070);
      warmRim = Math.max(0, 1 - Math.min(distL, distR) / 230);
    }

    const opts = {
      unitId: u.def.id,
      side: u.side,
      eraIndex: u.def.eraIndex ?? 0,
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
      warmRim,
    };

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(u.x, u.y - (u.z || 0));

    // Snappy squash-and-stretch on attack impact or landing!
    const sqX = 1 + strike * 0.12 - wind * 0.06;
    const sqY = 1 - strike * 0.08 + wind * 0.06;
    ctx.scale(dir * baseScale * sqX, baseScale * sqY);

    // Airborne knockback tilt or death collapse
    const airTilt = u.z > 2 ? -Math.min(0.45, u.z * 0.008) : 0;
    ctx.rotate(airTilt - fall * 1.38);

    if (u.hitFlash > 0) {
      // Crisp white impact flash silhouette via offscreen scratch canvas
      flashCtx.clearRect(0, 0, 240, 240);
      flashCtx.save();
      flashCtx.translate(120, 195);
      renderChibiCore(flashCtx, opts);
      flashCtx.globalCompositeOperation = 'source-atop';
      flashCtx.fillStyle = 'rgba(255, 252, 238, 0.72)';
      flashCtx.fillRect(-120, -195, 240, 240);
      flashCtx.restore();
      ctx.drawImage(flashCanvas, -120, -195);
    } else {
      renderChibiCore(ctx, opts);
    }

    ctx.restore();
  }

  function drawPortrait(canvas, unitId, side = 'player') {
    if (!canvas) return false;
    const def = window.EVO_DATA.getUnitDef(unitId);
    if (!def) return false;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.save();
    // Center cute standing chibi portrait cleanly inside card canvas
    const sc = (h / 118) * (def.id === 'brute' || def.id === 'axeman' ? 0.90 : 0.96);
    ctx.translate(w * 0.48, h * 0.93);
    ctx.scale(sc, sc);
    renderChibiCore(ctx, {
      unitId: def.id,
      side,
      eraIndex: def.eraIndex ?? 0,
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
      warmRim: 0,
    });
    ctx.restore();
    return true;
  }

  return { onReady, drawUnit, drawPortrait };
})();

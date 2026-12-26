// js/textures-glass.js — Authentic leaded Gothic stained glass (muted jewel tones & grisaille)
(function () {
  var CG = window.CG = window.CG || {};
  CG.textures = CG.textures || {};

  function mk(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function toTex(cv) {
    var t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  function lcg(s) {
    return function () {
      s = (s * 1664525 + 1013904223) & 0xffffffff;
      return (s >>> 0) / 4294967296;
    };
  }

  var LEAD = '#12100e';
  var IRON = 'rgba(14,12,11,0.82)';
  var STONE = '#8d8272';
  var STONE_DARK = '#5a5044';

  // Muted medieval jewel palette (York Minster / Chartres inspired, never neon)
  var JEWELS = [
    [44, 92, 198],   // Chartres sapphire
    [186, 42, 54],   // luminous ruby crimson
    [226, 162, 56],  // radiant burnished amber-gold
    [44, 134, 92],   // sunlit emerald
    [118, 66, 164],  // royal amethyst
    [66, 124, 196]   // sunlit cobalt
  ];
  // Warm sunlit cathedral grisaille quarries
  var GRISAILLE = [
    [182, 174, 156],
    [168, 164, 150],
    [192, 180, 158],
    [156, 158, 148]
  ];

  function rgb(c, f) {
    return 'rgb(' +
      Math.min(255, Math.max(0, (c[0] * f) | 0)) + ',' +
      Math.min(255, Math.max(0, (c[1] * f) | 0)) + ',' +
      Math.min(255, Math.max(0, (c[2] * f) | 0)) + ')';
  }

  // True two-center pointed Gothic arch path
  function pointedArchPath(x, y, w, h, springFrac) {
    var p = new Path2D();
    var sy = y + h * (springFrac || 0.34);
    var cx = x + w / 2;
    p.moveTo(x, y + h);
    p.lineTo(x, sy);
    p.quadraticCurveTo(x, y + (sy - y) * 0.22, cx, y);
    p.quadraticCurveTo(x + w, y + (sy - y) * 0.22, x + w, sy);
    p.lineTo(x + w, y + h);
    p.closePath();
    return p;
  }

  function fillPaneGlow(ctx, cx, cy, r, col, rng) {
    var f = 0.86 + rng() * 0.28;
    var g = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r * 1.1);
    g.addColorStop(0, rgb(col, f * 1.18));
    g.addColorStop(0.65, rgb(col, f * 0.94));
    g.addColorStop(1, rgb(col, f * 0.68));
    ctx.fillStyle = g;
  }

  function drawGrisailleQuarries(ctx, lx, ly, lw, lh, rng, accentA, accentB) {
    var qw = Math.max(20, Math.round(lw / 6));
    var qh = Math.round(qw * 1.35);
    var cols = Math.ceil(lw / qw) + 2;
    var rows = Math.ceil(lh / (qh * 0.5)) + 2;
    for (var r = -1; r < rows; r++) {
      for (var c = -1; c < cols; c++) {
        var cx = lx + c * qw + ((r & 1) ? qw * 0.5 : 0);
        var cy = ly + r * (qh * 0.5);
        ctx.beginPath();
        ctx.moveTo(cx, cy - qh * 0.5);
        ctx.lineTo(cx + qw * 0.5, cy);
        ctx.lineTo(cx, cy + qh * 0.5);
        ctx.lineTo(cx - qw * 0.5, cy);
        ctx.closePath();
        var roll = rng();
        var col = roll < 0.07 ? accentA : (roll < 0.13 ? accentB : GRISAILLE[(rng() * GRISAILLE.length) | 0]);
        fillPaneGlow(ctx, cx, cy, qw * 0.6, col, rng);
        ctx.fill();
        ctx.strokeStyle = LEAD;
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }
    }
  }

  function drawLancetBorder(ctx, lx, ly, lw, lh, bw, rng, colA, colB, colC) {
    var step = bw * 1.55;
    var n = Math.ceil(lh / step);
    for (var i = 0; i < n; i++) {
      var py = ly + i * step;
      var col = (i % 3 === 0) ? colA : ((i % 3 === 1) ? colB : colC);
      // Left border strip
      fillPaneGlow(ctx, lx + bw * 0.5, py + step * 0.5, bw, col, rng);
      ctx.fillRect(lx, py, bw, step);
      ctx.strokeStyle = LEAD; ctx.lineWidth = 2.5;
      ctx.strokeRect(lx, py, bw, step);
      // Right border strip
      fillPaneGlow(ctx, lx + lw - bw * 0.5, py + step * 0.5, bw, col, rng);
      ctx.fillRect(lx + lw - bw, py, bw, step);
      ctx.strokeRect(lx + lw - bw, py, bw, step);
    }
  }

  function drawMedallion(ctx, cx, cy, rx, ry, rng, primary, secondary, gold) {
    // Pointed vesica / Gothic medallion
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx, cy - ry);
    ctx.quadraticCurveTo(cx + rx * 1.15, cy, cx, cy + ry);
    ctx.quadraticCurveTo(cx - rx * 1.15, cy, cx, cy - ry);
    ctx.closePath();
    fillPaneGlow(ctx, cx, cy, ry, primary, rng);
    ctx.fill();
    ctx.strokeStyle = LEAD; ctx.lineWidth = 4; ctx.stroke();

    // Inner quatrefoil petals
    var pr = Math.min(rx, ry) * 0.36;
    var offs = [[0, -pr * 0.72], [0, pr * 0.72], [-pr * 0.68, 0], [pr * 0.68, 0]];
    for (var i = 0; i < offs.length; i++) {
      ctx.beginPath();
      ctx.arc(cx + offs[i][0], cy + offs[i][1], pr * 0.58, 0, Math.PI * 2);
      fillPaneGlow(ctx, cx + offs[i][0], cy + offs[i][1], pr * 0.6, secondary, rng);
      ctx.fill();
      ctx.strokeStyle = LEAD; ctx.lineWidth = 3; ctx.stroke();
    }

    // Central jewel boss
    ctx.beginPath();
    ctx.arc(cx, cy, pr * 0.45, 0, Math.PI * 2);
    fillPaneGlow(ctx, cx, cy, pr * 0.5, gold, rng);
    ctx.fill();
    ctx.strokeStyle = LEAD; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }

  function drawRoseOculus(ctx, cx, cy, R, rng, colA, colB, colC) {
    ctx.save();
    // Outer stone ring
    ctx.beginPath(); ctx.arc(cx, cy, R + 7, 0, Math.PI * 2);
    ctx.fillStyle = STONE_DARK; ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, R + 4, 0, Math.PI * 2);
    ctx.fillStyle = STONE; ctx.fill();

    // Clip to inner circle
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = LEAD; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

    // 8 radiating Gothic petals
    var petals = 8;
    for (var i = 0; i < petals; i++) {
      var a0 = (i / petals) * Math.PI * 2;
      var a1 = ((i + 1) / petals) * Math.PI * 2;
      var am = (a0 + a1) * 0.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, R * 0.96, a0 + 0.05, a1 - 0.05);
      ctx.closePath();
      var pc = (i % 2 === 0) ? colA : colB;
      fillPaneGlow(ctx, cx + Math.cos(am) * R * 0.55, cy + Math.sin(am) * R * 0.55, R * 0.55, pc, rng);
      ctx.fill();
      ctx.strokeStyle = LEAD; ctx.lineWidth = 3.5; ctx.stroke();

      // Outer trefoil cusp dot
      var dx = cx + Math.cos(am) * R * 0.72;
      var dy = cy + Math.sin(am) * R * 0.72;
      ctx.beginPath(); ctx.arc(dx, dy, R * 0.14, 0, Math.PI * 2);
      fillPaneGlow(ctx, dx, dy, R * 0.16, colC, rng);
      ctx.fill();
      ctx.strokeStyle = LEAD; ctx.lineWidth = 2.5; ctx.stroke();
    }

    // Inner stone tracery spokes
    ctx.strokeStyle = STONE; ctx.lineWidth = Math.max(3, R * 0.06);
    for (var s = 0; s < petals; s++) {
      var sa = (s / petals) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(sa) * R * 0.3, cy + Math.sin(sa) * R * 0.3);
      ctx.lineTo(cx + Math.cos(sa) * R, cy + Math.sin(sa) * R);
      ctx.stroke();
    }

    // Central roundel
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.32, 0, Math.PI * 2);
    fillPaneGlow(ctx, cx, cy, R * 0.35, colC, rng);
    ctx.fill();
    ctx.strokeStyle = STONE; ctx.lineWidth = Math.max(3, R * 0.07); ctx.stroke();
    ctx.strokeStyle = LEAD; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.restore();
  }

  function drawLancetLight(ctx, lx, ly, lw, lh, rng, palIdx, isGreat) {
    var colA = JEWELS[palIdx % JEWELS.length];
    var colB = JEWELS[(palIdx + 1) % JEWELS.length];
    var colC = JEWELS[2]; // antique amber

    var subArch = pointedArchPath(lx, ly, lw, lh, 0.16);
    ctx.save();
    ctx.clip(subArch);

    // Grisaille diamond quarry field
    drawGrisailleQuarries(ctx, lx, ly, lw, lh, rng, colA, colB);

    // Jewel-tone border
    var bw = Math.max(14, Math.round(lw * 0.11));
    drawLancetBorder(ctx, lx, ly, lw, lh, bw, rng, colA, colB, colC);

    // Pointed lancet crown cap in rich jewel tone
    var capH = Math.round(lh * 0.16);
    ctx.beginPath();
    ctx.rect(lx, ly, lw, capH);
    fillPaneGlow(ctx, lx + lw * 0.5, ly + capH * 0.55, lw * 0.65, colA, rng);
    ctx.fill();
    ctx.strokeStyle = LEAD; ctx.lineWidth = 3.5; ctx.stroke();

    // Trefoil cusp detail in lancet head
    var cr = lw * 0.22;
    ctx.beginPath(); ctx.arc(lx + lw * 0.5, ly + capH * 0.58, cr, 0, Math.PI * 2);
    fillPaneGlow(ctx, lx + lw * 0.5, ly + capH * 0.58, cr, colC, rng);
    ctx.fill(); ctx.strokeStyle = LEAD; ctx.lineWidth = 3; ctx.stroke();

    // 3 vertical Gothic medallions spaced evenly down the lancet
    var nMed = isGreat ? 4 : 3;
    var bodyTop = ly + capH + 14;
    var bodyH = lh - capH - 28;
    for (var m = 0; m < nMed; m++) {
      var my = bodyTop + bodyH * ((m + 0.5) / nMed);
      var mCol1 = (m % 2 === 0) ? colA : colB;
      var mCol2 = (m % 2 === 0) ? colB : colA;
      drawMedallion(ctx, lx + lw * 0.5, my, lw * 0.29, (bodyH / nMed) * 0.36, rng, mCol1, mCol2, colC);
    }

    // Horizontal wrought-iron saddle bars
    var barStep = isGreat ? 150 : 108;
    ctx.fillStyle = IRON;
    for (var by = ly + capH; by < ly + lh; by += barStep) {
      ctx.fillRect(lx, by, lw, 4);
    }

    // Soft vertical aging patina (slightly darker at top & bottom sill)
    var pat = ctx.createLinearGradient(0, ly, 0, ly + lh);
    pat.addColorStop(0, 'rgba(10,10,12,0.28)');
    pat.addColorStop(0.15, 'rgba(10,10,12,0.04)');
    pat.addColorStop(0.85, 'rgba(10,10,12,0.06)');
    pat.addColorStop(1, 'rgba(10,10,12,0.34)');
    ctx.fillStyle = pat;
    ctx.fillRect(lx, ly, lw, lh);

    ctx.restore();

    // Crisp stone tracery outline around the lancet
    ctx.strokeStyle = STONE_DARK; ctx.lineWidth = 8; ctx.stroke(subArch);
    ctx.strokeStyle = STONE; ctx.lineWidth = 4; ctx.stroke(subArch);
  }

  function buildGothicWindow(w, h, nLights, seed, isGreat) {
    var cv = mk(w, h), ctx = cv.getContext('2d'), rng = lcg(seed + 17);
    ctx.clearRect(0, 0, w, h);

    var outerArch = pointedArchPath(8, 8, w - 16, h - 16, 0.34);
    ctx.save();
    ctx.clip(outerArch);

    // Dark stone tympanum backing in the upper tracery head
    ctx.fillStyle = '#383a3c';
    ctx.fillRect(0, 0, w, h);

    // Subtle stone texture on tracery spandrels
    for (var i = 0; i < 400; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect(rng() * w, rng() * h * 0.42, 4, 4);
    }

    var headH = Math.round(h * 0.33);
    var padX = Math.round(w * 0.045);
    var mullionW = Math.round(w * (isGreat ? 0.022 : 0.04));
    var totalInnerW = w - padX * 2;
    var lightW = (totalInnerW - mullionW * (nLights - 1)) / nLights;
    var lightY = headH - Math.round(h * 0.03);
    var lightH = h - lightY - 12;

    // Cohesive jewel pairing per window
    var basePal = seed % JEWELS.length;
    for (var li = 0; li < nLights; li++) {
      var lx = padX + li * (lightW + mullionW);
      drawLancetLight(ctx, lx, lightY, lightW, lightH, rng, basePal + (li % 2), isGreat);
    }

    // Tracery head: central rose oculus + flanking trefoil lights
    var roseR = Math.round(w * (isGreat ? 0.19 : 0.23));
    var roseY = Math.round(headH * 0.55);
    var cA = JEWELS[basePal % JEWELS.length];
    var cB = JEWELS[(basePal + 1) % JEWELS.length];
    var cC = JEWELS[2];

    if (isGreat) {
      // Flanking secondary roselets in the Great East Window
      drawRoseOculus(ctx, w * 0.25, headH * 0.72, roseR * 0.52, rng, cB, cA, cC);
      drawRoseOculus(ctx, w * 0.75, headH * 0.72, roseR * 0.52, rng, cB, cA, cC);
    }
    drawRoseOculus(ctx, w * 0.5, roseY, roseR, rng, cA, cB, cC);

    // Upper apex lancet jewel above rose
    var apR = Math.round(w * 0.075);
    ctx.beginPath(); ctx.arc(w * 0.5, headH * 0.20, apR, 0, Math.PI * 2);
    fillPaneGlow(ctx, w * 0.5, headH * 0.20, apR, cC, rng);
    ctx.fill();
    ctx.strokeStyle = STONE; ctx.lineWidth = 5; ctx.stroke();
    ctx.strokeStyle = LEAD; ctx.lineWidth = 2.5; ctx.stroke();

    // Stone mullions running cleanly between lancets
    ctx.fillStyle = STONE;
    for (var mi = 1; mi < nLights; mi++) {
      var mx = padX + mi * lightW + (mi - 1) * mullionW;
      ctx.fillRect(mx, lightY + Math.round(lightH * 0.10), mullionW, lightH);
      ctx.fillStyle = STONE_DARK;
      ctx.fillRect(mx, lightY + Math.round(lightH * 0.10), 2, lightH);
      ctx.fillStyle = STONE;
    }

    ctx.restore();

    // Outer moulded stone arch frame
    ctx.strokeStyle = STONE_DARK; ctx.lineWidth = 14; ctx.stroke(outerArch);
    ctx.strokeStyle = STONE; ctx.lineWidth = 7; ctx.stroke(outerArch);

    return toTex(cv);
  }

  var _mobileGlassCache = {};
  CG.textures.makeGlass = function (seed) {
    if (window.CG && CG.isMobile) {
      var key = ((seed || 0) % 4 + 4) % 4;
      if (!_mobileGlassCache[key]) _mobileGlassCache[key] = buildGothicWindow(256, 512, 2, key, false);
      return _mobileGlassCache[key];
    }
    return buildGothicWindow(512, 1024, 2, seed || 0, false);
  };

  CG.textures.makeGreatWindow = function () {
    if (window.CG && CG.isMobile) return buildGothicWindow(512, 1024, 5, 42, true);
    return buildGothicWindow(1024, 2048, 5, 42, true);
  };
})();

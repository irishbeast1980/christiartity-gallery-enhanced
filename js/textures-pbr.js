// js/textures-pbr.js — High-Resolution Procedural PBR Materials (1024x1024 Dressed Bath Limestone, Veined Polished Cathedral Marble, Vault Stone & Carved Dark Oak)
(function (global) {
  'use strict';
  var CG = global.CG = global.CG || {};
  CG.textures = CG.textures || {};

  var T = global.THREE;
  var rep = T.RepeatWrapping;
  var srgb = T.SRGBColorSpace;
  var maxAniso = 16;

  CG.textures.setMaxAnisotropy = function (a) {
    maxAniso = Math.min(16, Math.max(1, a || 4));
  };

  function makeRNG(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function makeNoise2D(size, seed) {
    var rng = makeRNG(seed);
    var grid = new Float32Array(size * size);
    for (var i = 0; i < grid.length; i++) grid[i] = rng();
    function sample(x, y) {
      var xi = Math.floor(x), yi = Math.floor(y);
      var xf = x - xi, yf = y - yi;
      var u = xf * xf * (3 - 2 * xf);
      var v = yf * yf * (3 - 2 * yf);
      var x0 = ((xi % size) + size) % size;
      var y0 = ((yi % size) + size) % size;
      var x1 = (x0 + 1) % size;
      var y1 = (y0 + 1) % size;
      var a = grid[y0 * size + x0], b = grid[y0 * size + x1];
      var c = grid[y1 * size + x0], d = grid[y1 * size + x1];
      return (a + (b - a) * u) + ((c + (d - c) * u) - (a + (b - a) * u)) * v;
    }
    return function fbm(x, y, octaves) {
      var val = 0, amp = 0.5, freq = 1, norm = 0;
      for (var o = 0; o < octaves; o++) {
        val += sample(x * freq, y * freq) * amp;
        norm += amp;
        amp *= 0.5;
        freq *= 2;
      }
      return val / norm;
    };
  }

  function heightToNormalCanvas(heightArr, w, h, strength) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var ctx = c.getContext('2d'), img = ctx.createImageData(w, h), d = img.data;
    for (var y = 0; y < h; y++) {
      var ym = ((y - 1 + h) % h) * w, y0 = y * w, yp = ((y + 1) % h) * w;
      for (var x = 0; x < w; x++) {
        var xm = (x - 1 + w) % w, xp = (x + 1) % w;
        var tl = heightArr[ym + xm], t = heightArr[ym + x], tr = heightArr[ym + xp];
        var l = heightArr[y0 + xm], r = heightArr[y0 + xp];
        var bl = heightArr[yp + xm], b = heightArr[yp + x], br = heightArr[yp + xp];
        var dx = ((tr + 2 * r + br) - (tl + 2 * l + bl)) * strength;
        var dy = ((bl + 2 * b + br) - (tl + 2 * t + tr)) * strength;
        var dz = 1.0;
        var len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
        var o = (y0 + x) * 4;
        d[o] = ((-dx / len) * 0.5 + 0.5) * 255 | 0;
        d[o + 1] = ((-dy / len) * 0.5 + 0.5) * 255 | 0;
        d[o + 2] = ((dz / len) * 0.5 + 0.5) * 255 | 0;
        d[o + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }

  function makeTex(canvas, isColor) {
    var t = new T.CanvasTexture(canvas);
    if (isColor) t.colorSpace = srgb;
    t.wrapS = t.wrapT = rep;
    t.anisotropy = maxAniso;
    t.minFilter = T.LinearMipmapLinearFilter;
    t.magFilter = T.LinearFilter;
    t.generateMipmaps = true;
    t.needsUpdate = true;
    return t;
  }

  function makeGrayCanvas(arr, w, h) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var ctx = c.getContext('2d'), img = ctx.createImageData(w, h), d = img.data;
    for (var i = 0; i < arr.length; i++) {
      var v = Math.max(0, Math.min(255, (arr[i] * 255) | 0));
      var o = i * 4;
      d[o] = d[o + 1] = d[o + 2] = v; d[o + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }

  function makeColorCanvas(rArr, gArr, bArr, w, h) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var ctx = c.getContext('2d'), img = ctx.createImageData(w, h), d = img.data;
    for (var i = 0; i < rArr.length; i++) {
      var o = i * 4;
      d[o] = Math.max(0, Math.min(255, (rArr[i] * 255) | 0));
      d[o + 1] = Math.max(0, Math.min(255, (gArr[i] * 255) | 0));
      d[o + 2] = Math.max(0, Math.min(255, (bArr[i] * 255) | 0));
      d[o + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }

  // 1. 1024x1024 Flat-Dressed Historic Bath / York Minster Ashlar Limestone PBR
  CG.textures.makeStonePBR = function () {
    var S = (window.CG && CG.isMobile) ? 512 : 1024;
    var W = S, H = S;
    var fbmA = makeNoise2D(32, 101);
    var fbmB = makeNoise2D(64, 207);
    var fbmC = makeNoise2D(32, 313);
    var rng = makeRNG(331);
    var rA = new Float32Array(W * H), gA = new Float32Array(W * H), bA = new Float32Array(W * H);
    var hA = new Float32Array(W * H), roughA = new Float32Array(W * H);

    var rows = 8;
    var rowH = H / rows;
    var cols = 4;
    var colW = W / cols;
    var blockTone = [], blockWarm = [];
    for (var bi = 0; bi < rows * cols; bi++) {
      blockTone[bi] = (rng() - 0.5) * 0.095;
      blockWarm[bi] = (rng() - 0.5) * 0.035;
    }

    for (var y = 0; y < H; y++) {
      var row = Math.floor(y / rowH);
      var ly = y - row * rowH;
      var stagger = (row & 1) ? colW * 0.5 : 0;
      var dyEdge = Math.min(ly, rowH - ly);

      for (var x = 0; x < W; x++) {
        var sx = (x + stagger) % W;
        var col = Math.floor(sx / colW);
        var lx = sx - col * colW;
        var dxEdge = Math.min(lx, colW - lx);

        var idx = y * W + x;
        var u = x / W, v = y / H;
        var jn = (fbmB(u * 22, v * 22, 2) - 0.5) * 2.2;
        var dEdge = Math.min(dyEdge + jn * 0.5, dxEdge + jn * 0.5);

        var mortarW = 2.6;
        var bevelW = 4.2;
        var bIdx = (row % rows) * cols + (col % cols);

        // Realistic sedimentary limestone bedding + fine chiselled grain + aged lime patina
        var bed = fbmA(u * 7.0, v * 26.0, 4);
        var fine = fbmB(u * 46.0, v * 46.0, 3);
        var patina = fbmC(u * 3.5 + 1.4, v * 2.2, 4);

        if (dEdge < mortarW) {
          // Subtle recessed warm lime-mortar joint
          var mf = Math.max(0, dEdge / mortarW);
          var baseM = 0.50 + fine * 0.08;
          rA[idx] = baseM * 0.96;
          gA[idx] = baseM * 0.90;
          bA[idx] = baseM * 0.80;
          hA[idx] = 0.42 + mf * 0.05 + fine * 0.03;
          roughA[idx] = 0.94;
        } else {
          var bev = Math.min(1, (dEdge - mortarW) / bevelW);
          var smoothBev = bev * bev * (3 - 2 * bev);
          var ao = 0.92 + 0.08 * smoothBev;
          // Historic warm Bath limestone with subtle aged patina
          var tone = 0.72 + blockTone[bIdx] + (bed - 0.5) * 0.13 + (fine - 0.5) * 0.08 + (patina - 0.5) * 0.11;
          var wShift = blockWarm[bIdx];
          rA[idx] = Math.min(0.92, Math.max(0.28, (tone * 1.00 + wShift) * ao));
          gA[idx] = Math.min(0.87, Math.max(0.25, (tone * 0.92 + wShift * 0.4) * ao));
          bA[idx] = Math.min(0.78, Math.max(0.20, (tone * 0.79 - wShift * 0.4) * ao));

          // Flat dressed ashlar face with delicate chiselled grain (NOT puffy pillow bevels!)
          hA[idx] = 0.49 + smoothBev * 0.08 + (bed - 0.5) * 0.06 + (fine - 0.5) * 0.055;
          roughA[idx] = 0.78 + (1 - smoothBev) * 0.10 + (1 - fine) * 0.08 + (1 - patina) * 0.06;
        }
      }
    }

    return {
      map: makeTex(makeColorCanvas(rA, gA, bA, W, H), true),
      normalMap: makeTex(heightToNormalCanvas(hA, W, H, 1.55), false),
      roughnessMap: makeTex(makeGrayCanvas(roughA, W, H), false)
    };
  };

  // 2. 1024x1024 Veined Polished Cathedral Marble Floor PBR (Subtle Organic Nero & Botticino Travertine + Worn Mirror Specular)
  CG.textures.makeFloorPBR = function () {
    var S = (window.CG && CG.isMobile) ? 512 : 1024;
    var W = S, H = S;
    var fbmA = makeNoise2D(32, 419);
    var fbmB = makeNoise2D(64, 523);
    var fbmC = makeNoise2D(32, 641);
    var rA = new Float32Array(W * H), gA = new Float32Array(W * H), bA = new Float32Array(W * H);
    var hA = new Float32Array(W * H), roughA = new Float32Array(W * H);

    for (var y = 0; y < H; y++) {
      for (var x = 0; x < W; x++) {
        var idx = y * W + x;
        var u = x / W, v = y / H;

        // Classic diagonal cathedral marble checker
        var du = (u + v) * 2.0;
        var dv = (u - v + 2.0) * 2.0;
        var ti = Math.floor(du), tj = Math.floor(dv);
        var fu = du - ti, fv = dv - tj;
        var dEdge = Math.min(Math.min(fu, 1 - fu), Math.min(fv, 1 - fv));
        var isDark = ((ti + tj) & 1) === 0;

        // Multi-scale organic feathery calcite marble veining (fine & natural, never painted!)
        var warpX = fbmA(u * 4.5, v * 4.5, 4) * 1.6;
        var warpY = fbmC(u * 4.5 + 5.2, v * 4.5 + 1.7, 4) * 1.6;
        var v1 = Math.abs(Math.sin((u * 9.0 + v * 6.0 + warpX * 2.4 + warpY * 1.8) * Math.PI));
        var v2 = Math.abs(Math.sin((u * 15.0 - v * 11.0 + warpY * 2.0) * Math.PI));
        var veinFine = Math.pow(1.0 - v1, 14.0) * 0.65 + Math.pow(1.0 - v2, 18.0) * 0.35;
        var veinCloud = fbmB(u * 10.0 + warpX, v * 10.0 + warpY, 4);
        var wear = fbmA(u * 3.0 + 1.3, v * 3.0 + 4.7, 3);

        var groutW = 0.011;
        var bevelW = 0.022;

        if (dEdge < groutW) {
          rA[idx] = 0.28; gA[idx] = 0.26; bA[idx] = 0.23;
          hA[idx] = 0.42;
          roughA[idx] = 0.88;
        } else {
          var bev = Math.min(1, (dEdge - groutW) / bevelW);
          var smoothBev = bev * bev * (3 - 2 * bev);
          var edgeAO = 0.93 + 0.07 * smoothBev;

          if (isDark) {
            // Deep Nero-Marquina / Antique Slate-Charcoal marble with delicate calcite hairlines
            var baseD = 0.16 + veinCloud * 0.09;
            rA[idx] = (baseD * 1.00 + veinFine * 0.22) * edgeAO;
            gA[idx] = (baseD * 0.96 + veinFine * 0.19) * edgeAO;
            bA[idx] = (baseD * 0.91 + veinFine * 0.15) * edgeAO;
            roughA[idx] = 0.16 + wear * 0.14 + (1 - smoothBev) * 0.22 + veinFine * 0.05;
          } else {
            // Warm Botticino / Cream-Travertine marble with soft warm-taupe veining
            var baseL = 0.66 + veinCloud * 0.11;
            rA[idx] = (baseL * 1.00 - veinFine * 0.11) * edgeAO;
            gA[idx] = (baseL * 0.93 - veinFine * 0.11) * edgeAO;
            bA[idx] = (baseL * 0.82 - veinFine * 0.10) * edgeAO;
            roughA[idx] = 0.19 + wear * 0.16 + (1 - smoothBev) * 0.20 + veinFine * 0.04;
          }
          hA[idx] = 0.50 + smoothBev * 0.10 + (veinCloud - 0.5) * 0.02;
        }
      }
    }

    return {
      map: makeTex(makeColorCanvas(rA, gA, bA, W, H), true),
      normalMap: makeTex(heightToNormalCanvas(hA, W, H, 1.05), false),
      roughnessMap: makeTex(makeGrayCanvas(roughA, W, H), false)
    };
  };

  // 3. 512x512 Warm Cathedral Vault Stone / Lime Plaster PBR
  CG.textures.makeVaultPBR = function () {
    var W = 512, H = 512;
    var fbmA = makeNoise2D(32, 701);
    var fbmB = makeNoise2D(64, 811);
    var rA = new Float32Array(W * H), gA = new Float32Array(W * H), bA = new Float32Array(W * H);
    var hA = new Float32Array(W * H), roughA = new Float32Array(W * H);

    var rows = 10, rowH = H / rows;
    for (var y = 0; y < H; y++) {
      var row = Math.floor(y / rowH);
      var ly = y - row * rowH;
      var dyEdge = Math.min(ly, rowH - ly);
      for (var x = 0; x < W; x++) {
        var idx = y * W + x;
        var u = x / W, v = y / H;
        var n1 = fbmA(u * 8, v * 8, 4);
        var n2 = fbmB(u * 28, v * 28, 3);
        var seam = dyEdge < 1.8 ? 0.90 : 1.0;
        var tone = (0.72 + (n1 - 0.5) * 0.14 + (n2 - 0.5) * 0.06) * seam;
        rA[idx] = tone * 1.00;
        gA[idx] = tone * 0.92;
        bA[idx] = tone * 0.80;
        hA[idx] = 0.5 + (n1 - 0.5) * 0.12 + (n2 - 0.5) * 0.08 - (1 - seam) * 0.3;
        roughA[idx] = 0.85 + (1 - n2) * 0.10;
      }
    }
    return {
      map: makeTex(makeColorCanvas(rA, gA, bA, W, H), true),
      normalMap: makeTex(heightToNormalCanvas(hA, W, H, 1.25), false),
      roughnessMap: makeTex(makeGrayCanvas(roughA, W, H), false)
    };
  };

  // 4. 512x512 Carved English Dark-Oak / Antique Walnut Wood PBR
  CG.textures.makeDarkOakPBR = function () {
    var W = 512, H = 512;
    var fbmA = makeNoise2D(32, 919);
    var fbmB = makeNoise2D(64, 1031);
    var rA = new Float32Array(W * H), gA = new Float32Array(W * H), bA = new Float32Array(W * H);
    var hA = new Float32Array(W * H), roughA = new Float32Array(W * H);

    for (var y = 0; y < H; y++) {
      for (var x = 0; x < W; x++) {
        var idx = y * W + x;
        var u = x / W, v = y / H;
        var warp = fbmA(u * 4.0, v * 1.8, 3) * 0.35;
        var ring = Math.sin((u * 18.0 + warp * 8.0) * Math.PI * 2) * 0.5 + 0.5;
        var fiber = fbmB(u * 48.0, v * 6.0, 3);
        var plankSeam = (Math.min((u * 4) % 1, 1 - ((u * 4) % 1)) < 0.012) ? 0.65 : 1.0;

        var gVal = (0.31 + ring * 0.12 + (fiber - 0.5) * 0.07) * plankSeam;
        rA[idx] = Math.min(0.72, gVal * 1.16);
        gA[idx] = Math.min(0.52, gVal * 0.77);
        bA[idx] = Math.min(0.35, gVal * 0.45);

        hA[idx] = 0.50 + ring * 0.10 + (fiber - 0.5) * 0.12 - (1 - plankSeam) * 0.35;
        roughA[idx] = 0.36 + (1 - ring) * 0.18 + (1 - fiber) * 0.10;
      }
    }
    return {
      map: makeTex(makeColorCanvas(rA, gA, bA, W, H), true),
      normalMap: makeTex(heightToNormalCanvas(hA, W, H, 1.45), false),
      roughnessMap: makeTex(makeGrayCanvas(roughA, W, H), false)
    };
  };
})(window);

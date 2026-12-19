// js/textures-pbr.js — Procedural PBR texture generator (built with Qwen + optimized & completed)
(function () {
  var T = THREE, srgb = T.SRGBColorSpace, rep = T.RepeatWrapping;
  window.CG = window.CG || {};
  CG.textures = CG.textures || {};

  var maxAniso = 16;
  CG.textures.setMaxAnisotropy = function (n) {
    maxAniso = Math.min(16, Math.max(1, n || 16));
  };

  function mulberry32(a) {
    return function () {
      var t = a += 0x6D2B79F5;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function lerp(a, b, t) { return a + (b - a) * t; }

  // Fast tileable 2D value noise & 4-octave fBM on Float32Array
  function makeNoiseGrid(gw, gh, seed) {
    var rng = mulberry32(seed);
    var grid = new Float32Array(gw * gh);
    for (var i = 0; i < grid.length; i++) grid[i] = rng();
    return grid;
  }

  function fbm(w, h, seed, octaves, baseFreq) {
    var out = new Float32Array(w * h);
    var amp = 0.5, freq = baseFreq, totalAmp = 0;
    for (var oct = 0; oct < octaves; oct++) {
      var gw = Math.max(2, freq | 0), gh = Math.max(2, freq | 0);
      var grid = makeNoiseGrid(gw, gh, seed + oct * 97);
      var sx = gw / w, sy = gh / h;
      for (var y = 0; y < h; y++) {
        var fy = y * sy;
        var y0 = fy | 0, y1 = (y0 + 1) % gh;
        var ty = fy - y0; ty = ty * ty * (3 - 2 * ty);
        var row0 = y0 * gw, row1 = y1 * gw, outRow = y * w;
        for (var x = 0; x < w; x++) {
          var fx = x * sx;
          var x0 = fx | 0, x1 = (x0 + 1) % gw;
          var tx = fx - x0; tx = tx * tx * (3 - 2 * tx);
          var v00 = grid[row0 + x0], v10 = grid[row0 + x1];
          var v01 = grid[row1 + x0], v11 = grid[row1 + x1];
          var v = (v00 + (v10 - v00) * tx) * (1 - ty) + (v01 + (v11 - v01) * tx) * ty;
          out[outRow + x] += v * amp;
        }
      }
      totalAmp += amp;
      amp *= 0.5;
      freq *= 2;
    }
    var inv = 1 / totalAmp;
    for (var k = 0; k < out.length; k++) out[k] *= inv;
    return out;
  }

  // Seamless tangent-space normal map from Float32Array heightmap (Sobel gradient)
  function heightToNormalCanvas(heightArr, w, h, strength) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var ctx = c.getContext('2d');
    var img = ctx.createImageData(w, h);
    var d = img.data;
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

  // Row-indexed irregular coursed ashlar/flagstone block layout (O(1) lookup per pixel)
  function generateRowBlocks(w, h, rows, minFrac, maxFrac, seed) {
    var rng = mulberry32(seed);
    var rowData = [];
    var rowH = h / rows;
    for (var r = 0; r < rows; r++) {
      var y0 = Math.round(r * rowH), y1 = Math.round((r + 1) * rowH);
      var offset = Math.floor(rng() * w * 0.45);
      var blocks = [];
      var x = 0;
      while (x < w) {
        var bw = Math.floor(w * (minFrac + rng() * (maxFrac - minFrac)));
        if (w - x < w * minFrac * 1.2) bw = w - x;
        blocks.push({
          x0: x, x1: x + bw, w: bw,
          tint: 0.88 + rng() * 0.24,
          warm: (rng() - 0.5) * 0.035,
          roughOff: (rng() - 0.5) * 0.10,
          hOff: (rng() - 0.5) * 0.07
        });
        x += bw;
      }
      rowData.push({ y0: y0, y1: y1, h: y1 - y0, offset: offset, blocks: blocks });
    }
    return rowData;
  }

  // 1. Aged Cool Weathered English Limestone Ashlar (1024x1024)
  CG.textures.makeStonePBR = function () {
    var w = 1024, h = 1024, rows = 8, jointW = 4.5, bevelW = 7;
    var rowData = generateRowBlocks(w, h, rows, 0.11, 0.23, 42);
    var rArr = new Float32Array(w * h), gArr = new Float32Array(w * h), bArr = new Float32Array(w * h);
    var hArr = new Float32Array(w * h), rgArr = new Float32Array(w * h);

    var nMacro = fbm(w, h, 101, 4, 6);
    var nMid = fbm(w, h, 202, 4, 20);
    var nFine = fbm(w, h, 303, 3, 64);
    var nStreak = fbm(w, h, 404, 3, 4);

    for (var ri = 0; ri < rows; ri++) {
      var rd = rowData[ri], bks = rd.blocks, off = rd.offset;
      for (var y = rd.y0; y < rd.y1; y++) {
        var dTop = y - rd.y0, dBot = rd.y1 - 1 - y;
        var dyEdge = dTop < dBot ? dTop : dBot;
        var rowIdx = y * w;
        for (var x = 0; x < w; x++) {
          var sx = (x + off) % w;
          var bk = bks[0];
          for (var bi = 0; bi < bks.length; bi++) {
            if (sx >= bks[bi].x0 && sx < bks[bi].x1) { bk = bks[bi]; break; }
          }
          var dL = sx - bk.x0, dR = bk.x1 - 1 - sx;
          var dxEdge = dL < dR ? dL : dR;
          var edgeD = dxEdge < dyEdge ? dxEdge : dyEdge;
          var idx = rowIdx + x;

          // Slightly ragged stone edge using fine noise
          var jitter = (nFine[idx] - 0.5) * 2.2;
          var ed = edgeD + jitter;

          // Base cool weathered York limestone (aged grey with subtle mineral clouding & pitting)
          var macro = nMacro[idx], mid = nMid[idx], fine = nFine[idx];
          var damp = Math.max(0, (nStreak[idx] - 0.45) * 0.25);
          var lum = (0.48 + (macro - 0.5) * 0.14 + (mid - 0.5) * 0.09 + (fine - 0.5) * 0.06 - damp) * bk.tint;
          // Subtle stone pitting
          var pit = fine < 0.22 ? (0.22 - fine) * 0.55 : 0;
          lum -= pit * 0.28;

          var cr = lum - 0.010 + bk.warm;
          var cg = lum - 0.002 + bk.warm * 0.4;
          var cb = lum + 0.012 - bk.warm * 0.5;

          var hv = 0.62 + bk.hOff + (macro - 0.5) * 0.14 + (mid - 0.5) * 0.10 + (fine - 0.5) * 0.08 - pit * 0.45;
          var rv = 0.82 + bk.roughOff + (0.5 - mid) * 0.12 + pit * 0.14;

          if (ed < jointW) {
            // Recessed weathered lime-mortar joint (soft dusty grey-taupe, NOT cartoon black)
            var jt = 1.0 - Math.max(0, ed) / jointW;
            jt = jt * jt;
            var mLum = 0.30 + fine * 0.09;
            cr = lerp(cr, mLum + 0.01, jt * 0.88);
            cg = lerp(cg, mLum + 0.005, jt * 0.88);
            cb = lerp(cb, mLum - 0.005, jt * 0.88);
            hv = lerp(hv, 0.10 + fine * 0.05, jt);
            rv = lerp(rv, 0.95, jt);
          } else if (ed < jointW + bevelW) {
            var bv = 1.0 - (ed - jointW) / bevelW;
            hv -= bv * bv * 0.18;
            cr *= (1 - bv * 0.07); cg *= (1 - bv * 0.07); cb *= (1 - bv * 0.07);
            rv = lerp(rv, 0.90, bv * 0.4);
          }

          rArr[idx] = cr; gArr[idx] = cg; bArr[idx] = cb;
          hArr[idx] = hv; rgArr[idx] = Math.max(0.68, Math.min(0.98, rv));
        }
      }
    }

    return {
      map: makeTex(makeColorCanvas(rArr, gArr, bArr, w, h), true),
      normalMap: makeTex(heightToNormalCanvas(hArr, w, h, 3.2), false),
      roughnessMap: makeTex(makeGrayCanvas(rgArr, w, h), false)
    };
  };

  // 2. Worn Ancient English Cathedral Flagstones (1024x1024)
  CG.textures.makeFloorPBR = function () {
    var w = 1024, h = 1024, rows = 4, jointW = 5.5, bevelW = 10;
    var rowData = generateRowBlocks(w, h, rows, 0.18, 0.34, 99);
    var rArr = new Float32Array(w * h), gArr = new Float32Array(w * h), bArr = new Float32Array(w * h);
    var hArr = new Float32Array(w * h), rgArr = new Float32Array(w * h);

    var nMacro = fbm(w, h, 601, 4, 5);
    var nMid = fbm(w, h, 702, 4, 16);
    var nFine = fbm(w, h, 803, 3, 48);

    for (var ri = 0; ri < rows; ri++) {
      var rd = rowData[ri], bks = rd.blocks, off = rd.offset;
      for (var y = rd.y0; y < rd.y1; y++) {
        var dTop = y - rd.y0, dBot = rd.y1 - 1 - y;
        var dyEdge = dTop < dBot ? dTop : dBot;
        var rowIdx = y * w;
        for (var x = 0; x < w; x++) {
          var sx = (x + off) % w;
          var bk = bks[0];
          for (var bi = 0; bi < bks.length; bi++) {
            if (sx >= bks[bi].x0 && sx < bks[bi].x1) { bk = bks[bi]; break; }
          }
          var dL = sx - bk.x0, dR = bk.x1 - 1 - sx;
          var dxEdge = dL < dR ? dL : dR;
          var edgeD = dxEdge < dyEdge ? dxEdge : dyEdge;
          var idx = rowIdx + x;

          var macro = nMacro[idx], mid = nMid[idx], fine = nFine[idx];
          var ed = edgeD + (fine - 0.5) * 2.5;

          // Worn slate/Purbeck/Yorkstone cathedral slabs: cool dark-mid grey
          var lum = (0.37 + (macro - 0.5) * 0.12 + (mid - 0.5) * 0.08 + (fine - 0.5) * 0.04) * bk.tint;
          var cr = lum - 0.012 + bk.warm * 0.6;
          var cg = lum - 0.002;
          var cb = lum + 0.014 - bk.warm * 0.4;

          // Centuries of footsteps polish the centre of each flagstone (smooth low roughness ~0.32-0.44)
          var centerProx = Math.min(1.0, Math.max(0, (ed - jointW) / 58.0));
          var polish = centerProx * centerProx;
          var hv = 0.60 + bk.hOff + polish * 0.08 + (macro - 0.5) * 0.09 + (mid - 0.5) * 0.05;
          var rv = lerp(0.76, 0.34, polish) + (mid - 0.5) * 0.10 + bk.roughOff * 0.5;
          // Subtle lighter sheen on worn slab centres
          cr += polish * 0.025; cg += polish * 0.025; cb += polish * 0.028;

          if (ed < jointW) {
            var jt = 1.0 - Math.max(0, ed) / jointW;
            jt = jt * jt;
            var jLum = 0.15 + fine * 0.06;
            cr = lerp(cr, jLum, jt * 0.9);
            cg = lerp(cg, jLum, jt * 0.9);
            cb = lerp(cb, jLum + 0.005, jt * 0.9);
            hv = lerp(hv, 0.06, jt);
            rv = lerp(rv, 0.96, jt);
          } else if (ed < jointW + bevelW) {
            var bv = 1.0 - (ed - jointW) / bevelW;
            hv -= bv * bv * 0.20;
            cr *= (1 - bv * 0.12); cg *= (1 - bv * 0.12); cb *= (1 - bv * 0.12);
            rv = lerp(rv, 0.88, bv * 0.6);
          }

          rArr[idx] = cr; gArr[idx] = cg; bArr[idx] = cb;
          hArr[idx] = hv; rgArr[idx] = Math.max(0.28, Math.min(0.98, rv));
        }
      }
    }

    return {
      map: makeTex(makeColorCanvas(rArr, gArr, bArr, w, h), true),
      normalMap: makeTex(heightToNormalCanvas(hArr, w, h, 3.6), false),
      roughnessMap: makeTex(makeGrayCanvas(rgArr, w, h), false)
    };
  };

  // 3. Weathered Gothic Vault Stone Webbing (512x512)
  CG.textures.makeVaultPBR = function () {
    var w = 512, h = 512, rows = 10, jointW = 2.5;
    var rowData = generateRowBlocks(w, h, rows, 0.12, 0.24, 155);
    var rArr = new Float32Array(w * h), gArr = new Float32Array(w * h), bArr = new Float32Array(w * h);
    var hArr = new Float32Array(w * h), rgArr = new Float32Array(w * h);

    var nMacro = fbm(w, h, 911, 4, 6);
    var nFine = fbm(w, h, 922, 3, 32);

    for (var ri = 0; ri < rows; ri++) {
      var rd = rowData[ri], bks = rd.blocks, off = rd.offset;
      for (var y = rd.y0; y < rd.y1; y++) {
        var dTop = y - rd.y0, dBot = rd.y1 - 1 - y;
        var dyEdge = dTop < dBot ? dTop : dBot;
        var rowIdx = y * w;
        for (var x = 0; x < w; x++) {
          var sx = (x + off) % w;
          var bk = bks[0];
          for (var bi = 0; bi < bks.length; bi++) {
            if (sx >= bks[bi].x0 && sx < bks[bi].x1) { bk = bks[bi]; break; }
          }
          var dL = sx - bk.x0, dR = bk.x1 - 1 - sx;
          var edgeD = Math.min(dL < dR ? dL : dR, dyEdge);
          var idx = rowIdx + x;

          var lum = (0.56 + (nMacro[idx] - 0.5) * 0.12 + (nFine[idx] - 0.5) * 0.06) * (0.94 + (bk.tint - 1) * 0.4);
          var cr = lum - 0.008, cg = lum, cb = lum + 0.012;
          var hv = 0.55 + (nMacro[idx] - 0.5) * 0.12 + (nFine[idx] - 0.5) * 0.08;
          var rv = 0.88 + (0.5 - nFine[idx]) * 0.08;

          if (edgeD < jointW) {
            var jt = 1.0 - edgeD / jointW;
            cr = lerp(cr, 0.36, jt * 0.7); cg = lerp(cg, 0.36, jt * 0.7); cb = lerp(cb, 0.38, jt * 0.7);
            hv = lerp(hv, 0.22, jt);
            rv = lerp(rv, 0.96, jt);
          }
          rArr[idx] = cr; gArr[idx] = cg; bArr[idx] = cb;
          hArr[idx] = hv; rgArr[idx] = Math.max(0.80, Math.min(0.98, rv));
        }
      }
    }

    return {
      map: makeTex(makeColorCanvas(rArr, gArr, bArr, w, h), true),
      normalMap: makeTex(heightToNormalCanvas(hArr, w, h, 2.2), false),
      roughnessMap: makeTex(makeGrayCanvas(rgArr, w, h), false)
    };
  };

  // 4. Ancient Dark English Cathedral Oak (512x512)
  CG.textures.makeDarkOakPBR = function () {
    var w = 512, h = 512;
    var rArr = new Float32Array(w * h), gArr = new Float32Array(w * h), bArr = new Float32Array(w * h);
    var hArr = new Float32Array(w * h), rgArr = new Float32Array(w * h);
    var nWarp = fbm(w, h, 1111, 3, 4);
    var nGrain = fbm(w, h, 1222, 4, 16);

    for (var y = 0; y < h; y++) {
      var rowIdx = y * w;
      for (var x = 0; x < w; x++) {
        var idx = rowIdx + x;
        var plank = Math.floor(x / 128);
        var px = x % 128;
        var seam = (px < 2 || px > 125) ? 1 : 0;
        var ring = Math.sin((x * 0.16 + nWarp[idx] * 9.0 + plank * 2.1) * 1.6) * 0.5 + 0.5;
        var streak = nGrain[idx];
        var v = ring * 0.65 + streak * 0.35;
        var cr = lerp(0.14, 0.27, v) * (plank % 2 === 0 ? 1.0 : 0.92);
        var cg = lerp(0.09, 0.18, v) * (plank % 2 === 0 ? 1.0 : 0.92);
        var cb = lerp(0.055, 0.11, v) * (plank % 2 === 0 ? 1.0 : 0.92);
        var hv = 0.5 + v * 0.22;
        var rv = lerp(0.44, 0.64, 1.0 - v);
        if (seam) { cr *= 0.45; cg *= 0.45; cb *= 0.45; hv = 0.15; rv = 0.85; }
        rArr[idx] = cr; gArr[idx] = cg; bArr[idx] = cb;
        hArr[idx] = hv; rgArr[idx] = rv;
      }
    }

    return {
      map: makeTex(makeColorCanvas(rArr, gArr, bArr, w, h), true),
      normalMap: makeTex(heightToNormalCanvas(hArr, w, h, 1.8), false),
      roughnessMap: makeTex(makeGrayCanvas(rgArr, w, h), false)
    };
  };

  // 5. Fine Woven Linen Canvas Bump (256x256)
  CG.textures.makeCanvasBump = function () {
    var w = 256, h = 256;
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var ctx = c.getContext('2d'), img = ctx.createImageData(w, h), d = img.data;
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var wx = Math.sin(x * Math.PI * 0.5) * 0.5 + 0.5;
        var wy = Math.sin(y * Math.PI * 0.5) * 0.5 + 0.5;
        var v = ((wx * 0.55 + wy * 0.45) * 200 + 30) | 0;
        var o = (y * w + x) * 4;
        d[o] = d[o + 1] = d[o + 2] = v; d[o + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    var t = makeTex(c, false);
    t.repeat.set(14, 18);
    return t;
  };
})();

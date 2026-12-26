// js/painting-loader.js — Mobile-proof painting texture streaming with strict LRU VRAM budget
// Prioritised, concurrency-limited image queue with retries; on phones/tablets wall textures are
// decoded downscaled (512px) and strict LRU eviction disposes faraway chapels before loading new
// ones so total GPU VRAM stays well under 100 MB on real Android/iOS phones.
(function () {
  'use strict';
  var CG = window.CG = window.CG || {};

  var MOBILE = (typeof CG.isMobile === 'boolean') ? CG.isMobile : (function () {
    var ua = navigator.userAgent || '';
    var coarse = false;
    try { coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches; } catch (e) {}
    var touchSmall = (navigator.maxTouchPoints || 0) > 0 && Math.min(screen.width || 9999, screen.height || 9999) <= 1024;
    var m = /Android|iPhone|iPad|iPod|Mobile|Silk/i.test(ua) || (/Macintosh/i.test(ua) && (navigator.maxTouchPoints || 0) > 1) || (coarse && touchSmall);
    try {
      var q = new URLSearchParams(location.search).get('mobile');
      if (q === '1') m = true; else if (q === '0') m = false;
    } catch (e) {}
    return m;
  })();
  CG.isMobile = MOBILE;

  var CFG = MOBILE ? {
    concurrency: 4,
    wallSide: 512,        // crisp 512px wall textures on phones (~0.8 MB each)
    nearSide: 1024,       // only the 2-3 paintings directly in front of the camera upgrade to 1024px
    nearDist: 5.5,
    nearMax: 3,
    budget: 44,           // strict LRU resident cap: fits largest chapel (35) + nave best-sellers (~36 MB)
    keepDist: 16,         // protect nearby paintings in current view
    evictDelay: 1000
  } : {
    concurrency: 6,
    wallSide: 0, nearSide: 0, nearDist: 0, nearMax: 0,
    budget: Infinity, keepDist: Infinity, evictDelay: 0
  };

  var RETRY_DELAYS = [600, 1500, 3500, 7000, 12000];

  var entries = {};      // url -> entry
  var list = [];
  var active = 0;
  var camera = null;
  var renderer = null;
  var started = false;
  var targetSection = null;
  var targetUntil = 0;
  var camPos = new THREE.Vector3();
  var tmp = new THREE.Vector3();
  var stats = { requests: 0, loaded: 0, failed: 0, retries: 0, evicted: 0, reloaded: 0, upgraded: 0, maxActive: 0 };

  function Entry(url) {
    this.url = url;
    this.targets = [];
    this.state = 'idle';   // idle | queued | loading | loaded | retry | failed
    this.attempts = 0;
    this.tex = null;       // currently displayed texture
    this.baseTex = null;   // wall-tier texture
    this.nearTex = null;   // near-tier texture (mobile)
    this.aspect = 0;
    this.dist = Infinity;
    this.everLoaded = false;
    this.lastVisible = 0;
    this.nearState = 'none';
    this.inCurrent = false;
    this.inTarget = false;
    this.protected = false;
    this.priority = Infinity;
  }

  function getEntry(url) {
    var e = entries[url];
    if (!e) { e = entries[url] = new Entry(url); list.push(e); }
    return e;
  }

  function prepTex(tex) {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(CG.maxAnisotropy || 8, MOBILE ? 4 : 16);
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return tex;
  }

  function loadBlob(url, attempt) {
    var bust = attempt > 0 ? (url + (url.indexOf('?') >= 0 ? '&' : '?') + 'r=' + attempt) : url;
    if (window.fetch) {
      return fetch(bust, { credentials: 'same-origin', cache: attempt > 1 ? 'reload' : 'default' }).then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status + ' ' + url);
        return res.blob();
      });
    }
    return new Promise(function (resolve, reject) {
      var xhr = new XMLHttpRequest();
      xhr.open('GET', bust, true);
      xhr.responseType = 'blob';
      xhr.onload = function () { (xhr.status >= 200 && xhr.status < 300) ? resolve(xhr.response) : reject(new Error('HTTP ' + xhr.status)); };
      xhr.onerror = function () { reject(new Error('network error ' + url)); };
      xhr.send();
    });
  }

  function blobToImage(blob) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(blob);
      var img = new Image();
      img.onload = function () { img._objUrl = url; resolve(img); };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('decode error')); };
      img.src = url;
    });
  }

  // Decode -> always returns a canvas source {source, width, height, aspect, bitmap:false}.
  // Canvas sources upload with standard flipY so paintings are never upside down.
  function decode(blob, maxSide) {
    if (window.createImageBitmap) {
      return createImageBitmap(blob).then(function (bmp) {
        var out = toCanvas(bmp, bmp.width, bmp.height, maxSide);
        bmp.close && bmp.close();
        return out;
      }, function () {
        return decodeViaImage(blob, maxSide);
      });
    }
    return decodeViaImage(blob, maxSide);
  }

  function toCanvas(src, w, h, maxSide) {
    var aspect = w / h;
    var s = maxSide ? Math.min(1, maxSide / Math.max(w, h)) : 1;
    var tw = Math.max(1, Math.round(w * s)), th = Math.max(1, Math.round(h * s));
    var cur = src, cw = w, ch = h;
    while (cw / 2 >= tw && ch / 2 >= th) {
      var half = document.createElement('canvas');
      half.width = Math.round(cw / 2); half.height = Math.round(ch / 2);
      var hctx = half.getContext('2d');
      hctx.imageSmoothingEnabled = true; hctx.imageSmoothingQuality = 'high';
      hctx.drawImage(cur, 0, 0, half.width, half.height);
      cur = half; cw = half.width; ch = half.height;
    }
    var c = document.createElement('canvas');
    c.width = tw; c.height = th;
    var ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(cur, 0, 0, tw, th);
    return { source: c, width: tw, height: th, aspect: aspect, bitmap: false };
  }

  function decodeViaImage(blob, maxSide) {
    return blobToImage(blob).then(function (img) {
      var out = toCanvas(img, img.naturalWidth, img.naturalHeight, maxSide);
      if (img._objUrl) URL.revokeObjectURL(img._objUrl);
      return out;
    });
  }

  function makeTexture(dec) {
    var tex = dec.bitmap ? new THREE.Texture(dec.source) : (dec.source instanceof HTMLCanvasElement ? new THREE.CanvasTexture(dec.source) : new THREE.Texture(dec.source));
    tex.flipY = true;
    return prepTex(tex);
  }

  function applyToTargets(e, tex) {
    e.tex = tex;
    for (var i = 0; i < e.targets.length; i++) {
      try { e.targets[i].onLoad(tex, e.aspect); } catch (err) { console.warn('painting apply failed', e.url, err); }
    }
  }

  function clearTargets(e) {
    for (var i = 0; i < e.targets.length; i++) {
      try { e.targets[i].onEvict && e.targets[i].onEvict(); } catch (err) {}
    }
  }

  function disposeTex(t) {
    if (!t) return;
    try {
      var im = t.image;
      t.dispose();
      if (im && typeof ImageBitmap !== 'undefined' && im instanceof ImageBitmap && im.close) im.close();
      if (im && im._objUrl) URL.revokeObjectURL(im._objUrl);
    } catch (err) {}
  }

  function pump() {
    if (!started) return;
    while (active < CFG.concurrency) {
      var best = null;
      for (var i = 0; i < list.length; i++) {
        var e = list[i];
        if (e.state !== 'queued') continue;
        if (!best || e.priority < best.priority) best = e;
      }
      // near-tier upgrades are lower priority than any unloaded wall painting
      var nearJob = null;
      if (!best && MOBILE) {
        for (var j = 0; j < list.length; j++) {
          var n = list[j];
          if (n.nearState === 'queued' && (!nearJob || n.dist < nearJob.dist)) nearJob = n;
        }
      }
      if (!best && !nearJob) break;
      if (best) startLoad(best); else startNear(nearJob);
    }
  }

  function startLoad(e) {
    e.state = 'loading';
    active++; stats.requests++;
    if (active > stats.maxActive) stats.maxActive = active;
    var attempt = e.attempts;
    loadBlob(e.url, attempt).then(function (blob) {
      return decode(blob, CFG.wallSide);
    }).then(function (dec) {
      active--;
      e.aspect = dec.aspect || (dec.width / dec.height);
      var tex = makeTexture(dec);
      e.baseTex = tex;
      e.state = 'loaded';
      if (e.everLoaded) stats.reloaded++;
      e.everLoaded = true;
      stats.loaded++;
      e.lastVisible = performance.now();
      applyToTargets(e, tex);
      pump();
    }, function (err) {
      active--;
      e.attempts++;
      if (e.attempts <= RETRY_DELAYS.length) {
        stats.retries++;
        e.state = 'retry';
        setTimeout(function () { if (e.state === 'retry') { e.state = 'queued'; pump(); } }, RETRY_DELAYS[e.attempts - 1]);
      } else {
        e.state = 'failed';
        stats.failed++;
        console.warn('Painting failed to load after retries:', e.url, err && err.message);
        setTimeout(function () { if (e.state === 'failed') { e.attempts = 2; e.state = 'queued'; pump(); } }, 30000);
      }
      pump();
    });
  }

  function startNear(e) {
    e.nearState = 'loading';
    active++;
    loadBlob(e.url, 0).then(function (blob) {
      return decode(blob, CFG.nearSide);
    }).then(function (dec) {
      active--;
      if (e.state === 'loaded' && e.dist <= CFG.nearDist * 1.5 && (e.inCurrent || e.inTarget || e.dist <= CFG.nearDist)) {
        var tex = makeTexture(dec);
        e.nearTex = tex;
        e.nearState = 'loaded';
        stats.upgraded++;
        applyToTargets(e, tex);
      } else {
        if (dec.bitmap && dec.source.close) dec.source.close();
        e.nearState = 'none';
      }
      pump();
    }, function () {
      active--;
      e.nearState = 'none';
      pump();
    });
  }

  function dropNear(e) {
    if (e.nearTex) {
      if (e.tex === e.nearTex && e.baseTex) applyToTargets(e, e.baseTex);
      disposeTex(e.nearTex);
      e.nearTex = null;
    }
    if (e.nearState !== 'loading') e.nearState = 'none';
  }

  function evict(e) {
    clearTargets(e);
    disposeTex(e.nearTex); e.nearTex = null; e.nearState = 'none';
    disposeTex(e.baseTex); e.baseTex = null;
    e.tex = null;
    e.state = 'idle';
    stats.evicted++;
  }

  function currentSection() {
    if (!camera) return null;
    var x = camPos.x, z = camPos.z;
    if (Math.abs(x) > 9.2 || z < -48.2 || z > 6.3) {
      var doors = (CG._debug && CG._debug.world && CG._debug.world.doors) || [];
      var best = null, bd = Infinity;
      for (var i = 0; i < doors.length; i++) {
        var d = doors[i];
        if (!d.inside) continue;
        var dx = x - d.inside.x, dz = z - d.inside.z, dd = dx * dx + dz * dz;
        if (dd < bd) { bd = dd; best = d; }
      }
      return best ? best.section : null;
    }
    return 'nave';
  }

  function updateDistances(now) {
    if (camera) camera.getWorldPosition(camPos);
    var sec = currentSection();
    var inChapel = sec && sec !== 'nave';
    if (targetSection && (sec === targetSection || now > targetUntil)) {
      targetSection = null;
    }
    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      var d = Infinity, inCurrent = false, inTarget = false, inNave = false;
      for (var k = 0; k < e.targets.length; k++) {
        var t = e.targets[k];
        if (!t.anchor) continue;
        t.anchor.getWorldPosition(tmp);
        var dd = tmp.distanceTo(camPos);
        if (dd < d) d = dd;
        if (inChapel && t.section === sec) inCurrent = true;
        if (targetSection && t.section === targetSection) inTarget = true;
        if (t.section === 'nave' || t.bestSeller) inNave = true;
      }
      e.dist = d;
      e.inCurrent = inCurrent;
      e.inTarget = inTarget;
      var p = d;
      if (inTarget) p -= 2500;
      else if (inCurrent) p -= 2000;
      else if (sec === 'nave' && !targetSection && inNave) p -= 500;
      else if (sec === 'nave' && !targetSection && d < 24) p -= 100;
      e.priority = p;
      if (MOBILE) {
        if (targetSection) {
          // While heading to a specific chapel, protect ONLY that target chapel (and current chapel if already inside)
          e.protected = inTarget;
        } else if (inChapel) {
          // Inside a chapel, protect the entire chapel + very nearby doorway views
          e.protected = inCurrent || d < 10;
        } else {
          // In the nave, protect best-sellers + nearby paintings
          e.protected = inNave || d < CFG.keepDist;
        }
      } else {
        e.protected = inTarget || inCurrent || d < CFG.keepDist || (sec === 'nave' && inNave);
      }
    }
  }

  function manage() {
    if (!started) return;
    var now = performance.now();
    updateDistances(now);

    if (MOBILE) {
      // 1. Immediately un-queue distant paintings so target/current chapel gets 100% of concurrency slots
      for (var u = 0; u < list.length; u++) {
        var eu = list[u];
        if (eu.state === 'queued' && !eu.protected) eu.state = 'idle';
      }

      // 2. Count how many protected paintings still need to be loaded, and proactively evict far chapels
      // BEFORE uploading new textures so mobile GPU VRAM never spikes past budget.
      var wantedProtected = 0;
      var resident = [];
      for (var r0 = 0; r0 < list.length; r0++) {
        var er = list[r0];
        if (er.state === 'loaded') resident.push(er);
        else if (er.protected && (er.state === 'idle' || er.state === 'queued' || er.state === 'loading')) wantedProtected++;
      }

      var projected = resident.length + wantedProtected;
      if (projected > CFG.budget) {
        var forceEvict = !!targetSection || resident.length > CFG.budget;
        var candidates = resident.filter(function (e) {
          return !e.protected && (forceEvict || (now - e.lastVisible) > CFG.evictDelay);
        }).sort(function (a, b) { return b.dist - a.dist; });
        var excess = projected - CFG.budget;
        for (var c = 0; c < candidates.length && excess > 0; c++, excess--) evict(candidates[c]);
      }

      // 3. Queue all protected paintings immediately, then fill any remaining budget headroom with nearest idle paintings
      var activeAndResident = 0;
      for (var q0 = 0; q0 < list.length; q0++) {
        var st = list[q0].state;
        if (st === 'loaded' || st === 'loading' || st === 'queued') activeAndResident++;
      }
      var idleUnprotected = [];
      for (var i = 0; i < list.length; i++) {
        var e = list[i];
        if (e.state !== 'idle') continue;
        if (e.protected) {
          e.state = 'queued';
          activeAndResident++;
        } else {
          idleUnprotected.push(e);
        }
      }
      // Only preload spare nearby paintings when NOT actively switching to a target chapel
      if (!targetSection) {
        var spare = Math.max(0, CFG.budget - activeAndResident);
        if (spare > 0 && idleUnprotected.length > 0) {
          idleUnprotected.sort(function (a, b) { return a.priority - b.priority; });
          for (var ie = 0; ie < idleUnprotected.length && ie < spare; ie++) {
            idleUnprotected[ie].state = 'queued';
          }
        }
      }

      // 4. Near-tier 1024px upgrades for only the closest 2-3 paintings right in front of the camera
      var near = list.filter(function (e) { return e.state === 'loaded' && e.dist <= CFG.nearDist && (e.inCurrent || !targetSection); })
        .sort(function (a, b) { return a.dist - b.dist; }).slice(0, CFG.nearMax);
      var nearSet = new Set(near);
      for (var j = 0; j < list.length; j++) {
        var n = list[j];
        if (nearSet.has(n)) {
          if (n.nearState === 'none') n.nearState = 'queued';
        } else {
          if (n.nearState === 'queued') n.nearState = 'none';
          if (n.nearTex) dropNear(n);
        }
      }

      for (var r = 0; r < list.length; r++) {
        if (list[r].protected && list[r].state === 'loaded') list[r].lastVisible = now;
      }
    } else {
      // Desktop: queue all idle entries in priority order, no eviction
      for (var di = 0; di < list.length; di++) {
        if (list[di].state === 'idle') list[di].state = 'queued';
      }
    }

    pump();
  }

  CG.artLoader = {
    mobile: MOBILE,
    config: CFG,
    stats: stats,
    request: function (url, target) {
      var e = getEntry(url);
      e.targets.push(target);
      if (e.state === 'loaded' && e.tex) {
        try { target.onLoad(e.tex, e.aspect); } catch (err) {}
      }
      return e;
    },
    prioritizeSection: function (sectionId) {
      if (!sectionId || sectionId === 'nave') {
        targetSection = null;
      } else {
        targetSection = sectionId;
        targetUntil = performance.now() + 12000;
      }
      if (started) manage();
    },
    manageNow: function () {
      if (started) manage();
    },
    start: function (cam, rend) {
      camera = cam; renderer = rend; started = true;
      manage();
      setInterval(manage, 350);
    },
    report: function () {
      var out = { mobile: MOBILE, active: active, entries: list.length, byState: {}, resident: 0, nearUpgraded: 0, targetSection: targetSection, blankTargets: [], stats: stats };
      var residentMB = 0;
      for (var i = 0; i < list.length; i++) {
        var e = list[i];
        out.byState[e.state] = (out.byState[e.state] || 0) + 1;
        if (e.state === 'loaded') {
          out.resident++;
          if (e.nearTex) out.nearUpgraded++;
          [e.baseTex, e.nearTex].forEach(function (t) { if (t && t.image) residentMB += t.image.width * t.image.height * 4 * 1.333 / 1e6; });
        }
        for (var k = 0; k < e.targets.length; k++) {
          var tg = e.targets[k];
          if (!tg.isShown()) out.blankTargets.push({ url: e.url, section: tg.section, state: e.state, dist: Math.round(e.dist * 10) / 10 });
        }
      }
      out.residentMB = Math.round(residentMB);
      return out;
    }
  };
})();

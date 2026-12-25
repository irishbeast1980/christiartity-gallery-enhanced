// js/look.js — Photorealistic Gothic Cathedral PBR, Warm Candlelit + Cool Clerestory HDR Lighting, PMREM Reflections, Contact AO & Volumetric God-Rays
(function () {
  var orig = CG.buildWorld;
  CG.buildWorld = function (scene, data) {
    var w = orig.call(this, scene, data);
    var detail = null;
    try {
      detail = applyRealism(scene, w);
    } catch (e) {
      console.warn('look.js:', e);
    }
    if (detail && detail.update && w && w.update) {
      var origUpd = w.update;
      w.update = function (t, cam) {
        origUpd(t, cam);
        detail.update(t);
      };
    }
    return w;
  };

  // High-dynamic-range warm candlelit + sunlit stained-glass cathedral PMREM environment map
  CG.applyEnvironment = function (renderer, scene) {
    try {
      var c = document.createElement('canvas'); c.width = 1024; c.height = 512;
      var x = c.getContext('2d');
      // Rich cathedral sky-vault -> warm honey limestone nave -> polished dark marble bounce gradient
      var bg = x.createLinearGradient(0, 0, 0, 512);
      bg.addColorStop(0.00, '#5a6e8a'); // cool clerestory zenith
      bg.addColorStop(0.22, '#484a54'); // upper stone vaults
      bg.addColorStop(0.46, '#4a3d30'); // warm lit honey limestone nave
      bg.addColorStop(0.70, '#2e241b'); // candlelit oak & lower piers
      bg.addColorStop(1.00, '#14110e'); // deep marble floor bounce
      x.fillStyle = bg; x.fillRect(0, 0, 1024, 512);

      // Radiant sunlit stained-glass clerestory windows along upper band (reflected in polished marble!)
      var winColors = ['#5894f6', '#e8485a', '#f8be52', '#48c288', '#8a68e8', '#f2a644'];
      for (var i = 0; i < 14; i++) {
        var wx = (i + 0.5) * (1024 / 14);
        var g = x.createRadialGradient(wx, 145, 5, wx, 145, 62);
        g.addColorStop(0.0, '#fff9ee');
        g.addColorStop(0.22, winColors[i % winColors.length]);
        g.addColorStop(0.58, 'rgba(205,185,155,0.34)');
        g.addColorStop(1.0, 'rgba(0,0,0,0)');
        x.fillStyle = g; x.fillRect(wx - 64, 80, 128, 130);
      }

      // Warm golden chandelier & sanctuary candlelight specular band (creates living gold reflections on marble & gilt frames!)
      for (var j = 0; j < 12; j++) {
        var cx = (j + 0.5) * (1024 / 12);
        var cg = x.createRadialGradient(cx, 286, 3, cx, 286, 56);
        cg.addColorStop(0.0, 'rgba(255,244,205,1.0)');
        cg.addColorStop(0.26, 'rgba(255,198,108,0.92)');
        cg.addColorStop(0.58, 'rgba(226,142,58,0.36)');
        cg.addColorStop(1.0, 'rgba(0,0,0,0)');
        x.fillStyle = cg; x.fillRect(cx - 58, 228, 116, 116);
      }

      var envTex = new THREE.CanvasTexture(c);
      envTex.mapping = THREE.EquirectangularReflectionMapping;
      envTex.colorSpace = THREE.SRGBColorSpace;
      var pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();
      scene.environment = pmrem.fromEquirectangular(envTex).texture;
      envTex.dispose();
      pmrem.dispose();
    } catch (e) {
      console.warn('PMREM env failed:', e);
    }
  };

  function applyRealism(scene, world) {
    var T = CG.textures || {};
    var stonePBR = T.makeStonePBR ? T.makeStonePBR() : null;
    var floorPBR = T.makeFloorPBR ? T.makeFloorPBR() : null;
    var vaultPBR = T.makeVaultPBR ? T.makeVaultPBR() : null;
    var oakPBR = T.makeDarkOakPBR ? T.makeDarkOakPBR() : null;

    function setRep(pbr, rx, ry) {
      if (!pbr) return;
      if (pbr.map) pbr.map.repeat.set(rx, ry);
      if (pbr.normalMap) pbr.normalMap.repeat.set(rx, ry);
      if (pbr.roughnessMap) pbr.roughnessMap.repeat.set(rx, ry);
    }
    setRep(stonePBR, 1.8, 2.2);
    setRep(floorPBR, 6.0, 16.0);
    setRep(vaultPBR, 2.4, 2.4);
    setRep(oakPBR, 1.6, 1.6);

    // Warm Bath / York Minster honey-cream Gothic limestone PBR materials
    var wallMat = new THREE.MeshStandardMaterial({
      color: 0xf4eadb,
      map: stonePBR ? stonePBR.map : null,
      normalMap: stonePBR ? stonePBR.normalMap : null,
      normalScale: new THREE.Vector2(0.72, 0.72),
      roughnessMap: stonePBR ? stonePBR.roughnessMap : null,
      roughness: 0.88,
      metalness: 0.03,
      envMapIntensity: 0.85
    });
    var trimMat = new THREE.MeshStandardMaterial({
      color: 0xfbf3e6,
      map: stonePBR ? stonePBR.map : null,
      normalMap: stonePBR ? stonePBR.normalMap : null,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughnessMap: stonePBR ? stonePBR.roughnessMap : null,
      roughness: 0.78,
      metalness: 0.04,
      envMapIntensity: 0.95
    });
    var ribMat = new THREE.MeshStandardMaterial({
      color: 0xe6dac8,
      map: stonePBR ? stonePBR.map : null,
      normalMap: stonePBR ? stonePBR.normalMap : null,
      normalScale: new THREE.Vector2(0.68, 0.68),
      roughnessMap: stonePBR ? stonePBR.roughnessMap : null,
      roughness: 0.80,
      metalness: 0.04,
      envMapIntensity: 0.90
    });
    var vaultMat = new THREE.MeshStandardMaterial({
      color: 0xf0e6d6,
      map: vaultPBR ? vaultPBR.map : null,
      normalMap: vaultPBR ? vaultPBR.normalMap : null,
      normalScale: new THREE.Vector2(1.00, 1.00),
      roughnessMap: vaultPBR ? vaultPBR.roughnessMap : null,
      roughness: 0.86,
      metalness: 0.03,
      envMapIntensity: 0.75,
      side: THREE.DoubleSide
    });
    // Veined polished cathedral marble floor with genuine specular reflection sheen
    var floorMat = new THREE.MeshStandardMaterial({
      color: 0xf0eae0,
      map: floorPBR ? floorPBR.map : null,
      normalMap: floorPBR ? floorPBR.normalMap : null,
      normalScale: new THREE.Vector2(1.05, 1.05),
      roughnessMap: floorPBR ? floorPBR.roughnessMap : null,
      roughness: 0.56,
      metalness: 0.10,
      envMapIntensity: 1.92
    });
    // Hand-rubbed carved English dark oak
    var oakMat = new THREE.MeshStandardMaterial({
      color: 0xeddac4,
      map: oakPBR ? oakPBR.map : null,
      normalMap: oakPBR ? oakPBR.normalMap : null,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughnessMap: oakPBR ? oakPBR.roughnessMap : null,
      roughness: 0.56,
      metalness: 0.05,
      envMapIntensity: 1.18
    });
    var ironMat = new THREE.MeshStandardMaterial({
      color: 0x1e1c1a,
      roughness: 0.28,
      metalness: 0.90,
      envMapIntensity: 1.60
    });

    // Upgrade existing nave & chapel geometry materials & enable soft shadows cleanly
    scene.traverse(function (o) {
      if (o.isMesh && o.material && o.material.isMeshStandardMaterial) {
        var geo = o.geometry;
        var gType = geo ? geo.type : '';
        var mCol = o.material.color ? o.material.color.getHex() : 0;

        // Horizontal floors at y ~ 0
        if (gType === 'PlaneGeometry' && Math.abs(o.position.y) < 0.06 && Math.abs(o.rotation.x + Math.PI / 2) < 0.1) {
          if (o.userData && o.userData.floorSize && floorPBR) {
            var fs = o.userData.floorSize;
            var rm = floorMat.clone();
            if (floorPBR.map) { rm.map = floorPBR.map.clone(); rm.map.needsUpdate = true; rm.map.repeat.set(fs[0] / 3.8, fs[1] / 3.8); }
            if (floorPBR.normalMap) { rm.normalMap = floorPBR.normalMap.clone(); rm.normalMap.needsUpdate = true; rm.normalMap.repeat.set(fs[0] / 3.8, fs[1] / 3.8); }
            if (floorPBR.roughnessMap) { rm.roughnessMap = floorPBR.roughnessMap.clone(); rm.roughnessMap.needsUpdate = true; rm.roughnessMap.repeat.set(fs[0] / 3.8, fs[1] / 3.8); }
            o.material = rm;
          } else {
            o.material = floorMat;
          }
          o.receiveShadow = true;
          o.castShadow = false;
        } else if (gType === 'BufferGeometry' && o.material.side === THREE.DoubleSide) {
          o.material = vaultMat;
          o.receiveShadow = true;
          o.castShadow = false;
        } else if (mCol === 0xc8ccd0) {
          if (gType === 'BoxGeometry' && geo.parameters && stonePBR) {
            var span = Math.max(geo.parameters.width || 1, geo.parameters.depth || 1);
            var hSpan = geo.parameters.height || 1;
            if (span > 11 && hSpan > 4) {
              var wm = wallMat.clone();
              var rx = Math.max(2, span / 3.6), ry = Math.max(1.5, hSpan / 3.4);
              if (stonePBR.map) { wm.map = stonePBR.map.clone(); wm.map.needsUpdate = true; wm.map.repeat.set(rx, ry); }
              if (stonePBR.normalMap) { wm.normalMap = stonePBR.normalMap.clone(); wm.normalMap.needsUpdate = true; wm.normalMap.repeat.set(rx, ry); }
              if (stonePBR.roughnessMap) { wm.roughnessMap = stonePBR.roughnessMap.clone(); wm.roughnessMap.needsUpdate = true; wm.roughnessMap.repeat.set(rx, ry); }
              o.material = wm;
            } else {
              o.material = wallMat;
            }
          } else {
            o.material = wallMat;
          }
          o.castShadow = true;
          o.receiveShadow = true;
        } else if (mCol === 0xd4d8dc) {
          o.material = trimMat;
          o.castShadow = true;
          o.receiveShadow = true;
        } else if (mCol === 0xb4b8be) {
          o.material = ribMat;
          o.castShadow = true;
          o.receiveShadow = true;
        } else if (mCol === 0x2a2a2c) {
          o.material = ironMat;
          o.castShadow = true;
        } else if (o.material.roughness === 0.7 && o.material.map && mCol === 0xffffff) {
          // Chapel wainscoting & oak doors with world-proportional grain repeat
          if (gType === 'BoxGeometry' && geo.parameters && oakPBR) {
            var wSpan = Math.max(geo.parameters.width || 1, geo.parameters.depth || 1);
            if (wSpan > 4) {
              var om = oakMat.clone();
              var orx = Math.max(2, wSpan / 1.8);
              if (oakPBR.map) { om.map = oakPBR.map.clone(); om.map.needsUpdate = true; om.map.repeat.set(orx, 1); }
              if (oakPBR.normalMap) { om.normalMap = oakPBR.normalMap.clone(); om.normalMap.needsUpdate = true; om.normalMap.repeat.set(orx, 1); }
              if (oakPBR.roughnessMap) { om.roughnessMap = oakPBR.roughnessMap.clone(); om.roughnessMap.needsUpdate = true; om.roughnessMap.repeat.set(orx, 1); }
              o.material = om;
            } else {
              o.material = oakMat;
            }
          } else {
            o.material = oakMat;
          }
          o.castShadow = true;
          o.receiveShadow = true;
        }
      }

      // Warm-vs-Cool HDR Cathedral Lighting (cool silver-blue clerestory above + warm golden sunlight & candlelight bounce below)
      if (o.isHemisphereLight) {
        o.color.setHex(0xc2d6ee);
        o.groundColor.setHex(0x4c3a28);
        o.intensity = 0.68;
      }
      if (o.isAmbientLight) {
        o.color.setHex(0xb8a48c);
        o.intensity = 0.18;
      }
      if (o.isDirectionalLight) {
        o.color.setHex(0xfff0d6);
        o.intensity = 2.05;
        o.position.set(16, 26, -12);
        o.target.position.set(-2, 0, -24);
        scene.add(o.target);
        o.castShadow = true;
        o.shadow.mapSize.width = 2048;
        o.shadow.mapSize.height = 2048;
        o.shadow.camera.left = -46;
        o.shadow.camera.right = 46;
        o.shadow.camera.top = 46;
        o.shadow.camera.bottom = -46;
        o.shadow.camera.near = 4;
        o.shadow.camera.far = 95;
        o.shadow.bias = -0.0005;
        o.shadow.normalBias = 0.035;
        o.shadow.radius = 2.5;
      }
      if (o.isPointLight && o.decay < 1.9) {
        o.intensity *= 0.85;
      }
    });

    // Warm atmospheric cathedral aerial perspective (never cold blue-grey fog)
    scene.fog = new THREE.FogExp2(0x201b16, 0.0046);
    scene.background = new THREE.Color(0x181410);

    // Balanced warm-amber + cool-clerestory vault uplights so ribbed groin vaults read with sculptural realism
    var vf1 = new THREE.PointLight(0xffdfb8, 1.85, 40, 1.45);
    vf1.position.set(0, 13.4, -14); scene.add(vf1);
    var vf2 = new THREE.PointLight(0xc8daf0, 1.55, 40, 1.45);
    vf2.position.set(0, 13.4, -34); scene.add(vf2);

    function addDecal(geo, pos, rot, mat) {
      var m = new THREE.Mesh(geo, mat);
      m.position.set(pos[0], pos[1], pos[2]);
      if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
      m.raycast = function () {};
      scene.add(m);
      return m;
    }

    // Grounded Contact AO under every pier plinth, portal jamb & outer wall baseboard
    (function addGroundedAO() {
      var rc = document.createElement('canvas'); rc.width = 128; rc.height = 128;
      var rx = rc.getContext('2d');
      var rg = rx.createRadialGradient(64, 64, 18, 64, 64, 62);
      rg.addColorStop(0, 'rgba(10,7,4,0.74)');
      rg.addColorStop(0.55, 'rgba(10,7,4,0.34)');
      rg.addColorStop(1, 'rgba(10,7,4,0)');
      rx.fillStyle = rg; rx.fillRect(0, 0, 128, 128);
      var pierAoMat = new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(rc), transparent: true, depthWrite: false,
        polygonOffset: true, polygonOffsetFactor: -1
      });
      var pierAoGeo = new THREE.PlaneGeometry(3.2, 3.2);
      [0, -9.6, -19.2, -28.8, -38.4].forEach(function (pz) {
        addDecal(pierAoGeo, [-5, 0.012, pz], [-Math.PI / 2, 0, 0], pierAoMat);
        addDecal(pierAoGeo, [5, 0.012, pz], [-Math.PI / 2, 0, 0], pierAoMat);
      });
      var jambAoGeo = new THREE.PlaneGeometry(1.9, 1.9);
      addDecal(jambAoGeo, [-3.1, 0.012, -47.5], [-Math.PI / 2, 0, 0], pierAoMat);
      addDecal(jambAoGeo, [3.1, 0.012, -47.5], [-Math.PI / 2, 0, 0], pierAoMat);

      var lc = document.createElement('canvas'); lc.width = 64; lc.height = 64;
      var lx = lc.getContext('2d');
      var lg = lx.createLinearGradient(0, 0, 64, 0);
      lg.addColorStop(0, 'rgba(10,7,4,0.56)');
      lg.addColorStop(0.45, 'rgba(10,7,4,0.22)');
      lg.addColorStop(1, 'rgba(10,7,4,0)');
      lx.fillStyle = lg; lx.fillRect(0, 0, 64, 64);
      var edgeAoMat = new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(lc), transparent: true, depthWrite: false,
        polygonOffset: true, polygonOffsetFactor: -1
      });
      var fg = new THREE.PlaneGeometry(2.1, 48);
      addDecal(fg, [-7.95, 0.010, -24], [-Math.PI / 2, 0, 0], edgeAoMat);
      addDecal(fg, [7.95, 0.010, -24], [-Math.PI / 2, 0, Math.PI], edgeAoMat);

      var archAoGeo = new THREE.PlaneGeometry(2.4, 3.8);
      [-4.8, -14.4, -24.0, -33.6, -43.2].forEach(function (az) {
        addDecal(archAoGeo, [-9.0, 0.011, az], [-Math.PI / 2, 0, 0], pierAoMat);
        addDecal(archAoGeo, [9.0, 0.011, az], [-Math.PI / 2, 0, 0], pierAoMat);
      });

      if (world && world.sideRooms) {
        world.sideRooms.forEach(function (r) {
          var sideAoGeo = new THREE.PlaneGeometry(1.5, r.rd);
          addDecal(sideAoGeo, [r.ox, 0.010, r.cz - r.rw / 2 + 0.75], [-Math.PI / 2, 0, Math.PI / 2], edgeAoMat);
          addDecal(sideAoGeo, [r.ox, 0.010, r.cz + r.rw / 2 - 0.75], [-Math.PI / 2, 0, -Math.PI / 2], edgeAoMat);
          var backAoGeo = new THREE.PlaneGeometry(1.5, r.rw);
          addDecal(backAoGeo, [r.cx + r.dirX * (r.rd - 0.75), 0.010, r.cz], [-Math.PI / 2, 0, r.dirX > 0 ? Math.PI : 0], edgeAoMat);
        });
      }
    })();

    // Soft feathered jewel-toned stained-glass light pools & warm chandelier reflections on polished marble
    var palettes = [
      [[56, 112, 224], [212, 54, 68], [244, 182, 72]],
      [[204, 52, 68], [62, 118, 218], [66, 164, 116]],
      [[62, 158, 112], [238, 178, 68], [64, 110, 212]],
      [[136, 82, 194], [64, 116, 216], [236, 176, 68]]
    ];

    function makeLightPoolTex(palIdx) {
      var c = document.createElement('canvas'); c.width = 256; c.height = 256;
      var x = c.getContext('2d');
      var cols = palettes[palIdx % palettes.length];
      var tmp = document.createElement('canvas'); tmp.width = 256; tmp.height = 256;
      var tx = tmp.getContext('2d');
      var blobs = [
        { cx: 92, cy: 132, rx: 46, ry: 78, col: cols[0], a: 0.74 },
        { cx: 164, cy: 132, rx: 46, ry: 78, col: cols[1], a: 0.70 },
        { cx: 128, cy: 84, rx: 56, ry: 44, col: cols[2], a: 0.72 },
        { cx: 128, cy: 156, rx: 64, ry: 48, col: cols[0], a: 0.48 }
      ];
      for (var i = 0; i < blobs.length; i++) {
        var b = blobs[i];
        tx.save(); tx.translate(b.cx, b.cy); tx.scale(b.rx / 60, b.ry / 60);
        var bg = tx.createRadialGradient(0, 0, 4, 0, 0, 60);
        bg.addColorStop(0, 'rgba(' + b.col[0] + ',' + b.col[1] + ',' + b.col[2] + ',' + b.a + ')');
        bg.addColorStop(0.55, 'rgba(' + b.col[0] + ',' + b.col[1] + ',' + b.col[2] + ',' + (b.a * 0.42) + ')');
        bg.addColorStop(1, 'rgba(' + b.col[0] + ',' + b.col[1] + ',' + b.col[2] + ',0)');
        tx.fillStyle = bg; tx.beginPath(); tx.arc(0, 0, 60, 0, Math.PI * 2); tx.fill();
        tx.restore();
      }
      x.drawImage(tmp, 0, 0);
      x.globalCompositeOperation = 'destination-in';
      var mask = x.createRadialGradient(128, 128, 14, 128, 128, 122);
      mask.addColorStop(0, 'rgba(255,255,255,1)');
      mask.addColorStop(0.58, 'rgba(255,255,255,0.65)');
      mask.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = mask; x.fillRect(0, 0, 256, 256);
      var t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    }

    // Subtle warm golden chandelier reflection pools along the central polished marble aisle
    (function addChandelierFloorReflections() {
      var gc = document.createElement('canvas'); gc.width = 256; gc.height = 256;
      var gx = gc.getContext('2d');
      var gr = gx.createRadialGradient(128, 128, 8, 128, 128, 122);
      gr.addColorStop(0.0, 'rgba(255,214,132,0.52)');
      gr.addColorStop(0.35, 'rgba(255,186,96,0.26)');
      gr.addColorStop(0.70, 'rgba(235,148,62,0.08)');
      gr.addColorStop(1.0, 'rgba(0,0,0,0)');
      gx.fillStyle = gr; gx.fillRect(0, 0, 256, 256);
      var gTex = new THREE.CanvasTexture(gc);
      gTex.colorSpace = THREE.SRGBColorSpace;
      var gMat = new THREE.MeshBasicMaterial({
        map: gTex, transparent: true, opacity: 0.42,
        blending: THREE.AdditiveBlending, depthWrite: false,
        polygonOffset: true, polygonOffsetFactor: -2
      });
      var gGeo = new THREE.PlaneGeometry(5.6, 7.2);
      [-9.6, -19.2, -28.8, -38.4].forEach(function (cz) {
        addDecal(gGeo, [0, 0.018, cz], [-Math.PI / 2, 0, 0], gMat);
      });
    })();

    // Volumetric slanted golden & stained-glass god-ray shafts (zero hard edges)
    function makeGodRayTex(rgb) {
      var c = document.createElement('canvas'); c.width = 256; c.height = 256;
      var ctx = c.getContext('2d');
      var img = ctx.createImageData(256, 256);
      var d = img.data;
      for (var y = 0; y < 256; y++) {
        var vy = y / 255;
        var fadeY = Math.sin(Math.min(1, vy * 3.8) * Math.PI * 0.5) * Math.pow(1.0 - vy, 1.48);
        var halfW = 0.24 + vy * 0.25;
        for (var x = 0; x < 256; x++) {
          var vx = (x / 255) - 0.5;
          var nx = Math.abs(vx) / halfW;
          var fadeX = nx < 1.0 ? Math.pow(Math.cos(nx * Math.PI * 0.5), 2.1) : 0;
          var streak = 0.84 + 0.16 * Math.cos(vx * 28.0);
          var a = Math.max(0, Math.min(1, fadeX * fadeY * streak));
          var o = (y * 256 + x) * 4;
          d[o] = rgb[0]; d[o + 1] = rgb[1]; d[o + 2] = rgb[2];
          d[o + 3] = (a * 255) | 0;
        }
      }
      ctx.putImageData(img, 0, 0);
      var t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    }

    var poolTexes = [0, 1, 2, 3].map(makeLightPoolTex);
    var rayTints = [
      [255, 224, 168], // warm golden afternoon sunbeam
      [172, 202, 244], // cool silver-sapphire clerestory beam
      [246, 204, 152], // soft honey-amber cathedral sunbeam
      [192, 178, 226]  // soft amethyst-silver daylight
    ];
    var rayTexes = rayTints.map(makeGodRayTex);

    var openings = [-4.8, -14.4, -24.0, -33.6, -43.2];
    var winZs = [];
    for (var oi = 0; oi < openings.length; oi++) {
      winZs.push(openings[oi] + 2.95);
      winZs.push(openings[oi] - 2.95);
    }

    var floorPoolGeo = new THREE.PlaneGeometry(3.9, 5.4);
    var spillPoolGeo = new THREE.PlaneGeometry(3.5, 4.6);
    var shaftGeo = new THREE.PlaneGeometry(4.4, 12.2);

    for (var wi = 0; wi < winZs.length; wi++) {
      var wz = winZs[wi];
      for (var side = -1; side <= 1; side += 2) {
        var tex = poolTexes[(wi + (side > 0 ? 2 : 0)) % poolTexes.length];
        var fmMat = new THREE.MeshBasicMaterial({
          map: tex, transparent: true, opacity: 0.34,
          blending: THREE.AdditiveBlending, depthWrite: false,
          polygonOffset: true, polygonOffsetFactor: -2
        });
        addDecal(floorPoolGeo, [side * 6.3, 0.020, wz], [-Math.PI / 2, 0, side * 0.14], fmMat);

        var spMat = new THREE.MeshBasicMaterial({
          map: tex, transparent: true, opacity: 0.22,
          blending: THREE.AdditiveBlending, depthWrite: false,
          polygonOffset: true, polygonOffsetFactor: -3
        });
        addDecal(spillPoolGeo, [side * 3.1, 0.024, wz - 0.5], [-Math.PI / 2, 0, side * 0.22], spMat);

        if (wi % 2 === 0) {
          var rTex = rayTexes[(wi + (side > 0 ? 1 : 0)) % rayTexes.length];
          var rMat = new THREE.MeshBasicMaterial({
            map: rTex, transparent: true, opacity: 0.17,
            blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
          });
          var shaft = new THREE.Mesh(shaftGeo, rMat);
          shaft.position.set(side * 5.4, 6.4, wz - 0.4);
          shaft.rotation.set(0.08, side < 0 ? 0.18 : -0.18, side * 0.52);
          shaft.raycast = function () {};
          scene.add(shaft);
        }
      }
    }

    // Grand warm golden volumetric shaft descending from the Great East Window at the sanctuary end
    var eastRayMat = new THREE.MeshBasicMaterial({
      map: rayTexes[0], transparent: true, opacity: 0.19,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
    });
    var eastShaft = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 15.0), eastRayMat);
    eastShaft.position.set(0, 9.8, -43.2);
    eastShaft.rotation.set(-0.46, 0, 0);
    eastShaft.raycast = function () {};
    scene.add(eastShaft);

    if (CG.addCathedralDetail) {
      return CG.addCathedralDetail(scene, {
        stoneMat: wallMat,
        trimStoneMat: trimMat,
        ribStoneMat: ribMat,
        ironMat: ironMat,
        oakMat: oakMat,
        glowTex: T.makeGlow ? T.makeGlow() : null
      });
    }
    return null;
  }
})();

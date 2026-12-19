// js/look.js — Photorealistic ancient English Gothic cathedral PBR, shadows, PMREM environment, contact AO & volumetric light shafts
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

  // Procedural cathedral interior PMREM environment map (gives realistic reflections on gilt, iron, brass & worn flagstones)
  CG.applyEnvironment = function (renderer, scene) {
    try {
      var c = document.createElement('canvas'); c.width = 512; c.height = 256;
      var x = c.getContext('2d');
      // Base dark cool stone interior gradient (ceiling -> walls -> floor)
      var bg = x.createLinearGradient(0, 0, 0, 256);
      bg.addColorStop(0.0, '#3a4250');
      bg.addColorStop(0.28, '#2c323c');
      bg.addColorStop(0.55, '#252930');
      bg.addColorStop(0.75, '#1b1e24');
      bg.addColorStop(1.0, '#121418');
      x.fillStyle = bg; x.fillRect(0, 0, 512, 256);

      // Muted stained-glass clerestory window reflections along upper walls
      var winColors = ['#4d74be', '#a64250', '#c49646', '#468a6a', '#5278c2', '#a84856'];
      for (var i = 0; i < 12; i++) {
        var wx = (i + 0.5) * (512 / 12);
        var g = x.createRadialGradient(wx, 82, 2, wx, 82, 26);
        g.addColorStop(0, winColors[i % winColors.length]);
        g.addColorStop(0.45, 'rgba(130,150,180,0.28)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = g; x.fillRect(wx - 28, 52, 56, 62);
      }

      // Warm golden candlelight reflection points along lower pier band
      for (var j = 0; j < 8; j++) {
        var cx = (j + 0.5) * (512 / 8);
        var cg = x.createRadialGradient(cx, 152, 1, cx, 152, 22);
        cg.addColorStop(0, 'rgba(255,205,120,0.95)');
        cg.addColorStop(0.4, 'rgba(235,145,60,0.35)');
        cg.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = cg; x.fillRect(cx - 24, 128, 48, 48);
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
    setRep(floorPBR, 5.5, 14.0);
    setRep(vaultPBR, 2.6, 2.6);
    setRep(oakPBR, 1.5, 1.5);

    var wallMat = new THREE.MeshStandardMaterial({
      color: 0xd0d4da,
      map: stonePBR ? stonePBR.map : null,
      normalMap: stonePBR ? stonePBR.normalMap : null,
      normalScale: new THREE.Vector2(1.05, 1.05),
      roughnessMap: stonePBR ? stonePBR.roughnessMap : null,
      roughness: 0.94,
      metalness: 0.03,
      envMapIntensity: 0.55
    });
    var trimMat = new THREE.MeshStandardMaterial({
      color: 0xdce0e6,
      map: stonePBR ? stonePBR.map : null,
      normalMap: stonePBR ? stonePBR.normalMap : null,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: stonePBR ? stonePBR.roughnessMap : null,
      roughness: 0.86,
      metalness: 0.04,
      envMapIntensity: 0.65
    });
    var ribMat = new THREE.MeshStandardMaterial({
      color: 0xb8bec6,
      map: stonePBR ? stonePBR.map : null,
      normalMap: stonePBR ? stonePBR.normalMap : null,
      normalScale: new THREE.Vector2(0.90, 0.90),
      roughnessMap: stonePBR ? stonePBR.roughnessMap : null,
      roughness: 0.88,
      metalness: 0.04,
      envMapIntensity: 0.60
    });
    var vaultMat = new THREE.MeshStandardMaterial({
      color: 0xd2d6dc,
      map: vaultPBR ? vaultPBR.map : null,
      normalMap: vaultPBR ? vaultPBR.normalMap : null,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: vaultPBR ? vaultPBR.roughnessMap : null,
      roughness: 0.92,
      metalness: 0.02,
      envMapIntensity: 0.45,
      side: THREE.DoubleSide
    });
    var floorMat = new THREE.MeshStandardMaterial({
      color: 0xc8ccd2,
      map: floorPBR ? floorPBR.map : null,
      normalMap: floorPBR ? floorPBR.normalMap : null,
      normalScale: new THREE.Vector2(1.1, 1.1),
      roughnessMap: floorPBR ? floorPBR.roughnessMap : null,
      roughness: 0.95,
      metalness: 0.06,
      envMapIntensity: 1.05
    });
    var oakMat = new THREE.MeshStandardMaterial({
      color: 0xd8c6b2,
      map: oakPBR ? oakPBR.map : null,
      normalMap: oakPBR ? oakPBR.normalMap : null,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: oakPBR ? oakPBR.roughnessMap : null,
      roughness: 0.85,
      metalness: 0.05,
      envMapIntensity: 0.85
    });
    var ironMat = new THREE.MeshStandardMaterial({
      color: 0x1e2024,
      roughness: 0.36,
      metalness: 0.88,
      envMapIntensity: 1.15
    });

    // Upgrade existing nave geometry materials & enable soft shadows cleanly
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
            if (floorPBR.map) { rm.map = floorPBR.map.clone(); rm.map.needsUpdate = true; rm.map.repeat.set(fs[0] / 3.2, fs[1] / 3.2); }
            if (floorPBR.normalMap) { rm.normalMap = floorPBR.normalMap.clone(); rm.normalMap.needsUpdate = true; rm.normalMap.repeat.set(fs[0] / 3.2, fs[1] / 3.2); }
            if (floorPBR.roughnessMap) { rm.roughnessMap = floorPBR.roughnessMap.clone(); rm.roughnessMap.needsUpdate = true; rm.roughnessMap.repeat.set(fs[0] / 3.2, fs[1] / 3.2); }
            o.material = rm;
          } else {
            o.material = floorMat;
          }
          o.receiveShadow = true;
          o.castShadow = false;
        } else if (gType === 'BufferGeometry' && o.material.side === THREE.DoubleSide) {
          // Curved stone vault webs
          o.material = vaultMat;
          o.receiveShadow = true;
          o.castShadow = false;
        } else if (mCol === 0xc8ccd0) {
          o.material = wallMat;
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
        }
      }

      // Tune base lights for authentic dim cool English cathedral daylight (warmth comes from sconces & picture lights)
      if (o.isHemisphereLight) {
        o.color.setHex(0x9fb4cf);
        o.groundColor.setHex(0x282b30);
        o.intensity = 0.72;
      }
      if (o.isAmbientLight) {
        o.color.setHex(0x8894a6);
        o.intensity = 0.24;
      }
      if (o.isDirectionalLight) {
        o.color.setHex(0xd4e2f5);
        o.intensity = 1.45;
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

    // Deep cool slate cathedral depth fog (creates authentic aerial perspective down the 48m nave)
    scene.fog = new THREE.FogExp2(0x2c313a, 0.0082);
    scene.background = new THREE.Color(0x22262e);

    // Subtle cool upward vault fill lights so ribbed stone vaulting & triforium read with rich sculptural relief
    var vf1 = new THREE.PointLight(0xa8bdd6, 1.35, 38, 1.5);
    vf1.position.set(0, 13.5, -14); scene.add(vf1);
    var vf2 = new THREE.PointLight(0xa8bdd6, 1.35, 38, 1.5);
    vf2.position.set(0, 13.5, -34); scene.add(vf2);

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
      // 1. Radial pier contact AO
      var rc = document.createElement('canvas'); rc.width = 128; rc.height = 128;
      var rx = rc.getContext('2d');
      var rg = rx.createRadialGradient(64, 64, 18, 64, 64, 62);
      rg.addColorStop(0, 'rgba(6,8,12,0.72)');
      rg.addColorStop(0.55, 'rgba(6,8,12,0.34)');
      rg.addColorStop(1, 'rgba(6,8,12,0)');
      rx.fillStyle = rg; rx.fillRect(0, 0, 128, 128);
      var pierAoMat = new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(rc), transparent: true, depthWrite: false,
        polygonOffset: true, polygonOffsetFactor: -1
      });
      var pierAoGeo = new THREE.PlaneGeometry(3.1, 3.1);
      [0, -9.6, -19.2, -28.8, -38.4].forEach(function (pz) {
        addDecal(pierAoGeo, [-5, 0.012, pz], [-Math.PI / 2, 0, 0], pierAoMat);
        addDecal(pierAoGeo, [5, 0.012, pz], [-Math.PI / 2, 0, 0], pierAoMat);
      });
      // Portal jamb AO
      var jambAoGeo = new THREE.PlaneGeometry(1.8, 1.8);
      addDecal(jambAoGeo, [-3.1, 0.012, -47.5], [-Math.PI / 2, 0, 0], pierAoMat);
      addDecal(jambAoGeo, [3.1, 0.012, -47.5], [-Math.PI / 2, 0, 0], pierAoMat);

      // 2. Linear baseboard & lower-wall damp weathering AO
      var lc = document.createElement('canvas'); lc.width = 64; lc.height = 64;
      var lx = lc.getContext('2d');
      var lg = lx.createLinearGradient(0, 0, 64, 0);
      lg.addColorStop(0, 'rgba(6,8,12,0.55)');
      lg.addColorStop(0.45, 'rgba(6,8,12,0.22)');
      lg.addColorStop(1, 'rgba(6,8,12,0)');
      lx.fillStyle = lg; lx.fillRect(0, 0, 64, 64);
      var edgeAoMat = new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(lc), transparent: true, depthWrite: false,
        polygonOffset: true, polygonOffsetFactor: -1
      });
      var fg = new THREE.PlaneGeometry(2.1, 48);
      addDecal(fg, [-7.95, 0.010, -24], [-Math.PI / 2, 0, 0], edgeAoMat);
      addDecal(fg, [7.95, 0.010, -24], [-Math.PI / 2, 0, Math.PI], edgeAoMat);

      // 3. Under-arch threshold AO shadow pools (grounds every side gateway)
      var archAoGeo = new THREE.PlaneGeometry(2.4, 3.8);
      [-4.8, -14.4, -24.0, -33.6, -43.2].forEach(function (az) {
        addDecal(archAoGeo, [-9.0, 0.011, az], [-Math.PI / 2, 0, 0], pierAoMat);
        addDecal(archAoGeo, [9.0, 0.011, az], [-Math.PI / 2, 0, 0], pierAoMat);
      });

      // 4. Side-room baseboard AO along north, south & back walls of every chapel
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

    // Soft feathered stained-glass light pools on worn flagstones
    var palettes = [
      [[54, 96, 188], [174, 54, 68], [204, 152, 64]],
      [[164, 50, 64], [58, 100, 182], [62, 138, 102]],
      [[58, 132, 98], [198, 150, 60], [56, 92, 174]],
      [[112, 74, 160], [58, 100, 182], [196, 148, 62]]
    ];

    function makeLightPoolTex(palIdx) {
      var c = document.createElement('canvas'); c.width = 256; c.height = 256;
      var x = c.getContext('2d');
      var cols = palettes[palIdx % palettes.length];
      var tmp = document.createElement('canvas'); tmp.width = 256; tmp.height = 256;
      var tx = tmp.getContext('2d');
      var blobs = [
        { cx: 92, cy: 132, rx: 46, ry: 78, col: cols[0], a: 0.72 },
        { cx: 164, cy: 132, rx: 46, ry: 78, col: cols[1], a: 0.68 },
        { cx: 128, cy: 84, rx: 56, ry: 44, col: cols[2], a: 0.65 },
        { cx: 128, cy: 156, rx: 64, ry: 48, col: cols[0], a: 0.45 }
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

    // Volumetric-style slanted light shaft texture (smooth bell-curve horizontal & vertical fade -> ZERO hard edges!)
    function makeGodRayTex(rgb) {
      var c = document.createElement('canvas'); c.width = 256; c.height = 256;
      var ctx = c.getContext('2d');
      var img = ctx.createImageData(256, 256);
      var d = img.data;
      for (var y = 0; y < 256; y++) {
        var vy = y / 255; // 0 = top near window, 1 = bottom near floor
        // Smooth fade in at top, strong upper-mid, soft long fade out toward floor
        var fadeY = Math.sin(Math.min(1, vy * 3.8) * Math.PI * 0.5) * Math.pow(1.0 - vy, 1.55);
        // Subtle widening of beam as it descends
        var halfW = 0.24 + vy * 0.24;
        for (var x = 0; x < 256; x++) {
          var vx = (x / 255) - 0.5;
          var nx = Math.abs(vx) / halfW;
          var fadeX = nx < 1.0 ? Math.pow(Math.cos(nx * Math.PI * 0.5), 2.2) : 0;
          // Subtle internal multi-pane streaks
          var streak = 0.85 + 0.15 * Math.cos(vx * 26.0);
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
      [148, 178, 224], // cool silver-sapphire daylight
      [196, 176, 152], // soft amber-dust daylight
      [168, 156, 196], // muted violet-silver
      [152, 188, 178]  // cool emerald-mist
    ];
    var rayTexes = rayTints.map(makeGodRayTex);

    var openings = [-4.8, -14.4, -24.0, -33.6, -43.2];
    var winZs = [];
    for (var oi = 0; oi < openings.length; oi++) {
      winZs.push(openings[oi] + 2.95);
      winZs.push(openings[oi] - 2.95);
    }

    var floorPoolGeo = new THREE.PlaneGeometry(3.8, 5.2);
    var spillPoolGeo = new THREE.PlaneGeometry(3.4, 4.4);
    var shaftGeo = new THREE.PlaneGeometry(4.2, 11.8);

    for (var wi = 0; wi < winZs.length; wi++) {
      var wz = winZs[wi];
      for (var side = -1; side <= 1; side += 2) {
        var tex = poolTexes[(wi + (side > 0 ? 2 : 0)) % poolTexes.length];
        var fmMat = new THREE.MeshBasicMaterial({
          map: tex, transparent: true, opacity: 0.28,
          blending: THREE.AdditiveBlending, depthWrite: false,
          polygonOffset: true, polygonOffsetFactor: -2
        });
        addDecal(floorPoolGeo, [side * 6.3, 0.020, wz], [-Math.PI / 2, 0, side * 0.14], fmMat);

        var spMat = new THREE.MeshBasicMaterial({
          map: tex, transparent: true, opacity: 0.17,
          blending: THREE.AdditiveBlending, depthWrite: false,
          polygonOffset: true, polygonOffsetFactor: -3
        });
        addDecal(spillPoolGeo, [side * 3.1, 0.024, wz - 0.5], [-Math.PI / 2, 0, side * 0.22], spMat);

        // Slanted volumetric light shaft descending from every other side window (keeps atmosphere dreamy & uncluttered)
        if (wi % 2 === 0) {
          var rTex = rayTexes[(wi + (side > 0 ? 1 : 0)) % rayTexes.length];
          var rMat = new THREE.MeshBasicMaterial({
            map: rTex, transparent: true, opacity: 0.14,
            blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
          });
          var shaft = new THREE.Mesh(shaftGeo, rMat);
          shaft.position.set(side * 5.6, 6.2, wz - 0.4);
          // Tilt diagonally inward from upper side window down toward nave flagstones
          shaft.rotation.set(0.08, side < 0 ? 0.18 : -0.18, side * 0.52);
          shaft.raycast = function () {};
          scene.add(shaft);
        }
      }
    }

    // Grand atmospheric shaft descending from the Great East Window at the sanctuary end
    var eastRayMat = new THREE.MeshBasicMaterial({
      map: rayTexes[1], transparent: true, opacity: 0.13,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
    });
    var eastShaft = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 14.5), eastRayMat);
    eastShaft.position.set(0, 9.6, -43.5);
    eastShaft.rotation.set(-0.46, 0, 0);
    eastShaft.raycast = function () {};
    scene.add(eastShaft);

    // Add Triforium, Clerestory, Carved Dark-Oak Pews & Wrought-Iron Sconces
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

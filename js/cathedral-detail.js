// js/cathedral-detail.js — Triforium gallery, clerestory, carved oak pews & wrought-iron sconces (built with Qwen + polished)
(function (global) {
  'use strict';
  global.CG = global.CG || {};

  CG.addCathedralDetail = function (scene, mats) {
    mats = mats || {};
    var stoneMat = mats.stoneMat || new THREE.MeshStandardMaterial({ color: 0x8a8e94, roughness: 0.88 });
    var trimStoneMat = mats.trimStoneMat || new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.82 });
    var ribStoneMat = mats.ribStoneMat || new THREE.MeshStandardMaterial({ color: 0x767b82, roughness: 0.84 });
    var ironMat = mats.ironMat || new THREE.MeshStandardMaterial({ color: 0x1c1d20, roughness: 0.38, metalness: 0.88 });
    var oakMat = mats.oakMat || new THREE.MeshStandardMaterial({ color: 0x3a281a, roughness: 0.55, metalness: 0.04 });
    var glowTex = mats.glowTex || (CG.textures && CG.textures.makeGlow ? CG.textures.makeGlow() : null);

    var group = new THREE.Group();
    group.name = 'cathedralDetail';
    scene.add(group);

    var midZ = [-4.8, -14.4, -24.0, -33.6, -43.2];
    var pierZ = [-9.6, -19.2, -28.8, -38.4];
    var sides = [-1, 1];

    // =========================================================================
    // 1. GOTHIC TRIFORIUM GALLERY ARCADE & HIGH CLERESTORY (3-story York Minster elevation)
    // =========================================================================
    var corniceGeo = new THREE.BoxGeometry(0.24, 0.14, 48.0);
    var subCorniceGeo = new THREE.BoxGeometry(0.16, 0.09, 48.0);
    sides.forEach(function (side) {
      [12.82, 14.95].forEach(function (cy) {
        var c1 = new THREE.Mesh(corniceGeo, trimStoneMat);
        c1.position.set(side * 4.88, cy, -24);
        c1.castShadow = true; c1.receiveShadow = true;
        group.add(c1);
        var c2 = new THREE.Mesh(subCorniceGeo, ribStoneMat);
        c2.position.set(side * 4.92, cy - 0.10, -24);
        group.add(c2);
      });
    });

    // Recessed dark stone gallery backing & slender colonnettes with true pointed lancets
    var galleryBackingGeo = new THREE.BoxGeometry(0.10, 1.98, 6.2);
    var darkGalleryMat = new THREE.MeshStandardMaterial({ color: 0x1e2126, roughness: 0.95, metalness: 0.02 });
    var colShaftGeo = new THREE.CylinderGeometry(0.055, 0.06, 1.25, 8);
    var colBaseGeo = new THREE.CylinderGeometry(0.085, 0.10, 0.14, 8);
    var colCapGeo = new THREE.CylinderGeometry(0.10, 0.06, 0.12, 8);

    // Build reusable pointed triforium lancet arch (span = 1.58m so it connects colonnettes cleanly)
    function makePointedTubeGeo(hw, rise, radius) {
      var pts = [];
      var R = 1.45, d = R - 1.0, maxY = Math.sqrt(R * R - d * d);
      for (var i = 0; i <= 18; i++) {
        var frac = -1 + 2 * (i / 18);
        var u = frac * hw;
        var xVal = Math.abs(frac) + d;
        var val = R * R - xVal * xVal;
        var hNorm = val > 0 ? Math.sqrt(val) / maxY : 0;
        pts.push(new THREE.Vector3(0, rise * hNorm, u));
      }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, radius, 6, false);
    }
    var trifArchGeo = makePointedTubeGeo(0.79, 0.62, 0.055);
    var clerHoodGeo = makePointedTubeGeo(0.95, 0.92, 0.08);
    var clerSillGeo = new THREE.BoxGeometry(0.26, 0.14, 2.15);

    var glassSeed = 30;
    midZ.forEach(function (mz) {
      sides.forEach(function (side) {
        var x = side * 4.92;
        var inward = -side;

        // Recessed shadow gallery bay
        var back = new THREE.Mesh(galleryBackingGeo, darkGalleryMat);
        back.position.set(x + side * 0.08, 13.88, mz);
        back.raycast = function () {};
        group.add(back);

        // 4 slender colonnettes at -2.4, -0.8, +0.8, +2.4
        [-2.4, -0.8, 0.8, 2.4].forEach(function (oz) {
          var sh = new THREE.Mesh(colShaftGeo, trimStoneMat);
          sh.position.set(x + inward * 0.06, 13.62, mz + oz);
          group.add(sh);
          var bs = new THREE.Mesh(colBaseGeo, ribStoneMat);
          bs.position.set(x + inward * 0.06, 12.96, mz + oz);
          group.add(bs);
          var cp = new THREE.Mesh(colCapGeo, trimStoneMat);
          cp.position.set(x + inward * 0.06, 14.28, mz + oz);
          group.add(cp);
        });

        // 3 pointed lancet arches spanning between colonnettes
        [-1.6, 0, 1.6].forEach(function (ac) {
          var am = new THREE.Mesh(trifArchGeo, ribStoneMat);
          am.position.set(x + inward * 0.08, 14.28, mz + ac);
          group.add(am);
        });

        // High clerestory backlit stained-glass lancet window inside the vault lunette (y = 15.1..17.4)
        if (CG.textures && CG.textures.makeGlass) {
          var cTex = CG.textures.makeGlass(glassSeed++);
          var cMat = new THREE.MeshBasicMaterial({
            map: cTex, transparent: true, alphaTest: 0.1, toneMapped: false, side: THREE.DoubleSide
          });
          var cWin = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 2.35), cMat);
          cWin.position.set(x + inward * 0.06, 16.25, mz);
          cWin.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
          cWin.raycast = function () {};
          group.add(cWin);

          var cSill = new THREE.Mesh(clerSillGeo, trimStoneMat);
          cSill.position.set(x + inward * 0.10, 15.08, mz);
          group.add(cSill);

          var cHood = new THREE.Mesh(clerHoodGeo, ribStoneMat);
          cHood.position.set(x + inward * 0.12, 16.45, mz);
          group.add(cHood);
        }
      });
    });

    // Outer wall stone baseboard plinths (ONLY on solid segments between side arches!) & window stringcourse
    var openings = [-4.8, -14.4, -24.0, -33.6, -43.2];
    var doorHW = 1.75; // leave generous clearance around each side arch opening
    sides.forEach(function (side) {
      var wx = side * 8.70;
      // Window-sill level horizontal stringcourse along outer wall
      var outerStr = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 48.0), ribStoneMat);
      outerStr.position.set(wx, 6.66, -24);
      group.add(outerStr);

      // Baseboard plinth segments strictly between arch openings
      var prevZ = 0;
      for (var i = 0; i < openings.length; i++) {
        var oz = openings[i];
        var segStart = prevZ, segEnd = oz + doorHW;
        var len = segStart - segEnd;
        if (len > 0.2) {
          var pl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.34, len), ribStoneMat);
          pl.position.set(wx, 0.17, (segStart + segEnd) / 2);
          pl.receiveShadow = true;
          group.add(pl);
        }
        prevZ = oz - doorHW;
      }
      var lastLen = prevZ - (-48);
      if (lastLen > 0.2) {
        var plLast = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.34, lastLen), ribStoneMat);
        plLast.position.set(wx, 0.17, (prevZ - 48) / 2);
        plLast.receiveShadow = true;
        group.add(plLast);
      }
    });

    // =========================================================================
    // 2. CARVED DARK-OAK CATHEDRAL PEWS (pier-aligned, 100% clear of walkway & all 10 arches)
    // =========================================================================
    var pewW = 1.65;
    var pewSeatGeo = new THREE.BoxGeometry(pewW, 0.06, 0.42);
    var pewBackGeo = new THREE.BoxGeometry(pewW, 0.56, 0.055);
    var pewTopRailGeo = new THREE.BoxGeometry(pewW + 0.06, 0.065, 0.085);
    var pewKneelerGeo = new THREE.BoxGeometry(pewW - 0.14, 0.04, 0.16);
    var pewApronGeo = new THREE.BoxGeometry(pewW - 0.08, 0.16, 0.04);

    // Carved Gothic bench end with poppyhead finial (ExtrudeGeometry)
    var endShape = new THREE.Shape();
    endShape.moveTo(-0.26, 0);
    endShape.lineTo(0.26, 0);
    endShape.lineTo(0.24, 0.46);
    endShape.lineTo(0.18, 0.96);
    endShape.quadraticCurveTo(0.08, 1.18, 0, 1.24);
    endShape.quadraticCurveTo(-0.08, 1.18, -0.18, 0.96);
    endShape.lineTo(-0.24, 0.46);
    endShape.closePath();
    var pewEndGeo = new THREE.ExtrudeGeometry(endShape, { depth: 0.065, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2 });
    pewEndGeo.rotateY(Math.PI / 2);
    pewEndGeo.translate(-0.0325, 0, 0);

    // Soft contact AO decal under each pew
    var pewAoCanvas = document.createElement('canvas'); pewAoCanvas.width = 64; pewAoCanvas.height = 64;
    var pax = pewAoCanvas.getContext('2d');
    var pag = pax.createRadialGradient(32, 32, 6, 32, 32, 31);
    pag.addColorStop(0, 'rgba(6,7,10,0.52)');
    pag.addColorStop(0.65, 'rgba(6,7,10,0.22)');
    pag.addColorStop(1, 'rgba(6,7,10,0)');
    pax.fillStyle = pag; pax.fillRect(0, 0, 64, 64);
    var pewAoMat = new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(pewAoCanvas), transparent: true, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -1
    });
    var pewAoGeo = new THREE.PlaneGeometry(pewW + 0.35, 0.92);

    var pewZs = [-8.6, -10.6, -18.2, -20.2, -27.8, -29.8, -37.4, -39.4];
    pewZs.forEach(function (pz) {
      sides.forEach(function (side) {
        var px = side * 3.45; // spans x in [+-2.62, +-4.28]: leaves 5.24m central walkway & all side arches clear!
        var pg = new THREE.Group();
        pg.position.set(px, 0, pz);

        var seat = new THREE.Mesh(pewSeatGeo, oakMat);
        seat.position.set(0, 0.46, 0);
        seat.castShadow = true; seat.receiveShadow = true;
        pg.add(seat);

        var apron = new THREE.Mesh(pewApronGeo, oakMat);
        apron.position.set(0, 0.36, -0.17);
        apron.castShadow = true;
        pg.add(apron);

        // Backrest on the +Z side so visitors sitting face the back wall (-Z)
        var back = new THREE.Mesh(pewBackGeo, oakMat);
        back.position.set(0, 0.74, 0.19);
        back.rotation.x = -0.12;
        back.castShadow = true; back.receiveShadow = true;
        pg.add(back);

        var rail = new THREE.Mesh(pewTopRailGeo, oakMat);
        rail.position.set(0, 1.03, 0.22);
        rail.castShadow = true;
        pg.add(rail);

        var kn = new THREE.Mesh(pewKneelerGeo, oakMat);
        kn.position.set(0, 0.14, 0.28);
        kn.receiveShadow = true;
        pg.add(kn);

        [-pewW / 2, pewW / 2].forEach(function (ex) {
          var endM = new THREE.Mesh(pewEndGeo, oakMat);
          endM.position.set(ex, 0, 0.02);
          endM.castShadow = true; endM.receiveShadow = true;
          pg.add(endM);
        });

        var ao = new THREE.Mesh(pewAoGeo, pewAoMat);
        ao.rotation.x = -Math.PI / 2;
        ao.position.set(0, 0.015, 0.04);
        ao.raycast = function () {};
        pg.add(ao);

        group.add(pg);
      });
    });

    // =========================================================================
    // 3. WROUGHT-IRON WALL SCONCES WITH FLICKERING CANDLES
    // =========================================================================
    var backplateGeo = new THREE.BoxGeometry(0.05, 0.56, 0.16);
    var armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.12, 0),
      new THREE.Vector3(0.16, -0.14, 0),
      new THREE.Vector3(0.30, -0.02, 0),
      new THREE.Vector3(0.34, 0.08, 0)
    ]);
    var armGeo = new THREE.TubeGeometry(armCurve, 12, 0.016, 6, false);
    var dripPanGeo = new THREE.CylinderGeometry(0.095, 0.065, 0.028, 12);
    var candleGeo = new THREE.CylinderGeometry(0.028, 0.032, 0.28, 10);
    var candleMat = new THREE.MeshStandardMaterial({
      color: 0xf4ead2, roughness: 0.55, metalness: 0.0,
      emissive: 0x3a2008, emissiveIntensity: 0.35
    });
    var flameGeo = new THREE.SphereGeometry(0.028, 8, 8);
    flameGeo.scale(0.85, 2.1, 0.85);
    var flameMat = new THREE.MeshBasicMaterial({ color: 0xffd278, toneMapped: false });

    var flames = [];
    var halos = [];
    var candleLights = [];

    pierZ.forEach(function (pz, pIdx) {
      sides.forEach(function (side, sIdx) {
        var inward = -side; // points toward nave centre
        var sg = new THREE.Group();
        sg.position.set(side * 4.42, 3.15, pz);
        if (inward < 0) sg.rotation.y = Math.PI; // local +X always faces nave centre

        var bp = new THREE.Mesh(backplateGeo, ironMat);
        bp.castShadow = true;
        sg.add(bp);

        var arm = new THREE.Mesh(armGeo, ironMat);
        arm.castShadow = true;
        sg.add(arm);

        var pan = new THREE.Mesh(dripPanGeo, ironMat);
        pan.position.set(0.34, 0.095, 0);
        sg.add(pan);

        var candle = new THREE.Mesh(candleGeo, candleMat);
        candle.position.set(0.34, 0.24, 0);
        sg.add(candle);

        var flame = new THREE.Mesh(flameGeo, flameMat);
        flame.position.set(0.34, 0.43, 0);
        flame.raycast = function () {};
        sg.add(flame);
        flames.push({ mesh: flame, phase: pIdx * 1.9 + sIdx * 3.1 });

        if (glowTex) {
          var hMat = new THREE.SpriteMaterial({
            map: glowTex, color: 0xffa638, transparent: true, opacity: 0.58,
            blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
          });
          var halo = new THREE.Sprite(hMat);
          halo.position.set(0.34, 0.43, 0);
          halo.scale.set(0.85, 0.85, 1);
          halo.raycast = function () {};
          sg.add(halo);
          halos.push({ sprite: halo, phase: pIdx * 1.9 + sIdx * 3.1 });
        }

        group.add(sg);
      });

      // 4 warm amber PointLights down the nave (alternating left/right piers for rich warm-vs-cool contrast & high FPS)
      var lSide = (pIdx % 2 === 0) ? -1 : 1;
      var pl = new THREE.PointLight(0xffa844, 3.0, 19, 1.75);
      pl.position.set(lSide * 3.75, 3.55, pz);
      scene.add(pl);
      candleLights.push({ light: pl, base: 3.0, phase: pIdx * 2.3 });
    });


    // =========================================================================
    // 5. GRAND TWO-TIER GOTHIC WROUGHT-IRON & BRASS NAVE CHANDELIERS + VAULT BOSSES
    // =========================================================================
    var giltBossMat = new THREE.MeshStandardMaterial({
      color: 0xe0bc54, metalness: 0.88, roughness: 0.22, envMapIntensity: 1.85,
      emissive: 0x2a1c04, emissiveIntensity: 0.25
    });
    var brassDetailMat = new THREE.MeshStandardMaterial({
      color: 0xd8b256, metalness: 0.88, roughness: 0.24, envMapIntensity: 1.75
    });
    var waxMat = new THREE.MeshStandardMaterial({ color: 0xf7eed8, roughness: 0.55 });
    var flameBasicMat = new THREE.MeshBasicMaterial({ color: 0xfff2c6, toneMapped: false });

    // Gilded Gothic ornamental vault bosses along the central nave spine
    var bossGeo = new THREE.OctahedronGeometry(0.28, 1);
    [-4.8, -9.6, -14.4, -19.2, -24.0, -28.8, -33.6, -38.4, -43.2].forEach(function (bz) {
      var boss = new THREE.Mesh(bossGeo, giltBossMat);
      boss.scale.set(1.2, 0.55, 1.2);
      boss.position.set(0, 15.65, bz);
      group.add(boss);
    });

    // 4 Grand two-tier Gothic ring chandeliers suspended from the central vault bosses
    var naveChZs = [-9.6, -19.2, -28.8, -38.4];
    var ringBigGeo = new THREE.TorusGeometry(1.42, 0.048, 8, 28);
    var ringTopGeo = new THREE.TorusGeometry(0.84, 0.036, 8, 22);
    var chChainGeo = new THREE.CylinderGeometry(0.022, 0.022, 8.2, 6);
    var chStemGeo = new THREE.CylinderGeometry(0.032, 0.045, 1.65, 8);
    var chCupGeo = new THREE.CylinderGeometry(0.055, 0.035, 0.055, 8);
    var chWaxGeo = new THREE.CylinderGeometry(0.026, 0.030, 0.24, 6);
    var chFlameGeo = new THREE.SphereGeometry(0.034, 6, 6);

    naveChZs.forEach(function (cz, idx) {
      var chY = 7.45;
      var cg = new THREE.Group();
      cg.position.set(0, chY, cz);

      // Suspension chain up to vault boss (y = 15.65)
      var chain = new THREE.Mesh(chChainGeo, ironMat);
      chain.position.y = 4.1;
      cg.add(chain);

      // Central wrought-iron & brass finial stem
      var stem = new THREE.Mesh(chStemGeo, ironMat);
      stem.position.y = 0.55;
      cg.add(stem);
      var finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), brassDetailMat);
      finial.scale.set(0.9, 1.6, 0.9);
      finial.position.y = -0.35;
      cg.add(finial);

      // Lower coronet ring (8 candles) + brass accent band
      var rBig = new THREE.Mesh(ringBigGeo, ironMat);
      rBig.rotation.x = Math.PI / 2;
      cg.add(rBig);
      var rBigGold = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.018, 6, 28), brassDetailMat);
      rBigGold.rotation.x = Math.PI / 2;
      rBigGold.position.y = 0.045;
      cg.add(rBigGold);

      // Upper crown ring (4 candles)
      var rTop = new THREE.Mesh(ringTopGeo, ironMat);
      rTop.rotation.x = Math.PI / 2;
      rTop.position.y = 0.85;
      cg.add(rTop);

      // 4 diagonal wrought-iron suspension chains from stem to lower ring
      for (var s = 0; s < 4; s++) {
        var sa = s * Math.PI / 2 + Math.PI / 4;
        var strut = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.98, 5), ironMat);
        strut.position.set(Math.cos(sa) * 0.70, 0.72, Math.sin(sa) * 0.70);
        strut.rotation.z = Math.cos(sa) * 0.74;
        strut.rotation.x = -Math.sin(sa) * 0.74;
        cg.add(strut);
      }

      function addChCandle(cx, cy, czOff, phase) {
        var cup = new THREE.Mesh(chCupGeo, brassDetailMat);
        cup.position.set(cx, cy + 0.04, czOff);
        cg.add(cup);
        var wax = new THREE.Mesh(chWaxGeo, waxMat);
        wax.position.set(cx, cy + 0.17, czOff);
        cg.add(wax);
        var fl = new THREE.Mesh(chFlameGeo, flameBasicMat);
        fl.scale.set(0.85, 2.0, 0.85);
        fl.position.set(cx, cy + 0.32, czOff);
        fl.raycast = function () {};
        cg.add(fl);
        flames.push({ mesh: fl, phase: phase });
      }

      for (var c1 = 0; c1 < 8; c1++) {
        var a1 = c1 * Math.PI / 4;
        addChCandle(Math.cos(a1) * 1.42, 0, Math.sin(a1) * 1.42, idx * 3.1 + c1 * 0.9);
      }
      for (var c2 = 0; c2 < 4; c2++) {
        var a2 = c2 * Math.PI / 2 + Math.PI / 4;
        addChCandle(Math.cos(a2) * 0.84, 0.85, Math.sin(a2) * 0.84, idx * 2.7 + c2 * 1.4);
      }

      if (glowTex) {
        var chHalo = new THREE.Sprite(new THREE.SpriteMaterial({
          map: glowTex, color: 0xffcf78, transparent: true, opacity: 0.44,
          blending: THREE.AdditiveBlending, depthWrite: false
        }));
        chHalo.position.set(0, 0.42, 0);
        chHalo.scale.set(4.4, 3.0, 1);
        chHalo.raycast = function () {};
        cg.add(chHalo);
      }

      group.add(cg);

      // Warm golden chandelier light bathing the limestone piers, oak pews & marble floor
      var chLight = new THREE.PointLight(0xffbe68, 13.5, 25, 1.7);
      chLight.position.set(0, chY - 0.1, cz);
      scene.add(chLight);
      candleLights.push({ light: chLight, base: 13.5, phase: idx * 1.9 + 0.5 });
    });

    // =========================================================================
    // 6. SANCTUARY PORTAL FLANKING BRASS CANDELABRA & RUBY SANCTUARY LAMP
    // =========================================================================
    [-3.35, 3.35].forEach(function (sx, si) {
      var sg = new THREE.Group();
      sg.position.set(sx, 0, -46.95);
      var base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 0.24, 10), brassDetailMat);
      base.position.y = 0.12; sg.add(base);
      var shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.055, 1.95, 10), brassDetailMat);
      shaft.position.y = 1.18; sg.add(shaft);
      var knop = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), giltBossMat);
      knop.position.y = 1.45; sg.add(knop);
      var bar = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.045, 0.045), brassDetailMat);
      bar.position.y = 2.15; sg.add(bar);
      [-0.32, -0.16, 0, 0.16, 0.32].forEach(function (ox, oi) {
        var cY = 2.18 + (oi === 2 ? 0.14 : (oi === 1 || oi === 3 ? 0.06 : 0));
        var cup = new THREE.Mesh(chCupGeo, brassDetailMat);
        cup.position.set(ox, cY, 0); sg.add(cup);
        var wax = new THREE.Mesh(chWaxGeo, waxMat);
        wax.position.set(ox, cY + 0.13, 0); sg.add(wax);
        var fl = new THREE.Mesh(chFlameGeo, flameBasicMat);
        fl.scale.set(0.85, 2.0, 0.85);
        fl.position.set(ox, cY + 0.28, 0);
        fl.raycast = function () {};
        sg.add(fl);
        flames.push({ mesh: fl, phase: si * 4.1 + oi * 1.1 });
      });
      if (glowTex) {
        var sGlow = new THREE.Sprite(new THREE.SpriteMaterial({
          map: glowTex, color: 0xffd078, transparent: true, opacity: 0.48,
          blending: THREE.AdditiveBlending, depthWrite: false
        }));
        sGlow.position.set(0, 2.48, 0);
        sGlow.scale.set(1.65, 1.35, 1);
        sGlow.raycast = function () {};
        sg.add(sGlow);
      }
      group.add(sg);
    });

    // Hanging Ruby-Glass Sanctuary Lamp suspended under the North Sanctuary Portal Arch
    (function addSanctuaryLamp() {
      var lg = new THREE.Group();
      lg.position.set(0, 6.25, -47.45);
      var chain = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 2.6, 6), brassDetailMat);
      chain.position.y = 1.35; lg.add(chain);
      var rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.024, 8, 18), giltBossMat);
      rim.rotation.x = Math.PI / 2; lg.add(rim);
      var rubyGlass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.17, 0.11, 0.30, 12),
        new THREE.MeshBasicMaterial({ color: 0xff3b2f, toneMapped: false })
      );
      rubyGlass.position.y = -0.08; lg.add(rubyGlass);
      if (glowTex) {
        var rGlow = new THREE.Sprite(new THREE.SpriteMaterial({
          map: glowTex, color: 0xff4c38, transparent: true, opacity: 0.56,
          blending: THREE.AdditiveBlending, depthWrite: false
        }));
        rGlow.position.y = -0.05;
        rGlow.scale.set(1.9, 1.9, 1);
        rGlow.raycast = function () {};
        lg.add(rGlow);
      }
      group.add(lg);
      var rLight = new THREE.PointLight(0xff6b48, 5.0, 14, 1.8);
      rLight.position.set(0, 6.1, -47.2);
      scene.add(rLight);
      candleLights.push({ light: rLight, base: 5.0, phase: 4.7 });
    })();

    // Grounded Contact AO shadow strips under every oak pew so they sit solidly on the marble floor
    (function addPewContactAO() {
      var pc = document.createElement('canvas'); pc.width = 64; pc.height = 64;
      var px = pc.getContext('2d');
      var pg = px.createRadialGradient(32, 32, 6, 32, 32, 30);
      pg.addColorStop(0, 'rgba(8,6,4,0.68)');
      pg.addColorStop(0.6, 'rgba(8,6,4,0.30)');
      pg.addColorStop(1, 'rgba(8,6,4,0)');
      px.fillStyle = pg; px.fillRect(0, 0, 64, 64);
      var pewAoMat = new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(pc), transparent: true, depthWrite: false,
        polygonOffset: true, polygonOffsetFactor: -1
      });
      var pewAoGeo = new THREE.PlaneGeometry(3.2, 1.35);
      [-5.5, -8.5, -14.5, -17.5, -23.5, -26.5, -32.5, -35.5, -41.5, -44.5].forEach(function (pz) {
        [-3.0, 3.0].forEach(function (pxPos) {
          var m = new THREE.Mesh(pewAoGeo, pewAoMat);
          m.rotation.x = -Math.PI / 2;
          m.position.set(pxPos, 0.011, pz);
          m.raycast = function () {};
          group.add(m);
        });
      });
    })();

    function update(t) {
      for (var i = 0; i < flames.length; i++) {
        var f = flames[i];
        var flick = 1.0 + Math.sin(t * 7.3 + f.phase) * 0.08 + Math.sin(t * 13.7 + f.phase * 1.7) * 0.05;
        f.mesh.scale.set(0.85 * flick, 2.1 * (0.94 + (flick - 1) * 1.5), 0.85 * flick);
      }
      for (var j = 0; j < halos.length; j++) {
        var h = halos[j];
        var hf = 1.0 + Math.sin(t * 6.8 + h.phase) * 0.09 + Math.sin(t * 15.1 + h.phase) * 0.05;
        h.sprite.scale.set(0.88 * hf, 0.88 * hf, 1);
        h.sprite.material.opacity = 0.54 + (hf - 1.0) * 0.5;
      }
      for (var k = 0; k < candleLights.length; k++) {
        var cl = candleLights[k];
        var lf = 1.0 + Math.sin(t * 6.2 + cl.phase) * 0.07 + Math.sin(t * 11.9 + cl.phase * 1.4) * 0.04;
        cl.light.intensity = cl.base * lf;
      }
    }

    return { update: update };
  };
})(window);

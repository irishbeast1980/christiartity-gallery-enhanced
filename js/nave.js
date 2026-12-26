// js/nave.js — ChristiARTity Enhanced Gothic Cathedral Nave
(function () {
  var CG = window.CG = window.CG || {}, T = CG.textures;

  CG.buildWorld = function (scene, data) {
    var motes, moteCount = 500, godRays = [], candles = [], doorOpen = false, doorT = 0, doorLeaves = [],
      quality = 'high';

    // Base cool-stone lighting (refined further in look.js)
    var hemi = new THREE.HemisphereLight(0xcfd6e0, 0x4c4f54, 0.95); scene.add(hemi);
    scene.add(new THREE.AmbientLight(0xc8ced6, 0.35));
    var dir = new THREE.DirectionalLight(0xdce2ec, 0.75); dir.position.set(4, 28, -18); scene.add(dir);
    var pL1 = new THREE.PointLight(0xffe4b8, 0.55, 22); pL1.position.set(0, 5.5, -47.2); scene.add(pL1);
    scene.fog = new THREE.FogExp2(0x888d94, 0.005);
    scene.background = new THREE.Color(0x7c8188);

    // Textures & Materials
    var stoneTex = T.makeStone(), stoneBump = T.makeStoneBump(), floorTex = T.makeFloor(), woodTex = T.makeWood();
    stoneTex.repeat.set(2, 2);
    stoneBump.repeat.set(2, 2);

    var wallStoneTex = T.makeStone(); wallStoneTex.repeat.set(1.5, 2.2);
    var wallStoneBump = T.makeStoneBump(); wallStoneBump.repeat.set(1.5, 2.2);

    var vaultStoneTex = T.makeStone(); vaultStoneTex.repeat.set(3, 3);
    var vaultStoneBump = T.makeStoneBump(); vaultStoneBump.repeat.set(3, 3);

    floorTex.repeat.set(6, 16);

    var stoneMat = new THREE.MeshStandardMaterial({
      map: wallStoneTex, bumpMap: wallStoneBump, bumpScale: 0.045, roughness: 0.88, color: 0xc8ccd0
    });
    var trimStoneMat = new THREE.MeshStandardMaterial({
      map: stoneTex, bumpMap: stoneBump, bumpScale: 0.035, roughness: 0.84, color: 0xd4d8dc
    });
    var ribStoneMat = new THREE.MeshStandardMaterial({
      map: stoneTex, bumpMap: stoneBump, bumpScale: 0.03, roughness: 0.82, color: 0xb4b8be
    });
    var vaultStoneMat = new THREE.MeshStandardMaterial({
      map: vaultStoneTex, bumpMap: vaultStoneBump, bumpScale: 0.04, roughness: 0.90,
      color: 0xc4c8ce, side: THREE.DoubleSide
    });
    var floorMat = new THREE.MeshStandardMaterial({
      map: floorTex, roughness: 0.78, color: 0xb8bcc0
    });
    var woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.7 });
    var ironMat = new THREE.MeshStandardMaterial({ color: 0x2a2a2c, metalness: 0.8, roughness: 0.4 });
    var glowTex = T.makeGlow(), moteTex = T.makeMote();

    function box(w, h, d, mat) { return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); }
    function plane(w, h, mat) { return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); }

    // True two-center pointed Gothic arch height profile: s in [0, 1] (0=crown, 1=springing)
    function gothicArchH(s) {
      var R = 1.45; // curvature radius in normalized half-span units (>1 gives true pointed cusp)
      var d = R - 1.0;
      var maxY = Math.sqrt(R * R - d * d);
      var x = Math.min(1, Math.max(0, s)) + d;
      var val = R * R - x * x;
      return val > 0 ? Math.sqrt(val) / maxY : 0;
    }

    // Build array of 2D points along a pointed Gothic arch from u=-hw to u=+hw
    function pointedArchPts(hw, springY, rise, segs) {
      var pts = [];
      for (var i = 0; i <= segs; i++) {
        var frac = -1 + 2 * (i / segs); // -1 .. +1
        var u = frac * hw;
        var y = springY + rise * gothicArchH(Math.abs(frac));
        pts.push({ u: u, y: y });
      }
      return pts;
    }

    // Floors (clickable for floor click-to-walk)
    var floorMeshes = [];
    var porchFloor = plane(6, 6, floorMat);
    porchFloor.rotation.x = -Math.PI / 2; porchFloor.position.set(0, 0, 3); porchFloor.userData.isFloor = true; scene.add(porchFloor);
    floorMeshes.push(porchFloor);
    var naveFloor = plane(18, 48, floorMat);
    naveFloor.rotation.x = -Math.PI / 2; naveFloor.position.set(0, 0, -24); naveFloor.userData.isFloor = true; scene.add(naveFloor);
    floorMeshes.push(naveFloor);

    // Porch walls & ceiling
    var pw = box(0.4, 8, 6, stoneMat); pw.position.set(-3.2, 4, 3); scene.add(pw);
    pw = box(0.4, 8, 6, stoneMat); pw.position.set(3.2, 4, 3); scene.add(pw);
    // Porch outer wall (z=6.2) is now the Best Sellers chapel portal — built in section 5b below.
    var pc = plane(6, 6, stoneMat); pc.rotation.x = Math.PI / 2; pc.position.set(0, 8, 3); scene.add(pc);

    // Porch back wall (z=0) with pointed oak entrance door
    var bwL = box(1.6, 8, 0.4, stoneMat); bwL.position.set(-2.2, 4, 0); scene.add(bwL);
    var bwR = box(1.6, 8, 0.4, stoneMat); bwR.position.set(2.2, 4, 0); scene.add(bwR);
    var bwTop = box(2.8, 2, 0.4, stoneMat); bwTop.position.set(0, 7, 0); scene.add(bwTop);
    var archCurve = new THREE.CatmullRomCurve3(pointedArchPts(1.4, 5.8, 1.8, 14).map(function (p) {
      return new THREE.Vector3(p.u, p.y, 0);
    }));
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(archCurve, 20, 0.16, 8, false), trimStoneMat));

    // Oak double door (kept intact)
    var doorGroup = new THREE.Group(); doorGroup.position.set(0, 0, 0); scene.add(doorGroup);
    var leafL = new THREE.Group(), leafR = new THREE.Group();
    var dl = box(1.3, 6, 0.12, woodMat); dl.position.set(0.65, 3, 0); leafL.add(dl);
    var dr = box(1.3, 6, 0.12, woodMat); dr.position.set(-0.65, 3, 0); leafR.add(dr);
    for (var i = 0; i < 3; i++) {
      var sL = box(1.1, 0.08, 0.14, ironMat); sL.position.set(0.65, 1.5 + i * 2, 0.01); leafL.add(sL);
      var sR = box(1.1, 0.08, 0.14, ironMat); sR.position.set(-0.65, 1.5 + i * 2, 0.01); leafR.add(sR);
    }
    leafL.position.set(-1.4, 0, 0); leafR.position.set(1.4, 0, 0);
    doorGroup.add(leafL); doorGroup.add(leafR);
    doorLeaves = [{ g: leafL, sign: 1 }, { g: leafR, sign: -1 }];

    // =========================================================================
    // 1. NAVE SIDE WALLS WITH 10 POINTED GOTHIC SIDE ARCHES (5 left, 5 right)
    // =========================================================================
    var wallH = 14;
    var leftOpenings = [-4.8, -14.4, -24, -33.6, -43.2];
    var rightOpenings = [-4.8, -14.4, -24, -33.6, -43.2];
    var doorW = 3.2, doorHW = doorW / 2;
    var archSpringY = 4.2, archRise = 2.4, archApexY = archSpringY + archRise; // pointed apex at y=6.6

    // Reusable pointed-arch spandrel wall geometry (solid stone above the pointed arch cutout)
    var spandrelShape = new THREE.Shape();
    var spPts = pointedArchPts(doorHW, archSpringY, archRise, 18);
    spandrelShape.moveTo(spPts[0].u, spPts[0].y);
    for (var si = 1; si < spPts.length; si++) spandrelShape.lineTo(spPts[si].u, spPts[si].y);
    spandrelShape.lineTo(doorHW, wallH);
    spandrelShape.lineTo(-doorHW, wallH);
    spandrelShape.closePath();
    var spandrelGeo = new THREE.ExtrudeGeometry(spandrelShape, { depth: 0.52, bevelEnabled: false });
    spandrelGeo.translate(0, 0, -0.26);
    // Normalize spandrel UVs so stone blocks match wall scale
    (function () {
      var uv = spandrelGeo.attributes.uv, pos = spandrelGeo.attributes.position;
      for (var k = 0; k < pos.count; k++) {
        uv.setXY(k, pos.getX(k) * 0.25, pos.getY(k) * 0.25);
      }
      uv.needsUpdate = true;
    })();

    // Reusable moulded stone archivolt geometries (two stepped Gothic orders + outer hood mould)
    function makeArchivoltGeo(hw, springY, rise, radius) {
      var pts = pointedArchPts(hw, springY, rise, 20).map(function (p) {
        return new THREE.Vector3(0, p.y, p.u);
      });
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, radius, 8, false);
    }
    var innerArchGeo = makeArchivoltGeo(doorHW - 0.04, archSpringY, archRise - 0.04, 0.11);
    var outerArchGeo = makeArchivoltGeo(doorHW + 0.16, archSpringY, archRise + 0.18, 0.13);
    var hoodArchGeo = makeArchivoltGeo(doorHW + 0.34, archSpringY + 0.06, archRise + 0.34, 0.075);

    var jambShaftGeo = new THREE.CylinderGeometry(0.11, 0.12, archSpringY - 0.45, 10);
    var jambOuterShaftGeo = new THREE.CylinderGeometry(0.08, 0.09, archSpringY - 0.45, 8);
    var jambPlinthGeo = new THREE.BoxGeometry(0.56, 0.45, 0.44);
    var jambCapBellGeo = new THREE.CylinderGeometry(0.21, 0.12, 0.28, 10);
    var jambAbacusGeo = new THREE.BoxGeometry(0.62, 0.14, 0.48);

    function addPointedSideArch(x, oz) {
      var inward = x < 0 ? 1 : -1;

      // Solid stone spandrel above the pointed arch (rotated so shape X runs along world Z)
      var sp = new THREE.Mesh(spandrelGeo, stoneMat);
      sp.rotation.y = Math.PI / 2;
      sp.position.set(x, 0, oz);
      scene.add(sp);

      // Stepped Gothic stone archivolts on the nave face & reveal
      var aInner = new THREE.Mesh(innerArchGeo, trimStoneMat);
      aInner.position.set(x + inward * 0.16, 0, oz);
      scene.add(aInner);

      var aOuter = new THREE.Mesh(outerArchGeo, ribStoneMat);
      aOuter.position.set(x + inward * 0.26, 0, oz);
      scene.add(aOuter);

      var aHood = new THREE.Mesh(hoodArchGeo, trimStoneMat);
      aHood.position.set(x + inward * 0.32, 0, oz);
      scene.add(aHood);

      // Room-side inner archivolt so the arch looks finished from inside the side room too
      var aBack = new THREE.Mesh(innerArchGeo, trimStoneMat);
      aBack.position.set(x - inward * 0.18, 0, oz);
      scene.add(aBack);

      // Engaged jamb piers, plinth bases, and carved bell capitals at z = oz ± doorHW
      for (var s = -1; s <= 1; s += 2) {
        var jz = oz + s * (doorHW + 0.04);
        var plinth = new THREE.Mesh(jambPlinthGeo, ribStoneMat);
        plinth.position.set(x + inward * 0.10, 0.225, jz);
        scene.add(plinth);

        var shaft = new THREE.Mesh(jambShaftGeo, trimStoneMat);
        shaft.position.set(x + inward * 0.16, 0.45 + (archSpringY - 0.45) / 2, jz);
        scene.add(shaft);

        var outerShaft = new THREE.Mesh(jambOuterShaftGeo, ribStoneMat);
        outerShaft.position.set(x + inward * 0.28, 0.45 + (archSpringY - 0.45) / 2, jz + s * 0.14);
        scene.add(outerShaft);

        var bell = new THREE.Mesh(jambCapBellGeo, trimStoneMat);
        bell.position.set(x + inward * 0.16, archSpringY - 0.14, jz);
        scene.add(bell);

        var abacus = new THREE.Mesh(jambAbacusGeo, ribStoneMat);
        abacus.position.set(x + inward * 0.12, archSpringY + 0.03, jz);
        scene.add(abacus);
      }
    }

    function buildSideWall(x, openings) {
      var prevZ = 0;
      var sorted = openings.slice().sort(function (a, b) { return b - a; }); // 0 down to -48
      for (var i = 0; i < sorted.length; i++) {
        var oz = sorted[i];
        var gapNear = oz + doorHW; // closer to z=0
        var gapFar = oz - doorHW;  // closer to z=-48
        var segLen = prevZ - gapNear;
        if (segLen > 0.1) {
          var w = box(0.5, wallH, segLen, stoneMat);
          w.position.set(x, wallH / 2, (prevZ + gapNear) / 2);
          scene.add(w);
        }
        addPointedSideArch(x, oz);
        prevZ = gapFar;
      }
      var lastLen = prevZ - (-48);
      if (lastLen > 0.1) {
        var wl = box(0.5, wallH, lastLen, stoneMat);
        wl.position.set(x, wallH / 2, (prevZ - 48) / 2);
        scene.add(wl);
      }
    }
    buildSideWall(-9, leftOpenings);
    buildSideWall(9, rightOpenings);

    // Nave front wall segments (z=0) + upper gable enclosing the vault
    var nfL = box(6, wallH, 0.5, stoneMat); nfL.position.set(-6, wallH / 2, 0); scene.add(nfL);
    var nfR = box(6, wallH, 0.5, stoneMat); nfR.position.set(6, wallH / 2, 0); scene.add(nfR);
    var nfTop = box(6.5, wallH - 8, 0.5, stoneMat); nfTop.position.set(0, 8 + (wallH - 8) / 2, 0); scene.add(nfTop);
    var nfGable = box(18.6, 7.2, 0.5, stoneMat); nfGable.position.set(0, wallH + 3.6, 0); scene.add(nfGable);

    // Back wall (z=-48) with pointed Festive portal & upper gable enclosing the vault
    var portalW = 6, portalH = 7.2, portalRise = 3.2;
    var bkL = box(6, wallH, 0.5, stoneMat); bkL.position.set(-6, wallH / 2, -48); scene.add(bkL);
    var bkR = box(6, wallH, 0.5, stoneMat); bkR.position.set(6, wallH / 2, -48); scene.add(bkR);
    // Pointed spandrel above back portal
    var pSpShape = new THREE.Shape();
    var pPts = pointedArchPts(portalW / 2, portalH, portalRise, 20);
    pSpShape.moveTo(pPts[0].u, pPts[0].y);
    for (var pi = 1; pi < pPts.length; pi++) pSpShape.lineTo(pPts[pi].u, pPts[pi].y);
    pSpShape.lineTo(portalW / 2, wallH);
    pSpShape.lineTo(-portalW / 2, wallH);
    pSpShape.closePath();
    var pSpGeo = new THREE.ExtrudeGeometry(pSpShape, { depth: 0.52, bevelEnabled: false });
    pSpGeo.translate(0, 0, -48.26);
    scene.add(new THREE.Mesh(pSpGeo, stoneMat));
    var bkGable = box(18.6, 7.2, 0.5, stoneMat); bkGable.position.set(0, wallH + 3.6, -48); scene.add(bkGable);

    // Ornate stepped Gothic archivolts around the featured back-wall portal
    for (var r = 0; r < 4; r++) {
      var hwR = portalW / 2 + r * 0.22;
      var riseR = portalRise + r * 0.24;
      var cPts = pointedArchPts(hwR, portalH, riseR, 24).map(function (p) {
        return new THREE.Vector3(p.u, p.y, -47.72 + r * 0.10);
      });
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cPts), 28, r === 0 ? 0.18 : 0.12, 8, false), r % 2 === 0 ? trimStoneMat : ribStoneMat));
    }
    // Portal jamb shafts
    for (var ps = -1; ps <= 1; ps += 2) {
      var pShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.22, portalH, 12), trimStoneMat);
      pShaft.position.set(ps * (portalW / 2 + 0.1), portalH / 2, -47.7);
      scene.add(pShaft);
      var pCap = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.28, 0.7), ribStoneMat);
      pCap.position.set(ps * (portalW / 2 + 0.1), portalH, -47.7);
      scene.add(pCap);
    }

    // Subtle warm sanctuary glow inside featured portal
    var glowSprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, color: 0xffe0b0, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    glowSprite.position.set(0, 4, -48.6); glowSprite.scale.set(5, 7.5, 1); glowSprite.raycast = function(){}; scene.add(glowSprite);

    // Great East Window (pointed lancet tracery, transparent outside arch)
    var gwTex = T.makeGreatWindow();
    var gwMat = new THREE.MeshBasicMaterial({ map: gwTex, transparent: true, alphaTest: 0.1, toneMapped: false });
    var gw = plane(6.4, 7.6, gwMat);
    gw.position.set(0, 15.1, -47.68);
    scene.add(gw);

    // =========================================================================
    // 2. SIDE AISLE STAINED-GLASS WINDOWS WITH RECESSED STONE FRAMES
    // =========================================================================
    var glassSeeds = 0;
    var winSillGeo = new THREE.BoxGeometry(0.28, 0.18, 2.25);
    var winFrameArchPts = pointedArchPts(1.02, 1.0, 1.85, 18).map(function (p) {
      return new THREE.Vector3(0, p.y, p.u);
    });
    var winFrameArchGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(winFrameArchPts), 20, 0.09, 6, false);

    function addGlassWindows(x, openings) {
      var inward = x < 0 ? 1 : -1;
      for (var i = 0; i < openings.length; i++) {
        var oz = openings[i];
        for (var j = 0; j < 2; j++) {
          var wz = oz + (j === 0 ? -2.95 : 2.95);
          var gt = T.makeGlass(glassSeeds++);
          var gm = new THREE.MeshBasicMaterial({ map: gt, transparent: true, alphaTest: 0.1, toneMapped: false });
          var gp = plane(2.0, 5.5, gm);
          gp.position.set(x + inward * 0.28, 9.5, wz);
          gp.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2;
          scene.add(gp);

          // Stone window sill & hood mould
          var sill = new THREE.Mesh(winSillGeo, trimStoneMat);
          sill.position.set(x + inward * 0.30, 6.72, wz);
          scene.add(sill);
          var hood = new THREE.Mesh(winFrameArchGeo, ribStoneMat);
          hood.position.set(x + inward * 0.32, 9.40, wz);
          scene.add(hood);
        }
      }
    }
    addGlassWindows(-9, leftOpenings);
    addGlassWindows(9, rightOpenings);

    // =========================================================================
    // 3. CLUSTERED NAVE PIERS & GOTHIC ARCADE (framed cleanly around the 5 bays)
    // =========================================================================
    // Bays: z = 0, -9.6, -19.2, -28.8, -38.4, -48.0 so every side arch (-4.8, -14.4, ...) is dead-center in its bay!
    var pierZ = [0, -9.6, -19.2, -28.8, -38.4, -48.0];
    var vaultSpringY = 13.0;
    var arcadeSpringY = 8.4;

    var pierCoreGeo = new THREE.CylinderGeometry(0.44, 0.48, vaultSpringY, 12);
    var shaftGeo = new THREE.CylinderGeometry(0.11, 0.11, vaultSpringY, 8);
    var plinthBotGeo = new THREE.BoxGeometry(1.55, 0.38, 1.55);
    var plinthTopGeo = new THREE.BoxGeometry(1.28, 0.26, 1.28);
    var midRingGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.18, 12);
    var capMainGeo = new THREE.CylinderGeometry(0.76, 0.50, 0.48, 12);
    var abacusMainGeo = new THREE.BoxGeometry(1.52, 0.22, 1.52);

    function addPier(px, pz) {
      var core = new THREE.Mesh(pierCoreGeo, stoneMat);
      core.position.set(px, vaultSpringY / 2, pz);
      scene.add(core);

      for (var a = 0; a < 8; a++) {
        var ang = a * Math.PI / 4;
        var sx = px + Math.cos(ang) * 0.48, sz = pz + Math.sin(ang) * 0.48;
        var sh = new THREE.Mesh(shaftGeo, trimStoneMat);
        sh.position.set(sx, vaultSpringY / 2, sz);
        scene.add(sh);
      }

      // Stepped moulded plinth base
      var pb = new THREE.Mesh(plinthBotGeo, ribStoneMat); pb.position.set(px, 0.19, pz); scene.add(pb);
      var pt = new THREE.Mesh(plinthTopGeo, trimStoneMat); pt.position.set(px, 0.51, pz); scene.add(pt);

      // Mid-shaft stone band ring (York Minster shaft ring)
      var ring = new THREE.Mesh(midRingGeo, ribStoneMat); ring.position.set(px, 4.4, pz); scene.add(ring);

      // Arcade-level moulded capital band
      var arcCap = new THREE.Mesh(capMainGeo, trimStoneMat); arcCap.position.set(px, arcadeSpringY - 0.1, pz); scene.add(arcCap);

      // Upper vault-springing capital & abacus
      var vCap = new THREE.Mesh(capMainGeo, trimStoneMat); vCap.position.set(px, vaultSpringY - 0.24, pz); scene.add(vCap);
      var vAb = new THREE.Mesh(abacusMainGeo, ribStoneMat); vAb.position.set(px, vaultSpringY + 0.05, pz); scene.add(vAb);
    }

    // Place full clustered piers at z = 0, -9.6, -19.2, -28.8, -38.4; use high stone corbels at z = -48.0 so the back-wall Best Sellers remain 100% unobstructed
    pierZ.forEach(function (pz) {
      if (pz <= -47.5) {
        for (var cs = -1; cs <= 1; cs += 2) {
          var corb = new THREE.Mesh(capMainGeo, trimStoneMat); corb.position.set(cs * 5, vaultSpringY - 0.24, -47.7); scene.add(corb);
          var cAb = new THREE.Mesh(abacusMainGeo, ribStoneMat); cAb.position.set(cs * 5, vaultSpringY + 0.05, -47.7); scene.add(cAb);
          var aCorb = new THREE.Mesh(capMainGeo, trimStoneMat); aCorb.position.set(cs * 5, arcadeSpringY + 0.15, -47.7); scene.add(aCorb);
        }
      } else {
        addPier(-5, pz);
        addPier(5, pz);
      }
    });

    // Pointed Gothic arcade arches & spandrels between piers along x = -5 and x = +5
    var bayLen = 9.6;
    var arcHW = bayLen / 2 - 0.42;
    var arcRise = 4.0;
    var arcSpShape = new THREE.Shape();
    var arcPts = pointedArchPts(arcHW, arcadeSpringY, arcRise, 22);
    arcSpShape.moveTo(arcPts[0].u, arcPts[0].y);
    for (var ai = 1; ai < arcPts.length; ai++) arcSpShape.lineTo(arcPts[ai].u, arcPts[ai].y);
    arcSpShape.lineTo(arcHW, vaultSpringY + 0.2);
    arcSpShape.lineTo(-arcHW, vaultSpringY + 0.2);
    arcSpShape.closePath();
    var arcSpGeo = new THREE.ExtrudeGeometry(arcSpShape, { depth: 0.65, bevelEnabled: false });
    arcSpGeo.translate(0, 0, -0.325);
    (function () {
      var uv = arcSpGeo.attributes.uv, pos = arcSpGeo.attributes.position;
      for (var k = 0; k < pos.count; k++) uv.setXY(k, pos.getX(k) * 0.22, pos.getY(k) * 0.22);
      uv.needsUpdate = true;
    })();
    var arcMouldGeo = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(arcPts.map(function (p) { return new THREE.Vector3(0, p.y, p.u); })),
      26, 0.16, 8, false
    );

    for (var bi = 0; bi < pierZ.length - 1; bi++) {
      var midZ = (pierZ[bi] + pierZ[bi + 1]) / 2;
      for (var sideX = -5; sideX <= 5; sideX += 10) {
        var spM = new THREE.Mesh(arcSpGeo, stoneMat);
        spM.rotation.y = Math.PI / 2;
        spM.position.set(sideX, 0, midZ);
        scene.add(spM);

        var am1 = new THREE.Mesh(arcMouldGeo, trimStoneMat);
        am1.position.set(sideX + (sideX < 0 ? 0.30 : -0.30), 0, midZ);
        scene.add(am1);
        var am2 = new THREE.Mesh(arcMouldGeo, ribStoneMat);
        am2.position.set(sideX - (sideX < 0 ? 0.30 : -0.30), 0, midZ);
        scene.add(am2);
      }
    }

    // =========================================================================
    // 4. PROPER ARCHED QUADRIPARTITE GOTHIC STONE VAULTING (NAVE + SIDE AISLES)
    // =========================================================================
    var vaultRise = 6.2; // rises from y=13.0 to pointed crown at y=19.2 (boss at 19.5)

    // Exact continuous quadripartite ribbed vault height at normalized (u, v) in [-1, 1]^2
    function vaultHeight(u, v) {
      var d = Math.abs(u), e = Math.abs(v);
      var yDiag = function (s) { return vaultSpringY + vaultRise * 1.05 * gothicArchH(s); };
      var yLongRidge = function (s) { return vaultSpringY + vaultRise * (1.0 + 0.05 * (1 - s * s)); };
      var yTransRidge = function (s) { return vaultSpringY + vaultRise * (0.86 + 0.19 * gothicArchH(s)); };
      if (e >= d) {
        var alpha = e > 1e-5 ? d / e : 0;
        var a = yLongRidge(e), b = yDiag(e);
        return a + (b - a) * (1 - gothicArchH(alpha));
      } else {
        var beta = d > 1e-5 ? e / d : 0;
        var a2 = yTransRidge(d), b2 = yDiag(d);
        return a2 + (b2 - a2) * (1 - gothicArchH(beta));
      }
    }

    // Build reusable curved stone vault bay BufferGeometry
    function makeVaultBayGeometry(spanX, spanZ, segs) {
      var geo = new THREE.BufferGeometry();
      var verts = [], uvs = [], indices = [];
      for (var iz = 0; iz <= segs; iz++) {
        var v = -1 + 2 * (iz / segs);
        for (var ix = 0; ix <= segs; ix++) {
          var u = -1 + 2 * (ix / segs);
          verts.push(u * (spanX / 2), vaultHeight(u, v), v * (spanZ / 2));
          uvs.push((u + 1) * 1.5, (v + 1) * 1.5);
        }
      }
      var row = segs + 1;
      for (var iz2 = 0; iz2 < segs; iz2++) {
        for (var ix2 = 0; ix2 < segs; ix2++) {
          var a = iz2 * row + ix2;
          var b = a + 1;
          var c = a + row;
          var d = c + 1;
          // Winding facing downward into the nave
          indices.push(a, b, d, a, d, c);
        }
      }
      geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    }

    var naveVaultBayGeo = makeVaultBayGeometry(10.2, bayLen + 0.06, 22);
    var bossGeo = new THREE.DodecahedronGeometry(0.32, 1);

    // Helper to add a stone rib following vaultHeight(u, v) slightly offset below web
    function addVaultRib(zMid, halfZ, fnUV, segs, radius) {
      var pts = [];
      for (var i = 0; i <= segs; i++) {
        var t = i / segs;
        var uv = fnUV(t);
        pts.push(new THREE.Vector3(uv[0] * 5.0, vaultHeight(uv[0], uv[1]) - 0.10, zMid + uv[1] * halfZ));
      }
      var curve = new THREE.CatmullRomCurve3(pts);
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, segs, radius, 7, false), ribStoneMat));
    }

    // Clerestory stone spandrel walls along x = ±5.05 from y=12.8 to y=19.8 so zero sky leaks beside the vault webs
    var clerestoryWallL = box(0.45, 7.2, 48.4, stoneMat);
    clerestoryWallL.position.set(-5.15, 16.4, -24);
    scene.add(clerestoryWallL);
    var clerestoryWallR = box(0.45, 7.2, 48.4, stoneMat);
    clerestoryWallR.position.set(5.15, 16.4, -24);
    scene.add(clerestoryWallR);

    // Populate all 5 nave vault bays + ribs + carved stone bosses
    for (var vb = 0; vb < pierZ.length - 1; vb++) {
      var z0 = pierZ[vb], z1 = pierZ[vb + 1];
      var zMid = (z0 + z1) / 2, halfZ = Math.abs(z1 - z0) / 2;

      var bayMesh = new THREE.Mesh(naveVaultBayGeo, vaultStoneMat);
      bayMesh.position.set(0, 0, zMid);
      scene.add(bayMesh);

      // Transverse stone rib at z0 (and z1 for the last bay)
      addVaultRib(zMid, halfZ, function (t) { return [-1 + 2 * t, 1]; }, 20, 0.15);
      if (vb === pierZ.length - 2) {
        addVaultRib(zMid, halfZ, function (t) { return [-1 + 2 * t, -1]; }, 20, 0.15);
      }

      // Diagonal groin stone ribs
      addVaultRib(zMid, halfZ, function (t) { var s = -1 + 2 * t; return [s, s]; }, 22, 0.13);
      addVaultRib(zMid, halfZ, function (t) { var s = -1 + 2 * t; return [s, -s]; }, 22, 0.13);

      // Longitudinal ridge rib & transverse ridge rib (York Minster ribbed look)
      addVaultRib(zMid, halfZ, function (t) { return [0, -1 + 2 * t]; }, 14, 0.10);
      addVaultRib(zMid, halfZ, function (t) { return [-1 + 2 * t, 0]; }, 14, 0.09);

      // Carved stone central boss at bay crown
      var boss = new THREE.Mesh(bossGeo, trimStoneMat);
      boss.position.set(0, vaultHeight(0, 0) - 0.12, zMid);
      scene.add(boss);

      // Smaller transverse ridge boss
      var tBoss = new THREE.Mesh(bossGeo, trimStoneMat);
      tBoss.scale.setScalar(0.72);
      tBoss.position.set(0, vaultHeight(0, 1) - 0.12, z0);
      scene.add(tBoss);
    }

    // Side aisle arched stone vaults (covering x = -9..-5 and x = +5..+9, z = 0..-48)
    function makeAisleVaultGeo(width, length, springY, rise, segsX) {
      var geo = new THREE.BufferGeometry();
      var verts = [], uvs = [], indices = [];
      var segsZ = 10;
      for (var iz = 0; iz <= segsZ; iz++) {
        var vz = iz / segsZ;
        var pz = -vz * length;
        for (var ix = 0; ix <= segsX; ix++) {
          var fx = -1 + 2 * (ix / segsX);
          var px = fx * (width / 2);
          var py = springY + rise * gothicArchH(Math.abs(fx));
          verts.push(px, py, pz);
          uvs.push((fx + 1) * 1.2, vz * 8);
        }
      }
      var row = segsX + 1;
      for (var iz2 = 0; iz2 < segsZ; iz2++) {
        for (var ix2 = 0; ix2 < segsX; ix2++) {
          var a = iz2 * row + ix2, b = a + 1, c = a + row, d = c + 1;
          indices.push(a, d, b, a, c, d);
        }
      }
      geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    }

    var aisleVaultGeo = makeAisleVaultGeo(4.3, 48.2, 12.6, 2.2, 14);
    var aisleL = new THREE.Mesh(aisleVaultGeo, vaultStoneMat); aisleL.position.set(-7, 0, 0.1); scene.add(aisleL);
    var aisleR = new THREE.Mesh(aisleVaultGeo, vaultStoneMat); aisleR.position.set(7, 0, 0.1); scene.add(aisleR);

    // Transverse stone ribs across the side aisle vaults at each pier
    var aisleRibPts = pointedArchPts(2.05, 12.52, 2.15, 14).map(function (p) {
      return new THREE.Vector3(p.u, p.y, 0);
    });
    var aisleRibGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(aisleRibPts), 16, 0.11, 6, false);
    pierZ.forEach(function (pz) {
      var rl = new THREE.Mesh(aisleRibGeo, ribStoneMat); rl.position.set(-7, 0, pz); scene.add(rl);
      var rr = new THREE.Mesh(aisleRibGeo, ribStoneMat); rr.position.set(7, 0, pz); scene.add(rr);
    });

    // =========================================================================
    // 5. SCALED CATHEDRAL SECTION CHAPELS, CLEAR GATEWAY PLAQUES, SLOTS & DOORS
    // =========================================================================
    var featured = data.featuredSection || 'festive';
    var sections = data.sections || [];
    var sectionMap = {};
    sections.forEach(function (s) { sectionMap[s.id] = s; });
    var countBySec = {};
    (data.paintings || []).forEach(function (p) {
      countBySec[p.section] = (countBySec[p.section] || 0) + 1;
    });

    var sideSections = [], featuredSection = null;
    sections.forEach(function (s) { if (s.id === featured) featuredSection = s; else sideSections.push(s); });

    // Shared museum obsidian/burnished-brass plaque frame materials
    var plaqueBackingMat = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.68, metalness: 0.22 });
    var plaqueBrassMat = new THREE.MeshStandardMaterial({
      color: 0xe6c15a, roughness: 0.22, metalness: 0.88, envMapIntensity: 1.65,
      emissive: 0x3b2908, emissiveIntensity: 0.42
    });
    var plaqueLightBarMat = new THREE.MeshBasicMaterial({ color: 0xffebb8, toneMapped: false });

    function makeGatewaySign(title, count, comingSoon, w, h) {
      var g = new THREE.Group();
      var backing = new THREE.Mesh(new THREE.BoxGeometry(w + 0.22, h + 0.22, 0.12), plaqueBackingMat);
      backing.castShadow = true;
      g.add(backing);
      var trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, h + 0.12, 0.14), plaqueBrassMat);
      g.add(trim);
      var sub = comingSoon ? 'Coming Soon' : (count + (count === 1 ? ' Artwork' : ' Artworks'));
      var tex = T.makeGatewayPlaque ? T.makeGatewayPlaque(title, sub, comingSoon) : T.makeLabel(title);
      var face = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshStandardMaterial({
          map: tex, roughness: 0.34, metalness: 0.08,
          emissiveMap: tex, emissive: 0xfff6dc, emissiveIntensity: comingSoon ? 0.42 : 0.78
        })
      );
      face.position.z = 0.078;
      g.add(face);
      if (!comingSoon) {
        // Warm brass museum light hood & subtle glow along the top edge of the plaque
        var hood = new THREE.Mesh(new THREE.BoxGeometry(w * 0.68, 0.07, 0.18), plaqueBrassMat);
        hood.position.set(0, h / 2 + 0.12, 0.11);
        g.add(hood);
        var bar = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.62, 0.045), plaqueLightBarMat);
        bar.rotation.x = Math.PI / 2 + 0.25;
        bar.position.set(0, h / 2 + 0.082, 0.14);
        bar.raycast = function () {};
        g.add(bar);
        var halo = new THREE.Sprite(new THREE.SpriteMaterial({
          map: glowTex, color: 0xffe4a8, transparent: true, opacity: 0.22,
          blending: THREE.AdditiveBlending, depthWrite: false
        }));
        halo.position.set(0, 0.05, 0.12);
        halo.scale.set(w * 1.18, h * 1.45, 1);
        halo.raycast = function () {};
        g.add(halo);
      }
      return g;
    }

    // Back featured sanctuary room (dynamically scaled vaulted chapel for all Festive artworks)
    var fRoom = featuredSection || { id: 'festive', title: 'Festive' };
    var fCount = countBySec[fRoom.id] || 0;
    var fBackCount = Math.min(4, Math.max(1, fCount));
    var fRem = Math.max(0, fCount - fBackCount);
    var fLeftCount = Math.ceil(fRem / 2);
    var fRightCount = fRem - fLeftCount;
    var fPerSide = Math.max(fLeftCount, fRightCount);
    var frW = 16, frD = Math.max(16, 2.4 + fPerSide * 3.15 + 2.2), frH = 10.5;
    var frFloor = plane(frW, frD, floorMat);
    frFloor.rotation.x = -Math.PI / 2; frFloor.position.set(0, 0, -48 - frD / 2); frFloor.userData.isFloor = true; frFloor.userData.floorSize = [frW, frD]; scene.add(frFloor);
    floorMeshes.push(frFloor);
    var frCeil = plane(frW, frD, stoneMat); frCeil.rotation.x = Math.PI / 2; frCeil.position.set(0, frH, -48 - frD / 2); scene.add(frCeil);
    var frBack = box(frW, frH, 0.5, stoneMat); frBack.position.set(0, frH / 2, -48 - frD); scene.add(frBack);
    var frL = box(0.5, frH, frD, stoneMat); frL.position.set(-frW / 2, frH / 2, -48 - frD / 2); scene.add(frL);
    var frR = box(0.5, frH, frD, stoneMat); frR.position.set(frW / 2, frH / 2, -48 - frD / 2); scene.add(frR);
    // Transverse ceiling ribs inside Festive sanctuary
    var fRibCount = Math.max(3, Math.floor(frD / 4.2));
    for (var fri = 1; fri <= fRibCount; fri++) {
      var rz = -48 - (frD * fri / (fRibCount + 1));
      var rib = box(frW - 0.6, 0.32, 0.32, ribStoneMat);
      rib.position.set(0, frH - 0.18, rz);
      scene.add(rib);
    }
    // Ornate wrought-iron & antique-brass Gothic chapel chandeliers (lit dynamically by the 2-light Chapel Rig)
    var chBrassMat = new THREE.MeshStandardMaterial({ color: 0xd8b256, metalness: 0.88, roughness: 0.24, envMapIntensity: 1.65 });
    var chWaxMat = new THREE.MeshStandardMaterial({ color: 0xf7eed8, roughness: 0.55 });
    var chFlameMat = new THREE.MeshBasicMaterial({ color: 0xfff0c2, toneMapped: false });
    var chRingGeo = new THREE.TorusGeometry(0.62, 0.032, 8, 20);
    var chCandleGeo = new THREE.CylinderGeometry(0.022, 0.025, 0.18, 6);
    var chCupGeo = new THREE.CylinderGeometry(0.045, 0.03, 0.04, 8);
    var chFlameGeo = new THREE.SphereGeometry(0.028, 6, 6);
    var chainGeo = new THREE.CylinderGeometry(0.014, 0.014, 3.8, 6);
    function addPendant(px, py, pz, ceilH) {
      var cg = new THREE.Group();
      cg.position.set(px, py, pz);
      var chainH = Math.max(0.4, ceilH - py);
      var chain = new THREE.Mesh(chainGeo, ironMat);
      chain.scale.y = chainH / 3.8;
      chain.position.y = chainH / 2;
      cg.add(chain);
      // Forged iron coronet ring + central brass finial
      var ring = new THREE.Mesh(chRingGeo, ironMat);
      ring.rotation.x = Math.PI / 2;
      cg.add(ring);
      var finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), chBrassMat);
      finial.position.y = -0.14;
      cg.add(finial);
      // 3 suspension chains from central stem to outer ring
      for (var s = 0; s < 3; s++) {
        var sa = s * Math.PI * 2 / 3;
        var strut = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.92, 5), ironMat);
        strut.position.set(Math.cos(sa) * 0.30, 0.34, Math.sin(sa) * 0.30);
        strut.rotation.z = Math.cos(sa) * 0.68;
        strut.rotation.x = -Math.sin(sa) * 0.68;
        cg.add(strut);
      }
      // 6 brass candle cups, beeswax candles & glowing flames
      for (var ci = 0; ci < 6; ci++) {
        var ca = ci * Math.PI / 3;
        var cx = Math.cos(ca) * 0.62, cz = Math.sin(ca) * 0.62;
        var cup = new THREE.Mesh(chCupGeo, chBrassMat);
        cup.position.set(cx, 0.03, cz);
        cg.add(cup);
        var wax = new THREE.Mesh(chCandleGeo, chWaxMat);
        wax.position.set(cx, 0.13, cz);
        cg.add(wax);
        var fl = new THREE.Mesh(chFlameGeo, chFlameMat);
        fl.scale.set(0.85, 1.85, 0.85);
        fl.position.set(cx, 0.25, cz);
        fl.raycast = function () {};
        cg.add(fl);
      }
      // Soft golden atmospheric glow around chandelier
      var chGlow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTex, color: 0xffd280, transparent: true, opacity: 0.42,
        blending: THREE.AdditiveBlending, depthWrite: false
      }));
      chGlow.position.set(0, 0.18, 0);
      chGlow.scale.set(2.35, 1.85, 1);
      chGlow.raycast = function () {};
      cg.add(chGlow);
      scene.add(cg);
    }
    var fPendRows = Math.max(2, Math.ceil(frD / 7.5));
    for (var fpi = 0; fpi < fPendRows; fpi++) {
      var fpz = -48 - (frD * (fpi + 0.5) / fPendRows);
      addPendant(-3.6, 6.4, fpz, frH);
      addPendant(3.6, 6.4, fpz, frH);
    }

    // Side section chapels (5 Left, 5 Right — dynamically scaled depth to fit every painting cleanly!)
    var sideRoomData = [];
    var leftSections = sideSections.slice(0, 5);
    var rightSections = sideSections.slice(5, 10);
    while (rightSections.length < 5) {
      rightSections.push({ id: 'coming-soon-r' + (rightSections.length + 1), title: 'Coming Soon', comingSoon: true });
    }

    function computeRoomPlan(sec) {
      var n = sec.comingSoon ? 0 : (countBySec[sec.id] || 0);
      if (n <= 0) return { rd: 9.0, backCount: 0, leftCount: 0, rightCount: 0 };
      if (n === 1) return { rd: 9.5, backCount: 1, leftCount: 0, rightCount: 0 };
      if (n <= 3) return { rd: 9.5, backCount: n, leftCount: 0, rightCount: 0 };
      // For larger rooms, balance 2 or 3 on the back wall and split the rest across North & South walls
      var backCount = (n === 14 || n === 8 || n === 6 || n === 4) ? 2 : 3;
      if (n === 20 || n === 28) backCount = 2; // symmetrical side walls (9+2+9 or 13+2+13)
      var rem = n - backCount;
      var leftCount = Math.ceil(rem / 2);
      var rightCount = rem - leftCount;
      var perSide = Math.max(leftCount, rightCount);
      var rd = Math.max(9.5, 2.2 + perSide * 3.0 + 1.8);
      return { rd: rd, backCount: backCount, leftCount: leftCount, rightCount: rightCount };
    }

    function buildRoom(cx, cz, dirX, sec) {
      var rw = 9.0, rh = 7.8;
      var plan = computeRoomPlan(sec);
      var rd = plan.rd;
      var ox = cx + dirX * rd / 2;

      var fl = plane(rd, rw, floorMat);
      fl.rotation.x = -Math.PI / 2; fl.position.set(ox, 0, cz); fl.userData.isFloor = true; fl.userData.floorSize = [rd, rw]; scene.add(fl);
      floorMeshes.push(fl);

      var cl = plane(rd, rw, stoneMat); cl.rotation.x = Math.PI / 2; cl.position.set(ox, rh, cz); scene.add(cl);
      var bx = box(0.5, rh, rw, stoneMat); bx.position.set(ox + dirX * rd / 2, rh / 2, cz); scene.add(bx);
      var s1 = box(rd, rh, 0.5, stoneMat); s1.position.set(ox, rh / 2, cz - rw / 2); scene.add(s1);
      var s2 = box(rd, rh, 0.5, stoneMat); s2.position.set(ox, rh / 2, cz + rw / 2); scene.add(s2);

      // Carved dark-oak wainscoting + stone dado rails + moulded cornice inside chapels
      var wainBack = box(0.08, 0.68, rw - 0.5, woodMat);
      wainBack.position.set(ox + dirX * (rd / 2 - 0.26), 0.34, cz); scene.add(wainBack);
      var wainN = box(rd - 0.5, 0.68, 0.08, woodMat);
      wainN.position.set(ox, 0.34, cz - rw / 2 + 0.26); scene.add(wainN);
      var wainS = box(rd - 0.5, 0.68, 0.08, woodMat);
      wainS.position.set(ox, 0.34, cz + rw / 2 - 0.26); scene.add(wainS);

      var dadoBack = box(0.16, 0.14, rw - 0.5, trimStoneMat);
      dadoBack.position.set(ox + dirX * (rd / 2 - 0.28), 0.74, cz); scene.add(dadoBack);
      var dadoN = box(rd - 0.5, 0.14, 0.16, trimStoneMat);
      dadoN.position.set(ox, 0.74, cz - rw / 2 + 0.28); scene.add(dadoN);
      var dadoS = box(rd - 0.5, 0.14, 0.16, trimStoneMat);
      dadoS.position.set(ox, 0.74, cz + rw / 2 - 0.28); scene.add(dadoS);

      // Moulded upper wall cornice framing the vaulted ceiling
      var cornN = box(rd - 0.5, 0.22, 0.20, trimStoneMat);
      cornN.position.set(ox, rh - 0.18, cz - rw / 2 + 0.30); scene.add(cornN);
      var cornS = box(rd - 0.5, 0.22, 0.20, trimStoneMat);
      cornS.position.set(ox, rh - 0.18, cz + rw / 2 - 0.30); scene.add(cornS);

      var ribCount = Math.max(2, Math.floor(rd / 4.2));
      for (var ri = 1; ri <= ribCount; ri++) {
        var rx = cx + dirX * (rd * ri / (ribCount + 1));
        var cRib = box(0.28, 0.26, rw - 0.5, ribStoneMat);
        cRib.position.set(rx, rh - 0.15, cz);
        scene.add(cRib);
        var cBoss = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 1), chBrassMat);
        cBoss.scale.set(1.1, 0.6, 1.1);
        cBoss.position.set(rx, rh - 0.28, cz);
        scene.add(cBoss);
        // Shallow recessed wall pilasters supporting each ceiling rib (never clip painting frames)
        var pilN = box(0.22, rh - 0.3, 0.08, trimStoneMat);
        pilN.position.set(rx, (rh - 0.3) / 2, cz - rw / 2 + 0.24); scene.add(pilN);
        var pilS = box(0.22, rh - 0.3, 0.08, trimStoneMat);
        pilS.position.set(rx, (rh - 0.3) / 2, cz + rw / 2 - 0.24); scene.add(pilS);
      }

      // Warm brass pendant lanterns spaced down active chapels (illuminated smoothly by the 2-light Chapel Rig)
      if (!sec.comingSoon) {
        var lightCount = Math.max(1, Math.ceil(rd / 6.5));
        for (var li = 0; li < lightCount; li++) {
          var lx = cx + dirX * (rd * (li + 0.5) / lightCount);
          addPendant(lx, 5.4, cz, rh);
        }
      }

      // Subtle warm glow just inside the archway
      var gs = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTex, color: 0xffe4b8, transparent: true, opacity: sec.comingSoon ? 0.12 : 0.26,
        blending: THREE.AdditiveBlending, depthWrite: false
      }));
      gs.position.set(cx + dirX * 1.1, 3.0, cz); gs.scale.set(2.6, 4.2, 1); gs.raycast = function () {}; scene.add(gs);

      // Prominent 3D museum Gateway Plaque cleanly above the pointed arch apex (~38% larger)
      var sign = makeGatewaySign(sec.title, countBySec[sec.id] || 0, !!sec.comingSoon, 4.45, 1.16);
      sign.position.set(cx + (dirX > 0 ? -0.44 : 0.44), archApexY + 0.84, cz);
      sign.rotation.y = dirX > 0 ? -Math.PI / 2 : Math.PI / 2;
      scene.add(sign);

      if (sec.comingSoon) {
        var cs = T.makeGatewayPlaque ? T.makeGatewayPlaque(sec.title, 'Future Exhibition Space', true) : T.makeLabel('Coming soon');
        var csp = plane(3.6, 0.9, new THREE.MeshBasicMaterial({ map: cs }));
        csp.position.set(ox + dirX * rd / 2 - 0.32 * dirX, 3.4, cz);
        csp.rotation.y = dirX > 0 ? -Math.PI / 2 : Math.PI / 2;
        scene.add(csp);
      }

      return { section: sec.id, cx: cx, cz: cz, dirX: dirX, ox: ox, rd: rd, rw: rw, rh: rh, plan: plan };
    }

    leftOpenings.forEach(function (oz, idx) { if (leftSections[idx]) sideRoomData.push(buildRoom(-9, oz, -1, leftSections[idx])); });
    rightOpenings.forEach(function (oz, idx) { if (rightSections[idx]) sideRoomData.push(buildRoom(9, oz, 1, rightSections[idx])); });

    // Grand Gateway Plaque above the Festive sanctuary portal (~38% larger)
    var fSign = makeGatewaySign(fRoom.title, fCount, false, 5.45, 1.32);
    fSign.position.set(0, portalH + portalRise + 1.36, -47.48);
    scene.add(fSign);

    // Painting slots (eye-level y = 2.15m, generously spaced on all 3 interior walls)
    var slots = [];
    function addRoomSlots(roomData, sec) {
      if (sec.comingSoon) return;
      var cx = roomData.cx, cz = roomData.cz, dirX = roomData.dirX, rd = roomData.rd, rw = roomData.rw;
      var plan = roomData.plan;
      var yEye = 2.15;
      var backX = cx + dirX * (rd - 0.30);
      var backRotY = dirX > 0 ? -Math.PI / 2 : Math.PI / 2;
      var northZ = cz - rw / 2 + 0.30; // faces +Z -> rotY = 0
      var southZ = cz + rw / 2 - 0.30; // faces -Z -> rotY = Math.PI

      // Left/North wall going inward from archway (for sequential storytelling like Stations I -> VI)
      if (plan.leftCount > 0) {
        var spanL = rd - 3.6;
        for (var li = 0; li < plan.leftCount; li++) {
          var fracL = plan.leftCount === 1 ? 0.5 : (li / (plan.leftCount - 1));
          var lx = cx + dirX * (2.2 + fracL * spanL);
          slots.push({ section: sec.id, x: lx, y: yEye, z: northZ, rotY: 0, viewDist: 2.35 });
        }
      }

      // Back wall (facing nave)
      if (plan.backCount > 0) {
        var backZs = plan.backCount === 1 ? [cz] : (plan.backCount === 2 ? [cz - 1.95, cz + 1.95] : [cz - 2.75, cz, cz + 2.75]);
        backZs.forEach(function (bz) {
          slots.push({ section: sec.id, x: backX, y: yEye, z: bz, rotY: backRotY, viewDist: 2.35 });
        });
      }

      // Right/South wall coming back out toward archway (Stations IX -> XIV)
      if (plan.rightCount > 0) {
        var spanR = rd - 3.6;
        for (var ri = 0; ri < plan.rightCount; ri++) {
          var fracR = plan.rightCount === 1 ? 0.5 : (1 - ri / (plan.rightCount - 1));
          var rx = cx + dirX * (2.2 + fracR * spanR);
          slots.push({ section: sec.id, x: rx, y: yEye, z: southZ, rotY: Math.PI, viewDist: 2.35 });
        }
      }
    }
    sideRoomData.forEach(function (rd) { addRoomSlots(rd, sectionMap[rd.section] || { id: rd.section, comingSoon: true }); });

    // Festive room slots: dynamically scaled across Left, Back, and Right walls
    if (fLeftCount > 0) {
      var fSpanL = frD - 4.4;
      for (var fli = 0; fli < fLeftCount; fli++) {
        var fracFL = fLeftCount === 1 ? 0.5 : (fli / (fLeftCount - 1));
        var fzL = -48 - (2.4 + fracFL * fSpanL);
        slots.push({ section: fRoom.id, x: -frW / 2 + 0.30, y: 2.15, z: fzL, rotY: Math.PI / 2, viewDist: 2.4 });
      }
    }
    var fBackXs = fBackCount === 1 ? [0] : (fBackCount === 2 ? [-2.2, 2.2] : (fBackCount === 3 ? [-4.0, 0, 4.0] : [-5.4, -1.8, 1.8, 5.4]));
    fBackXs.forEach(function (fx) {
      slots.push({ section: fRoom.id, x: fx, y: 2.15, z: -48 - frD + 0.30, rotY: 0, viewDist: 2.4 });
    });
    if (fRightCount > 0) {
      var fSpanR = frD - 4.4;
      for (var fri2 = 0; fri2 < fRightCount; fri2++) {
        var fracFR = fRightCount === 1 ? 0.5 : (1 - fri2 / (fRightCount - 1));
        var fzR = -48 - (2.4 + fracFR * fSpanR);
        slots.push({ section: fRoom.id, x: frW / 2 - 0.30, y: 2.15, z: fzR, rotY: -Math.PI / 2, viewDist: 2.4 });
      }
    }

    // Doors data (open archways — inside poses face INTO the chapel)
    var doors = [];
    leftOpenings.forEach(function (oz, idx) {
      var sec = leftSections[idx]; if (!sec) return;
      doors.push({
        section: sec.id, title: sec.title, comingSoon: sec.comingSoon, x: -9, z: oz,
        inside: { x: -12.5, z: oz, yaw: Math.PI / 2, pitch: 0 },
        outside: { x: -6.8, z: oz, yaw: -Math.PI / 2, pitch: 0 },
        mesh: null
      });
    });
    rightOpenings.forEach(function (oz, idx) {
      var sec = rightSections[idx]; if (!sec) return;
      doors.push({
        section: sec.id, title: sec.title, comingSoon: sec.comingSoon, x: 9, z: oz,
        inside: { x: 12.5, z: oz, yaw: -Math.PI / 2, pitch: 0 },
        outside: { x: 6.8, z: oz, yaw: Math.PI / 2, pitch: 0 },
        mesh: null
      });
    });
    doors.push({
      section: fRoom.id, title: fRoom.title, comingSoon: fRoom.comingSoon || false, x: 0, z: -48,
      inside: { x: 0, z: -52.5, yaw: 0, pitch: 0 },
      outside: { x: 0, z: -44.0, yaw: Math.PI, pitch: 0 },
      mesh: null
    });


    // =========================================================================
    // 5b. BEST SELLERS CHAPEL — prestige room behind the entrance porch (z > 6.2)
    //     Reached through a gilded pointed arch in the porch outer wall.
    // =========================================================================
    var bsChapel = data.bestSellerChapel || null;
    var bsItems = bsChapel && bsChapel.items ? bsChapel.items.slice().sort(function (a, b) { return a.rank - b.rank; }) : [];
    var bsRoom = null;
    if (bsItems.length) {
      var bsW = 12.0, bsD = 23.0, bsH = 8.0, bsZ0 = 6.2, bsZ1 = bsZ0 + bsD, bsMidZ = bsZ0 + bsD / 2;
      var bsHW = bsW / 2;
      var bsArchHW = 1.7, bsArchSpring = 4.2, bsArchRise = 2.3;

      // Floor, ceiling, walls
      var bsFloor = plane(bsW, bsD, floorMat);
      bsFloor.rotation.x = -Math.PI / 2; bsFloor.position.set(0, 0, bsMidZ);
      bsFloor.userData.isFloor = true; bsFloor.userData.floorSize = [bsW, bsD]; scene.add(bsFloor);
      floorMeshes.push(bsFloor);
      var bsCeil = plane(bsW, bsD, stoneMat); bsCeil.rotation.x = Math.PI / 2; bsCeil.position.set(0, bsH, bsMidZ); scene.add(bsCeil);
      var bsBack = box(bsW + 0.5, bsH, 0.5, stoneMat); bsBack.position.set(0, bsH / 2, bsZ1 + 0.25); scene.add(bsBack);
      var bsWL = box(0.5, bsH, bsD + 0.5, stoneMat); bsWL.position.set(-bsHW - 0.25, bsH / 2, bsMidZ); scene.add(bsWL);
      var bsWR = box(0.5, bsH, bsD + 0.5, stoneMat); bsWR.position.set(bsHW + 0.25, bsH / 2, bsMidZ); scene.add(bsWR);

      // Entrance wall (z = 6.2) with a pointed Gothic arch opening onto the porch
      var bsFrontShape = new THREE.Shape();
      bsFrontShape.moveTo(-bsHW - 0.25, 0);
      bsFrontShape.lineTo(-bsArchHW, 0);
      bsFrontShape.lineTo(-bsArchHW, bsArchSpring);
      var bsArchPts = pointedArchPts(bsArchHW, bsArchSpring, bsArchRise, 20);
      for (var bai = 0; bai < bsArchPts.length; bai++) bsFrontShape.lineTo(bsArchPts[bai].u, bsArchPts[bai].y);
      bsFrontShape.lineTo(bsArchHW, 0);
      bsFrontShape.lineTo(bsHW + 0.25, 0);
      bsFrontShape.lineTo(bsHW + 0.25, bsH);
      bsFrontShape.lineTo(-bsHW - 0.25, bsH);
      bsFrontShape.closePath();
      var bsFrontGeo = new THREE.ExtrudeGeometry(bsFrontShape, { depth: 0.4, bevelEnabled: false });
      var bsFront = new THREE.Mesh(bsFrontGeo, stoneMat);
      bsFront.position.set(0, 0, bsZ0); scene.add(bsFront);
      // Above the porch ceiling (porch is 6 wide, ceiling at 8) nothing extra needed.

      // Gilded arch moulding on both faces of the portal + slim gilt jambs
      var bsGiltMat = new THREE.MeshStandardMaterial({
        color: 0xe0b955, metalness: 0.9, roughness: 0.22, envMapIntensity: 1.7,
        emissive: 0x3a2706, emissiveIntensity: 0.35
      });
      [bsZ0 - 0.02, bsZ0 + 0.42].forEach(function (gz) {
        var curve = new THREE.CatmullRomCurve3(pointedArchPts(bsArchHW + 0.12, bsArchSpring, bsArchRise + 0.12, 22).map(function (p) {
          return new THREE.Vector3(p.u, p.y, gz);
        }));
        scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.11, 8, false), bsGiltMat));
        [-1, 1].forEach(function (sd) {
          var jamb = box(0.2, bsArchSpring, 0.08, bsGiltMat);
          jamb.position.set(sd * (bsArchHW + 0.12), bsArchSpring / 2, gz + (gz < bsZ0 ? -0.02 : 0.02));
          scene.add(jamb);
        });
      });

      // Wainscoting, dado rails and cornices (shared oak / trim stone materials)
      var bsWainB = box(bsW - 0.5, 0.68, 0.08, woodMat); bsWainB.position.set(0, 0.34, bsZ1 - 0.26); scene.add(bsWainB);
      var bsDadoB = box(bsW - 0.5, 0.14, 0.16, trimStoneMat); bsDadoB.position.set(0, 0.74, bsZ1 - 0.28); scene.add(bsDadoB);
      [-1, 1].forEach(function (sd) {
        var w = box(0.08, 0.68, bsD - 0.5, woodMat); w.position.set(sd * (bsHW - 0.26), 0.34, bsMidZ); scene.add(w);
        var d = box(0.16, 0.14, bsD - 0.5, trimStoneMat); d.position.set(sd * (bsHW - 0.28), 0.74, bsMidZ); scene.add(d);
        var c = box(0.20, 0.22, bsD - 0.5, trimStoneMat); c.position.set(sd * (bsHW - 0.30), bsH - 0.18, bsMidZ); scene.add(c);
      });
      // Ceiling ribs with gilded bosses
      var bsRibN = 5;
      for (var bri = 1; bri <= bsRibN; bri++) {
        var brz = bsZ0 + (bsD * bri / (bsRibN + 1));
        var rb = box(bsW - 0.5, 0.28, 0.28, ribStoneMat); rb.position.set(0, bsH - 0.15, brz); scene.add(rb);
        var bo = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 1), chBrassMat);
        bo.scale.set(1.1, 0.6, 1.1); bo.position.set(0, bsH - 0.3, brz); scene.add(bo);
      }
      // Two warm brass pendant chandeliers down the centre (lit by the Chapel Rig)
      addPendant(0, 5.6, bsZ0 + bsD * 0.32, bsH);
      addPendant(0, 5.6, bsZ0 + bsD * 0.70, bsH);

      // Deep royal crimson carpet runner with gold border down the centre
      var rc = document.createElement('canvas'); rc.width = 256; rc.height = 1024;
      var rx2 = rc.getContext('2d');
      var rg = rx2.createLinearGradient(0, 0, 256, 0);
      rg.addColorStop(0, '#5a0a16'); rg.addColorStop(0.5, '#7d1022'); rg.addColorStop(1, '#5a0a16');
      rx2.fillStyle = rg; rx2.fillRect(0, 0, 256, 1024);
      // subtle woven texture
      for (var wy = 0; wy < 1024; wy += 4) { rx2.fillStyle = (wy / 4) % 2 ? 'rgba(255,210,190,0.035)' : 'rgba(0,0,0,0.06)'; rx2.fillRect(0, wy, 256, 2); }
      for (var wx2 = 0; wx2 < 256; wx2 += 4) { rx2.fillStyle = (wx2 / 4) % 2 ? 'rgba(255,220,200,0.03)' : 'rgba(0,0,0,0.05)'; rx2.fillRect(wx2, 0, 2, 1024); }
      // gold borders
      rx2.fillStyle = '#c9a24a'; rx2.fillRect(10, 0, 12, 1024);
      rx2.fillStyle = '#c9a24a'; rx2.fillRect(234, 0, 12, 1024);
      rx2.fillStyle = '#f1d98a'; rx2.fillRect(14, 0, 3, 1024);
      rx2.fillStyle = '#f1d98a'; rx2.fillRect(239, 0, 3, 1024);
      rx2.fillStyle = '#a8842f'; rx2.fillRect(30, 0, 3, 1024);
      rx2.fillStyle = '#a8842f'; rx2.fillRect(223, 0, 3, 1024);
      // faint gold diamond lattice in the field
      rx2.strokeStyle = 'rgba(214,170,80,0.16)'; rx2.lineWidth = 2;
      for (var dy = -128; dy < 1152; dy += 96) {
        rx2.beginPath(); rx2.moveTo(128, dy); rx2.lineTo(222, dy + 64); rx2.lineTo(128, dy + 128); rx2.lineTo(34, dy + 64); rx2.closePath(); rx2.stroke();
      }
      var carpetTex = new THREE.CanvasTexture(rc);
      carpetTex.colorSpace = THREE.SRGBColorSpace;
      carpetTex.wrapS = THREE.ClampToEdgeWrapping; carpetTex.wrapT = THREE.RepeatWrapping;
      carpetTex.repeat.set(1, 7);
      carpetTex.anisotropy = Math.min(CG.maxAnisotropy || 4, 8);
      var carpetMat = new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 0.95, metalness: 0.0 });
      var carpetLen = bsD - 1.2;
      var carpet = new THREE.Mesh(new THREE.PlaneGeometry(2.6, carpetLen), carpetMat);
      carpet.rotation.x = -Math.PI / 2; carpet.position.set(0, 0.075, bsZ0 + 0.5 + carpetLen / 2);
      carpet.receiveShadow = true; carpet.userData.keepMaterial = true;
      carpet.raycast = function () {};
      scene.add(carpet);
      // Short cross-runner toward the entrance from the porch side
      var carpetPorch = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 5.4), carpetMat);
      carpetPorch.rotation.x = -Math.PI / 2; carpetPorch.position.set(0, 0.075, 3.3);
      carpetPorch.receiveShadow = true; carpetPorch.userData.keepMaterial = true;
      carpetPorch.raycast = function () {};
      scene.add(carpetPorch);

      // Two gilded floor candelabra flanking the #1 / #2 showcase on the end wall
      function addCandelabra(cxp, czp) {
        var g = new THREE.Group(); g.position.set(cxp, 0, czp);
        var base = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.38, 0.10, 16), chBrassMat); base.position.y = 0.05; g.add(base);
        var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.06, 1.55, 10), chBrassMat); stem.position.y = 0.85; g.add(stem);
        var knop = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), chBrassMat); knop.position.y = 1.0; g.add(knop);
        var arms = [[0, 1.62]];
        [-0.42, -0.22, 0.22, 0.42].forEach(function (ax) { arms.push([ax, 1.50 - Math.abs(ax) * 0.25]); });
        arms.forEach(function (a) {
          if (a[0] !== 0) {
            var arm = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, Math.abs(a[0]) + 0.05, 6), chBrassMat);
            arm.rotation.z = Math.PI / 2; arm.position.set(a[0] / 2, a[1] - 0.08, 0); g.add(arm);
            var riser = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.12, 6), chBrassMat);
            riser.position.set(a[0], a[1] - 0.04, 0); g.add(riser);
          }
          var cup = new THREE.Mesh(chCupGeo, chBrassMat); cup.position.set(a[0], a[1], 0); g.add(cup);
          var wax = new THREE.Mesh(chCandleGeo, chWaxMat); wax.scale.set(1.3, 1.9, 1.3); wax.position.set(a[0], a[1] + 0.19, 0); g.add(wax);
          var fl = new THREE.Mesh(chFlameGeo, chFlameMat); fl.scale.set(1.1, 2.3, 1.1); fl.position.set(a[0], a[1] + 0.40, 0); fl.raycast = function () {}; g.add(fl);
        });
        var halo = new THREE.Sprite(new THREE.SpriteMaterial({
          map: glowTex, color: 0xffcf80, transparent: true, opacity: 0.38,
          blending: THREE.AdditiveBlending, depthWrite: false
        }));
        halo.position.set(0, 1.95, 0); halo.scale.set(1.9, 1.4, 1); halo.raycast = function () {}; g.add(halo);
        scene.add(g);
      }
      addCandelabra(-4.55, bsZ1 - 1.25);
      addCandelabra(4.55, bsZ1 - 1.25);

      // Bold gilded BEST SELLERS gateway plaques: porch side (above the arch) and inside above the end wall showcase
      var bsSignOut = makeGatewaySign('Best Sellers', bsItems.length, false, 4.6, 1.18);
      bsSignOut.position.set(0, bsArchSpring + bsArchRise + 0.62, bsZ0 - 0.08);
      bsSignOut.rotation.y = Math.PI;
      scene.add(bsSignOut);
      var bsSignIn = makeGatewaySign('Best Sellers', bsItems.length, false, 4.9, 1.22);
      bsSignIn.position.set(0, 5.55, bsZ1 - 0.10);
      bsSignIn.rotation.y = Math.PI;
      scene.add(bsSignIn);
      var bsGlow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTex, color: 0xffd98f, transparent: true, opacity: 0.30,
        blending: THREE.AdditiveBlending, depthWrite: false
      }));
      bsGlow.position.set(0, 3.2, bsZ0 - 0.6); bsGlow.scale.set(3.4, 4.6, 1); bsGlow.raycast = function () {}; scene.add(bsGlow);

      // Slots: left wall #3..#9 going in, end wall #1 (left) & #2 (right), right wall #10..#16 coming back
      var bsY = 2.15;
      var bsLeftX = -bsHW + 0.30, bsRightX = bsHW - 0.30;
      var bsSideN = 7;
      var bsSideStart = bsZ0 + 3.0, bsSideEnd = bsZ1 - 3.2;
      function sideZ(i) { return bsSideStart + (bsSideEnd - bsSideStart) * (i / (bsSideN - 1)); }
      for (var sli = 0; sli < bsSideN; sli++) {
        slots.push({ section: 'best-sellers', rank: 3 + sli, x: bsLeftX, y: bsY, z: sideZ(sli), rotY: Math.PI / 2, viewDist: 2.45 });
      }
      slots.push({ section: 'best-sellers', rank: 1, x: 2.35, y: bsY + 0.05, z: bsZ1 - 0.30, rotY: Math.PI, viewDist: 2.7 });
      slots.push({ section: 'best-sellers', rank: 2, x: -2.35, y: bsY + 0.05, z: bsZ1 - 0.30, rotY: Math.PI, viewDist: 2.7 });
      for (var sri = 0; sri < bsSideN; sri++) {
        slots.push({ section: 'best-sellers', rank: 10 + sri, x: bsRightX, y: bsY, z: sideZ(bsSideN - 1 - sri), rotY: -Math.PI / 2, viewDist: 2.45 });
      }

      doors.push({
        section: 'best-sellers', title: (bsChapel && bsChapel.title) || 'Best Sellers',
        menuLabel: (bsChapel && bsChapel.menuLabel) || '★ Best Sellers (Top 16)', prestige: true,
        axis: 'z-positive', comingSoon: false, x: 0, z: bsZ0,
        inside: { x: 0, z: bsZ0 + 4.2, yaw: Math.PI, pitch: 0 },
        outside: { x: 0, z: 3.6, yaw: 0, pitch: 0 },
        mesh: null
      });
      bsRoom = { w: bsW, d: bsD, z0: bsZ0, z1: bsZ1 };
    }

    // Initial bounds (extended dynamically by nave-finish.js)
    var bounds = [
      { minX: -2.8, maxX: 2.8, minZ: 0, maxZ: 5.6 },
      { minX: -1.4, maxX: 1.4, minZ: -0.6, maxZ: 0.6 },
      { minX: -8.8, maxX: 8.8, minZ: -47.8, maxZ: 0 }
    ];

    // Dust motes
    var moteGeo = new THREE.BufferGeometry();
    var motePos = new Float32Array(moteCount * 3);
    for (var mi = 0; mi < moteCount; mi++) {
      motePos[mi * 3] = (Math.random() - 0.5) * 15;
      motePos[mi * 3 + 1] = Math.random() * 14 + 0.5;
      motePos[mi * 3 + 2] = Math.random() * -48;
    }
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    var moteMat = new THREE.PointsMaterial({
      map: moteTex, size: 0.055, transparent: true, opacity: 0.30, blending: THREE.AdditiveBlending, depthWrite: false
    });
    motes = new THREE.Points(moteGeo, moteMat);
    motes.raycast = function () {};
    scene.add(motes);

    var entranceDoor = { open: function () { doorOpen = true; } };
    var spawn = { x: 0, z: 4.5, yaw: 0 };

    // Dynamic 2-light Chapel Rig: follows visitor into whichever section chapel they enter (keeps total WebGL lights ultra-fast!)
    var chapelLightA = new THREE.PointLight(0xffe6bc, 0, 22, 2);
    chapelLightA.position.set(0, 5.0, -54);
    scene.add(chapelLightA);
    var chapelLightB = new THREE.PointLight(0xffe6bc, 0, 22, 2);
    chapelLightB.position.set(0, 5.0, -59);
    scene.add(chapelLightB);

    function update(t, cam) {
      if (cam) {
        var px = cam.position.x, pz = cam.position.z;
        if (bsRoom && pz > bsRoom.z0 - 0.2) {
          chapelLightA.position.set(0, 4.8, Math.max(bsRoom.z0 + 3.0, Math.min(bsRoom.z1 - 3.0, pz + 1.5)));
          chapelLightB.position.set(0, 4.8, Math.max(bsRoom.z0 + 3.0, Math.min(bsRoom.z1 - 2.5, pz + 6.0)));
          chapelLightA.intensity = 15.5; chapelLightB.intensity = 15.5;
        } else if (pz < -46.0) {
          var fMinZ = -48 - frD + 2.5;
          chapelLightA.position.set(-3.2, 5.4, Math.max(fMinZ, Math.min(-51, pz - 1.5)));
          chapelLightB.position.set(3.2, 5.4, Math.max(fMinZ, Math.min(-51, pz - 5.5)));
          chapelLightA.intensity = 14.5; chapelLightB.intensity = 14.5;
        } else if (Math.abs(px) > 6.5) {
          var dir = px < 0 ? -1 : 1;
          var bestR = null, bestD = Infinity;
          for (var ri2 = 0; ri2 < sideRoomData.length; ri2++) {
            var sr = sideRoomData[ri2];
            if (sr.dirX !== dir) continue;
            var d2 = Math.abs(sr.cz - pz);
            if (d2 < bestD) { bestD = d2; bestR = sr; }
          }
          if (bestR) {
            var depth = Math.max(3.5, Math.min(bestR.rd - 2.5, Math.abs(px - bestR.cx)));
            chapelLightA.position.set(bestR.cx + dir * Math.max(2.5, depth - 1.5), 5.0, bestR.cz);
            chapelLightB.position.set(bestR.cx + dir * Math.min(bestR.rd - 2.0, depth + 4.5), 5.0, bestR.cz);
            chapelLightA.intensity = 14.5; chapelLightB.intensity = 14.5;
          }
        } else {
          chapelLightA.intensity = 0; chapelLightB.intensity = 0;
        }
      }
      if (doorOpen && doorT < 1) {
        doorT = Math.min(1, doorT + 0.016);
        var angle = doorT * 1.8;
        if (leafL) leafL.rotation.y = -angle;
        if (leafR) leafR.rotation.y = angle;
      }
      if (motes) {
        var pos = motes.geometry.attributes.position;
        for (var j = 0; j < moteCount; j++) {
          var iy = j * 3 + 1;
          pos.array[iy] += Math.sin(t * 0.3 + j * 0.7) * 0.0018;
          if (pos.array[iy] > 14.5) pos.array[iy] = 0.5;
          pos.array[j * 3] += Math.cos(t * 0.2 + j * 1.3) * 0.0008;
        }
        pos.needsUpdate = true;
      }
    }

    function setQuality(q) {
      quality = q;
      if (motes) motes.material.opacity = q === 'medium' ? 0.16 : 0.30;
    }

    return {
      spawn: spawn, bounds: bounds, slots: slots, doors: doors,
      floors: floorMeshes, sideRooms: sideRoomData, bestSellerRoom: bsRoom,
      featuredRoom: { w: frW, d: frD, h: frH },
      entranceDoor: entranceDoor, update: update, setQuality: setQuality
    };
  };
})();

// js/nave-finish.js — Dynamic bounds for all scaled chapels, arch triggers & museum-grade Best Sellers
CG.finishWorld = function (world, scene, data) {
  var fr = world.featuredRoom || { w: 16, d: 16, h: 10.5 };
  world.bounds = [
    { minX: -2.8, maxX: 2.8, minZ: 0, maxZ: 5.6 },
    { minX: -1.4, maxX: 1.4, minZ: -0.8, maxZ: 0.8 },
    { minX: -8.8, maxX: 8.8, minZ: -47.8, maxZ: 0 },
    { minX: -(fr.w / 2) + 0.9, maxX: (fr.w / 2) - 0.9, minZ: -48 - fr.d + 0.9, maxZ: -47.0 }
  ];

  if (world.sideRooms && world.sideRooms.length) {
    world.sideRooms.forEach(function (r) {
      var pad = 0.85;
      if (r.dirX < 0) {
        world.bounds.push({
          minX: r.cx - r.rd + pad, maxX: r.cx + 0.6,
          minZ: r.cz - r.rw / 2 + pad, maxZ: r.cz + r.rw / 2 - pad
        });
      } else {
        world.bounds.push({
          minX: r.cx - 0.6, maxX: r.cx + r.rd - pad,
          minZ: r.cz - r.rw / 2 + pad, maxZ: r.cz + r.rw / 2 - pad
        });
      }
    });
  }

  if (world.bestSellerRoom) {
    var br = world.bestSellerRoom;
    // porch passage + Best Sellers chapel interior
    world.bounds.push({ minX: -2.8, maxX: 2.8, minZ: 5.4, maxZ: br.z0 + 0.6 });
    world.bounds.push({ minX: -(br.w / 2) + 0.85, maxX: (br.w / 2) - 0.85, minZ: br.z0 + 0.3, maxZ: br.z1 - 0.85 });
  }

  world.doors.forEach(function (door) {
    var isBack = door.x === 0 && door.z === -48;
    var isBest = door.axis === 'z-positive';
    var w = isBack ? 6 : 3.2, h = isBack ? 10 : 6.5;
    if (isBest) { w = 3.4; h = 6.6; }
    var geo = new THREE.PlaneGeometry(w, h);
    var mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
    var mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(door.x, h / 2, door.z);
    if (!isBack && !isBest) mesh.rotation.y = Math.PI / 2;
    mesh.userData.door = door;
    mesh.renderOrder = 999;
    scene.add(mesh);
    door.mesh = mesh;
  });

  world.bestSellerMeshes = [];
  var bs = (data.bestSellers || []).slice().sort(function (a, b) { return a.rank - b.rank; });
  var left = bs.filter(function (_, i) { return i % 2 === 0; });
  var right = bs.filter(function (_, i) { return i % 2 === 1; });
  var ys = bs.length > 4 ? [7.2, 4.6, 2.0] : [4.6, 2.0];

  var outerBronzeMat = new THREE.MeshStandardMaterial({
    color: 0x6e5322, metalness: 0.72, roughness: 0.40, envMapIntensity: 1.25
  });
  var brightGiltMat = new THREE.MeshStandardMaterial({
    color: 0xd8b44c, metalness: 0.84, roughness: 0.24, envMapIntensity: 1.45,
    emissive: 0x261a04, emissiveIntensity: 0.25
  });
  var ebonyFilletMat = new THREE.MeshStandardMaterial({
    color: 0x16120e, metalness: 0.05, roughness: 0.88
  });
  var brassMat = new THREE.MeshStandardMaterial({
    color: 0xc8a048, metalness: 0.86, roughness: 0.26, envMapIntensity: 1.4
  });
  var diffuserMat = new THREE.MeshBasicMaterial({
    color: 0xffe2a8, toneMapped: false
  });
  var canvasBump = CG.textures && CG.textures.makeCanvasBump ? CG.textures.makeCanvasBump() : null;
  var loader = new THREE.TextureLoader();

  var plMountGeo = new THREE.BoxGeometry(0.28, 0.08, 0.05);
  var plArmGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.36, 8);
  var plHoodGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.92, 12);
  var plDiffGeo = new THREE.PlaneGeometry(0.84, 0.045);

  function addPictureLight(x, topY) {
    var lg = new THREE.Group();
    lg.position.set(x, topY + 0.16, -47.62);
    lg.add(new THREE.Mesh(plMountGeo, brassMat));
    [-0.22, 0.22].forEach(function (ax) {
      var arm = new THREE.Mesh(plArmGeo, brassMat);
      arm.rotation.x = Math.PI / 2 - 0.18;
      arm.position.set(ax, 0.03, 0.18);
      lg.add(arm);
    });
    var hood = new THREE.Mesh(plHoodGeo, brassMat);
    hood.rotation.z = Math.PI / 2;
    hood.position.set(0, 0.06, 0.36);
    hood.castShadow = true;
    lg.add(hood);
    var diff = new THREE.Mesh(plDiffGeo, diffuserMat);
    diff.rotation.x = Math.PI / 2 + 0.35;
    diff.position.set(0, 0.03, 0.35);
    diff.raycast = function () {};
    lg.add(diff);
    scene.add(lg);
  }

  function hang(entry, x, y) {
    var painting = entry.slug ? (data.paintings || []).find(function (p) { return p.slug === entry.slug; }) : null;
    var cw = 1.5, ch = 1.5 * (700 / 512);
    var fw = 0.14;

    // Viewing pose: face the back wall squarely (yaw = 0 looks down -Z!) with gentle upward tilt for higher rows
    var viewDist = y > 5.5 ? 5.2 : (y > 3.2 ? 3.8 : 2.6);
    var viewPitch = Math.atan2(y - 1.68, viewDist);
    var viewPose = { x: x, z: -47.48 + viewDist, yaw: 0, pitch: viewPitch };

    var outerFrame = new THREE.Mesh(new THREE.BoxGeometry(cw + fw * 2.5, ch + fw * 2.5, 0.09), outerBronzeMat);
    outerFrame.position.set(x, y, -47.63);
    outerFrame.castShadow = true; outerFrame.receiveShadow = true;
    if (painting) {
      outerFrame.userData.painting = painting;
      outerFrame.userData.view = viewPose;
      world.bestSellerMeshes.push(outerFrame);
    }
    scene.add(outerFrame);

    var giltRim = new THREE.Mesh(new THREE.BoxGeometry(cw + fw * 1.7, ch + fw * 1.7, 0.08), brightGiltMat);
    giltRim.position.set(x, y, -47.59);
    giltRim.castShadow = true;
    scene.add(giltRim);

    var fillet = new THREE.Mesh(new THREE.BoxGeometry(cw + 0.07, ch + 0.07, 0.05), ebonyFilletMat);
    fillet.position.set(x, y, -47.55);
    scene.add(fillet);

    addPictureLight(x, y + ch / 2 + fw * 1.2);

    if (painting && painting.viewImage) {
      (function (p, px, py, vp) {
        var bsPlaceholder = new THREE.MeshStandardMaterial({ color: 0x262018, roughness: 0.65 });
        var cm = new THREE.Mesh(new THREE.PlaneGeometry(cw, ch), bsPlaceholder);
        cm.position.set(px, py, -47.48);
        cm.userData.painting = p;
        cm.userData.view = vp;
        scene.add(cm);
        world.bestSellerMeshes.push(cm);
        var bsMat = null;
        CG.artLoader.request(p.viewImage, {
          anchor: cm,
          section: 'nave',
          bestSeller: true,
          isShown: function () { return !!(cm.material && cm.material.map); },
          onLoad: function (tex, aspect) {
          var aspect = aspect || 512 / 700;
          var pw, ph;
          if (aspect >= cw / ch) {
            pw = cw; ph = cw / aspect;
          } else {
            ph = ch; pw = ch * aspect;
          }
          if (bsMat) {
            bsMat.map = tex;
            bsMat.emissiveMap = tex;
            bsMat.needsUpdate = true;
          } else {
            bsMat = new THREE.MeshStandardMaterial({
              map: tex,
              bumpMap: canvasBump,
              bumpScale: 0.0028,
              roughness: 0.64,
              metalness: 0.0,
              envMapIntensity: 0.35,
              emissiveMap: tex,
              emissive: 0xffffff,
              emissiveIntensity: 0.48
            });
          }
          cm.material = bsMat;
          cm.scale.set(pw / cw, ph / ch, 1);
          },
          onEvict: function () { cm.material = bsPlaceholder; }
        });
      })(painting, x, y, viewPose);
    }

    var pc = document.createElement('canvas');
    pc.width = 512; pc.height = 64;
    var pctx = pc.getContext('2d');
    pctx.fillStyle = '#141210'; pctx.fillRect(0, 0, 512, 64);
    pctx.strokeStyle = '#c8a44c'; pctx.lineWidth = 3; pctx.strokeRect(3, 3, 506, 58);
    pctx.fillStyle = '#f0d68a'; pctx.font = '600 22px Georgia,serif'; pctx.textAlign = 'center';
    pctx.fillText('Best Seller #' + entry.rank + ' – ' + (entry.title || ''), 256, 40);
    var ptex = new THREE.CanvasTexture(pc);
    ptex.colorSpace = THREE.SRGBColorSpace;
    var plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(1.85, 0.23),
      new THREE.MeshStandardMaterial({
        map: ptex, roughness: 0.42, metalness: 0.2,
        emissiveMap: ptex, emissive: 0xffffff, emissiveIntensity: 0.30
      })
    );
    plaque.position.set(x, y - ch / 2 - 0.30, -47.52);
    if (painting) {
      plaque.userData.painting = painting;
      plaque.userData.view = viewPose;
      world.bestSellerMeshes.push(plaque);
    }
    scene.add(plaque);
  }

  left.forEach(function (e, i) { if (i < ys.length) hang(e, -5.4, ys[i]); });
  right.forEach(function (e, i) { if (i < ys.length) hang(e, 5.4, ys[i]); });

  // 2 warm gallery accent lights softly illuminating the Best Sellers columns (decay: 2)
  var bsLightL = new THREE.PointLight(0xffdfa8, 12, 16, 2);
  bsLightL.position.set(-5.4, 5.1, -45.2);
  scene.add(bsLightL);
  var bsLightR = new THREE.PointLight(0xffdfa8, 12, 16, 2);
  bsLightR.position.set(5.4, 5.1, -45.2);
  scene.add(bsLightR);

  return world;
};

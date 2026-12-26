// js/paintings.js — Museum-grade stepped gilt frames, brass picture-light bars, crisp paintings & clickable plaques
window.CG = window.CG || {};
CG.hangPaintings = function (scene, paintings, slots) {
  var clickables = [];
  var bySection = {};
  (paintings || []).forEach(function (p) {
    if (!bySection[p.section]) bySection[p.section] = [];
    bySection[p.section].push(p);
  });
  var slotsBySection = {};
  (slots || []).forEach(function (s) {
    if (!slotsBySection[s.section]) slotsBySection[s.section] = [];
    slotsBySection[s.section].push(s);
  });

  // Shared museum gilt, aged bronze, ebony sight fillet & brass picture-light materials (HDR tuned)
  var outerBronzeMat = new THREE.MeshStandardMaterial({
    color: 0x5c4218, metalness: 0.82, roughness: 0.30, envMapIntensity: 1.75
  });
  var brightGiltMat = new THREE.MeshStandardMaterial({
    color: 0xe6c158, metalness: 0.90, roughness: 0.28, envMapIntensity: 1.50,
    emissive: 0x332206, emissiveIntensity: 0.26
  });
  var ebonyFilletMat = new THREE.MeshStandardMaterial({
    color: 0x14100c, metalness: 0.04, roughness: 0.86
  });
  var brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4ac50, metalness: 0.88, roughness: 0.22, envMapIntensity: 1.70
  });
  var diffuserMat = new THREE.MeshBasicMaterial({
    color: 0xffe4ae, toneMapped: false
  });
  var canvasBump = CG.textures && CG.textures.makeCanvasBump ? CG.textures.makeCanvasBump() : null;
  var loader = new THREE.TextureLoader();

  // Shared picture-light geometries
  var plMountGeo = new THREE.BoxGeometry(0.26, 0.07, 0.045);
  var plArmGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.34, 6);
  var plHoodGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.86, 10);
  var plDiffGeo = new THREE.PlaneGeometry(0.78, 0.042);

  var H = 2.05, MAX_W = 2.30, OFF = 0.06, DEFAULT_RATIO = 0.72;

  function buildSlot(slot, painting) {
    if (!painting) return;
    var g = new THREE.Group();
    g.position.set(slot.x, slot.y, slot.z);
    g.rotation.y = slot.rotY;

    var W = H * DEFAULT_RATIO;
    var curH = H;

    // Viewing pose: 2.35m along outward wall normal, facing painting squarely (yaw = slot.rotY)
    var viewDist = slot.viewDist || 2.35;
    var viewPose = {
      x: slot.x + viewDist * Math.sin(slot.rotY),
      z: slot.z + viewDist * Math.cos(slot.rotY),
      yaw: slot.rotY,
      pitch: 0.08
    };

    // 3-stepped museum gilt frame (scaled dynamically once aspect ratio loads)
    var outerFrame = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.085), outerBronzeMat);
    outerFrame.position.z = OFF + 0.042;
    outerFrame.castShadow = true; outerFrame.receiveShadow = true;
    outerFrame.userData.painting = painting;
    outerFrame.userData.view = viewPose;
    g.add(outerFrame);
    clickables.push(outerFrame);

    var giltRim = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.075), brightGiltMat);
    giltRim.position.z = OFF + 0.068;
    giltRim.userData.painting = painting;
    giltRim.userData.view = viewPose;
    g.add(giltRim);
    clickables.push(giltRim);

    var fillet = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.05), ebonyFilletMat);
    fillet.position.z = OFF + 0.088;
    g.add(fillet);

    // Canvas plane
    var placeholder = new THREE.MeshStandardMaterial({ color: 0x262018, roughness: 0.65 });
    var plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), placeholder);
    plane.position.z = OFF + 0.118;
    plane.userData.painting = painting;
    plane.userData.view = viewPose;
    g.add(plane);
    clickables.push(plane);

    // Brass picture-light fixture above frame
    var lg = new THREE.Group();
    var mount = new THREE.Mesh(plMountGeo, brassMat);
    lg.add(mount);
    [-0.20, 0.20].forEach(function (ax) {
      var arm = new THREE.Mesh(plArmGeo, brassMat);
      arm.rotation.x = Math.PI / 2 - 0.18;
      arm.position.set(ax, 0.03, 0.17);
      lg.add(arm);
    });
    var hood = new THREE.Mesh(plHoodGeo, brassMat);
    hood.rotation.z = Math.PI / 2;
    hood.position.set(0, 0.055, 0.34);
    lg.add(hood);
    var diff = new THREE.Mesh(plDiffGeo, diffuserMat);
    diff.rotation.x = Math.PI / 2 + 0.35;
    diff.position.set(0, 0.025, 0.33);
    diff.raycast = function () {};
    lg.add(diff);
    if (CG.textures && CG.textures.makeGlow) {
      var washGlow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: CG.textures.makeGlow(), color: 0xffe0a0, transparent: true, opacity: 0.20,
        blending: THREE.AdditiveBlending, depthWrite: false
      }));
      washGlow.position.set(0, -0.36, 0.24);
      washGlow.scale.set(1.75, 1.05, 1);
      washGlow.raycast = function () {};
      lg.add(washGlow);
    }
    g.add(lg);

    // Readable brass museum plaque underneath
    var plaque = null;
    if (CG.textures && (CG.textures.makePaintingPlaque || CG.textures.makeLabel)) {
      var plaqueText = painting.plaqueText || painting.title;
      var pTex = CG.textures.makePaintingPlaque ? CG.textures.makePaintingPlaque(plaqueText) : CG.textures.makeLabel(plaqueText);
      plaque = new THREE.Mesh(
        new THREE.PlaneGeometry(1.48, 0.26),
        new THREE.MeshStandardMaterial({
          map: pTex, roughness: 0.42, metalness: 0.18,
          emissiveMap: pTex, emissive: 0xffffff, emissiveIntensity: 0.30
        })
      );
      plaque.userData.painting = painting;
      plaque.userData.view = viewPose;
      g.add(plaque);
      clickables.push(plaque);
    }

    function applySize(pw, ph) {
      W = pw; curH = ph;
      var fw = 0.12;
      outerFrame.scale.set(W + fw * 2.4, curH + fw * 2.4, 1);
      giltRim.scale.set(W + fw * 1.6, curH + fw * 1.6, 1);
      fillet.scale.set(W + 0.06, curH + 0.06, 1);
      plane.scale.set(W, curH, 1);
      lg.position.set(0, curH / 2 + fw * 1.25 + 0.13, OFF + 0.04);
      if (plaque) plaque.position.set(0, -(curH / 2 + fw * 1.2 + 0.24), OFF + 0.06);
    }
    applySize(W, curH);

    var artMat = null;
    CG.artLoader.request(painting.viewImage, {
      anchor: plane,
      section: painting.section,
      isShown: function () { return !!(plane.material && plane.material.map); },
      onLoad: function (tex, aspect) {
      var ratio = aspect || DEFAULT_RATIO;
      var pw = H * ratio;
      var ph = H;
      if (pw > MAX_W) {
        pw = MAX_W;
        ph = MAX_W / ratio;
      }
      applySize(pw, ph);
      if (artMat) {
        artMat.map = tex;
        artMat.emissiveMap = tex;
        artMat.needsUpdate = true;
      } else {
        artMat = new THREE.MeshStandardMaterial({
          map: tex,
          bumpMap: canvasBump,
          bumpScale: 0.0028,
          roughness: 0.58,
          metalness: 0.0,
          envMapIntensity: 0.42,
          emissiveMap: tex,
          emissive: new THREE.Color(0xffffff),
          emissiveIntensity: 0.45
        });
      }
      plane.material = artMat;
      },
      onEvict: function () {
        // Far chapel released from GPU memory: show the dark canvas placeholder until reloaded
        plane.material = placeholder;
      }
    });

    scene.add(g);
  }

  Object.keys(slotsBySection).forEach(function (sec) {
    var secSlots = slotsBySection[sec];
    var secPaintings = bySection[sec] || [];
    if (secSlots.length && secSlots[0].rank && secPaintings.length && secPaintings[0].bestSellerRank) {
      // Ranked chapel (Best Sellers): hang each painting on the slot carrying its rank
      var bySlotRank = {};
      secSlots.forEach(function (sl) { bySlotRank[sl.rank] = sl; });
      secPaintings.forEach(function (bp) {
        if (bySlotRank[bp.bestSellerRank]) buildSlot(bySlotRank[bp.bestSellerRank], bp);
        else console.warn('CG.hangPaintings: no ranked slot for #' + bp.bestSellerRank);
      });
      return;
    }
    if (secPaintings.length > secSlots.length) {
      console.warn('CG.hangPaintings: extra paintings in section "' + sec + '" skipped (' + (secPaintings.length - secSlots.length) + ')');
    }
    for (var i = 0; i < Math.min(secSlots.length, secPaintings.length); i++) {
      buildSlot(secSlots[i], secPaintings[i]);
    }
  });

  return clickables;
};

window.CG = window.CG || {};
CG.buildCathedral = function (scene) {
  var T = CG.textures, PI = Math.PI, H = 9;
  scene.background = new THREE.Color(0x0f0d0b);
  scene.fog = new THREE.Fog(0x0f0d0b, 18, 48);
  scene.add(new THREE.HemisphereLight(0xcbb89a, 0x1a1410, 0.45));
  scene.add(new THREE.AmbientLight(0xffffff, 0.15));
  var floorTex = T.makeFloor(); floorTex.repeat.set(7, 20);
  var floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 40),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.85 }));
  floor.rotation.x = -PI / 2; floor.position.set(0, 0, -20); scene.add(floor);
  var ceil = new THREE.Mesh(new THREE.PlaneGeometry(14, 40),
    new THREE.MeshStandardMaterial({ color: 0x1a1510, roughness: 1 }));
  ceil.rotation.x = PI / 2; ceil.position.set(0, 12, -20); scene.add(ceil);
  function wall(w, h, rx, ry, px, py, pz) {
    var t = T.makeStone(); t.repeat.set(w / 2.5, h / 2.5);
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }));
    m.rotation.y = ry; m.position.set(px, py, pz); scene.add(m);
  }
  wall(40, H, 0, PI / 2, -7, H / 2, -20);
  wall(40, H, 0, -PI / 2, 7, H / 2, -20);
  wall(14, H, 0, 0, 0, H / 2, 0);
  wall(14, H, 0, PI, 0, H / 2, -40);
  // Archway wall at z=-20 with pointed arch opening
  var aw = T.makeStone(); aw.repeat.set(5.6, 3.6);
  var awMat = new THREE.MeshStandardMaterial({ map: aw, roughness: 0.9 });
  var lw = new THREE.Mesh(new THREE.PlaneGeometry(4, H), awMat);
  lw.position.set(-5, H / 2, -20); scene.add(lw);
  var rw = new THREE.Mesh(new THREE.PlaneGeometry(4, H), awMat);
  rw.position.set(5, H / 2, -20); scene.add(rw);
  var shape = new THREE.Shape();
  shape.moveTo(-7, 0); shape.lineTo(-3, 0);
  shape.quadraticCurveTo(-3, 5, 0, 7); shape.quadraticCurveTo(3, 5, 3, 0);
  shape.lineTo(7, 0); shape.lineTo(7, H); shape.lineTo(-7, H); shape.closePath();
  var awt = T.makeStone(); awt.repeat.set(0.4, 0.4);
  var arch = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.6, bevelEnabled: false }),
    new THREE.MeshStandardMaterial({ map: awt, roughness: 0.9 }));
  arch.position.set(0, 0, -20.3); scene.add(arch);
  // Section labels
  function label(text, px, py, pz, ry) {
    var m = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.5),
      new THREE.MeshBasicMaterial({ map: T.makeLabel(text), transparent: true }));
    m.position.set(px, py, pz); m.rotation.y = ry; scene.add(m);
  }
  label('Festive', 0, 6.5, -1, 0);
  label('Saints', 0, 7.8, -19.95, 0);
  // Gothic columns
  var colGeo = new THREE.CylinderGeometry(0.45, 0.45, H, 12);
  var baseGeo = new THREE.BoxGeometry(1.2, 0.4, 1.2);
  var capGeo = new THREE.BoxGeometry(1.1, 0.35, 1.1);
  var st = T.makeStone(); st.repeat.set(1, 3);
  var colMat = new THREE.MeshStandardMaterial({ map: st, roughness: 0.85 });
  var colZ = [-3, -8.2, -12.5, -17.8, -22.2, -27.8, -32.5, -37];
  colZ.forEach(function (z) {
    [-6.3, 6.3].forEach(function (x) {
      var c = new THREE.Mesh(colGeo, colMat); c.position.set(x, H / 2, z); scene.add(c);
      var b = new THREE.Mesh(baseGeo, colMat); b.position.set(x, 0.2, z); scene.add(b);
      var cp = new THREE.Mesh(capGeo, colMat); cp.position.set(x, H - 0.175, z); scene.add(cp);
    });
  });
  // Ribbed vaulting
  var ribMat = new THREE.MeshStandardMaterial({ color: 0x8a7a5a, roughness: 0.7 });
  function rib(pts) {
    var curve = new THREE.CatmullRomCurve3(pts);
    var m = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.12, 6, false), ribMat);
    scene.add(m);
  }
  colZ.forEach(function (z) {
    rib([new THREE.Vector3(-6.3, H, z), new THREE.Vector3(-3, 11, z),
      new THREE.Vector3(0, 12, z), new THREE.Vector3(3, 11, z), new THREE.Vector3(6.3, H, z)]);
  });
  for (var i = 0; i < colZ.length - 1; i++) {
    var z1 = colZ[i], z2 = colZ[i + 1], mz = (z1 + z2) / 2;
    rib([new THREE.Vector3(-6.3, H, z1), new THREE.Vector3(-3, 11.2, mz),
      new THREE.Vector3(0, 12, mz), new THREE.Vector3(3, 11.2, mz), new THREE.Vector3(6.3, H, z2)]);
    rib([new THREE.Vector3(6.3, H, z1), new THREE.Vector3(3, 11.2, mz),
      new THREE.Vector3(0, 12, mz), new THREE.Vector3(-3, 11.2, mz), new THREE.Vector3(-6.3, H, z2)]);
  }
  // Stained-glass windows
  var winZ = [-5.5, -10.3, -15, -25, -30, -34.8];
  var winGeo = new THREE.PlaneGeometry(1.6, 4);
  var colors = [0xcc2244, 0x2244cc, 0xddaa22, 0x22aa44];
  winZ.forEach(function (z, idx) {
    [-1, 1].forEach(function (side) {
      var g = T.makeGlass(idx * 2 + (side > 0 ? 1 : 0));
      var wm = new THREE.Mesh(winGeo, new THREE.MeshBasicMaterial({ map: g }));
      wm.position.set(side * 6.95, 6.5, z);
      wm.rotation.y = side > 0 ? -PI / 2 : PI / 2; scene.add(wm);
      if (idx % 2 === 0) {
        var pl = new THREE.PointLight(colors[idx % 4], 1.5, 14, 2);
        pl.position.set(side * 5.45, 6.5, z); scene.add(pl);
      }
    });
  });
  // Rose window on end wall
  var roseGeo = new THREE.CircleGeometry(2.2, 32);
  var rose = new THREE.Mesh(roseGeo, new THREE.MeshBasicMaterial({ map: T.makeGlass(99) }));
  rose.position.set(0, 7, -39.85); scene.add(rose);
  // Candles
  var candleLights = [], candleFlames = [];
  var woodMat = new THREE.MeshStandardMaterial({ map: T.makeWood(), roughness: 0.8 });
  var standGeo = new THREE.CylinderGeometry(0.04, 0.06, 1.2, 8);
  var candleGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.25, 8);
  var flameGeo = new THREE.SphereGeometry(0.04, 6, 6);
  var flameMat = new THREE.MeshBasicMaterial({ color: 0xffee88 });
  var cMat = new THREE.MeshStandardMaterial({ color: 0xefe3c4, roughness: 0.6 });
  [-4, -12, -18, -24, -31, -36].forEach(function (z, idx) {
    var x = idx % 2 === 0 ? 5.2 : -5.2;
    var s = new THREE.Mesh(standGeo, woodMat); s.position.set(x, 0.6, z); scene.add(s);
    var c = new THREE.Mesh(candleGeo, cMat); c.position.set(x, 1.325, z); scene.add(c);
    var f = new THREE.Mesh(flameGeo, flameMat); f.position.set(x, 1.5, z); scene.add(f);
    candleFlames.push(f);
    var cl = new THREE.PointLight(0xffb766, 1.2, 7); cl.position.set(x, 1.6, z); scene.add(cl);
    candleLights.push(cl);
  });
  // Spawn, bounds, slots
  var spawn = { x: 0, z: -2, yaw: 0 };
  var bounds = [
    { minX: -5.6, maxX: 5.6, minZ: -19.4, maxZ: -0.8 },
    { minX: -2.6, maxX: 2.6, minZ: -20.6, maxZ: -19.4 },
    { minX: -5.6, maxX: 5.6, minZ: -38.8, maxZ: -20.6 }
  ];
  var slots = [
    { section: 'festive', x: -6.9, y: 2.4, z: -6, rotY: PI / 2 },
    { section: 'festive', x: 6.9, y: 2.4, z: -10, rotY: -PI / 2 },
    { section: 'festive', x: -6.9, y: 2.4, z: -15, rotY: PI / 2 },
    { section: 'saints', x: 6.9, y: 2.4, z: -25, rotY: -PI / 2 },
    { section: 'saints', x: -6.9, y: 2.4, z: -30, rotY: PI / 2 },
    { section: 'saints', x: 0, y: 2.6, z: -39.9, rotY: 0 }
  ];
  function update(t) {
    for (var i = 0; i < candleLights.length; i++) {
      var flicker = 1 + 0.3 * Math.sin(t * 8.3 + i * 2.1) + 0.15 * Math.sin(t * 13.7 + i * 5.3);
      candleLights[i].intensity = 1.2 * flicker;
      candleFlames[i].scale.setScalar(0.8 + 0.3 * flicker);
    }
  }
  return { spawn: spawn, bounds: bounds, slots: slots, update: update };
};
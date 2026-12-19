// js/zoom.js — Enhanced 3D Gallery Zoom Module (mouse wheel + 2-finger pinch/spread)
// Interface: CG.zoom = { init, update, reset, getFov, setFov }

window.CG = window.CG || {};
CG.zoom = (function () {
  var camera = null;
  var domElement = null;
  var defaultFov = 70;
  var minFov = 28;
  var maxFov = 78;
  var targetFov = 70;
  var currentFov = 70;
  var lastExternalFov = 70;
  var initialized = false;

  var pinchStartDist = 0;
  var pinchStartFov = 70;
  var isPinching = false;

  function getTouchDistance(t1, t2) {
    var dx = t1.clientX - t2.clientX;
    var dy = t1.clientY - t2.clientY;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function clampFov(v) {
    return Math.max(minFov, Math.min(maxFov, v));
  }

  function onWheel(e) {
    e.preventDefault();
    var delta = Math.sign(e.deltaY) * 4;
    targetFov = clampFov(targetFov + delta);
  }

  function onTouchStart(e) {
    if (e.touches.length === 2) {
      e.preventDefault();
      var d = getTouchDistance(e.touches[0], e.touches[1]);
      if (d < 4) d = 4;
      isPinching = true;
      pinchStartDist = d;
      pinchStartFov = targetFov;
    }
  }

  function onTouchMove(e) {
    if (!isPinching || e.touches.length !== 2) return;
    e.preventDefault();
    var dist = getTouchDistance(e.touches[0], e.touches[1]);
    if (dist < 4) dist = 4;
    var scale = dist / pinchStartDist;
    // Spread fingers apart (scale > 1) -> zoom IN (smaller FOV)
    // Pinch fingers together (scale < 1) -> zoom OUT (larger FOV)
    targetFov = clampFov(pinchStartFov / scale);
  }

  function onTouchEnd(e) {
    if (e.touches.length < 2) {
      isPinching = false;
    }
  }

  function init(cam, el) {
    camera = cam;
    domElement = el;

    defaultFov = clampFov(camera.fov);
    targetFov = defaultFov;
    currentFov = defaultFov;
    lastExternalFov = camera.fov;

    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('touchstart', onTouchStart, { passive: false });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd, { passive: false });
    el.addEventListener('touchcancel', onTouchEnd, { passive: false });

    initialized = true;
  }

  function update(dt) {
    if (!initialized || !camera) return;

    if (Math.abs(camera.fov - lastExternalFov) > 0.01) {
      if (Math.abs(targetFov - defaultFov) < 0.5) {
        defaultFov = clampFov(camera.fov);
        targetFov = defaultFov;
        currentFov = defaultFov;
      }
      lastExternalFov = camera.fov;
    }

    var speed = isPinching ? 16 : 10;
    var t = Math.min(1, dt * speed);
    currentFov += (targetFov - currentFov) * t;

    if (Math.abs(currentFov - targetFov) < 0.01) {
      currentFov = targetFov;
    }

    if (Math.abs(camera.fov - currentFov) > 0.001) {
      camera.fov = currentFov;
      camera.updateProjectionMatrix();
      lastExternalFov = currentFov;
    }
  }

  function reset() {
    targetFov = clampFov(defaultFov);
  }

  function getFov() {
    return camera ? camera.fov : currentFov;
  }

  function setFov(v) {
    targetFov = clampFov(v);
  }

  return {
    init: init,
    update: update,
    reset: reset,
    getFov: getFov,
    setFov: setFov
  };
})();

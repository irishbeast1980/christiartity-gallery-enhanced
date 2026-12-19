// js/controls.js — First-person desktop + mobile touch controls:
// Tap-to-move (floor & archways), 1-finger drag-to-look, pinch-safe handoff, double-tap glide-to-painting, keyboard walk + look
(function(){
  const CG = window.CG = window.CG || {};
  CG.createControls = function(camera, domElement, bounds, options){
    options = options || {};
    const EYE = 1.68, SPD = 3.2, RUN = 1.8, TURN_SPD = 1.65, PITCH_SPD = 1.05;
    let x = 0, z = 3, yaw = 0, pitch = 0, enabled = true;
    let walking = false, walkAnim = null, bobT = 0;
    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    camera.rotation.order = 'YXZ';

    const ARCH_ZS = [-4.8, -14.4, -24.0, -33.6, -43.2];

    function walkable(px, pz){
      for(let i=0;i<bounds.length;i++){
        const b=bounds[i];
        if(px>=b.minX && px<=b.maxX && pz>=b.minZ && pz<=b.maxZ) return true;
      }
      return false;
    }

    function clampWalkable(tx, tz){
      if(walkable(tx, tz)) return {x:tx, z:tz};
      let best = {x:x, z:z}, bestD = Infinity;
      for(let i=0;i<bounds.length;i++){
        const b=bounds[i];
        const cx = Math.max(b.minX+0.15, Math.min(b.maxX-0.15, tx));
        const cz = Math.max(b.minZ+0.15, Math.min(b.maxZ-0.15, tz));
        const d = (cx-tx)*(cx-tx) + (cz-tz)*(cz-tz);
        if(d < bestD){ bestD = d; best = {x:cx, z:cz}; }
      }
      return best;
    }

    function nearestArchZ(pz){
      let best = ARCH_ZS[0], bd = Infinity;
      for(let i=0;i<ARCH_ZS.length;i++){
        const d = Math.abs(ARCH_ZS[i]-pz);
        if(d<bd){ bd=d; best=ARCH_ZS[i]; }
      }
      return best;
    }

    // Keyboard: W/S or Up/Down walk, A/D strafe, Q/E or Left/Right look-around, R/F or PageUp/PageDown pitch
    const keys = {};
    const WALK_CANCEL_KEYS = ['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyQ','KeyE'];
    function onKeyDown(e){
      keys[e.code] = true;
      if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown'].indexOf(e.code) >= 0){
        if(enabled) e.preventDefault();
      }
      if(walking && WALK_CANCEL_KEYS.indexOf(e.code) >= 0) cancelWalk();
    }
    function onKeyUp(e){ keys[e.code] = false; }
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', function(){ for(const k in keys) keys[k]=false; });

    // Mouse drag-to-look + click / double-click detection
    let dragging = false, dragStartX = 0, dragStartY = 0, dragTotal = 0;
    let lastTapTime = 0, lastTapX = 0, lastTapY = 0, tapTimer = null;

    function fireTapOrDoubleTap(cx, cy){
      const now = performance.now();
      if(now - lastTapTime < 280 && Math.abs(cx-lastTapX)<32 && Math.abs(cy-lastTapY)<32){
        clearTimeout(tapTimer); tapTimer = null; lastTapTime = 0;
        if(options.onDoubleTap) options.onDoubleTap(cx, cy);
      } else {
        lastTapTime = now; lastTapX = cx; lastTapY = cy;
        if(tapTimer) clearTimeout(tapTimer);
        tapTimer = setTimeout(function(){
          tapTimer = null;
          if(options.onTap) options.onTap(cx, cy);
        }, 210);
      }
    }

    function mouseDown(e){
      if(!enabled) return;
      if(e.button !== 0) return;
      dragging = true; dragStartX = e.clientX; dragStartY = e.clientY; dragTotal = 0;
    }
    function mouseMove(e){
      if(!dragging || !enabled) return;
      const dx = e.clientX - dragStartX, dy = e.clientY - dragStartY;
      dragStartX = e.clientX; dragStartY = e.clientY;
      dragTotal += Math.abs(dx) + Math.abs(dy);
      if(dragTotal >= 6 && walking) cancelWalk();
      yaw -= dx * 0.0036;
      pitch -= dy * 0.0036;
      pitch = Math.max(-0.95, Math.min(0.95, pitch));
    }
    function mouseUp(){
      if(!dragging) return;
      dragging = false;
      if(dragTotal < 6) fireTapOrDoubleTap(dragStartX, dragStartY);
    }

    domElement.addEventListener('mousedown', mouseDown);
    window.addEventListener('mousemove', mouseMove);
    window.addEventListener('mouseup', mouseUp);

    // Touch controls: 1-finger drag-to-look + tap-to-move/view + glitch-free 2-finger pinch handoff
    let touchDragging = false;
    let touchPinching = false;
    let activeTouchId = null;
    let touchLastX = 0, touchLastY = 0, touchTotal = 0;

    function findTouchById(touchList, id){
      for(let i=0;i<touchList.length;i++){
        if(touchList[i].identifier === id) return touchList[i];
      }
      return null;
    }

    domElement.addEventListener('touchstart', function(e){
      if(!enabled) return;
      e.preventDefault();
      if(e.touches.length >= 2){
        // Transitioning to 2-finger pinch: cancel any 1-finger drag/tap cleanly with zero angle jump
        touchPinching = true;
        touchDragging = false;
        activeTouchId = null;
        touchTotal = 999;
        return;
      }
      if(e.touches.length === 1 && !touchPinching){
        const t = e.touches[0];
        touchDragging = true;
        activeTouchId = t.identifier;
        touchLastX = t.clientX;
        touchLastY = t.clientY;
        touchTotal = 0;
      }
    }, {passive: false});

    domElement.addEventListener('touchmove', function(e){
      if(!enabled) return;
      e.preventDefault();
      if(e.touches.length >= 2 || touchPinching){
        touchDragging = false;
        return;
      }
      if(!touchDragging || e.touches.length !== 1) return;
      const t = (activeTouchId !== null ? findTouchById(e.touches, activeTouchId) : null) || e.touches[0];
      const dx = t.clientX - touchLastX;
      const dy = t.clientY - touchLastY;
      touchLastX = t.clientX;
      touchLastY = t.clientY;
      touchTotal += Math.abs(dx) + Math.abs(dy);
      if(touchTotal >= 10 && walking) cancelWalk();
      yaw -= dx * 0.0042;
      pitch -= dy * 0.0038;
      pitch = Math.max(-0.95, Math.min(0.95, pitch));
    }, {passive: false});

    function onTouchEndOrCancel(e){
      if(e.touches.length === 0){
        const wasTap = touchDragging && !touchPinching && touchTotal < 12;
        const tx = touchLastX, ty = touchLastY;
        touchDragging = false;
        touchPinching = false;
        activeTouchId = null;
        touchTotal = 0;
        if(wasTap && enabled) fireTapOrDoubleTap(tx, ty);
      } else if(e.touches.length === 1 && touchPinching){
        // Still holding 1 finger after a pinch: re-anchor silently without moving camera or firing tap
        touchDragging = false;
        activeTouchId = e.touches[0].identifier;
        touchLastX = e.touches[0].clientX;
        touchLastY = e.touches[0].clientY;
        touchTotal = 999;
      }
    }

    domElement.addEventListener('touchend', onTouchEndOrCancel, {passive: false});
    domElement.addEventListener('touchcancel', onTouchEndOrCancel, {passive: false});

    // Smooth walk-to pathfinding
    function cancelWalk(){ walking=false; walkAnim=null; }
    function sampleLine(ax,az,bx,bz){
      const d = Math.sqrt((bx-ax)*(bx-ax)+(bz-az)*(bz-az));
      const steps = Math.max(2, Math.ceil(d*4));
      for(let i=0;i<=steps;i++){
        const t=i/steps;
        if(!walkable(ax+(bx-ax)*t, az+(bz-az)*t)) return false;
      }
      return true;
    }
    function dedupePath(pts){
      const out = [];
      for(let i=0;i<pts.length;i++){
        if(!out.length || Math.hypot(pts[i].x-out[out.length-1].x, pts[i].z-out[out.length-1].z) > 0.12){
          out.push(pts[i]);
        }
      }
      return out.length ? out : [{x:x, z:z}];
    }
    function buildPath(sx,sz,tx,tz){
      if(sampleLine(sx,sz,tx,tz)) return [{x:tx,z:tz}];
      const pts = [];
      if(Math.abs(sx) > 8.6){
        const az = nearestArchZ(sz);
        pts.push({x: sx, z: az});
        pts.push({x: sx < 0 ? -6.8 : 6.8, z: az});
      } else if(sz < -47.8){
        pts.push({x: 0, z: sz});
        pts.push({x: 0, z: -45.5});
      }
      const midZ = tz < -47.8 ? -45.5 : (Math.abs(tx) > 8.6 ? nearestArchZ(tz) : tz);
      pts.push({x: 0, z: pts.length ? pts[pts.length-1].z : Math.max(-46.5, Math.min(-1, sz))});
      pts.push({x: 0, z: Math.max(-46.5, Math.min(-1, midZ))});
      if(Math.abs(tx) > 8.6){
        const taz = nearestArchZ(tz);
        pts.push({x: tx < 0 ? -6.8 : 6.8, z: taz});
        pts.push({x: tx, z: taz});
      } else if(tz < -47.8){
        pts.push({x: 0, z: -50.5});
      }
      pts.push({x: tx, z: tz});
      return dedupePath(pts);
    }

    function walkTo(target, onDone){
      if(walking) cancelWalk();
      const clamped = clampWalkable(target.x, target.z);
      const tx = clamped.x, tz = clamped.z;
      const path = buildPath(x, z, tx, tz);
      let totalDist = 0, prevX = x, prevZ = z;
      for(let i=0;i<path.length;i++){
        totalDist += Math.hypot(path[i].x-prevX, path[i].z-prevZ);
        prevX = path[i].x; prevZ = path[i].z;
      }
      const dur = Math.max(0.55, Math.min(4.8, totalDist / 5.4));
      const targetYaw = (typeof target.yaw === 'number') ? target.yaw : (totalDist > 0.25 ? Math.atan2(-(tx - x), -(tz - z)) : yaw);
      const targetPitch = (typeof target.pitch === 'number') ? Math.max(-0.85, Math.min(0.85, target.pitch)) : 0;
      let dyaw = targetYaw - yaw;
      while(dyaw > Math.PI) dyaw -= 2*Math.PI;
      while(dyaw < -Math.PI) dyaw += 2*Math.PI;
      walking = true;
      walkAnim = {
        path: path, dur: dur, t: 0, sx: x, sz: z,
        startYaw: yaw, dyaw: dyaw,
        startPitch: pitch, dpitch: targetPitch - pitch,
        onDone: onDone
      };
    }

    function update(dt){
      if(!enabled) return;
      if(walking && walkAnim){
        const a = walkAnim;
        a.t += dt;
        const p = Math.min(1, a.t / a.dur);
        const ep = p < 0.5 ? 4*p*p*p : 1 - Math.pow(-2*p + 2, 3) / 2;
        yaw = a.startYaw + a.dyaw * ep;
        pitch = a.startPitch + a.dpitch * ep;

        let totalDist = 0, prevX = a.sx, prevZ = a.sz;
        const dists = [];
        for(let i=0;i<a.path.length;i++){
          const d = Math.hypot(a.path[i].x - prevX, a.path[i].z - prevZ);
          dists.push(d); totalDist += d; prevX = a.path[i].x; prevZ = a.path[i].z;
        }
        const targetDist = ep * totalDist;
        let acc = 0;
        for(let i=0;i<a.path.length;i++){
          if(acc + dists[i] >= targetDist || i === a.path.length - 1){
            const seg = dists[i] > 0.0001 ? Math.min(1, Math.max(0, (targetDist - acc) / dists[i])) : 1;
            const prev = i === 0 ? {x: a.sx, z: a.sz} : a.path[i-1];
            x = prev.x + (a.path[i].x - prev.x) * seg;
            z = prev.z + (a.path[i].z - prev.z) * seg;
            break;
          }
          acc += dists[i];
        }
        bobT += dt * 7.5;
        if(p >= 1){
          x = a.path[a.path.length-1].x;
          z = a.path[a.path.length-1].z;
          yaw = a.startYaw + a.dyaw;
          pitch = a.startPitch + a.dpitch;
          walking = false; walkAnim = null; bobT = 0;
          if(a.onDone) a.onDone();
        }
      } else {
        let turn = 0, tilt = 0;
        if(keys.KeyQ || keys.ArrowLeft) turn += 1;
        if(keys.KeyE || keys.ArrowRight) turn -= 1;
        if(keys.KeyR || keys.PageUp) tilt += 1;
        if(keys.KeyF || keys.PageDown) tilt -= 1;
        if(turn !== 0) yaw += turn * TURN_SPD * dt;
        if(tilt !== 0) pitch = Math.max(-0.95, Math.min(0.95, pitch + tilt * PITCH_SPD * dt));

        let fwd = 0, str = 0;
        if(keys.KeyW || keys.ArrowUp) fwd += 1;
        if(keys.KeyS || keys.ArrowDown) fwd -= 1;
        if(keys.KeyA) str -= 1;
        if(keys.KeyD) str += 1;
        const spd = (keys.ShiftLeft || keys.ShiftRight) ? SPD * RUN : SPD;
        if(Math.abs(fwd) > 0.01 || Math.abs(str) > 0.01){
          const len = Math.hypot(fwd, str);
          if(len > 1){ fwd /= len; str /= len; }
          const sinY = Math.sin(yaw), cosY = Math.cos(yaw);
          const dx = (sinY * (-fwd) + cosY * str) * spd * dt;
          const dz = (cosY * (-fwd) - sinY * str) * spd * dt;
          const nx = x + dx, nz = z + dz;
          if(walkable(nx, nz)){ x = nx; z = nz; }
          else if(walkable(nx, z)){ x = nx; }
          else if(walkable(x, nz)){ z = nz; }
          bobT += dt * spd * 2.8;
        } else { bobT = 0; }
      }
      let bobY = 0, bobR = 0;
      if(!reducedMotion && bobT > 0){
        bobY = Math.sin(bobT) * 0.028;
        bobR = Math.sin(bobT * 0.5) * 0.006;
      }
      camera.position.set(x, EYE + bobY, z);
      camera.rotation.set(pitch, yaw, bobR);
    }

    function setEnabled(b){
      enabled = b;
      if(!b){
        dragging = false;
        touchDragging = false;
        touchPinching = false;
        activeTouchId = null;
      }
    }
    function setPose(px, pz, py, pp){ x = px; z = pz; yaw = py; pitch = pp || 0; cancelWalk(); }
    function isWalking(){ return walking; }
    function getPosition(){ return {x:x, z:z, yaw:yaw, pitch:pitch}; }

    return {
      update: update, walkTo: walkTo, cancelWalk: cancelWalk, setEnabled: setEnabled,
      setPose: setPose, isWalking: isWalking, getPosition: getPosition, clampWalkable: clampWalkable
    };
  };
})();

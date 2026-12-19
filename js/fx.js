// js/fx.js — HDR Bloom + ACES Filmic Tone Mapping & sRGB output for Three.js r158
(function () {
  var renderer, scene, camera, quad, quadScene, quadCam;
  var rtScene, rtBright, rtH, rtV;
  var matBright, matBlur, matFinal;
  var enabled = true, ok = false;

  var vs = [
    'varying vec2 vUv;',
    'void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}'
  ].join('\n');

  var fsBright = [
    'uniform sampler2D tDiffuse;uniform float threshold;varying vec2 vUv;',
    'void main(){vec4 c=texture2D(tDiffuse,vUv);float b=dot(c.rgb,vec3(0.2126,0.7152,0.0722));',
    'gl_FragColor=vec4(c.rgb*smoothstep(threshold,threshold+0.25,b),1.0);}'
  ].join('\n');

  var fsBlur = [
    'uniform sampler2D tDiffuse;uniform vec2 dir;varying vec2 vUv;',
    'void main(){vec4 s=texture2D(tDiffuse,vUv)*0.227027;',
    's+=texture2D(tDiffuse,vUv+dir*1.3846)*0.3162162;',
    's+=texture2D(tDiffuse,vUv-dir*1.3846)*0.3162162;',
    's+=texture2D(tDiffuse,vUv+dir*3.2308)*0.0702702;',
    's+=texture2D(tDiffuse,vUv-dir*3.2308)*0.0702702;',
    'gl_FragColor=s;}'
  ].join('\n');

  // Proper HDR composite -> subtle photographic clarity & gentle vignette -> ACESFilmic tone mapping -> sRGB output!
  var fsFinal = [
    'uniform sampler2D tScene,tBloom;uniform float bloomStr;varying vec2 vUv;',
    'void main(){',
    '  vec3 sceneCol = texture2D(tScene, vUv).rgb;',
    '  vec3 bloomCol = texture2D(tBloom, vUv).rgb;',
    '  vec3 hdr = sceneCol + bloomCol * bloomStr;',
    '  // Subtle HDR shadow/highlight micro-contrast & rich warm-neutral filmic balance',
    '  float lum = dot(hdr, vec3(0.2126, 0.7152, 0.0722));',
    '  hdr = mix(vec3(lum), hdr, 1.06);',
    '  vec2 d = vUv - 0.5;',
    '  float vig = 1.0 - dot(d, d) * 0.20;',
    '  gl_FragColor = vec4(max(hdr * vig, vec3(0.0)), 1.0);',
    '  #include <tonemapping_fragment>',
    '  #include <colorspace_fragment>',
    '}'
  ].join('\n');

  function mkRT(w, h) {
    return new THREE.WebGLRenderTarget(w, h, {
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat, type: THREE.HalfFloatType, depthBuffer: false
    });
  }

  function mkQuad(mat) {
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1,-1,0, 3,-1,0, -1,3,0]), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0,0, 2,0, 0,2]), 2));
    var m = new THREE.Mesh(g, mat); m.frustumCulled = false; return m;
  }

  function resize(w, h) {
    var qw = Math.max(1, w >> 2), qh = Math.max(1, h >> 2);
    if (rtScene) { rtScene.dispose(); rtBright.dispose(); rtH.dispose(); rtV.dispose(); }
    rtScene = new THREE.WebGLRenderTarget(w, h, {
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat, type: THREE.HalfFloatType, depthBuffer: true
    });
    rtBright = mkRT(qw, qh); rtH = mkRT(qw, qh); rtV = mkRT(qw, qh);
    matBright.uniforms.tDiffuse.value = rtScene.texture;
    matBlur.uniforms.tDiffuse.value = rtBright.texture;
    matFinal.uniforms.tScene.value = rtScene.texture;
    matFinal.uniforms.tBloom.value = rtV.texture;
  }

  function draw(mat, target) {
    quad.material = mat;
    renderer.setRenderTarget(target);
    renderer.render(quadScene, quadCam);
  }

  CG.fx = {
    init: function (r, s, c) {
      renderer = r; scene = s; camera = c;
      try {
        quadScene = new THREE.Scene();
        quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
        matBright = new THREE.ShaderMaterial({
          vertexShader: vs, fragmentShader: fsBright,
          uniforms: { tDiffuse: { value: null }, threshold: { value: 0.98 } },
          depthTest: false, depthWrite: false, toneMapped: false
        });
        matBlur = new THREE.ShaderMaterial({
          vertexShader: vs, fragmentShader: fsBlur,
          uniforms: { tDiffuse: { value: null }, dir: { value: new THREE.Vector2() } },
          depthTest: false, depthWrite: false, toneMapped: false
        });
        matFinal = new THREE.ShaderMaterial({
          vertexShader: vs, fragmentShader: fsFinal,
          uniforms: { tScene: { value: null }, tBloom: { value: null }, bloomStr: { value: 0.32 } },
          depthTest: false, depthWrite: false, toneMapped: true
        });
        quad = mkQuad(matFinal);
        quadScene.add(quad);
        var sz = renderer.getDrawingBufferSize(new THREE.Vector2());
        resize(Math.max(1, sz.x), Math.max(1, sz.y));
        ok = true;
      } catch (e) { console.warn('fx init failed', e); ok = false; }
      return this;
    },

    render: function () {
      if (!ok || !enabled) { renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
      try {
        var sz = renderer.getDrawingBufferSize(new THREE.Vector2());
        var rw = Math.max(1, sz.x), rh = Math.max(1, sz.y);
        if (rtScene.width !== rw || rtScene.height !== rh) resize(rw, rh);
        renderer.setRenderTarget(rtScene);
        renderer.render(scene, camera);
        draw(matBright, rtBright);
        matBlur.uniforms.tDiffuse.value = rtBright.texture;
        matBlur.uniforms.dir.value.set(1.0 / rtBright.width, 0);
        draw(matBlur, rtH);
        matBlur.uniforms.tDiffuse.value = rtH.texture;
        matBlur.uniforms.dir.value.set(0, 1.0 / rtBright.height);
        draw(matBlur, rtV);
        renderer.setRenderTarget(null);
        draw(matFinal, null);
      } catch (e) {
        console.warn('fx render failed', e); ok = false;
        renderer.setRenderTarget(null); renderer.render(scene, camera);
      }
    },

    setEnabled: function (b) {
      enabled = !!b;
      if (!enabled) { renderer.setRenderTarget(null); renderer.render(scene, camera); }
    }
  };
})();

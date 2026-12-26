// js/ui.js — HUD, Chapel Jump Drawer, Ambient Audio, and Zoomable Artwork View & Buy Modal
(function () {
  'use strict';
  window.CG = window.CG || {};
  var popup, closeBtn, media, img, sectionEl, title, story, price, buy, label, loading, msg, soundBtn;
  var zoomResetBtn;
  var audioCtx, masterGain, soundOn = false, lastSection = '';

  // Modal image zoom & pan state
  var imgScale = 1, imgTx = 0, imgTy = 0;
  var modalPinchDist = 0, modalPinchScale = 1, modalPinching = false;
  var modalPanning = false, modalPanX = 0, modalPanY = 0, modalMoved = 0;

  function applyImgTransform() {
    if (!img) return;
    if (imgScale <= 1.01) {
      imgScale = 1;
      imgTx = 0;
      imgTy = 0;
    } else {
      var maxPan = (imgScale - 1) * 160;
      imgTx = Math.max(-maxPan, Math.min(maxPan, imgTx));
      imgTy = Math.max(-maxPan, Math.min(maxPan, imgTy));
    }
    img.style.transform = 'translate(' + imgTx.toFixed(1) + 'px,' + imgTy.toFixed(1) + 'px) scale(' + imgScale.toFixed(3) + ')';
    if (media) media.classList.toggle('is-zoomed', imgScale > 1.01);
    if (zoomResetBtn) zoomResetBtn.textContent = imgScale.toFixed(1).replace(/\.0$/, '') + '×';
  }

  function setImgZoom(nextScale) {
    imgScale = Math.max(1, Math.min(3.5, nextScale));
    applyImgTransform();
  }

  function resetImgZoom() {
    imgScale = 1;
    imgTx = 0;
    imgTy = 0;
    applyImgTransform();
  }

  function lookupSectionTitle(sectionId) {
    if (!sectionId) return '';
    if (sectionId === 'best-sellers') return 'Best Sellers';
    if (window.GALLERY_DATA && Array.isArray(window.GALLERY_DATA.sections)) {
      for (var i = 0; i < window.GALLERY_DATA.sections.length; i++) {
        if (window.GALLERY_DATA.sections[i].id === sectionId) {
          return window.GALLERY_DATA.sections[i].title;
        }
      }
    }
    return sectionId.replace(/-/g, ' ');
  }

  function init() {
    if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
      document.body.classList.add('is-touch');
    }

    popup = document.getElementById('popup');
    closeBtn = popup.querySelector('.popup-close');
    media = document.getElementById('popup-media');
    img = popup.querySelector('.popup-img');
    sectionEl = popup.querySelector('.popup-section');
    title = popup.querySelector('.popup-title');
    story = popup.querySelector('.popup-story');
    price = popup.querySelector('.popup-price');
    buy = popup.querySelector('.popup-buy');
    zoomResetBtn = popup.querySelector('[data-zoom="reset"]');
    label = document.getElementById('section-label');
    loading = document.getElementById('loading');
    msg = document.getElementById('message');
    soundBtn = document.getElementById('sound-toggle');

    closeBtn.addEventListener('click', closePopup);
    popup.addEventListener('click', function (e) { if (e.target === popup) closePopup(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOpen()) closePopup(); });
    img.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    img.addEventListener('dragstart', function (e) { e.preventDefault(); });
    soundBtn.addEventListener('click', toggleSound);

    // Zoom buttons inside artwork modal
    var zBtns = popup.querySelectorAll('.popup-zoom-btn');
    for (var i = 0; i < zBtns.length; i++) {
      zBtns[i].addEventListener('click', function (e) {
        e.stopPropagation();
        var action = this.getAttribute('data-zoom');
        if (action === 'in') setImgZoom(imgScale + 0.5);
        else if (action === 'out') setImgZoom(imgScale - 0.5);
        else resetImgZoom();
      });
    }

    // Tap-to-enlarge + pinch-to-zoom + pan inside modal image area
    if (media) {
      media.addEventListener('click', function (e) {
        if (e.target.closest('.popup-zoom-controls')) return;
        if (modalMoved > 10) { modalMoved = 0; return; }
        setImgZoom(imgScale > 1.2 ? 1 : 2.1);
      });

      media.addEventListener('touchstart', function (e) {
        if (e.target.closest('.popup-zoom-controls')) return;
        if (e.touches.length === 2) {
          e.preventDefault();
          modalPinching = true;
          modalPanning = false;
          var dx = e.touches[0].clientX - e.touches[1].clientX;
          var dy = e.touches[0].clientY - e.touches[1].clientY;
          modalPinchDist = Math.max(4, Math.hypot(dx, dy));
          modalPinchScale = imgScale;
        } else if (e.touches.length === 1 && imgScale > 1.01) {
          modalPanning = true;
          modalPanX = e.touches[0].clientX;
          modalPanY = e.touches[0].clientY;
          modalMoved = 0;
        }
      }, { passive: false });

      media.addEventListener('touchmove', function (e) {
        if (modalPinching && e.touches.length === 2) {
          e.preventDefault();
          var dx = e.touches[0].clientX - e.touches[1].clientX;
          var dy = e.touches[0].clientY - e.touches[1].clientY;
          var dist = Math.max(4, Math.hypot(dx, dy));
          setImgZoom(modalPinchScale * (dist / modalPinchDist));
        } else if (modalPanning && e.touches.length === 1 && imgScale > 1.01) {
          e.preventDefault();
          var mx = e.touches[0].clientX - modalPanX;
          var my = e.touches[0].clientY - modalPanY;
          modalPanX = e.touches[0].clientX;
          modalPanY = e.touches[0].clientY;
          modalMoved += Math.abs(mx) + Math.abs(my);
          imgTx += mx;
          imgTy += my;
          applyImgTransform();
        }
      }, { passive: false });

      media.addEventListener('touchend', function (e) {
        if (e.touches.length < 2) modalPinching = false;
        if (e.touches.length === 0) modalPanning = false;
      }, { passive: false });
    }
  }

  function openPopup(p) {
    resetImgZoom();
    img.src = p.viewImage;
    img.alt = p.alt || p.title;
    if (sectionEl) sectionEl.textContent = lookupSectionTitle(p.section);
    title.textContent = p.title;
    story.textContent = p.story || '';
    var rawPrice = p.price == null ? '' : String(p.price).trim();
    var v = parseFloat(rawPrice.replace(/[^0-9.]/g, ''));
    price.textContent = isNaN(v) ? rawPrice : new Intl.NumberFormat('en-GB', { style: 'currency', currency: p.currency || 'GBP' }).format(v);
    if (p.etsyUrl && p.etsyUrl.indexOf('https://www.etsy.com/') === 0) {
      buy.href = p.etsyUrl;
      buy.hidden = false;
    } else {
      buy.hidden = true;
    }
    popup.hidden = false;
    closeBtn.focus();
    if (CG.ui.onPopupChange) CG.ui.onPopupChange(true);
  }

  function closePopup() {
    popup.hidden = true;
    img.src = '';
    resetImgZoom();
    if (CG.ui.onPopupChange) CG.ui.onPopupChange(false);
  }

  function isOpen() { return !popup.hidden; }
  function setSection(text) { if (text !== lastSection) { lastSection = text; label.textContent = text; } }
  function hideLoading() { loading.hidden = true; }
  function showMessage(text) { msg.textContent = text; msg.hidden = false; }

  function buildAmbience() {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = audioCtx.createGain(); masterGain.gain.value = 0;
    masterGain.connect(audioCtx.destination);
    var now = audioCtx.currentTime;
    [55, 82.4].forEach(function (f) {
      var o = audioCtx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      var g = audioCtx.createGain(); g.gain.value = 0.35;
      var lfo = audioCtx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 0.07;
      var lfoG = audioCtx.createGain(); lfoG.gain.value = 1.5;
      lfo.connect(lfoG); lfoG.connect(o.frequency); lfo.start(now);
      o.connect(g); g.connect(masterGain); o.start(now);
    });
    var len = audioCtx.sampleRate * 2, buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    var d = buf.getChannelData(0); for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    var ns = audioCtx.createBufferSource(); ns.buffer = buf; ns.loop = true;
    var lp = audioCtx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 400;
    var ng = audioCtx.createGain(); ng.gain.value = 0.12;
    ns.connect(lp); lp.connect(ng); ng.connect(masterGain); ns.start(now);
    [220, 277, 330].forEach(function (f) {
      var o = audioCtx.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
      var g = audioCtx.createGain(); g.gain.value = 0;
      var lfo = audioCtx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 0.05 + Math.random() * 0.03;
      var lfoG = audioCtx.createGain(); lfoG.gain.value = 0.015;
      lfo.connect(lfoG); lfoG.connect(g.gain); lfo.start(now);
      o.connect(g); g.connect(masterGain); o.start(now);
    });
  }

  function toggleSound() {
    if (!audioCtx) buildAmbience();
    soundOn = !soundOn;
    var now = audioCtx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(masterGain.gain.value, now);
    if (soundOn) {
      audioCtx.resume();
      masterGain.gain.linearRampToValueAtTime(0.06, now + 0.8);
    } else {
      masterGain.gain.linearRampToValueAtTime(0, now + 0.8);
      setTimeout(function () { if (!soundOn) audioCtx.suspend(); }, 900);
    }
    soundBtn.textContent = 'Sound: ' + (soundOn ? 'On' : 'Off');
    soundBtn.setAttribute('aria-pressed', String(soundOn));
  }

  CG.ui = {
    init: init, openPopup: openPopup, closePopup: closePopup, isOpen: isOpen,
    setSection: setSection, hideLoading: hideLoading, showMessage: showMessage
  };
})();

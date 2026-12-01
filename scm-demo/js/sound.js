/* =========================================================
 * 사운드 — Web Audio API 합성 (외부 음원 없음)
 * - 첫 사용자 제스처에서 AudioContext 를 만들고 resume 한다.
 * - 효과음 기본 ON, 앰비언트(BGM) 기본 OFF.
 * - 사무실에서 쓰기 좋게 전체 음량을 낮게 잡는다.
 *   SCM.Sound.play('ui'|'nav'|'success'|'quest'|'submit'|'approve'|
 *                  'stamp'|'hit'|'defeat'|'levelup'|'error'|'coin')
 * =======================================================*/
(function (global) {
  'use strict';
  var SCM = (global.SCM = global.SCM || {});

  var ctx = null;
  var master = null;
  var ambient = null;
  var muted = false;
  var ambientOn = false;
  var noiseBuf = null;

  try {
    muted = localStorage.getItem('scm-rpg-muted') === '1';
    ambientOn = localStorage.getItem('scm-rpg-ambient') === '1';
  } catch (e) {}

  function AC() {
    return global.AudioContext || global.webkitAudioContext;
  }

  function ensure() {
    if (!AC()) return null;
    if (!ctx) {
      try {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = muted ? 0 : 0.55;
        master.connect(ctx.destination);
      } catch (e) { ctx = null; return null; }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function unlock() { ensure(); }

  function setMuted(v) {
    muted = !!v;
    try { localStorage.setItem('scm-rpg-muted', muted ? '1' : '0'); } catch (e) {}
    if (master) master.gain.setTargetAtTime(muted ? 0 : 0.55, ctx.currentTime, 0.02);
    if (muted) stopAmbient();
    return muted;
  }

  function isMuted() { return muted; }

  function tone(freq, dur, type, gain, when, slideTo) {
    if (!ctx || muted) return;
    var t0 = ctx.currentTime + (when || 0);
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain || 0.08), t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.03);
  }

  function noise(dur, gain, freq, when) {
    if (!ctx || muted) return;
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.5), ctx.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    var t0 = ctx.currentTime + (when || 0);
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    var f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq || 1200;
    f.Q.value = 0.9;
    var g = ctx.createGain();
    g.gain.setValueAtTime(gain || 0.05, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0); src.stop(t0 + dur + 0.02);
  }

  var RECIPES = {
    ui: function () { tone(1180, 0.045, 'sine', 0.035); noise(0.02, 0.012, 2600); },
    nav: function () { tone(720, 0.07, 'sine', 0.05); tone(960, 0.09, 'sine', 0.035, 0.045); },
    success: function () {
      tone(784, 0.12, 'sine', 0.07); tone(1046, 0.16, 'sine', 0.06, 0.09);
      tone(1568, 0.22, 'sine', 0.04, 0.18);
    },
    quest: function () {
      tone(523, 0.09, 'triangle', 0.07); tone(784, 0.14, 'triangle', 0.06, 0.07);
      noise(0.05, 0.015, 1800, 0.02);
    },
    submit: function () {
      tone(587, 0.08, 'triangle', 0.06); tone(880, 0.16, 'sine', 0.05, 0.06);
    },
    approve: function () {
      tone(523, 0.22, 'sine', 0.05); tone(659, 0.22, 'sine', 0.045, 0.03);
      tone(784, 0.3, 'sine', 0.04, 0.06); tone(1046, 0.3, 'sine', 0.03, 0.12);
    },
    stamp: function () {
      // 묵직한 타격 + 종이 울림
      tone(110, 0.16, 'sine', 0.16, 0, 52);
      noise(0.12, 0.09, 320);
      tone(1046, 0.26, 'sine', 0.05, 0.1);
      tone(1318, 0.3, 'sine', 0.035, 0.16);
    },
    hit: function () {
      tone(220, 0.12, 'square', 0.07, 0, 70);
      noise(0.09, 0.07, 700);
    },
    defeat: function () {
      var notes = [392, 523, 659, 784, 1046];
      notes.forEach(function (n, i) { tone(n, 0.3, 'triangle', 0.07, i * 0.11); });
      tone(196, 0.5, 'sine', 0.09);
      noise(0.35, 0.04, 500, 0.05);
    },
    levelup: function () {
      var notes = [523, 659, 784, 1046, 1318, 1568];
      notes.forEach(function (n, i) { tone(n, 0.26, 'sine', 0.06, i * 0.09); });
      tone(261, 0.6, 'triangle', 0.05, 0.02);
      tone(392, 0.6, 'triangle', 0.035, 0.06);
    },
    error: function () { tone(196, 0.12, 'sawtooth', 0.05); tone(147, 0.16, 'sawtooth', 0.045, 0.09); },
    coin: function () { tone(1046, 0.07, 'square', 0.04); tone(1568, 0.12, 'square', 0.03, 0.06); },
    verify: function () { tone(659, 0.12, 'sine', 0.06); tone(988, 0.18, 'sine', 0.05, 0.08); }
  };

  function play(name) {
    if (muted) return;
    if (!ensure()) return;
    var fn = RECIPES[name] || RECIPES.ui;
    try { fn(); } catch (e) {}
  }

  /* ---------- 앰비언트 (아주 은은한 패드) ---------- */
  function startAmbient() {
    if (!ensure() || muted) return;
    if (ambient) return;
    try {
      var g = ctx.createGain();
      g.gain.value = 0.0001;
      g.gain.exponentialRampToValueAtTime(0.028, ctx.currentTime + 2.5);
      var f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 520;
      f.Q.value = 0.6;
      var o1 = ctx.createOscillator(); o1.type = 'sine'; o1.frequency.value = 110;
      var o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = 164.81;
      var o3 = ctx.createOscillator(); o3.type = 'triangle'; o3.frequency.value = 220.3;
      var g3 = ctx.createGain(); g3.gain.value = 0.35;
      o1.connect(f); o2.connect(f); o3.connect(g3); g3.connect(f);
      f.connect(g); g.connect(master);
      o1.start(); o2.start(); o3.start();
      ambient = { nodes: [o1, o2, o3], gain: g };
    } catch (e) {}
  }

  function stopAmbient() {
    if (!ambient || !ctx) return;
    try {
      var a = ambient;
      a.gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.3);
      setTimeout(function () {
        a.nodes.forEach(function (n) { try { n.stop(); } catch (e) {} });
      }, 900);
    } catch (e) {}
    ambient = null;
  }

  function setAmbient(on) {
    ambientOn = !!on;
    try { localStorage.setItem('scm-rpg-ambient', ambientOn ? '1' : '0'); } catch (e) {}
    if (ambientOn) startAmbient(); else stopAmbient();
    return ambientOn;
  }

  SCM.Sound = {
    unlock: unlock,
    play: play,
    setMuted: setMuted,
    isMuted: isMuted,
    toggle: function () { return setMuted(!muted); },
    setAmbient: setAmbient,
    isAmbient: function () { return ambientOn; },
    ambientOnBoot: function () { if (ambientOn) startAmbient(); }
  };
})(window);

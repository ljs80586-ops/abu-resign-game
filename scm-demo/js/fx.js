/* =========================================================
 * 시각 효과 — AI 아트 + 3D 틸트/패럴랙스 + Canvas 파티클
 * Three.js 도형 캐릭터 대신 생성 아트워크를 사용한다.
 * =======================================================*/
(function (global) {
  'use strict';
  var SCM = (global.SCM = global.SCM || {});
  var reduce = false;
  try { reduce = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  /* ---------- 3D 틸트 (포인터가 있는 기기에서만) ---------- */
  function bindTilt() {
    if (reduce) return;
    var fine = true;
    try { fine = global.matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) {}
    if (!fine) return;

    Array.prototype.forEach.call(document.querySelectorAll('[data-tilt]'), function (el) {
      if (el._tiltBound) return;
      el._tiltBound = true;
      var raf = null;
      function move(e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        if (raf) return;
        raf = requestAnimationFrame(function () {
          raf = null;
          el.style.setProperty('--rx', (-py * 6).toFixed(2) + 'deg');
          el.style.setProperty('--ry', (px * 8).toFixed(2) + 'deg');
          el.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
          el.style.setProperty('--my', (py * 100).toFixed(1) + '%');
        });
      }
      function leave() {
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--ry', '0deg');
        el.style.setProperty('--mx', '50%');
        el.style.setProperty('--my', '50%');
      }
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerleave', leave);
    });
  }

  /* ---------- 은은한 파티클 캔버스 ---------- */
  function mountParticles(canvas) {
    if (!canvas || canvas._bound) return;
    canvas._bound = true;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var colors = (canvas.getAttribute('data-colors') || '#e8c06a,#6cb8ff').split(',');
    var n = Number(canvas.getAttribute('data-count') || 26);
    if (reduce) n = 0;
    var dots = [];
    var w = 0, h = 0, dpr = Math.min(2, global.devicePixelRatio || 1);
    var running = false, raf = null;

    function resize() {
      var r = canvas.getBoundingClientRect();
      w = Math.max(1, r.width); h = Math.max(1, r.height);
      canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function seed() {
      dots = [];
      for (var i = 0; i < n; i++) {
        dots.push({
          x: Math.random() * w, y: Math.random() * h,
          r: 0.6 + Math.random() * 1.8,
          vy: -0.08 - Math.random() * 0.22,
          vx: (Math.random() - 0.5) * 0.12,
          a: 0.15 + Math.random() * 0.5,
          c: colors[i % colors.length],
          p: Math.random() * Math.PI * 2
        });
      }
    }
    function frame(t) {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < dots.length; i++) {
        var d = dots[i];
        d.y += d.vy; d.x += d.vx;
        if (d.y < -4) { d.y = h + 4; d.x = Math.random() * w; }
        var tw = 0.55 + 0.45 * Math.sin(t / 900 + d.p);
        ctx.globalAlpha = d.a * tw;
        ctx.fillStyle = d.c;
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.10 * tw;
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r * 3.2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    }
    function start() {
      if (running || !n) return;
      running = true; raf = requestAnimationFrame(frame);
    }
    function stop() { running = false; if (raf) cancelAnimationFrame(raf); }

    resize(); seed();
    if ('IntersectionObserver' in global) {
      new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (en.isIntersecting) start(); else stop(); });
      }, { threshold: 0.05 }).observe(canvas);
    } else start();
    global.addEventListener('resize', function () { resize(); seed(); });
  }

  /* ---------- 파티클 폭발 (DOM) ---------- */
  function burst(x, y, opts) {
    if (reduce) return;
    opts = opts || {};
    var n = opts.count || 18;
    var colors = opts.colors || ['#e8c06a', '#f7e3a8', '#ffe9b0'];
    var layer = document.getElementById('fxLayer');
    if (!layer) return;
    for (var i = 0; i < n; i++) {
      var s = document.createElement('span');
      var a = Math.random() * Math.PI * 2;
      var d = 40 + Math.random() * (opts.spread || 110);
      s.className = 'spark';
      s.style.left = x + 'px'; s.style.top = y + 'px';
      s.style.background = colors[i % colors.length];
      s.style.setProperty('--tx', Math.cos(a) * d + 'px');
      s.style.setProperty('--ty', Math.sin(a) * d - 20 + 'px');
      s.style.animationDelay = (Math.random() * 0.06) + 's';
      layer.appendChild(s);
      setTimeout(function (node) { return function () { node.remove(); }; }(s), 900);
    }
  }

  /* ---------- 결재 도장 임팩트 ---------- */
  function stampBurst(anchor) {
    if (reduce) { if (anchor) burst(anchor.x, anchor.y, { count: 8 }); return; }
    var rect = anchor || { x: innerWidth / 2, y: innerHeight / 2 };
    var d = document.createElement('div');
    d.className = 'stamp-fx';
    d.innerHTML = '<div class="stamp-fx-ring"></div><div class="stamp-fx-mark">승인<small>SCM GUILD</small></div><div class="stamp-fx-ring r2"></div>';
    document.body.appendChild(d);
    document.body.classList.add('screen-shake');
    burst(rect.x, rect.y, { count: 28, spread: 150, colors: ['#e8c06a', '#f7e3a8', '#ffb454', '#fff6d8'] });
    setTimeout(function () { d.remove(); document.body.classList.remove('screen-shake'); }, 900);
  }

  /* ---------- 레벨업 광선 ---------- */
  function levelBurst() {
    if (reduce) return;
    var d = document.createElement('div');
    d.className = 'level-rays';
    document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, 1800);
    for (var i = 0; i < 3; i++) {
      setTimeout(function () {
        burst(innerWidth / 2 + (Math.random() - 0.5) * 120, innerHeight * 0.45, { count: 20, spread: 180, colors: ['#f7e3a8', '#e8c06a', '#8fd7ff', '#b9f3d8'] });
      }, i * 260);
    }
  }

  function refresh() {
    bindTilt();
    Array.prototype.forEach.call(document.querySelectorAll('canvas[data-particles]'), mountParticles);
  }

  SCM.FX = {
    refresh: refresh,
    burst: burst,
    stampBurst: stampBurst,
    levelBurst: levelBurst,
    reduced: reduce
  };
})(window);

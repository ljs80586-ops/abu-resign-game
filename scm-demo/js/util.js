/* =========================================================
 * 공통 유틸 — 날짜, HTML 이스케이프, 포맷, 아바타 SVG
 * =======================================================*/
(function (global) {
  'use strict';
  var SCM = (global.SCM = global.SCM || {});

  var DAYS = ['일', '월', '화', '수', '목', '금', '토'];

  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function ymd(d) {
    d = d ? new Date(d) : new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function addDays(base, n) {
    var d = new Date(base.getTime());
    d.setDate(d.getDate() + n);
    return d;
  }

  function parseYmd(s) {
    var p = String(s).split('-');
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }

  function dateLabel(s) {
    if (!s) return '';
    var d = parseYmd(s);
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + DAYS[d.getDay()] + ')';
  }

  function shortDate(s) {
    if (!s) return '';
    var d = parseYmd(s);
    return (d.getMonth() + 1) + '/' + d.getDate();
  }

  function relDay(s, today) {
    var t = today || ymd();
    if (s === t) return '오늘';
    if (s === ymd(addDays(parseYmd(t), 1))) return '내일';
    if (s === ymd(addDays(parseYmd(t), -1))) return '어제';
    return shortDate(s);
  }

  function timeLabel(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    return pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  function ago(iso) {
    if (!iso) return '';
    var diff = Date.now() - new Date(iso).getTime();
    var m = Math.floor(diff / 60000);
    if (m < 1) return '방금';
    if (m < 60) return m + '분 전';
    var h = Math.floor(m / 60);
    if (h < 24) return h + '시간 전';
    var d = Math.floor(h / 24);
    if (d < 7) return d + '일 전';
    return shortDate(ymd(new Date(iso)));
  }

  var ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ESC[c]; });
  }

  function num(n) {
    return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function phoneFmt(v) {
    var d = String(v || '').replace(/\D/g, '');
    if (d.indexOf('82') === 0 && d.length >= 12) d = '0' + d.slice(2);
    d = d.slice(0, 11);
    if (d.length < 4) return d;
    if (d.length < 8) return d.slice(0, 3) + '-' + d.slice(3);
    if (d.length < 11) return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
    return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
  }

  function e164(v) {
    var d = String(v || '').replace(/\D/g, '');
    if (d.indexOf('82') === 0) d = d.slice(2);
    if (d.indexOf('0') === 0) d = d.slice(1);
    return '+82' + d;
  }

  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < String(str).length; i++) {
      h ^= String(str).charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  }

  /* ---------- 픽셀 아바타 (SVG) ----------
   * 12x12 격자에 팀 색 작업복 + 피부/머리 카팔레트. 시드로 4종 변형.
   */
  var AVATAR_COLORS = ['#F2C9A0', '#E8B48C', '#D79B72', '#F7D7B8'];
  var HAIR = ['#2B2118', '#3C2A1E', '#1E1712', '#4A3524'];

  function pixelAvatar(seed, color, opts) {
    opts = opts || {};
    var h = hash(seed || 'x');
    var skin = AVATAR_COLORS[h % AVATAR_COLORS.length];
    var hair = HAIR[(h >> 3) % HAIR.length];
    var variant = (h >> 6) % 4;
    var size = opts.size || 96;
    var shirt = color || '#6CB8FF';
    var dark = opts.dark || '#0B1120';

    var px = [];
    function r(x, y, w, hh, fill) {
      px.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + hh + '" fill="' + fill + '"/>');
    }

    // 배경
    r(0, 0, 12, 12, 'rgba(0,0,0,0)');
    // 머리
    r(3, 2, 6, 1, hair);
    r(2, 3, 8, 1, hair);
    r(2, 4, 1, 3, hair);
    r(9, 4, 1, 3, hair);
    if (variant === 1) { r(2, 6, 1, 2, hair); r(3, 7, 2, 1, hair); }
    if (variant === 2) { r(9, 6, 1, 2, hair); r(7, 7, 2, 1, hair); }
    // 얼굴
    r(3, 4, 6, 4, skin);
    r(3, 8, 6, 1, skin);
    // 눈
    r(4, 5, 1, 2, dark);
    r(7, 5, 1, 2, dark);
    // 입
    r(5, 7, 2, 1, 'rgba(0,0,0,.45)');
    // 목
    r(5, 9, 2, 1, skin);
    // 작업복(팀 색)
    r(2, 10, 8, 2, shirt);
    r(5, 10, 2, 2, 'rgba(255,255,255,.75)'); // 앞치마
    r(2, 10, 1, 2, 'rgba(0,0,0,.18)');
    r(9, 10, 1, 2, 'rgba(0,0,0,.18)');
    // 어깨
    r(1, 10, 1, 2, shirt);
    r(10, 10, 1, 2, shirt);

    return '<svg class="px-avatar" viewBox="0 0 12 12" width="' + size + '" height="' + size +
      '" shape-rendering="crispEdges" role="img" aria-label="픽셀 아바타">' + px.join('') + '</svg>';
  }

  /* ---------- 길드 문장 ---------- */
  function crest(size) {
    size = size || 40;
    return '<svg viewBox="0 0 48 48" width="' + size + '" height="' + size + '" aria-hidden="true">' +
      '<defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#F7E3A8"/><stop offset=".5" stop-color="#E8C06A"/><stop offset="1" stop-color="#A8792A"/>' +
      '</linearGradient></defs>' +
      '<path d="M24 3l17 6v13c0 10-7.4 18-17 23C14.4 40 7 32 7 22V9z" fill="#111A30" stroke="url(#cg)" stroke-width="2"/>' +
      '<path d="M24 8l12 4v10c0 7.4-5 13.6-12 17.6C17 35.6 12 29.4 12 22V12z" fill="rgba(232,192,106,.08)" stroke="rgba(232,192,106,.4)"/>' +
      // 밀 이삭
      '<path d="M24 33V16" stroke="#E8C06A" stroke-width="1.6" stroke-linecap="round"/>' +
      '<path d="M24 19c-3-1.4-4.4-3.6-4.6-6.4 3 .6 4.4 2.4 4.6 6.4zM24 19c3-1.4 4.4-3.6 4.6-6.4-3 .6-4.4 2.4-4.6 6.4z" fill="#E8C06A"/>' +
      '<path d="M24 24c-3-1.4-4.4-3.6-4.6-6.4 3 .6 4.4 2.4 4.6 6.4zM24 24c3-1.4 4.4-3.6 4.6-6.4-3 .6-4.4 2.4-4.6 6.4z" fill="#E8C06A"/>' +
      '<path d="M24 29c-3-1.4-4.4-3.6-4.6-6.4 3 .6 4.4 2.4 4.6 6.4zM24 29c3-1.4 4.4-3.6 4.6-6.4-3 .6-4.4 2.4-4.6 6.4z" fill="#E8C06A"/>' +
      // 톱니
      '<circle cx="30.5" cy="31" r="4.2" fill="#111A30" stroke="#E8C06A" stroke-width="1.3"/>' +
      '<circle cx="30.5" cy="31" r="1.4" fill="#E8C06A"/>' +
      '</svg>';
  }

  SCM.U = {
    ymd: ymd,
    addDays: addDays,
    parseYmd: parseYmd,
    dateLabel: dateLabel,
    shortDate: shortDate,
    relDay: relDay,
    timeLabel: timeLabel,
    ago: ago,
    esc: esc,
    num: num,
    phoneFmt: phoneFmt,
    e164: e164,
    hash: hash,
    pixelAvatar: pixelAvatar,
    crest: crest,
    DAYS: DAYS
  };
})(window);

/* =========================================================
 * XP · 레벨 계산 (순수 함수)
 * 다음 레벨 필요 XP = 100 + 25 × (현재 레벨 − 1)
 * Lv.50 까지 누적 34,300 XP
 * =======================================================*/
(function (global) {
  'use strict';
  var SCM = (global.SCM = global.SCM || {});
  var R = SCM.XP_RULES;

  function need(level) {
    if (level >= R.maxLevel) return Infinity;
    return 100 + 25 * (level - 1);
  }

  /** 해당 레벨에 도달하기 위한 누적 XP */
  function totalForLevel(level) {
    var sum = 0;
    for (var l = 1; l < level; l++) sum += need(l);
    return sum;
  }

  /** 누적 XP → { level, into, need, pct, remaining, span } */
  function levelInfo(totalXp) {
    var xp = Math.max(0, Math.floor(Number(totalXp) || 0));
    var lv = 1;
    var rest = xp;
    while (lv < R.maxLevel && rest >= need(lv)) {
      rest -= need(lv);
      lv++;
    }
    var span = need(lv);
    var capped = lv >= R.maxLevel;
    return {
      level: lv,
      into: capped ? 0 : rest,
      need: capped ? 0 : span,
      span: span,
      total: xp,
      pct: capped ? 100 : Math.max(0, Math.min(100, (rest / span) * 100)),
      remaining: capped ? 0 : span - rest,
      maxed: capped
    };
  }

  /** 퀘스트 1건의 지급 XP (승인 시점) */
  function questXp(diff, opts) {
    opts = opts || {};
    var base = (SCM.DIFF[diff] || SCM.DIFF[1]).xp;
    var ratio = typeof opts.ratio === 'number' ? opts.ratio : 1;
    var bonus = 0;
    if (opts.comment) bonus += R.comment;
    if (opts.stamp === 'gold' || opts.stamp === 'honor') bonus += R.goldStamp;
    if (opts.stamp === 'honor') bonus += R.honorStamp;
    return Math.round(base * ratio) + bonus;
  }

  /** 일일 인정 XP 한도 적용 */
  function applyDailyCap(todayXp, award) {
    var room = Math.max(0, R.dailyCap - (todayXp || 0));
    return Math.min(room, award);
  }

  /** 보스 XP 분배 */
  function bossShare(grade, participants, opts) {
    opts = opts || {};
    var pool = grade === 'raid' ? R.bossRaid : R.bossField;
    var n = Math.max(1, participants || 1);
    var share = Math.floor(pool / n);
    if (opts.retreat) share = Math.floor(share * R.retreatRatio);
    return { pool: pool, share: share };
  }

  /** 팀 랭킹용: 다음 레벨까지 남은 XP 비율 */
  function progressToNext(totalXp) {
    var info = levelInfo(totalXp);
    return info.maxed ? 100 : Math.round(info.pct);
  }

  SCM.XP = {
    need: need,
    totalForLevel: totalForLevel,
    levelInfo: levelInfo,
    questXp: questXp,
    applyDailyCap: applyDailyCap,
    bossShare: bossShare,
    progressToNext: progressToNext
  };
})(window);

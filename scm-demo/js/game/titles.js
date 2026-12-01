/* =========================================================
 * 칭호 판정 규칙
 * level 기본 칭호 + 업적 칭호. 업적은 잠금 상태와 진행률을 함께 보여 준다.
 * =======================================================*/
(function (global) {
  'use strict';
  var SCM = (global.SCM = global.SCM || {});

  var TITLES = [
    {
      id: 'rookie', name: '견습 반죽꾼', emoji: '🥣',
      desc: '길드에 첫 발을 들인 자',
      goal: 1, get: function (s) { return s.done >= 1 ? 1 : 0; }
    },
    {
      id: 'dawn', name: '새벽의 반죽꾼', emoji: '🌅',
      desc: '9시 전 출근 도장 20회',
      goal: 20, get: function (s) { return s.morning || 0; }
    },
    {
      id: 'yeast', name: '꾸준함의 효모', emoji: '🫧',
      desc: '20일 연속 업무보고',
      goal: 20, get: function (s) { return s.streak || 0; }
    },
    {
      id: 'deadline', name: '납기의 수호자', emoji: '🛡️',
      desc: '보스 5마리 처치',
      goal: 5, get: function (s) { return s.bossKills || 0; }
    },
    {
      id: 'ally', name: '동맹의 벗', emoji: '🤝',
      desc: '외주 관련 퀘스트 50회 완료',
      goal: 50, get: function (s) { return s.outsourceDone || 0; }
    },
    {
      id: 'seal', name: '길드마스터의 인장', emoji: '🖋️',
      desc: '명예 도장 10회',
      goal: 10, get: function (s) { return s.honorStamps || 0; }
    },
    {
      id: 'oven', name: '오븐 마스터', emoji: '🔥',
      desc: 'Lv.30 달성',
      goal: 30, get: function (s) { return s.level || 1; }
    },
    {
      id: 'legend', name: '전설의 장인', emoji: '✨',
      desc: 'Lv.50 달성',
      goal: 50, get: function (s) { return s.level || 1; }
    }
  ];

  function defs() { return TITLES.slice(); }

  function byId(id) {
    for (var i = 0; i < TITLES.length; i++) if (TITLES[i].id === id) return TITLES[i];
    return null;
  }

  /** 레벨 기본 칭호 */
  function levelTitle(level) {
    var found = SCM.LEVEL_TITLES[0];
    for (var i = 0; i < SCM.LEVEL_TITLES.length; i++) {
      if (level >= SCM.LEVEL_TITLES[i].lv) found = SCM.LEVEL_TITLES[i];
    }
    return found;
  }

  /** 보유 칭호 목록 */
  function earned(stats) {
    return TITLES.filter(function (t) { return t.get(stats) >= t.goal; });
  }

  /** 칭호 도감: {id, name, emoji, desc, goal, current, pct, unlocked} */
  function book(stats) {
    return TITLES.map(function (t) {
      var cur = Math.min(t.get(stats), t.goal);
      return {
        id: t.id, name: t.name, emoji: t.emoji, desc: t.desc,
        goal: t.goal, current: cur,
        pct: Math.round((cur / t.goal) * 100),
        unlocked: cur >= t.goal
      };
    });
  }

  /** 대표 칭호 결정: 저장값이 유효하면 그대로, 아니면 레벨 칭호 */
  function displayTitle(member) {
    if (member && member.displayTitle) {
      var t = byId(member.displayTitle);
      if (t) return t.name;
      if (member.displayTitle === 'level') return levelTitle(SCM.XP.levelInfo(member.xp).level).name;
    }
    var lv = SCM.XP.levelInfo(member ? member.xp : 0).level;
    return levelTitle(lv).name;
  }

  SCM.Titles = {
    defs: defs,
    byId: byId,
    levelTitle: levelTitle,
    earned: earned,
    book: book,
    displayTitle: displayTitle
  };
})(window);

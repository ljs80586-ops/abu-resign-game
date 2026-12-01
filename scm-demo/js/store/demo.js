/* =========================================================
 * 데모 저장소 — localStorage 기반
 * Firebase 저장소(js/store/firebase.js)와 동일한 함수 시그니처를 쓴다.
 * =======================================================*/
(function (global) {
  'use strict';
  var SCM = (global.SCM = global.SCM || {});
  var U = SCM.U;

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function uid(prefix) {
    return (prefix || 'x') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }
  function nowIso() { return new Date().toISOString(); }

  function createDemoStore() {
    var state = null;
    var sessionPhone = null;
    var listeners = [];
    var store = {};

    function load() {
      var raw = null;
      try { raw = localStorage.getItem(SCM.STORAGE_KEY); } catch (e) { raw = null; }
      if (raw) {
        try { state = JSON.parse(raw); } catch (e) { state = null; }
      }
      if (!state || !state.members || !state.members.length) {
        state = SCM.SEED.build();
        state.version = 2;
        state.pledge = {};
        save();
      } else if ((state.version || 1) < 2) {
        /* v1 → v2: 지시 출처·과제·팀 우선순위·가입 상태 보강 */
        state.members.forEach(function (m) { if (!m.status) m.status = 'active'; });
        state.quests.forEach(function (q) {
          if (!q.source) q.source = 4;
          if (!q.initiative) q.initiative = '실 운영 정례화';
        });
        ['plan', 'outsrc', 'scm', 'all'].forEach(function (team) {
          var list = state.quests.filter(function (q) { return q.team === team && q.status !== 'approved' && !q.teamOrder; })
            .sort(function (a, b) { return (a.source - b.source) || String(a.createdAt).localeCompare(String(b.createdAt)); });
          var max = 0;
          state.quests.forEach(function (q) { if (q.team === team && q.teamOrder > max) max = q.teamOrder || 0; });
          list.forEach(function (q, i) { q.teamOrder = max + i + 1; });
        });
        state.version = 2;
        save();
      }
      restoreSession();
    }

    function save() {
      try { localStorage.setItem(SCM.STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* 용량/프라이빗 모드 */ }
    }

    function emit() {
      listeners.forEach(function (fn) {
        try { fn(state); } catch (e) { if (global.console) console.error(e); }
      });
    }

    function changed() { save(); emit(); }

    function restoreSession() {
      try {
        var raw = localStorage.getItem(SCM.SESSION_KEY);
        sessionPhone = raw ? JSON.parse(raw).phone : null;
      } catch (e) { sessionPhone = null; }
      if (sessionPhone && !byPhone(sessionPhone)) sessionPhone = null;
    }

    function byPhone(phone) {
      var k = U.e164(phone);
      for (var i = 0; i < state.members.length; i++) {
        if (state.members[i].phone === k) return state.members[i];
      }
      return null;
    }

    function member(uidv) {
      for (var i = 0; i < state.members.length; i++) {
        if (state.members[i].uid === uidv) return state.members[i];
      }
      return null;
    }

    function log(type, uidv, text, extra) {
      var entry = { id: uid('l'), at: nowIso(), type: type, uid: uidv, text: text };
      if (extra) { for (var k in extra) if (extra.hasOwnProperty(k)) entry[k] = extra[k]; }
      state.logs.unshift(entry);
      if (state.logs.length > 80) state.logs.length = 80;
      return entry;
    }

    function award(uidv, amount) {
      var m = member(uidv);
      if (!m) return { leveled: false, level: 1, gained: 0 };
      var before = SCM.XP.levelInfo(m.xp).level;
      m.xp = Math.max(0, (m.xp || 0) + amount);
      m.weekXp = Math.max(0, (m.weekXp || 0) + amount);
      var after = SCM.XP.levelInfo(m.xp).level;
      if (after > before && uidv === currentUid()) {
        log('levelup', uidv, 'Lv.' + after + '을 달성했습니다.');
      }
      return { leveled: after > before, level: after, before: before, gained: amount };
    }

    function currentUid() {
      var m = byPhone(sessionPhone || 0);
      return m ? m.uid : null;
    }

    function todayXpOf(uidv) {
      var today = U.ymd();
      return state.quests.reduce(function (sum, q) {
        if (q.ownerUid === uidv && q.status === 'approved' && q.approvedDate === today) {
          return sum + (q.xpAwarded || 0);
        }
        return sum;
      }, 0);
    }

    /* ---------------- 공개 API ---------------- */

    store.mode = 'demo';

    store.init = function () {
      load();
      return Promise.resolve(state);
    };

    store.subscribe = function (fn) {
      listeners.push(fn);
      return function () { listeners = listeners.filter(function (l) { return l !== fn; }); };
    };

    store.get = function () { return state; };
    store.getMembers = function () {
      return state.members.filter(function (m) { return (m.status || 'active') === 'active'; });
    };
    store.getAllMembers = function () { return state.members.slice(); };
    store.getPending = function () {
      return state.members.filter(function (m) { return m.status === 'pending'; });
    };
    store.member = member;
    store.byPhone = byPhone;
    store.currentUid = currentUid;
    store.currentMember = function () { return currentUid() ? member(currentUid()) : null; };
    store.isLoggedIn = function () { return !!currentUid(); };
    store.pledgeOf = function (uidv) { return state.pledge[uidv] || null; };

    store.login = function (phone, profile) {
      var found = byPhone(phone);
      if (!found) {
        var p = profile || {};
        found = {
          uid: uid('u'),
          phone: U.e164(phone),
          name: p.name || '이름없음',
          team: p.team || 'plan',
          role: p.role || 'member',
          requestedRole: p.role || 'member',
          status: 'pending',
          requestedAt: nowIso(),
          requestedNote: p.note || '',
          classId: p.team || 'plan',
          avatarColor: p.avatarColor || (SCM.TEAMS[p.team] || SCM.TEAMS.plan).color,
          displayTitle: 'level',
          rankOptOut: false,
          xp: 0, weekXp: 0, prevWeekXp: 0, done: 0, streak: 0,
          stamps: { silver: 0, gold: 0, honor: 0 },
          bossKills: 0, outsourceDone: 0, morning: 0,
          attendedToday: false, checkinAt: null,
          createdAt: nowIso(), isDemo: true, newMember: true
        };
        state.members.push(found);
      } else if (found.status === 'rejected' && profile) {
        // 반려된 뒤 다시 신청
        found.status = 'pending';
        found.name = profile.name || found.name;
        found.team = profile.team || found.team;
        found.role = profile.role || found.requestedRole || 'member';
        found.requestedRole = found.role;
        found.requestedAt = nowIso();
        found.requestedNote = profile.note || '';
        found.rejectReason = '';
        found.classId = found.team;
      }
      if (profile && profile.pledge) {
        state.pledge[found.uid] = nowIso();
      }
      if (profile && profile.avatarColor) found.avatarColor = profile.avatarColor;
      sessionPhone = found.phone;
      try { localStorage.setItem(SCM.SESSION_KEY, JSON.stringify({ phone: found.phone, at: nowIso() })); } catch (e) {}
      changed();
      return found;
    };

    /* ---------- 2단계 가입 인증 ----------
     * 실장(gm) → 팀장(leader) 요청 승인
     * 팀장(leader) → 같은 팀 팀원(member) 요청 승인
     */
    store.verifyMember = function (uidv, payload) {
      var target = member(uidv);
      var by = member(payload.byUid);
      if (!target || !by || target.status !== 'pending') return { ok: false, reason: 'not_pending' };
      var req = target.requestedRole || target.role || 'member';
      var allowed = false;
      if (req === 'leader') allowed = by.role === 'gm';
      else allowed = by.role === 'leader' && by.team === target.team;
      if (!allowed) return { ok: false, reason: 'forbidden' };

      if (payload.approve) {
        target.status = 'active';
        target.role = req;
        target.classId = target.team;
        target.verifiedBy = by.uid;
        target.verifiedAt = nowIso();
        target.rejectReason = '';
        log('verify', target.uid, '길드 가입이 인증되었습니다. (' + (req === 'leader' ? '팀장' : '팀원') + ')');
        changed();
        return { ok: true, approved: true };
      }
      target.status = 'rejected';
      target.rejectReason = payload.reason || '가입 인증이 반려되었습니다.';
      target.verifiedBy = by.uid;
      target.verifiedAt = nowIso();
      log('verify', target.uid, '가입 요청이 반려되었습니다.');
      changed();
      return { ok: true, approved: false };
    };

    store.logout = function () {
      sessionPhone = null;
      try { localStorage.removeItem(SCM.SESSION_KEY); } catch (e) {}
      emit();
    };

    store.updateMember = function (uidv, patch) {
      var m = member(uidv);
      if (!m) return null;
      for (var k in patch) if (patch.hasOwnProperty(k)) m[k] = patch[k];
      changed();
      return m;
    };

    store.checkin = function (uidv) {
      var m = member(uidv);
      if (!m || m.attendedToday) return { ok: false, reason: 'already' };
      m.attendedToday = true;
      m.checkinAt = nowIso();
      m.morning = (m.morning || 0) + (new Date().getHours() < 9 ? 1 : 0);
      m.streak = (m.streak || 0) + 1;
      var res = award(uidv, SCM.XP_RULES.attendance);
      log('checkin', uidv, '출근 도장을 찍었습니다. (+5 XP)');
      changed();
      return { ok: true, xp: SCM.XP_RULES.attendance, leveled: res.leveled, level: res.level };
    };

    store.createQuest = function (data) {
      var q = {
        id: uid('q'),
        ownerUid: data.ownerUid,
        team: data.team,
        date: data.date || U.ymd(),
        title: data.title,
        diff: data.diff || 2,
        source: data.source || 4,
        initiative: data.initiative || '실 운영 정례화',
        teamOrder: nextTeamOrder(data.team),
        status: 'open',
        result: null,
        memo: '',
        issueFlag: !!data.issueFlag,
        approval: null,
        xpAwarded: 0,
        templateId: data.templateId || null,
        createdAt: nowIso(),
        updatedAt: nowIso()
      };
      state.quests.unshift(q);
      log('create', data.ownerUid, '새 퀘스트 「' + q.title + '」를 등록했습니다.');
      changed();
      return q;
    };

    function nextTeamOrder(teamId) {
      var max = 0;
      state.quests.forEach(function (q) {
        if (q.team === teamId && q.status !== 'approved' && q.teamOrder > max) max = q.teamOrder;
      });
      return max + 1;
    }

    /* 팀장·실장만 팀 내 우선순위를 바꿀 수 있다 (팀원은 읽기 전용) */
    store.movePriority = function (id, dir, byUid) {
      var q = byId(id);
      var by = member(byUid);
      if (!q || !by) return { ok: false, reason: 'not_found' };
      var allowed = by.role === 'gm' || (by.role === 'leader' && by.team === q.team);
      if (!allowed) return { ok: false, reason: 'forbidden' };
      var list = state.quests.filter(function (x) {
        return x.team === q.team && x.status !== 'approved' && x.status !== 'carried';
      }).sort(function (a, b) {
        return (a.teamOrder || 99) - (b.teamOrder || 99) || String(a.createdAt).localeCompare(String(b.createdAt));
      });
      list.forEach(function (x, i) { x.teamOrder = i + 1; });
      var i0 = list.indexOf(q);
      var i1 = i0 + dir;
      if (i0 < 0 || i1 < 0 || i1 >= list.length) return { ok: false, reason: 'edge' };
      var other = list[i1];
      var tmp = q.teamOrder;
      q.teamOrder = other.teamOrder;
      other.teamOrder = tmp;
      changed();
      return { ok: true };
    };

    store.acceptQuest = function (id) {
      var q = byId(id);
      if (!q) return null;
      q.status = 'doing';
      q.updatedAt = nowIso();
      changed();
      return q;
    };

    store.submitReport = function (id, payload) {
      var q = byId(id);
      if (!q) return null;
      q.result = payload.result;
      q.memo = payload.memo || '';
      q.issueFlag = !!payload.issueFlag;
      q.status = 'submitted';
      q.updatedAt = nowIso();
      var owner = member(q.ownerUid);
      log('submit', q.ownerUid, '「' + q.title + '」을 보고했습니다.');

      // 길드마스터 본인 보고는 결재 없이 확정
      if (owner && owner.role === 'gm') {
        approveInternal(q, owner.uid, 'gold', '길드마스터 보고', false);
      }
      changed();
      return q;
    };

    store.requestRework = function (id, payload) {
      var q = byId(id);
      if (!q) return null;
      q.status = 'rework';
      q.reworkNote = payload.comment || '';
      q.approval = null;
      q.updatedAt = nowIso();
      log('rework', q.ownerUid, '「' + q.title + '」에 보완 요청이 도착했습니다.');
      changed();
      return q;
    };

    function approveInternal(q, byUid, stamp, comment, allowBonusOnly) {
      var owner = member(q.ownerUid);
      if (!owner) return { xp: 0 };
      var already = !!q.approval;
      var ratio = q.result === 'partial' ? 0.5 : 1;
      var base = Math.round((SCM.DIFF[q.diff] || SCM.DIFF[1]).xp * (q.xpScale || 1) * ratio);

      var todayXp = todayXpOf(owner.uid);
      var capped = SCM.XP.applyDailyCap(todayXp, base);
      if (stamp === 'honor' || stamp === 'gold') capped += 0; // 보너스는 한도 밖

      var bonus = 0;
      if (comment) bonus += SCM.XP_RULES.comment;
      if (stamp === 'gold') bonus += SCM.XP_RULES.goldStamp;
      if (stamp === 'honor') bonus += SCM.XP_RULES.goldStamp + SCM.XP_RULES.honorStamp;

      var amount = already ? bonus : capped + bonus;
      q.approval = {
        byUid: byUid,
        stamp: stamp,
        comment: comment || '',
        at: nowIso()
      };
      if (!already) {
        q.status = 'approved';
        q.approvedDate = U.ymd();
      }
      q.xpAwarded = (q.xpAwarded || 0) + amount;
      var res = award(owner.uid, amount);
      if (stamp === 'honor') {
        owner.stamps.honor = (owner.stamps.honor || 0) + 1;
        log('stamp', owner.uid, '길드마스터에게 명예 도장을 받았습니다. 「' + q.title + '」');
      } else if (stamp === 'gold') {
        owner.stamps.gold = (owner.stamps.gold || 0) + 1;
      } else if (stamp === 'silver') {
        owner.stamps.silver = (owner.stamps.silver || 0) + 1;
      }
      if (!already) {
        owner.done = (owner.done || 0) + 1;
        log('approve', owner.uid, '「' + q.title + '」이 ' + (SCM.STAMPS[stamp] || {}).label + '으로 승인되었습니다.');
        // 일부 완료 → 남은 50%를 건 “이어서” 퀘스트를 내일 보드에 만든다.
        if (q.result === 'partial' && !q.carryCreated) {
          q.carryCreated = true;
          var follow = {
            id: uid('q'),
            ownerUid: q.ownerUid,
            team: q.team,
            date: U.ymd(U.addDays(new Date(), 1)),
            title: ('⤷ 이어서: ' + q.title).slice(0, 40),
            diff: q.diff,
            xpScale: 0.5,
            status: 'open',
            result: null,
            memo: '',
            issueFlag: false,
            approval: null,
            xpAwarded: 0,
            followOf: q.id,
            createdAt: nowIso(),
            updatedAt: nowIso()
          };
          state.quests.unshift(follow);
        }
      }
      return { xp: amount, leveled: res.leveled, level: res.level, capped: base - capped > 0 };
    }

    store.approveQuest = function (id, payload) {
      var q = byId(id);
      if (!q) return { ok: false };
      var res = approveInternal(q, payload.byUid, payload.stamp || 'silver', payload.comment || '', true);
      changed();
      return { ok: true, xp: res.xp, leveled: res.leveled, level: res.level };
    };

    store.joinBoss = function (id, uidv) {
      var b = byId2(id);
      if (!b) return null;
      if (b.participants.indexOf(uidv) === -1) {
        b.participants.push(uidv);
        log('boss', uidv, '보스전 「' + b.title + '」에 참가했습니다.');
        changed();
      }
      return b;
    };

    store.toggleBossItem = function (id, idx, uidv) {
      var b = byId2(id);
      if (!b || b.status !== 'open') return null;
      var item = b.checklist[idx];
      if (!item) return null;
      if (b.participants.indexOf(uidv) === -1) b.participants.push(uidv);
      item.done = !item.done;
      item.by = item.done ? uidv : null;
      item.at = item.done ? nowIso() : null;
      if (item.done) {
        log('boss', uidv, '보스전 「' + b.title + '」에서 「' + item.text + '」을 완료했습니다.');
      }
      var result = { boss: b, cleared: false, share: 0 };
      var allDone = b.checklist.every(function (c) { return c.done; });
      if (allDone) {
        b.status = 'cleared';
        b.clearedAt = nowIso();
        var share = SCM.XP.bossShare(b.grade, b.participants.length, {});
        result.share = share.share;
        b.participants.forEach(function (pid) {
          var m = member(pid);
          if (m) {
            m.bossKills = (m.bossKills || 0) + 1;
            award(pid, share.share);
          }
        });
        log('boss', uidv, '보스 「' + b.title + '」을 처치했습니다! 참가자 전원 +' + share.share + ' XP');
        result.cleared = true;
      }
      changed();
      return result;
    };

    store.closeBossRetreat = function (id, uidv) {
      var b = byId2(id);
      if (!b || b.status !== 'open') return null;
      b.status = 'retreat';
      var share = SCM.XP.bossShare(b.grade, b.participants.length, { retreat: true });
      b.participants.forEach(function (pid) { award(pid, share.share); });
      log('boss', uidv, '보스 「' + b.title + '」에서 철수했습니다. 참가 XP 50% 지급.');
      changed();
      return { share: share.share };
    };

    store.addCommentXp = function (q, byUid, comment) {
      // 이미 승인된 건에 코멘트 보너스 (간단 처리)
      return store.approveQuest(q.id, { byUid: byUid, stamp: q.approval ? q.approval.stamp : 'silver', comment: comment });
    };

    store.resetDemo = function () {
      state = SCM.SEED.build();
      state.version = 2;
      state.pledge = {};
      sessionPhone = null;
      try {
        localStorage.removeItem(SCM.SESSION_KEY);
        localStorage.setItem(SCM.STORAGE_KEY, JSON.stringify(state));
      } catch (e) {}
      emit();
      return state;
    };

    store.addLog = function (type, uidv, text) { log(type, uidv, text); changed(); };

    function byId(id) {
      for (var i = 0; i < state.quests.length; i++) if (state.quests[i].id === id) return state.quests[i];
      return null;
    }
    function byId2(id) {
      for (var i = 0; i < state.bosses.length; i++) if (state.bosses[i].id === id) return state.bosses[i];
      return null;
    }

    store.questById = byId;
    store.bossById = byId2;
    store.log = function () { return state.logs.slice(); };
    store.weekly = function () { return state.weekly; };
    store.teams = function () { return SCM.TEAMS; };

    return store;
  }

  SCM.DemoStore = createDemoStore;
})(window);

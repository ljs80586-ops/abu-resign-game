/* =========================================================
 * Firestore 저장소 — 데모 저장소와 같은 함수 시그니처
 * SCM.FIREBASE_CONFIG 가 채워져 있을 때만 js/store/index.js 가 선택한다.
 *
 * 구조
 *   roster/{+82...}   실명 명단 (본인 문서 get, 수정은 길드마스터)
 *   users/{uid}       프로필 + 가입 상태(status) + 누적 XP
 *   quests/{id}       업무보고 (source 1~4, initiative, teamOrder)
 *   bosses/{id}       보스전
 *   logs/{id}         활동 피드
 *   weekly/current    주간 레이드 리포트
 *
 * 가입 인증 2단계
 *   팀장 신청(status pending, requestedRole leader) → 실장(gm) 승인
 *   팀원 신청(status pending, requestedRole member) → 같은 팀 팀장(leader) 승인
 * =======================================================*/
(function (global) {
  'use strict';
  var SCM = (global.SCM = global.SCM || {});
  var U = SCM.U;
  var SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';

  function createFirebaseStore() {
    var store = { mode: 'firebase' };
    var state = { members: [], quests: [], bosses: [], logs: [], weekly: null, pledge: {} };
    var listeners = [];
    var me = null;
    var meUid = null;
    var db = null;
    var api = null;

    function emit() {
      listeners.forEach(function (fn) { try { fn(state); } catch (e) { console.error(e); } });
    }

    function load() {
      if (api) return api;
      api = Promise.all([
        import(SDK + 'firebase-app.js'),
        import(SDK + 'firebase-auth.js'),
        import(SDK + 'firebase-firestore.js')
      ]).then(function (m) {
        var cfg = SCM.FIREBASE_CONFIG;
        var app = m[0].getApps().length ? m[0].getApp() : m[0].initializeApp(cfg);
        db = m[2].getFirestore(app);
        return { app: app, auth: m[1].getAuth(app), authMod: m[1], fs: m[2], db: db };
      });
      return api;
    }

    function mapUser(id, d) {
      return {
        uid: id,
        phone: d.phone || '',
        name: d.name, team: d.team, role: d.role, classId: d.classId || d.team,
        status: d.status || 'active',
        requestedRole: d.requestedRole || d.role || 'member',
        requestedAt: d.requestedAt || null,
        requestedNote: d.requestedNote || '',
        verifiedBy: d.verifiedBy || null,
        verifiedAt: d.verifiedAt || null,
        rejectReason: d.rejectReason || '',
        avatarColor: d.avatarColor || (SCM.TEAMS[d.team] || SCM.TEAMS.plan).color,
        displayTitle: d.displayTitle || 'level',
        rankOptOut: !!d.rankOptOut,
        frozen: !!d.frozen,
        xp: d.xp || 0, weekXp: d.weekXp || 0, prevWeekXp: d.prevWeekXp || 0,
        done: d.done || 0, streak: d.streak || 0,
        stamps: d.stamps || { silver: 0, gold: 0, honor: 0 },
        bossKills: d.bossKills || 0, outsourceDone: d.outsourceDone || 0,
        morning: d.morning || 0,
        attendedToday: !!d.attendedToday, checkinAt: d.checkinAt || null,
        createdAt: d.createdAt || null, isDemo: false
      };
    }

    /* 사용자 문서 보장: 있으면 그대로, 없으면 로스터(활성) 또는 가입 신청(pending)으로 생성 */
    function ensureUser(m, user, profile) {
      var ref = m.fs.doc(db, 'users', user.uid);
      return m.fs.getDoc(ref).then(function (us) {
        if (us.exists()) {
          me = mapUser(user.uid, us.data());
          emit();
          return { ok: true, status: me.status };
        }
        return m.fs.getDoc(m.fs.doc(db, 'roster', user.phoneNumber || '')).then(function (rs) {
          if (rs.exists()) {
            var r = rs.data();
            if (r.active === false) return { ok: false, message: '비활성 계정입니다. 길드마스터에게 문의하세요.' };
            return m.fs.setDoc(ref, {
              name: r.name, team: r.team, role: r.role, classId: r.team,
              status: 'active', requestedRole: r.role, verifiedBy: 'roster', verifiedAt: m.fs.serverTimestamp(),
              avatarColor: (SCM.TEAMS[r.team] || SCM.TEAMS.plan).color,
              displayTitle: 'level', rankOptOut: false, frozen: false,
              xp: 0, weekXp: 0, prevWeekXp: 0, done: 0, streak: 0,
              stamps: { silver: 0, gold: 0, honor: 0 },
              bossKills: 0, outsourceDone: 0, morning: 0,
              attendedToday: false, checkinAt: null, createdAt: m.fs.serverTimestamp()
            }).then(function () { return { ok: true, status: 'active' }; });
          }
          // 로스터에 없는 번호 → 가입 신청(pending). 프로필 값이 있어야 한다.
          var p = profile || {};
          if (!p.name || !p.team) return { ok: false, message: '가입 정보를 입력해 주세요.' };
          var reqRole = p.role === 'leader' ? 'leader' : 'member';
          return m.fs.setDoc(ref, {
            name: p.name, team: p.team, role: reqRole, requestedRole: reqRole,
            status: 'pending', requestedAt: m.fs.serverTimestamp(), requestedNote: p.note || '',
            classId: p.team,
            avatarColor: p.avatarColor || (SCM.TEAMS[p.team] || SCM.TEAMS.plan).color,
            displayTitle: 'level', rankOptOut: false, frozen: false,
            xp: 0, weekXp: 0, prevWeekXp: 0, done: 0, streak: 0,
            stamps: { silver: 0, gold: 0, honor: 0 },
            bossKills: 0, outsourceDone: 0, morning: 0,
            attendedToday: false, checkinAt: null, createdAt: m.fs.serverTimestamp()
          }).then(function () { return { ok: true, status: 'pending' }; });
        });
      });
    }

    store.init = function () {
      return load().then(function (m) {
        m.authMod.onAuthStateChanged(m.auth, function (user) {
          if (!user) { meUid = null; me = null; emit(); return; }
          meUid = user.uid;
          ensureUser(m, user, null).catch(function (e) { console.error(e); me = null; emit(); });
        });

        m.fs.onSnapshot(m.fs.collection(db, 'users'), function (snap) {
          state.members = snap.docs.map(function (d) { return mapUser(d.id, d.data()); });
          if (meUid) {
            me = state.members.filter(function (x) { return x.uid === meUid; })[0] || null;
          }
          emit();
        });
        m.fs.onSnapshot(m.fs.collection(db, 'quests'), function (snap) {
          state.quests = snap.docs.map(function (d) {
            var q = d.data(); q.id = d.id; return q;
          }).sort(function (a, b) { return (a.date < b.date) ? 1 : -1; });
          emit();
        });
        m.fs.onSnapshot(m.fs.collection(db, 'bosses'), function (snap) {
          state.bosses = snap.docs.map(function (d) { var b = d.data(); b.id = d.id; return b; });
          emit();
        });
        var q = m.fs.query(m.fs.collection(db, 'logs'), m.fs.orderBy('at', 'desc'), m.fs.limit(60));
        m.fs.onSnapshot(q, function (snap) {
          state.logs = snap.docs.map(function (d) { var x = d.data(); x.id = d.id; return x; });
          emit();
        });
        m.fs.onSnapshot(m.fs.doc(db, 'weekly', 'current'), function (snap) {
          state.weekly = snap.exists() ? snap.data() : null; emit();
        });
      });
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
    store.member = function (id) { return state.members.filter(function (x) { return x.uid === id; })[0] || null; };
    store.byPhone = function () { return null; };
    store.currentUid = function () { return me ? me.uid : null; };
    store.currentMember = function () { return me; };
    store.isLoggedIn = function () { return !!me; };
    store.pledgeOf = function (id) { return state.pledge[id] || null; };
    store.questById = function (id) { return state.quests.filter(function (q) { return q.id === id; })[0] || null; };
    store.bossById = function (id) { return state.bosses.filter(function (b) { return b.id === id; })[0] || null; };
    store.log = function () { return state.logs.slice(); };
    store.weekly = function () { return state.weekly; };

    store.login = function (phone, profile) {
      return load().then(function (m) {
        var user = m.auth.currentUser;
        if (!user) return { ok: false, message: '인증 세션이 없습니다. 다시 인증해 주세요.' };
        return ensureUser(m, user, profile);
      }).catch(function (e) {
        console.error(e);
        return { ok: false, message: '가입 정보를 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.' };
      });
    };

    store.logout = function () {
      me = null; meUid = null;
      return load().then(function (m) { return m.authMod.signOut(m.auth); }).catch(function () {});
    };

    store.updateMember = function (id, patch) {
      return load().then(function (m) {
        var allowed = ['avatarColor', 'displayTitle', 'rankOptOut', 'frozen'];
        var data = {};
        allowed.forEach(function (k) { if (patch[k] !== undefined) data[k] = patch[k]; });
        return m.fs.updateDoc(m.fs.doc(db, 'users', id), data);
      });
    };

    /* ---------- 가입 인증 (2단계) ---------- */
    store.verifyMember = function (uidv, payload) {
      return load().then(function (m) {
        var ref = m.fs.doc(db, 'users', uidv);
        return m.fs.getDoc(ref).then(function (snap) {
          if (!snap.exists()) return { ok: false, reason: 'not_found' };
          var t = snap.data();
          if (t.status !== 'pending') return { ok: false, reason: 'not_pending' };
          var req = t.requestedRole || t.role || 'member';
          var by = me;
          var allowed = req === 'leader' ? (by && by.role === 'gm')
            : (by && by.role === 'leader' && by.team === t.team);
          if (!allowed) return { ok: false, reason: 'forbidden' };
          var data = payload.approve ? {
            status: 'active', role: req, classId: t.team,
            verifiedBy: by.uid, verifiedAt: m.fs.serverTimestamp(), rejectReason: ''
          } : {
            status: 'rejected',
            verifiedBy: by.uid, verifiedAt: m.fs.serverTimestamp(),
            rejectReason: payload.reason || '가입 인증이 반려되었습니다.'
          };
          return m.fs.updateDoc(ref, data).then(function () {
            return m.fs.addDoc(m.fs.collection(db, 'logs'), {
              at: m.fs.serverTimestamp(), type: 'verify', uid: by.uid,
              text: (payload.approve ? '가입을 인증했습니다: ' : '가입 요청을 반려했습니다: ') + (t.name || '')
            });
          }).then(function () { return { ok: true, approved: !!payload.approve }; });
        });
      });
    };

    store.checkin = function (id) {
      return load().then(function (m) {
        return m.fs.runTransaction(db, function (tx) {
          var uref = m.fs.doc(db, 'users', id);
          return tx.get(uref).then(function (snap) {
            if (!snap.exists()) throw new Error('no user');
            var d = snap.data();
            if (d.attendedToday) return { ok: false, reason: 'already' };
            var info = SCM.XP.levelInfo(d.xp || 0);
            tx.update(uref, {
              attendedToday: true, checkinAt: m.fs.serverTimestamp(),
              streak: (d.streak || 0) + 1, xp: (d.xp || 0) + SCM.XP_RULES.attendance,
              weekXp: (d.weekXp || 0) + SCM.XP_RULES.attendance
            });
            return { ok: true, xp: SCM.XP_RULES.attendance, level: info.level };
          });
        });
      });
    };

    function nextOrder(teamId) {
      var max = 0;
      state.quests.forEach(function (q) {
        if (q.team === teamId && q.status !== 'approved' && (q.teamOrder || 0) > max) max = q.teamOrder;
      });
      return max + 1;
    }

    store.createQuest = function (data) {
      return load().then(function (m) {
        return m.fs.addDoc(m.fs.collection(db, 'quests'), {
          ownerUid: data.ownerUid, team: data.team, date: data.date || U.ymd(),
          title: data.title, diff: data.diff || 2,
          source: data.source || 4, initiative: data.initiative || '실 운영 정례화',
          teamOrder: nextOrder(data.team),
          status: 'open', result: null, memo: '', issueFlag: !!data.issueFlag,
          approval: null, xpAwarded: 0, templateId: data.templateId || null,
          createdAt: m.fs.serverTimestamp(), updatedAt: m.fs.serverTimestamp()
        });
      });
    };

    store.movePriority = function (id, dir, byUid) {
      var q = store.questById(id);
      var by = me;
      if (!q || !by) return { ok: false, reason: 'not_found' };
      var allowed = by.role === 'gm' || (by.role === 'leader' && by.team === q.team);
      if (!allowed) return { ok: false, reason: 'forbidden' };
      var list = state.quests.filter(function (x) {
        return x.team === q.team && x.status !== 'approved' && x.status !== 'carried';
      }).sort(function (a, b) {
        return (a.teamOrder || 99) - (b.teamOrder || 99) || String(a.createdAt).localeCompare(String(b.createdAt));
      });
      var i = list.indexOf(q);
      var j = i + dir;
      if (i < 0 || j < 0 || j >= list.length) return { ok: false, reason: 'edge' };
      var other = list[j];
      return load().then(function (m) {
        var batch = m.fs.writeBatch(db);
        batch.update(m.fs.doc(db, 'quests', q.id), { teamOrder: other.teamOrder || j + 1 });
        batch.update(m.fs.doc(db, 'quests', other.id), { teamOrder: q.teamOrder || i + 1 });
        return batch.commit().then(function () { return { ok: true }; });
      });
    };

    store.acceptQuest = function (id) {
      return load().then(function (m) {
        return m.fs.updateDoc(m.fs.doc(db, 'quests', id), { status: 'doing', updatedAt: m.fs.serverTimestamp() });
      });
    };

    store.submitReport = function (id, payload) {
      return load().then(function (m) {
        return m.fs.updateDoc(m.fs.doc(db, 'quests', id), {
          status: payload.result === 'carried' ? 'carried' : 'submitted',
          result: payload.result, memo: payload.memo || '',
          issueFlag: !!payload.issueFlag, updatedAt: m.fs.serverTimestamp()
        });
      });
    };

    store.requestRework = function (id, payload) {
      return load().then(function (m) {
        return m.fs.updateDoc(m.fs.doc(db, 'quests', id), {
          status: 'rework', reworkNote: payload.comment || '', approval: null,
          updatedAt: m.fs.serverTimestamp()
        });
      });
    };

    store.approveQuest = function (id, payload) {
      return load().then(function (m) {
        return m.fs.runTransaction(db, function (tx) {
          var qref = m.fs.doc(db, 'quests', id);
          return tx.get(qref).then(function (qs) {
            var q = qs.data();
            var base = Math.round((SCM.DIFF[q.diff] || SCM.DIFF[1]).xp * (q.xpScale || 1) * (q.result === 'partial' ? 0.5 : 1));
            var bonus = (payload.comment ? SCM.XP_RULES.comment : 0) +
              (payload.stamp === 'gold' ? SCM.XP_RULES.goldStamp : 0) +
              (payload.stamp === 'honor' ? SCM.XP_RULES.goldStamp + SCM.XP_RULES.honorStamp : 0);
            var already = !!q.approval;
            var amount = already ? bonus : base + bonus;
            var uref = m.fs.doc(db, 'users', q.ownerUid);
            return tx.get(uref).then(function (us) {
              var u = us.data();
              tx.update(qref, {
                status: already ? q.status : 'approved',
                approval: {
                  byUid: m.auth.currentUser.uid, stamp: payload.stamp || 'silver',
                  comment: payload.comment || '', at: new Date().toISOString()
                },
                xpAwarded: (q.xpAwarded || 0) + amount,
                approvedDate: U.ymd(),
                updatedAt: m.fs.serverTimestamp()
              });
              tx.update(uref, {
                xp: (u.xp || 0) + amount,
                weekXp: (u.weekXp || 0) + amount,
                done: already ? (u.done || 0) : (u.done || 0) + 1
              });
              return { ok: true, xp: amount };
            });
          });
        });
      });
    };

    store.joinBoss = function (id, uidv) {
      return load().then(function (m) {
        return m.fs.updateDoc(m.fs.doc(db, 'bosses', id), {
          participants: m.fs.arrayUnion(uidv)
        });
      });
    };

    store.toggleBossItem = function (id, idx, uidv) {
      return load().then(function (m) {
        return m.fs.runTransaction(db, function (tx) {
          var ref = m.fs.doc(db, 'bosses', id);
          return tx.get(ref).then(function (snap) {
            var b = snap.data();
            var list = (b.checklist || []).slice();
            var item = list[idx];
            if (!item) return null;
            item.done = !item.done;
            item.by = item.done ? uidv : null;
            item.at = item.done ? new Date().toISOString() : null;
            var participants = b.participants || [];
            if (participants.indexOf(uidv) === -1) participants = participants.concat([uidv]);
            var cleared = list.every(function (c) { return c.done; });
            tx.update(ref, {
              checklist: list, participants: participants,
              status: cleared ? 'cleared' : 'open',
              clearedAt: cleared ? new Date().toISOString() : null
            });
            return { cleared: cleared, boss: { id: id, checklist: list } };
          });
        });
      });
    };

    store.closeBossRetreat = function (id) {
      return load().then(function (m) {
        return m.fs.updateDoc(m.fs.doc(db, 'bosses', id), { status: 'retreat' });
      });
    };

    store.resetDemo = function () { return Promise.resolve(null); };
    store.addLog = function () { return Promise.resolve(null); };

    return store;
  }

  SCM.FirebaseStore = createFirebaseStore;
})(window);

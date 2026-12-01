/* =========================================================
 * 데모 시드 데이터
 * - 길드마스터는 직책으로만 표시하고, 팀장·팀원은 모두 데모용 가상 인물.
 * - 날짜는 실행 시점 기준 상대 날짜로 생성해 언제 열어도 "오늘"이 된다.
 * =======================================================*/
(function (global) {
  'use strict';
  var SCM = (global.SCM = global.SCM || {});
  var U = SCM.U;

  function isoAt(dayOffset, hh, mm) {
    var d = U.addDays(new Date(), dayOffset);
    d.setHours(hh, mm, 0, 0);
    return d.toISOString();
  }

  function minsAgo(n) {
    return new Date(Date.now() - n * 60000).toISOString();
  }

  function build() {
    var today = U.ymd();
    var tomorrow = U.ymd(U.addDays(new Date(), 1));
    var yesterday = U.ymd(U.addDays(new Date(), -1));
    var twoAgo = U.ymd(U.addDays(new Date(), -2));

    var members = [
      {
        uid: 'm01', phone: '+821000000001', name: (SCM.DEMO_GM_NAME || '길드마스터'), team: 'all', role: 'gm',
        classId: 'gm', avatarColor: '#E8C06A', displayTitle: 'level', rankOptOut: true,
        xp: 5120, weekXp: 40, prevWeekXp: 210, done: 214, streak: 31,
        stamps: { silver: 2, gold: 0, honor: 0 }, bossKills: 6, outsourceDone: 12,
        morning: 24, attendedToday: true, checkinAt: isoAt(0, 8, 42),
        createdAt: isoAt(-420, 9, 0), isDemo: true
      },
      {
        uid: 'm02', phone: '+821021147781', name: '김도현', team: 'plan', role: 'leader',
        classId: 'plan', avatarColor: '#6CB8FF', displayTitle: 'level', rankOptOut: false,
        xp: 4380, weekXp: 80, prevWeekXp: 320, done: 186, streak: 18,
        stamps: { silver: 0, gold: 4, honor: 2 }, bossKills: 5, outsourceDone: 8,
        morning: 9, attendedToday: true, checkinAt: isoAt(0, 8, 12),
        createdAt: isoAt(-400, 9, 0), isDemo: true
      },
      {
        uid: 'm03', phone: '+821033452093', name: '박서연', team: 'plan', role: 'member',
        classId: 'plan', avatarColor: '#7FD1FF', displayTitle: 'level', rankOptOut: false,
        xp: 2650, weekXp: 60, prevWeekXp: 260, done: 121, streak: 12,
        stamps: { silver: 14, gold: 3, honor: 0 }, bossKills: 4, outsourceDone: 4,
        morning: 16, attendedToday: true, checkinAt: isoAt(0, 8, 51),
        createdAt: isoAt(-360, 9, 0), isDemo: true
      },
      {
        uid: 'm04', phone: '+821055667788', name: '정민재', team: 'plan', role: 'member',
        classId: 'plan', avatarColor: '#A9C7FF', displayTitle: 'yeast', rankOptOut: false,
        xp: 1180, weekXp: 20, prevWeekXp: 180, done: 64, streak: 9,
        stamps: { silver: 7, gold: 1, honor: 0 }, bossKills: 3, outsourceDone: 2,
        morning: 6, attendedToday: false, checkinAt: null,
        createdAt: isoAt(-180, 9, 0), isDemo: true
      },
      {
        uid: 'm05', phone: '+821077889900', name: '이수진', team: 'outsrc', role: 'leader',
        classId: 'outsrc', avatarColor: '#FFB454', displayTitle: 'level', rankOptOut: false,
        xp: 3890, weekXp: 40, prevWeekXp: 280, done: 168, streak: 22,
        stamps: { silver: 0, gold: 5, honor: 1 }, bossKills: 5, outsourceDone: 74,
        morning: 12, attendedToday: true, checkinAt: isoAt(0, 8, 34),
        createdAt: isoAt(-400, 9, 0), isDemo: true
      },
      {
        uid: 'm06', phone: '+821099001122', name: '한지훈', team: 'outsrc', role: 'member',
        classId: 'outsrc', avatarColor: '#FFCB80', displayTitle: 'ally', rankOptOut: false,
        xp: 3020, weekXp: 20, prevWeekXp: 230, done: 142, streak: 15,
        stamps: { silver: 11, gold: 2, honor: 0 }, bossKills: 4, outsourceDone: 55,
        morning: 7, attendedToday: true, checkinAt: isoAt(0, 9, 6),
        createdAt: isoAt(-340, 9, 0), isDemo: true
      },
      {
        uid: 'm07', phone: '+821012345678', name: '오세라', team: 'outsrc', role: 'member',
        classId: 'outsrc', avatarColor: '#FFE0A8', displayTitle: 'level', rankOptOut: false,
        xp: 1640, weekXp: 30, prevWeekXp: 160, done: 78, streak: 10,
        stamps: { silver: 6, gold: 2, honor: 1 }, bossKills: 2, outsourceDone: 26,
        morning: 11, attendedToday: false, checkinAt: null,
        createdAt: isoAt(-210, 9, 0), isDemo: true
      },
      {
        uid: 'm08', phone: '+821088776655', name: '최영재', team: 'scm', role: 'leader',
        classId: 'scm', avatarColor: '#6EE7B7', displayTitle: 'level', rankOptOut: false,
        xp: 4550, weekXp: 60, prevWeekXp: 300, done: 191, streak: 26,
        stamps: { silver: 0, gold: 6, honor: 3 }, bossKills: 7, outsourceDone: 14,
        morning: 18, attendedToday: true, checkinAt: isoAt(0, 8, 21),
        createdAt: isoAt(-410, 9, 0), isDemo: true
      },
      {
        uid: 'm09', phone: '+821066554433', name: '윤가은', team: 'scm', role: 'member',
        classId: 'scm', avatarColor: '#9CF0CE', displayTitle: 'level', rankOptOut: false,
        xp: 2210, weekXp: 40, prevWeekXp: 250, done: 102, streak: 14,
        stamps: { silver: 9, gold: 3, honor: 2 }, bossKills: 4, outsourceDone: 6,
        morning: 13, attendedToday: true, checkinAt: isoAt(0, 8, 47),
        createdAt: isoAt(-300, 9, 0), isDemo: true
      },
      {
        uid: 'm10', phone: '+821044332211', name: '배준호', team: 'scm', role: 'member',
        classId: 'scm', avatarColor: '#C3F5E2', displayTitle: 'level', rankOptOut: false,
        xp: 960, weekXp: 10, prevWeekXp: 120, done: 41, streak: 5,
        stamps: { silver: 3, gold: 0, honor: 0 }, bossKills: 1, outsourceDone: 3,
        morning: 4, attendedToday: false, checkinAt: null,
        createdAt: isoAt(-90, 9, 0), isDemo: true
      },
      /* ---- 가입 인증 대기 샘플 ---- */
      {
        uid: 'm11', phone: '+821055550101', name: '서지훈', team: 'outsrc', role: 'leader',
        requestedRole: 'leader', status: 'pending',
        classId: 'outsrc', avatarColor: '#FFB454', displayTitle: 'level', rankOptOut: false,
        xp: 0, weekXp: 0, prevWeekXp: 0, done: 0, streak: 0,
        stamps: { silver: 0, gold: 0, honor: 0 }, bossKills: 0, outsourceDone: 0,
        morning: 0, attendedToday: false, checkinAt: null,
        requestedAt: minsAgo(185), requestedNote: '1월부터 외주관리팀 팀장으로 합류 예정입니다.',
        createdAt: minsAgo(190), isDemo: true
      },
      {
        uid: 'm12', phone: '+821055550202', name: '임하늘', team: 'outsrc', role: 'member',
        requestedRole: 'member', status: 'pending',
        classId: 'outsrc', avatarColor: '#FFD08A', displayTitle: 'level', rankOptOut: false,
        xp: 0, weekXp: 0, prevWeekXp: 0, done: 0, streak: 0,
        stamps: { silver: 0, gold: 0, honor: 0 }, bossKills: 0, outsourceDone: 0,
        morning: 0, attendedToday: false, checkinAt: null,
        requestedAt: minsAgo(95), requestedNote: '12월 1일 입사 예정입니다. 잘 부탁드립니다.',
        createdAt: minsAgo(100), isDemo: true
      },
      {
        uid: 'm13', phone: '+821055550303', name: '강태윤', team: 'plan', role: 'member',
        requestedRole: 'member', status: 'pending',
        classId: 'plan', avatarColor: '#9CC7FF', displayTitle: 'level', rankOptOut: false,
        xp: 0, weekXp: 0, prevWeekXp: 0, done: 0, streak: 0,
        stamps: { silver: 0, gold: 0, honor: 0 }, bossKills: 0, outsourceDone: 0,
        morning: 0, attendedToday: false, checkinAt: null,
        requestedAt: minsAgo(320), requestedNote: '생산기획팀으로 이동 배치되었습니다.',
        createdAt: minsAgo(330), isDemo: true
      }
    ];

    // 기존 시드 인원은 활성 상태로 표시
    members.forEach(function (m) { if (!m.status) m.status = 'active'; });

    var quests = [      {
        id: 'q01', ownerUid: 'm03', team: 'plan', date: today, title: '12월 1주 생산계획 초안 작성',
        diff: 3, status: 'submitted', result: 'done',
        memo: '라인별 초안 작성 완료. 내일 팀장님 확인 후 확정 예정입니다.',
        issueFlag: false, approval: null, xpAwarded: 0,
        createdAt: isoAt(0, 9, 12), updatedAt: isoAt(0, 15, 40)
      },
      {
        id: 'q02', ownerUid: 'm04', team: 'plan', date: today, title: '라인별 생산능력 기준표 갱신',
        diff: 2, status: 'doing', result: null, memo: '', issueFlag: false,
        approval: null, xpAwarded: 0, createdAt: isoAt(0, 9, 30), updatedAt: isoAt(0, 10, 2)
      },
      {
        id: 'q03', ownerUid: 'm02', team: 'plan', date: today, title: '월간 수요예측 리비전 마감',
        diff: 4, status: 'submitted', result: 'done',
        memo: '3개 파트 리비전 반영해 마감했습니다. 특이 이슈 없습니다.',
        issueFlag: false, approval: null, xpAwarded: 0,
        createdAt: isoAt(0, 8, 55), updatedAt: isoAt(0, 16, 10)
      },
      {
        id: 'q04', ownerUid: 'm03', team: 'plan', date: yesterday, title: '일일 생산실적 집계',
        diff: 2, status: 'approved', result: 'done', memo: '일일 집계 완료했습니다.',
        issueFlag: false, xpAwarded: 25,
        approval: { byUid: 'm02', stamp: 'silver', comment: '누락 없이 깔끔했습니다.', at: isoAt(-1, 17, 20) },
        createdAt: isoAt(-1, 9, 4), updatedAt: isoAt(-1, 17, 20)
      },
      {
        id: 'q05', ownerUid: 'm04', team: 'plan', date: tomorrow, title: '주간 생산회의 자료 정리',
        diff: 1, status: 'open', result: null, memo: '', issueFlag: false,
        approval: null, xpAwarded: 0, createdAt: isoAt(0, 9, 31), updatedAt: isoAt(0, 9, 31)
      },
      {
        id: 'q06', ownerUid: 'm04', team: 'plan', date: yesterday, title: '생산계획 변경안 정리',
        diff: 2, status: 'carried', result: 'carried', memo: '확인할 항목이 남아 내일로 넘겼습니다.',
        issueFlag: false, approval: null, xpAwarded: 0,
        createdAt: isoAt(-1, 9, 2), updatedAt: isoAt(-1, 18, 30)
      },
      {
        id: 'q07', ownerUid: 'm06', team: 'outsrc', date: today, title: '외주사 R동 라인 일정 확인',
        diff: 2, status: 'submitted', result: 'done',
        memo: 'R동 라인 다음 주 화요일 가동 일정 회신 받았습니다.',
        issueFlag: false, approval: null, xpAwarded: 0,
        createdAt: isoAt(0, 9, 8), updatedAt: isoAt(0, 14, 22)
      },
      {
        id: 'q08', ownerUid: 'm07', team: 'outsrc', date: today, title: '외주 품질 이슈 재발방지안 초안',
        diff: 3, status: 'doing', result: null, memo: '', issueFlag: false,
        approval: null, xpAwarded: 0, createdAt: isoAt(0, 9, 26), updatedAt: isoAt(0, 11, 15)
      },
      {
        id: 'q09', ownerUid: 'm05', team: 'outsrc', date: yesterday, title: '11월 외주 실적 마감',
        diff: 2, status: 'approved', result: 'done', memo: '11월 실적 마감했습니다.',
        issueFlag: false, xpAwarded: 30,
        approval: { byUid: 'm01', stamp: 'gold', comment: '마감 깔끔했습니다. 수고했어요.', at: isoAt(-1, 17, 42) },
        createdAt: isoAt(-1, 9, 0), updatedAt: isoAt(-1, 17, 42)
      },
      {
        id: 'q10', ownerUid: 'm06', team: 'outsrc', date: today, title: '협력사 정기 점검 일정 회신',
        diff: 1, status: 'open', result: null, memo: '', issueFlag: false,
        approval: null, xpAwarded: 0, createdAt: isoAt(0, 9, 9), updatedAt: isoAt(0, 9, 9)
      },
      {
        id: 'q11', ownerUid: 'm07', team: 'outsrc', date: yesterday, title: '외주 품질 클레임 동향 정리',
        diff: 3, status: 'rework', result: 'done',
        memo: '동향 정리해서 올렸습니다.',
        issueFlag: true,
        reworkNote: '재현 화면과 확인 결과를 한 줄만 더 적어 주세요. 내일 아침까지면 됩니다.',
        approval: null, xpAwarded: 0, createdAt: isoAt(-1, 9, 20), updatedAt: isoAt(-1, 16, 50)
      },
      {
        id: 'q12', ownerUid: 'm09', team: 'scm', date: today, title: '재고 커버리지 리포트 업데이트',
        diff: 3, status: 'submitted', result: 'done',
        memo: '주간 커버리지 갱신 완료. 확인이 필요한 2개 품목은 표시해 두었습니다.',
        issueFlag: false, approval: null, xpAwarded: 0,
        createdAt: isoAt(0, 9, 16), updatedAt: isoAt(0, 15, 5)
      },
      {
        id: 'q13', ownerUid: 'm10', team: 'scm', date: today, title: 'SAP 재고 인터페이스 오류 확인',
        diff: 1, status: 'doing', result: null, memo: '', issueFlag: true,
        approval: null, xpAwarded: 0, createdAt: isoAt(0, 9, 5), updatedAt: isoAt(0, 10, 40)
      },
      {
        id: 'q14', ownerUid: 'm08', team: 'scm', date: yesterday, title: '12월 SCM 운영계획 확정',
        diff: 3, status: 'approved', result: 'done', memo: '3개 팀 의견 반영해 확정했습니다.',
        issueFlag: false, xpAwarded: 50,
        approval: { byUid: 'm01', stamp: 'gold', comment: '방향 좋습니다. 12월도 이 흐름으로 갑시다.', at: isoAt(-1, 18, 2) },
        createdAt: isoAt(-1, 9, 12), updatedAt: isoAt(-1, 18, 2)
      },
      {
        id: 'q15', ownerUid: 'm10', team: 'scm', date: tomorrow, title: '물류비 절감 아이디어 3건 정리',
        diff: 2, status: 'open', result: null, memo: '', issueFlag: false,
        approval: null, xpAwarded: 0, createdAt: isoAt(0, 9, 6), updatedAt: isoAt(0, 9, 6)
      },
      {
        id: 'q16', ownerUid: 'm01', team: 'all', date: today, title: 'SCM실 주간회의 안건 정리',
        diff: 2, status: 'doing', result: null, memo: '', issueFlag: false,
        approval: null, xpAwarded: 0, createdAt: isoAt(0, 8, 48), updatedAt: isoAt(0, 8, 48)
      },
      {
        id: 'q17', ownerUid: 'm01', team: 'all', date: today, title: '생산센터 주간 이슈 확인',
        diff: 1, status: 'open', result: null, memo: '', issueFlag: false,
        approval: null, xpAwarded: 0, createdAt: isoAt(0, 8, 49), updatedAt: isoAt(0, 8, 49)
      },
      {
        id: 'q18', ownerUid: 'm09', team: 'scm', date: twoAgo, title: '주간 SCM 지표 업데이트',
        diff: 2, status: 'approved', result: 'done', memo: '주간 지표 갱신했습니다.',
        issueFlag: false, xpAwarded: 20,
        approval: { byUid: 'm08', stamp: 'silver', comment: '지표 정리 좋았어요.', at: isoAt(-2, 17, 30) },
        createdAt: isoAt(-2, 9, 10), updatedAt: isoAt(-2, 17, 30)
      },
      {
        id: 'q19', ownerUid: 'm05', team: 'outsrc', date: twoAgo, title: '외주 라인 가동률 점검',
        diff: 3, status: 'approved', result: 'done', memo: '가동률 점검 결과 특이사항 없습니다.',
        issueFlag: false, xpAwarded: 70,
        approval: { byUid: 'm01', stamp: 'honor', comment: '이번 주 명예 도장. 동맹 대응이 빨랐습니다.', at: isoAt(-2, 18, 10) },
        createdAt: isoAt(-2, 9, 5), updatedAt: isoAt(-2, 18, 10)
      }
    ];

    /* 지시 출처 · 과제 · 팀 우선순위 (사장 > 본부장 > 실장 > 팀 자체) */
    var qmeta = {
      q01: { source: 3, initiative: '생산계획 정확도 향상' },
      q02: { source: 4, initiative: '설비·라인 가동률 최적화' },
      q03: { source: 2, initiative: '생산계획 정확도 향상' },
      q04: { source: 4, initiative: '생산계획 정확도 향상' },
      q05: { source: 4, initiative: '주간 생산회의 운영' },
      q06: { source: 3, initiative: '설비·라인 가동률 최적화' },
      q07: { source: 3, initiative: '외주 단가·납기 안정화' },
      q08: { source: 2, initiative: '동맹 품질 관리' },
      q09: { source: 4, initiative: '외주 실적 투명화' },
      q10: { source: 4, initiative: '협력사 정기 점검' },
      q11: { source: 3, initiative: '동맹 품질 관리' },
      q12: { source: 2, initiative: '재고 커버리지 최적화' },
      q13: { source: 1, initiative: 'SCM 시스템 안정화' },
      q14: { source: 3, initiative: '2027 SCM 전략 대시보드' },
      q15: { source: 4, initiative: '물류비 절감' },
      q16: { source: 4, initiative: '실 운영 정례화' },
      q17: { source: 3, initiative: '긴급 원재료 수급 대응' },
      q18: { source: 4, initiative: 'SCM 시스템 안정화' },
      q19: { source: 2, initiative: '외주 단가·납기 안정화' }
    };
    quests.forEach(function (q) {
      var m = qmeta[q.id] || { source: 4, initiative: '실 운영 정례화' };
      q.source = m.source;
      q.initiative = m.initiative;
    });
    ['plan', 'outsrc', 'scm', 'all'].forEach(function (team) {
      var list = quests.filter(function (q) { return q.team === team && q.status !== 'approved'; })
        .sort(function (a, b) {
          return (a.source - b.source) || String(a.createdAt).localeCompare(String(b.createdAt));
        });
      list.forEach(function (q, i) { q.teamOrder = i + 1; });
    });

    var bosses = [
      {
        id: 'b01', title: '넘쳐흐르는 반죽 골렘',
        grade: 'field', teams: ['plan', 'outsrc', 'scm'], createdBy: 'm01',
        initiative: '수요 급증 대응', source: 2,
        deadline: today, status: 'open', createdAt: isoAt(-1, 16, 0),
        checklist: [
          { text: '원료 입고 일정 재확인', done: true, by: 'm04', at: isoAt(-1, 16, 40) },
          { text: '라인 스케줄 조정안 공유', done: false, by: null, at: null },
          { text: '동맹 A와 추가 생산 협의', done: false, by: null, at: null },
          { text: '출하 일정 확정', done: false, by: null, at: null }
        ],
        participants: ['m04', 'm09'],
        mvp: null, clearedAt: null
      },
      {
        id: 'b02', title: '11월 4주 마감 결산',
        grade: 'field', teams: ['plan', 'outsrc', 'scm'], createdBy: 'm01',
        initiative: '연말 재고 실사', source: 3,
        deadline: U.ymd(U.addDays(new Date(), -4)), status: 'cleared',
        createdAt: isoAt(-7, 9, 0),
        checklist: [
          { text: '팀별 마감 자료 취합', done: true, by: 'm02', at: isoAt(-5, 11, 0) },
          { text: '이슈 항목 정리', done: true, by: 'm08', at: isoAt(-5, 14, 0) },
          { text: '실장 보고', done: true, by: 'm05', at: isoAt(-4, 16, 30) }
        ],
        participants: ['m02', 'm05', 'm08', 'm03', 'm06', 'm09'],
        mvp: 'm02', clearedAt: isoAt(-4, 16, 40)
      }
    ];

    var logs = [
      { id: 'l01', at: minsAgo(6), type: 'submit', uid: 'm02', text: '월간 수요예측 리비전 마감을 보고했습니다.' },
      { id: 'l02', at: minsAgo(18), type: 'submit', uid: 'm03', text: '12월 1주 생산계획 초안 작성를 보고했습니다.' },
      { id: 'l03', at: minsAgo(26), type: 'submit', uid: 'm09', text: '재고 커버리지 리포트 업데이트를 보고했습니다.' },
      { id: 'l04', at: minsAgo(38), type: 'submit', uid: 'm06', text: '외주사 R동 라인 일정 확인을 보고했습니다.' },
      { id: 'l05', at: minsAgo(52), type: 'boss', uid: 'm09', text: '보스전 「넘쳐흐르는 반죽 골렘」에서 「원료 입고 일정 재확인」을 도왔습니다.' },
      { id: 'l06', at: minsAgo(64), type: 'checkin', uid: 'm03', text: '출근 도장을 찍었습니다. (+5 XP)' },
      { id: 'l07', at: minsAgo(95), type: 'stamp', uid: 'm05', text: '길드마스터에게 명예 도장을 받았습니다. 「외주 라인 가동률 점검」' },
      { id: 'l08', at: minsAgo(120), type: 'approve', uid: 'm08', text: '12월 SCM 운영계획 확정이 금색 인장으로 승인되었습니다.' },
      { id: 'l09', at: minsAgo(160), type: 'approve', uid: 'm05', text: '11월 외주 실적 마감이 금색 인장으로 승인되었습니다.' },
      { id: 'l10', at: minsAgo(210), type: 'approve', uid: 'm03', text: '일일 생산실적 집계가 은색 인장으로 승인되었습니다.' },
      { id: 'l11', at: minsAgo(260), type: 'boss', uid: 'm04', text: '보스전 「넘쳐흐르는 반죽 골렘」에서 「원료 입고 일정 재확인」을 완료했습니다.' },
      { id: 'l12', at: minsAgo(360), type: 'levelup', uid: 'm07', text: 'Lv.11을 달성했습니다.' }
    ];

    var weekly = {
      weekId: '지난주',
      range: U.dateLabel(U.ymd(U.addDays(new Date(), -8))) + ' ~ ' + U.dateLabel(U.ymd(U.addDays(new Date(), -2))),
      teams: {
        plan: { xp: 760, done: 39 },
        outsrc: { xp: 670, done: 31 },
        scm: { xp: 670, done: 33 }
      },
      totalDone: 103,
      bossKills: 2,
      mvp: 'm02',
      top3: ['m02', 'm08', 'm05'],
      growth: 'm07',
      helper: 'm03',
      honorQuests: [
        { title: '외주 라인 가동률 점검', by: 'm05' },
        { title: '11월 생산계획 마감', by: 'm03' },
        { title: '재고 커버리지 자동화 점검', by: 'm09' }
      ],
      nextBoss: '연말 재고 실사 대비'
    };

    return { members: members, quests: quests, bosses: bosses, logs: logs, weekly: weekly };
  }

  SCM.SEED = { build: build };
})(window);

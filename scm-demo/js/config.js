/* =========================================================
 * 삼립 SCM 길드 — 설정 (세계관 · 팀 · 직업 · 난이도 · 템플릿)
 * 외부 라이브러리 없음. window.SCM 네임스페이스에 등록.
 * =======================================================*/
(function (global) {
  'use strict';
  var SCM = (global.SCM = global.SCM || {});

  SCM.VERSION = '0.9.0';
  SCM.APP_NAME = '삼립 SCM 길드';
  SCM.GUILD_NAME = '오븐 길드';

  /* ---------- 3개 파티(팀) ---------- */
  SCM.TEAMS = {
    plan: {
      id: 'plan',
      name: '생산기획팀',
      party: '설계자 파티',
      cls: '전략가',
      clsLead: '수석 전략가',
      icon: '📜',
      motto: '수요와 생산의 흐름을 설계한다',
      color: '#6CB8FF',
      color2: '#1E4F8F',
      templates: [
        '일일 생산실적 집계',
        '라인 가동률 확인',
        '생산계획 진행 점검',
        '주간 생산회의 자료 정리'
      ]
    },
    outsrc: {
      id: 'outsrc',
      name: '외주관리팀',
      party: '원정대 파티',
      cls: '외교관',
      clsLead: '수석 외교관',
      icon: '🚩',
      motto: '동맹과 함께 길을 연다',
      color: '#FFB454',
      color2: '#8A4E12',
      templates: [
        '외주사 라인 일정 확인',
        '협력사 이슈 접수 확인',
        '외주 실적 집계',
        '품질 클레임 동향 확인'
      ]
    },
    scm: {
      id: 'scm',
      name: 'SCM기획팀',
      party: '항로 파티',
      cls: '항해사',
      clsLead: '수석 항해사',
      icon: '🧭',
      motto: '재고와 항로를 읽는다',
      color: '#6EE7B7',
      color2: '#146B52',
      templates: [
        '재고 커버리지 점검',
        'SAP 인터페이스 오류 확인',
        '물류비 동향 확인',
        '주간 SCM 지표 업데이트'
      ]
    },
    all: {
      id: 'all',
      name: 'SCM실',
      party: '오븐 길드',
      cls: '길드마스터',
      clsLead: '길드마스터',
      icon: '👑',
      motto: '길드 전체의 불씨를 지킨다',
      color: '#E8C06A',
      color2: '#7A5A14',
      templates: ['주간회의 안건 정리', '실 전체 이슈 확인', '길드 주간 결산']
    }
  };

  SCM.TEAM_ORDER = ['plan', 'outsrc', 'scm'];

  SCM.ROLES = {
    member: { id: 'member', label: '파티원', stamp: null },
    leader: { id: 'leader', label: '파티 리더', stamp: 'silver' },
    gm: { id: 'gm', label: '길드마스터', stamp: 'gold' }
  };

  /* ---------- 난이도 = XP ---------- */
  SCM.DIFF = [
    null,
    { n: 1, stars: '★', label: '일상', xp: 10, color: '#8FA3C8' },
    { n: 2, stars: '★★', label: '일반', xp: 20, color: '#6CB8FF' },
    { n: 3, stars: '★★★', label: '어려움', xp: 40, color: '#C89BFF' },
    { n: 4, stars: '★★★★', label: '에픽', xp: 80, color: '#FFB454' }
  ];

  SCM.XP_RULES = {
    attendance: 5,      // 출근 도장
    comment: 5,         // 리더 코멘트
    goldStamp: 10,      // 길드마스터 도장
    honorStamp: 30,     // 명예 도장 (주 10개 한정)
    dailyCap: 150,      // 일반 퀘스트 일일 인정 XP
    bossField: 150,     // 필드보스 XP 풀
    bossRaid: 400,      // 레이드보스 XP 풀
    retreatRatio: 0.5,  // 철수 시 참가 XP 비율
    maxLevel: 50
  };

  /* ---------- 레벨별 기본 칭호 ---------- */
  SCM.LEVEL_TITLES = [
    { lv: 1, name: '견습 반죽꾼' },
    { lv: 5, name: '밀가루 요원' },
    { lv: 10, name: '발효 장인' },
    { lv: 15, name: '오븐의 지휘자' },
    { lv: 20, name: '반죽의 대가' },
    { lv: 30, name: '오븐 마스터' },
    { lv: 50, name: '전설의 장인' }
  ];

  /* ---------- 퀘스트 상태 ---------- */
  SCM.STATUS = {
    open:      { label: '수락 전',   color: '#8FA3C8', bg: 'rgba(143,163,200,.14)' },
    doing:     { label: '진행 중',   color: '#FFC65C', bg: 'rgba(255,198,92,.14)' },
    submitted: { label: '승인 대기', color: '#C89BFF', bg: 'rgba(200,155,255,.16)' },
    approved:  { label: '승인 완료', color: '#68E0A8', bg: 'rgba(104,224,168,.14)' },
    rework:    { label: '보완 요청', color: '#FF9F6B', bg: 'rgba(255,159,107,.14)' },
    carried:   { label: '내일로',    color: '#93A1C4', bg: 'rgba(147,161,196,.12)' }
  };

  /* ---------- 결과 ---------- */
  SCM.RESULTS = {
    done:    { label: '완료', xpRatio: 1 },
    partial: { label: '일부 완료', xpRatio: 0.5 },
    carried: { label: '내일로 이월', xpRatio: 0 }
  };

  SCM.STAMPS = {
    silver: { label: '은색 인장', emoji: '🔘', who: '파티 리더' },
    gold:   { label: '금색 인장', emoji: '🟡', who: '길드마스터' },
    honor:  { label: '명예 도장', emoji: '🏅', who: '길드마스터' }
  };

  /* ---------- 지시 우선순위 (사장 > 본부장 > 실장 > 팀 자체) ---------- */
  SCM.SOURCES = [
    null,
    { id: 1, label: '사장 지시', short: '사장', emoji: '👑', color: '#FFD36E', bg: 'rgba(255,211,110,.16)' },
    { id: 2, label: '본부장 지시', short: '본부장', emoji: '⚔️', color: '#C89BFF', bg: 'rgba(200,155,255,.16)' },
    { id: 3, label: '실장 지시', short: '실장', emoji: '🛡️', color: '#6CB8FF', bg: 'rgba(108,184,255,.16)' },
    { id: 4, label: '팀 자체', short: '팀', emoji: '📌', color: '#93A1C4', bg: 'rgba(147,161,196,.13)' }
  ];

  /* ---------- 과제(Initiative) — 팀별 기본 목록, 직접 입력 가능 ---------- */
  SCM.INITIATIVES = {
    plan: ['생산계획 정확도 향상', '설비·라인 가동률 최적화', '주간 생산회의 운영', '신제품 생산 준비'],
    outsrc: ['외주 단가·납기 안정화', '동맹 품질 관리', '외주 실적 투명화', '협력사 정기 점검'],
    scm: ['2027 SCM 전략 대시보드', '재고 커버리지 최적화', '물류비 절감', 'SCM 시스템 안정화'],
    all: ['긴급 원재료 수급 대응', '수요 급증 대응', '연말 재고 실사', '실 운영 정례화']
  };

  /* ---------- 자주 쓰는 퀘스트 템플릿 ---------- */
  SCM.TEMPLATES = [
    { id: 't-pl-1', team: 'plan',   title: '일일 생산실적 집계',      diff: 2, source: 4, initiative: '생산계획 정확도 향상' },
    { id: 't-pl-2', team: 'plan',   title: '라인 가동률 확인',        diff: 1, source: 4, initiative: '설비·라인 가동률 최적화' },
    { id: 't-pl-3', team: 'plan',   title: '생산계획 진행 점검',      diff: 2, source: 4, initiative: '생산계획 정확도 향상' },
    { id: 't-pl-4', team: 'plan',   title: '주간 생산회의 자료 정리', diff: 3, source: 4, initiative: '주간 생산회의 운영' },
    { id: 't-os-1', team: 'outsrc', title: '외주사 라인 일정 확인',   diff: 2, source: 4, initiative: '외주 단가·납기 안정화' },
    { id: 't-os-2', team: 'outsrc', title: '협력사 이슈 접수 확인',   diff: 1, source: 4, initiative: '협력사 정기 점검' },
    { id: 't-os-3', team: 'outsrc', title: '외주 실적 집계',          diff: 2, source: 4, initiative: '외주 실적 투명화' },
    { id: 't-os-4', team: 'outsrc', title: '품질 클레임 동향 확인',   diff: 3, source: 4, initiative: '동맹 품질 관리' },
    { id: 't-sc-1', team: 'scm',    title: '재고 커버리지 점검',      diff: 2, source: 4, initiative: '재고 커버리지 최적화' },
    { id: 't-sc-2', team: 'scm',    title: 'SAP 인터페이스 오류 확인', diff: 3, source: 4, initiative: 'SCM 시스템 안정화' },
    { id: 't-sc-3', team: 'scm',    title: '물류비 동향 확인',        diff: 2, source: 4, initiative: '물류비 절감' },
    { id: 't-sc-4', team: 'scm',    title: '주간 SCM 지표 업데이트',  diff: 3, source: 4, initiative: '2027 SCM 전략 대시보드' },
    { id: 't-gm-1', team: 'all',    title: '주간회의 안건 정리',      diff: 2, source: 4, initiative: '실 운영 정례화' },
    { id: 't-gm-2', team: 'all',    title: '실 전체 이슈 확인',       diff: 1, source: 4, initiative: '실 운영 정례화' }
  ];

  /* ---------- AI 생성 3D 아트워크 ---------- */
  SCM.ART = {
    master: 'assets/chars/master.webp',
    plan: 'assets/chars/plan.webp',
    outsrc: 'assets/chars/outsrc.webp',
    scm: 'assets/chars/scm.webp',
    boss: 'assets/chars/boss.webp',
    hq: 'assets/chars/hq.webp'
  };

  /* ---------- 안전장치 문구 ---------- */
  SCM.NOTICE = {
    short: '금액·원가·거래처 실명은 쓰지 마세요',
    long: '이 공간은 외부에 공개된 사외 서버입니다. 거래처 원가·단가·계약 금액·품목 코드·고객사명 등 사내 기밀은 절대 입력하지 마세요. 여기에는 "무엇을 했는지"만 남기고, 숫자와 거래처는 SAP·그룹웨어에 남깁니다.',
    pledge: '거래처 원가·단가·계약 금액 등 사내 기밀을 입력하지 않겠습니다.'
  };

  /* ---------- 데모 표시 이름 ----------
   * 데모에는 실명을 넣지 않는다. 실서버에서는 로스터의 실명이 표시된다.
   * 개인 미리보기에서 이름을 바꾸고 싶다면 이 값만 로컬에서 고친 뒤 커밋하지 말 것.
   */
  SCM.DEMO_GM_NAME = '길드마스터';

  /* ---------- Firebase 연결 슬롯 ----------
   * 아래 값을 채우고 <head>의 firebase-config 주석을 해제하면
   * js/store/firebase.js 가 자동으로 활성화됩니다.
   * apiKey 등은 공개되어도 되는 식별자이며, 실제 보안은 firestore.rules가 담당합니다.
   */
  SCM.FIREBASE_CONFIG = {
    apiKey: '',
    authDomain: '',
    projectId: '',
    storageBucket: '',
    messagingSenderId: '',
    appId: ''
  };

  SCM.STORAGE_KEY = 'samil-scm-rpg-demo-v1';
  SCM.SESSION_KEY = 'samil-scm-rpg-session-v1';
})(window);

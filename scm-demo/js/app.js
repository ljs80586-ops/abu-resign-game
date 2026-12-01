/* =========================================================
 * 삼립 SCM 길드 — 앱
 * =======================================================*/
(function (global) {
  'use strict';
  var SCM = global.SCM;
  var U = SCM.U;
  var UI = SCM.UI;
  var Store = SCM.Store;
  var Auth = SCM.Auth;
  var esc = U.esc;

  var S = {
    screen: 'home',
    questTab: 'today',
    questScope: 'team',
    questTeam: 'all',
    questPrio: 0,
    pendingOpen: false,
    me: null,
    sound: true,
    gate: { phone: null, roster: null, team: 'plan', color: null, role: 'member', timer: null },
    pendingUid: null,
    notifSeen: 0
  };

  var el = {};
  var booted = false;

  /* =========================================================
   * 부트
   * =======================================================*/
  function boot() {
    if (booted) return;
    booted = true;
    cacheEls();
    el.gateCrest.innerHTML = U.crest(64);
    el.topCrest.innerHTML = U.crest(28);
    el.verText.textContent = SCM.VERSION;
    el.modePill.textContent = SCM.MODE === 'firebase' ? 'LIVE' : 'DEMO';
    el.topDate.textContent = U.dateLabel(U.ymd());
    renderDemoRoster();
    bindGate();
    bindGlobal();

    try {
      S.notifSeen = Number(localStorage.getItem('scm-rpg-notif-seen') || 0);
    } catch (e) {}

    if (SCM.Sound) {
      el.soundIco.textContent = SCM.Sound.isMuted() ? '🔇' : '🔊';
      el.soundBtn.setAttribute('aria-pressed', SCM.Sound.isMuted() ? 'false' : 'true');
      var unlockOnce = function () {
        SCM.Sound.unlock();
        if (SCM.Sound.isAmbient()) SCM.Sound.ambientOnBoot();
        document.removeEventListener('pointerdown', unlockOnce);
        document.removeEventListener('keydown', unlockOnce);
      };
      document.addEventListener('pointerdown', unlockOnce);
      document.addEventListener('keydown', unlockOnce);
    }

    Store.init().then(function () {
      if (Store.isLoggedIn() && Store.currentMember()) {
        enterApp();
      } else {
        showGate();
      }
    }).catch(function (e) {
      console.error(e);
      showGate();
      toast('저장소를 불러오지 못했습니다. 새로고침해 주세요.', 'red');
    });

    Store.subscribe(function () {
      if (!el.app.classList.contains('hidden')) { render(); return; }
      if (S.pendingUid) {
        var pm = Store.member(S.pendingUid);
        if (pm && (pm.status || 'active') === 'active') enterApp();
        else if (pm) renderPending(pm);
      }
    });
  }

  function cacheEls() {
    ['gate', 'gateCrest', 'phoneForm', 'phoneInput', 'phoneError', 'codeForm', 'codePhone',
      'codeInput', 'codeTimer', 'codeError', 'demoCodeBox', 'demoCodeBtn', 'backToPhone',
      'resendCode', 'profileStep', 'profileDesc', 'profileCard', 'guestFields', 'guestName',
      'teamPick', 'pledgeCheck', 'pledgeLabel', 'profileError', 'enterGuild', 'startGuest', 'backToCode', 'demoRosterList',
      'pendingStep', 'pendingTitle', 'pendingDesc', 'pendingCard', 'pendingRoute', 'pendingRefresh', 'pendingHelp', 'pendingLogout',
      'rolePick', 'roleHint', 'soundBtn', 'soundIco',
      'app', 'topCrest', 'topDate', 'sealBtn', 'sealBadge', 'bellBtn', 'bellBadge',
      'avatarChip', 'chipAvatar', 'chipName', 'chipTeam', 'userMenu', 'view', 'tabbar',
      'sideNav', 'modePill', 'verText', 'sheet', 'sheetContent', 'toasts', 'fxLayer'].forEach(function (id) {
        el[id] = document.getElementById(id);
      });
  }

  /* =========================================================
   * 게이트(로그인)
   * =======================================================*/
  function showGate() {
    el.app.classList.add('hidden');
    el.gate.classList.remove('hidden');
    S.pendingUid = null;
    setStep(1);
  }

  function setStep(n) {
    el.phoneForm.classList.toggle('hidden', n !== 1);
    el.codeForm.classList.toggle('hidden', n !== 2);
    el.profileStep.classList.toggle('hidden', n !== 3);
    el.pendingStep.classList.toggle('hidden', n !== 4);
    try { window.scrollTo(0, 0); el.gate.scrollTop = 0; } catch (e) {}
    Array.prototype.forEach.call(document.querySelectorAll('.gate-steps .dot'), function (d) {
      d.classList.toggle('is-on', Number(d.getAttribute('data-dot')) <= Math.min(n, 3));
    });
  }

  function renderDemoRoster() {
    var members = [];
    try { members = (Store.getAllMembers ? Store.getAllMembers() : Store.getMembers()); } catch (e) {}
    if (!members.length) members = SCM.SEED.build().members;
    el.demoRosterList.innerHTML = members.map(function (m) {
      var label = m.role === 'gm' ? '길드마스터 · 오븐 길드'
        : m.name + ' · ' + SCM.TEAMS[m.team].name + (m.status === 'pending' ? ' · 인증 대기' : '');
      return '<button type="button" data-demo-phone="' + esc(U.phoneFmt(m.phone)) + '">' + esc(label) + '</button>';
    }).join('');
  }

  function bindGate() {
    el.phoneInput.addEventListener('input', function () {
      var pos = el.phoneInput.value.length;
      el.phoneInput.value = U.phoneFmt(el.phoneInput.value);
      if (pos === 3 || pos === 8) el.phoneInput.setSelectionRange(el.phoneInput.value.length, el.phoneInput.value.length);
      el.phoneError.textContent = '';
    });

    el.phoneForm.addEventListener('submit', function (e) {
      e.preventDefault();
      startAuth(el.phoneInput.value);
    });

    el.codeInput.addEventListener('input', function () {
      el.codeInput.value = el.codeInput.value.replace(/\D/g, '').slice(0, 6);
      el.codeError.textContent = '';
      if (el.codeInput.value.length === 6) {
        // 자동 제출은 하지 않는다 (오입력 방지)
      }
    });

    el.codeForm.addEventListener('submit', function (e) {
      e.preventDefault();
      verifyCode();
    });

    el.demoCodeBtn.addEventListener('click', function () {
      el.codeInput.value = el.demoCodeBtn.textContent.trim();
      el.codeInput.focus();
    });

    el.backToPhone.addEventListener('click', function () {
      stopTimer();
      S.gate.guestMode = false;
      setStep(1);
      el.phoneInput.focus();
    });

    el.resendCode.addEventListener('click', function () {
      if (!S.gate.phone) return;
      Auth.requestCode(S.gate.phone).then(function (res) {
        if (!res.ok) { el.codeError.textContent = res.error; return; }
        if (res.demoCode) {
          el.demoCodeBox.classList.remove('hidden');
          el.demoCodeBtn.textContent = res.demoCode;
        }
        startTimer(res.expiresIn || 180);
        toast('인증번호를 다시 보냈습니다.', 'gold', '📩');
      });
    });

    el.backToCode.addEventListener('click', function () { S.gate.guestMode = false; setStep(2); });

    el.startGuest.addEventListener('click', function () {
      S.gate.guestMode = true;
      el.profileError.textContent = '';
      el.startGuest.classList.add('hidden');
      el.guestFields.classList.remove('hidden');
      el.pledgeLabel.classList.remove('hidden');
      el.enterGuild.classList.remove('hidden');
      el.enterGuild.textContent = '가입 신청';
      renderTeamPick();
      setTimeout(function () { el.guestName.focus(); }, 60);
    });

    el.teamPick.addEventListener('click', function (e) {
      var b = e.target.closest('[data-team]');
      if (!b) return;
      S.gate.team = b.getAttribute('data-team');
      S.gate.color = SCM.TEAMS[S.gate.team].color;
      renderTeamPick();
    });

    el.rolePick.addEventListener('click', function (e) {
      var b = e.target.closest('[data-role]');
      if (!b) return;
      S.gate.role = b.getAttribute('data-role');
      Array.prototype.forEach.call(el.rolePick.querySelectorAll('[data-role]'), function (x) {
        x.classList.toggle('on', x === b);
      });
      el.roleHint.textContent = S.gate.role === 'leader'
        ? '팀장 가입은 SCM실장님이 직접 인증합니다.'
        : '팀원 가입은 소속 팀장님이 인증합니다.';
    });

    el.pendingRefresh.addEventListener('click', function () {
      var m = S.pendingUid ? Store.member(S.pendingUid) : null;
      if (m && (m.status || 'active') === 'active') { enterApp(); return; }
      toast('아직 인증 대기 중입니다. 담당자에게 인증을 요청해 주세요.', '', '⏳');
    });

    el.pendingHelp.addEventListener('click', openVerifyHelp);

    el.pendingLogout.addEventListener('click', doLogout);

    el.enterGuild.addEventListener('click', enterGuild);
    el.demoRosterList.addEventListener('click', function (e) {
      var b = e.target.closest('[data-demo-phone]');
      if (!b) return;
      el.phoneInput.value = b.getAttribute('data-demo-phone');
      startAuth(el.phoneInput.value);
    });
  }

  function startAuth(phone) {
    el.phoneError.textContent = '';
    var digits = String(phone).replace(/\D/g, '');
    if (digits.length !== 11 || digits.slice(0, 3) !== '010') {
      el.phoneError.textContent = '휴대폰 번호를 정확히 입력해 주세요. (예: 010-1234-5678)';
      return;
    }
    el.phoneError.textContent = '인증번호를 보내는 중…';
    Auth.requestCode(phone).then(function (res) {
      if (!res.ok) { el.phoneError.textContent = res.error; return; }
      el.phoneError.textContent = '';
      S.gate.phone = U.e164(phone);
      el.codePhone.textContent = U.phoneFmt(phone);
      el.codeInput.value = '';
      if (res.demoCode) {
        el.demoCodeBox.classList.remove('hidden');
        el.demoCodeBtn.textContent = res.demoCode;
      } else {
        el.demoCodeBox.classList.add('hidden');
      }
      setStep(2);
      startTimer(res.expiresIn || 180);
      setTimeout(function () { el.codeInput.focus(); }, 80);
    });
  }

  function startTimer(seconds) {
    stopTimer();
    var left = seconds;
    updateTimer(left);
    S.gate.timer = setInterval(function () {
      left--;
      updateTimer(left);
      if (left <= 0) {
        stopTimer();
        el.codeError.textContent = '인증번호가 만료되었습니다. 다시 받아 주세요.';
      }
    }, 1000);
  }

  function updateTimer(left) {
    var m = Math.max(0, Math.floor(left / 60));
    var s = Math.max(0, left % 60);
    el.codeTimer.textContent = m + ':' + (s < 10 ? '0' + s : s);
  }

  function stopTimer() {
    if (S.gate.timer) { clearInterval(S.gate.timer); S.gate.timer = null; }
  }

  function verifyCode() {
    var code = el.codeInput.value.replace(/\D/g, '');
    if (code.length !== 6) { el.codeError.textContent = '인증번호 6자리를 입력해 주세요.'; return; }
    el.codeError.textContent = '';
    Auth.confirmCode(S.gate.phone, code).then(function (res) {
      if (!res.ok) { el.codeError.textContent = res.error; sfx('error'); return; }
      stopTimer();
      sfx('success');
      var roster = Store.byPhone ? Store.byPhone(S.gate.phone) : null;
      S.gate.roster = roster;
      if (roster && (roster.status || 'active') !== 'active') {
        if (roster.status === 'pending') {
          Store.login(S.gate.phone, { name: roster.name, team: roster.team, role: roster.role });
        }
        showPending(roster);
        return;
      }
      renderProfile(roster);
      setStep(3);
    });
  }

  function renderProfile(member) {
    S.gate.guestMode = false;
    if (member) {
      S.gate.team = member.team;
      S.gate.color = member.avatarColor || SCM.TEAMS[member.team].color;
      el.profileDesc.innerHTML = '길드 명부와 일치합니다. 이름과 파티는 길드마스터만 바꿀 수 있어요.';
      el.guestFields.classList.add('hidden');
      el.startGuest.classList.add('hidden');
      el.pledgeLabel.classList.remove('hidden');
      el.enterGuild.classList.remove('hidden');
      el.profileCard.innerHTML =
        '<div class="profile-line">' +
        '<span class="profile-avatar" style="background:url(' + UI.artFor(member) + ') center 12%/cover no-repeat"></span>' +
        '<span style="min-width:0"><span class="profile-name">' + esc(member.name) + '</span>' +
        '<div class="profile-meta">' + esc(SCM.TEAMS[member.team].name) + ' · ' + esc(UI.classLabel(member)) + '</div>' +
        '<div style="margin-top:5px">' + UI.roleBadge(member) + '</div></span></div>' +
        '<p class="profile-note">레벨 Lv.' + SCM.XP.levelInfo(member.xp).level + ' · 지금까지 ' + U.num(member.done) + '개의 퀘스트를 마쳤습니다.</p>';
      var pledged = !!Store.pledgeOf(member.uid);
      el.pledgeCheck.checked = pledged;
      el.enterGuild.textContent = '길드 입장';
    } else {
      S.gate.team = S.gate.team || 'plan';
      S.gate.color = S.gate.color || SCM.TEAMS[S.gate.team].color;
      el.profileDesc.innerHTML = '이 번호는 길드 명부에 없습니다. 아래에서 <b>가입을 신청</b>하면 담당자 인증 후 입장할 수 있습니다.';
      el.guestFields.classList.add('hidden');
      el.startGuest.classList.remove('hidden');
      el.pledgeLabel.classList.add('hidden');
      el.enterGuild.classList.add('hidden');
      el.profileCard.innerHTML =
        '<div class="profile-line">' +
        '<span class="profile-avatar">' + UI.avatarForColor(S.gate.color, 'guest', 58) + '</span>' +
        '<span><span class="profile-name">가입 신청</span>' +
        '<div class="profile-meta">팀장·실장 인증 후 입장</div></span></div>' +
        '<p class="profile-note">데모 체험은 이 브라우저에만 저장되고 실제 길드 데이터와 섞이지 않습니다.</p>';
      el.pledgeCheck.checked = false;
      el.teamPick.innerHTML = '';
    }
  }

  function renderTeamPick() {
    el.teamPick.innerHTML = SCM.TEAM_ORDER.map(function (id) {
      var t = SCM.TEAMS[id];
      return '<button type="button" class="team-opt' + (S.gate.team === id ? ' on' : '') + '" data-team="' + id + '" style="--accent:' + t.color + '">' +
        '<b>' + t.icon + ' ' + esc(t.name) + '</b>' + esc(t.party) + '</button>';
    }).join('');
    if (!S.gate.roster) {
      el.profileCard.querySelector('.profile-avatar').innerHTML = UI.avatarForColor(S.gate.color, 'guest', 58);
    }
  }

  function enterGuild() {
    el.profileError.textContent = '';
    var member = S.gate.roster;
    if (!member && !S.gate.guestMode) {
      el.profileError.textContent = '길드 명부에 없는 번호입니다. 길드마스터에게 등록을 요청하세요.';
      return;
    }
    var name = member ? member.name : (el.guestName.value || '').trim();
    if (!name || name.length < 2) {
      el.profileError.textContent = '실명을 2자 이상 입력해 주세요.';
      return;
    }
    if (!member) {
      var nameGuard = SCM.Guard.check(name, 'name');
      if (!nameGuard.ok) {
        el.profileError.textContent = SCM.Guard.message(nameGuard);
        return;
      }
    }
    if (!el.pledgeCheck.checked) {
      el.profileError.textContent = '기밀 입력 금지 서약에 동의해야 입장할 수 있어요.';
      return;
    }
    var result = Store.login(S.gate.phone, {
      name: name,
      team: member ? member.team : S.gate.team,
      role: member ? member.role : S.gate.role,
      avatarColor: member ? member.avatarColor : S.gate.color,
      pledge: true
    });
    if (result && typeof result.then === 'function') {
      // 실서버(Firebase): 명부 확인이 끝날 때까지 기다린다.
      result.then(function (res) {
        if (!res || res.ok === false) {
          el.profileError.textContent = (res && res.message) || '길드 명부를 확인하지 못했습니다.';
          if (Auth && Auth.logout) Auth.logout();
          return;
        }
        var m = Store.currentMember();
        if (m && (m.status || 'active') !== 'active') showPending(m);
        else enterApp();
      }).catch(function () {
        el.profileError.textContent = '입장에 실패했습니다. 잠시 후 다시 시도해 주세요.';
      });
    } else if (result && (result.status || 'active') !== 'active') {
      showPending(result);
    } else {
      enterApp();
    }
  }

  /* =========================================================
   * 가입 인증 대기
   * =======================================================*/
  function showPending(member) {
    S.pendingUid = member.uid;
    el.app.classList.add('hidden');
    el.gate.classList.remove('hidden');
    setStep(4);
    renderPending(member);
  }

  function renderPending(m) {
    if (!m) return;
    var reqRole = m.requestedRole || m.role || 'member';
    var t = SCM.TEAMS[m.team] || SCM.TEAMS.plan;
    var rejected = m.status === 'rejected';
    var leader = Store.getMembers().filter(function (x) { return x.role === 'leader' && x.team === m.team; })[0];
    var who = reqRole === 'leader'
      ? 'SCM실장님께 인증 요청 중'
      : (leader ? t.name + ' ' + leader.name + ' 팀장님께 인증 요청 중' : 'SCM실장님께 인증 요청 중');

    el.pendingTitle.textContent = rejected ? '가입이 반려되었습니다' : '가입 인증 대기';
    el.pendingDesc.innerHTML = rejected
      ? '담당자가 아래 사유로 반려했습니다. 길드마스터에게 문의해 주세요.'
      : '아래 담당자가 확인하면 길드에 입장할 수 있습니다.';

    el.pendingCard.innerHTML =
      '<div class="profile-line">' +
      '<span class="profile-avatar" style="background:url(' + UI.artFor(m) + ') center 12%/cover no-repeat"></span>' +
      '<span style="min-width:0"><span class="profile-name">' + esc(m.name) + '</span>' +
      '<div class="profile-meta">' + esc(t.name) + ' · ' + (reqRole === 'leader' ? '팀장 신청' : '팀원 신청') + '</div>' +
      '<div style="margin-top:5px">' + (reqRole === 'leader' ? '<span class="role-badge role-leader">파티 리더</span>' : '<span class="role-badge role-member">파티원</span>') + '</div></span></div>' +
      '<p class="profile-note">' + (m.requestedAt ? U.ago(m.requestedAt) + ' 신청' : '가입 신청') +
      (m.requestedNote ? ' · ' + esc(m.requestedNote) : '') + '</p>' +
      (rejected && m.rejectReason ? '<p class="profile-note" style="color:#ffb3bf">반려 사유 — ' + esc(m.rejectReason) + '</p>' : '');

    el.pendingRoute.innerHTML = rejected ? '' :
      '<div class="pending-route-box"><span class="pr-ico">⏳</span><span><b>' + esc(who) + '</b>' +
      (SCM.MODE === 'demo' ? '<small>데모에서는 실장·팀장 계정으로 로그인해 인증을 처리할 수 있습니다.</small>' : '<small>인증이 끝나면 자동으로 입장됩니다.</small>') +
      '</span></div>';

    el.pendingRefresh.classList.toggle('hidden', rejected);
  }

  function openVerifyHelp() {
    var html = '<div class="sheet-head"><h3 class="sheet-title" id="sheetTitle">가입 인증 안내</h3>' +
      '<button class="sheet-close" data-action="close-sheet" aria-label="닫기">✕</button></div>' +
      '<div class="sheet-body">' +
      '<p style="line-height:1.7;font-size:13px">길드 가입은 <b>2단계</b>로 확인합니다.</p>' +
      '<div class="award-row" style="margin-top:12px">' +
      '<div class="award"><span class="a-ico">👑</span><div><b>팀장 신청 → SCM실장님</b><small>실장님이 결재·인증 화면에서 승인합니다.</small></div></div>' +
      '<div class="award"><span class="a-ico">🛡️</span><div><b>팀원 신청 → 소속 팀장님</b><small>해당 팀 팀장만 승인할 수 있습니다. 다른 팀 팀장은 볼 수 없습니다.</small></div></div>' +
      '</div>' +
      '<p style="margin-top:12px;font-size:12px;color:var(--muted);line-height:1.7">승인 전에는 퀘스트·랭킹 등 길드 데이터에 접근할 수 없습니다. 반려되면 사유를 확인하고 길드마스터에게 문의하세요.</p>' +
      (SCM.MODE === 'demo' ? '<p style="margin-top:12px;font-size:12px;color:var(--gold-2);line-height:1.7">데모 체험 — 로그아웃한 뒤 <b>실장</b> 칩으로 들어가 결재·인증에서 <b>팀장 신청</b>을 승인하고, <b>이수진</b>·<b>김도현</b> 팀장으로 들어가 <b>팀원 신청</b>을 승인해 보세요.</p>' : '') +
      '<button class="btn btn-gold btn-block" style="margin-top:16px" data-action="close-sheet">확인</button>' +
      '</div>';
    openSheet(html);
  }

  /* =========================================================
   * 앱 진입 / 렌더
   * =======================================================*/
  function enterApp() {
    S.me = Store.currentMember();
    if (!S.me) { showGate(); return; }
    if ((S.me.status || 'active') !== 'active') { showPending(S.me); return; }
    S.pendingUid = null;
    el.gate.classList.add('hidden');
    el.app.classList.remove('hidden');
    el.userMenu.classList.add('hidden');

    var hash = (location.hash || '').replace('#/', '').replace('#', '');
    if (['home', 'quests', 'party', 'guild', 'approvals', 'settings'].indexOf(hash) !== -1) S.screen = hash;
    else S.screen = 'home';

    render();
    if (!localStorage.getItem('scm-rpg-tutorial') && SCM.MODE === 'demo') {
      setTimeout(showTutorial, 500);
    } else {
      checkLevelUpSinceLast(S.me);
    }
  }

  /* 마지막 로그인 때보다 레벨이 올랐으면(다른 사람의 승인으로) 축하 연출 */
  function checkLevelUpSinceLast(m) {
    try {
      var key = 'scm-rpg-last-level-' + m.uid;
      var prev = Number(localStorage.getItem(key) || 0);
      var now = SCM.XP.levelInfo(m.xp).level;
      localStorage.setItem(key, String(now));
      if (prev && now > prev) setTimeout(function () { showLevelUp(now); }, 700);
    } catch (e) {}
  }

  function render() {
    S.me = Store.currentMember() || S.me;
    if (!S.me) return;
    if (!canSee(S.screen)) S.screen = 'home';

    renderTopbar();
    renderNav();
    renderView();

    el.sealBtn.classList.toggle('hidden', !canApprove());
    var sealCount = sealTotal();
    el.sealBadge.textContent = sealCount;
    el.sealBadge.classList.toggle('hidden', sealCount === 0);

    var unread = unreadCount();
    el.bellBadge.textContent = unread;
    el.bellBadge.classList.toggle('hidden', unread === 0);
  }

  function renderTopbar() {
    var me = S.me;
    el.chipAvatar.innerHTML = UI.avatar(me, 30);
    el.chipName.textContent = me.name;
    el.chipTeam.textContent = me.role === 'gm' ? '오븐 길드' : SCM.TEAMS[me.team].name;
    if (SCM.Sound && el.soundIco) {
      el.soundIco.textContent = SCM.Sound.isMuted() ? '🔇' : '🔊';
      el.soundBtn.setAttribute('aria-pressed', SCM.Sound.isMuted() ? 'false' : 'true');
      el.soundBtn.setAttribute('aria-label', SCM.Sound.isMuted() ? '효과음 켜기' : '효과음 끄기');
    }
  }

  function navItems() {
    var items = [
      { id: 'home', label: '상태창', icon: '🏠' },
      { id: 'quests', label: '퀘스트', icon: '📜' },
      { id: 'party', label: '파티', icon: '⚔️' },
      { id: 'guild', label: '길드', icon: '🏆' }
    ];
    if (canApprove()) items.push({ id: 'approvals', label: '결재·인증', icon: '🔏', badge: sealTotal() });
    items.push({ id: 'settings', label: '설정', icon: '⚙️' });
    return items;
  }

  function renderNav() {
    var items = navItems();
    el.tabbar.innerHTML = items.filter(function (i) { return i.id !== 'settings' && i.id !== 'approvals'; }).map(function (i) {
      return '<button class="tab' + (S.screen === i.id ? ' active' : '') + '" data-action="go" data-screen="' + i.id + '">' +
        '<span class="tab-ico">' + i.icon + '</span><span class="tab-label">' + i.label + '</span></button>';
    }).join('');
    el.sideNav.innerHTML = items.map(function (i) {
      return '<button class="nav-item' + (S.screen === i.id ? ' active' : '') + '" data-action="go" data-screen="' + i.id + '">' +
        '<span class="n-ico">' + i.icon + '</span><span>' + i.label + '</span>' +
        (i.badge ? '<span class="n-badge">' + i.badge + '</span>' : '') + '</button>';
    }).join('');
  }

  function renderView() {
    var html = '';
    if (S.screen === 'home') html = screenHome();
    else if (S.screen === 'quests') html = screenQuests();
    else if (S.screen === 'party') html = screenParty();
    else if (S.screen === 'guild') html = screenGuild();
    else if (S.screen === 'approvals') html = screenApprovals();
    else if (S.screen === 'settings') html = screenSettings();
    el.view.innerHTML = '<div class="screen">' + html + '</div>';
    if (SCM.FX) SCM.FX.refresh();
  }

  function canSee(screen) {
    if (screen === 'approvals') return canApprove();
    return true;
  }

  function canApprove() {
    return S.me && (S.me.role === 'leader' || S.me.role === 'gm');
  }

  /* =========================================================
   * 화면: 상태창
   * =======================================================*/
  function screenHome() {
    var me = S.me;
    var today = U.ymd();
    var mine = Store.get().quests.filter(function (q) { return q.ownerUid === me.uid; });
    var todayQ = mine.filter(function (q) { return q.date === today || q.status === 'carried'; });
    var doneToday = todayQ.filter(function (q) { return q.status === 'approved'; }).length;
    var pct = todayQ.length ? (doneToday / todayQ.length) * 100 : 0;
    var pend = pendingInfo(me);
    var info = SCM.XP.levelInfo(me.xp);
    var stamps = (me.stamps.silver || 0) + (me.stamps.gold || 0) + (me.stamps.honor || 0);
    var html = '';

    html += '<div class="banner"><span class="b-ico">🛡️</span><span><b>사외 서버</b> · ' + esc(SCM.NOTICE.short) + '</span></div>';

    var wk = { plan: 0, outsrc: 0, scm: 0 };
    Store.getMembers().forEach(function (m) { if (wk[m.team] != null) wk[m.team] += (m.weekXp || 0); });
    html += '<section class="hq-banner panel" data-tilt>' +
      '<img class="hq-art" src="' + SCM.ART.hq + '" alt="오븐 길드 본부 디오라마" loading="eager" decoding="async">' +
      '<div class="hq-shade"></div>' +
      '<div class="hq-content">' +
      '<div class="hq-kicker">OVEN GUILD · HQ</div>' +
      '<div class="hq-name pixel">오븐 길드 본부</div>' +
      '<div class="hq-sub">세 파티의 불씨가 모이는 곳</div>' +
      '<div class="hq-chips">' + SCM.TEAM_ORDER.map(function (id) {
        var t = SCM.TEAMS[id];
        return '<button class="hq-chip" style="--tc:' + t.color + '" data-action="go" data-screen="party"><b>' + t.icon + '</b><span>' + esc(t.party) + '</span><em>' + U.num(wk[id]) + ' XP</em></button>';
      }).join('') + '</div></div>' +
      '<canvas class="hq-particles" data-particles data-count="34" data-colors="#e8c06a,#6cb8ff,#6ee7b7,#ffb454"></canvas>' +
      '</section>';

    html += '<section class="panel hero" data-tilt style="margin-bottom:12px">' +
      '<div class="hero-bg"></div>' +
      '<div class="hero-portrait" aria-hidden="true"><img src="' + UI.artFor(me) + '" alt="" loading="eager" decoding="async"></div>' +
      '<div class="hero-top">' +
      '<div class="hero-id">' +
      '<div class="hero-name-row"><span class="hero-name">' + esc(me.name) + '</span>' + UI.roleBadge(me) + '</div>' +
      '<div style="margin-top:6px;display:flex;gap:5px;flex-wrap:wrap">' +
      (me.role === 'gm' ? '<span class="team-badge" style="--tc:#E8C06A">👑 오븐 길드</span>' : UI.teamBadge(me.team)) +
      (me.frozen ? '<span class="team-badge" style="--tc:#9CC7FF">❄️ 동결 중</span>' : '') +
      '</div>' +
      '<div class="hero-class">' + esc(UI.classLabel(me)) + ' · ' + (me.role === 'gm' ? '길드 전체' : SCM.TEAMS[me.team].party) + '</div>' +
      '<div class="hero-title">🏅 ' + esc(SCM.Titles.displayTitle(me)) + '</div>' +
      '</div></div>' +
      UI.xpBlock(me, { pending: pend.total, pendingList: pend.list, pendingOpen: S.pendingOpen }) +
      '<div class="stat-row">' +
      '<div class="stat-pill"><div class="stat-num">' + (me.streak || 0) + '</div><div class="stat-label">연속 출근</div></div>' +
      '<div class="stat-pill"><div class="stat-num">' + U.num(me.done || 0) + '</div><div class="stat-label">완료 퀘스트</div></div>' +
      '<div class="stat-pill"><div class="stat-num">' + stamps + '</div><div class="stat-label">받은 인장</div></div>' +
      '<div class="stat-pill"><div class="stat-num">' + U.num(me.weekXp || 0) + '</div><div class="stat-label">이번 주 XP</div></div>' +
      '</div>' +
      '<div class="hero-actions">' +
      '<button class="btn checkin-btn' + (me.attendedToday ? ' done' : '') + '" data-action="checkin"' + (me.attendedToday ? ' disabled' : '') + '>' +
      (me.attendedToday ? '✓ 출근 완료' : '🌅 출근 도장 +5') + '</button>' +
      '<button class="btn btn-gold" data-action="add-quest">➕ 퀘스트</button>' +
      '</div></section>';

    if (canApprove()) {
      var queue = approvalsForMe();
      var vq = verifyQueueForMe();
      var total = queue.length + vq.length;
      if (total) {
        var firstTitle = vq.length ? (vq[0].name + ' 님 ' + ((vq[0].requestedRole === 'leader') ? '팀장' : '팀원') + ' 인증 요청') : queue[0].title;
        html += '<button class="approve-callout" data-action="go" data-screen="approvals">' +
          '<span class="ac-ico">🔏</span><span class="ac-txt"><b>결재·인증 ' + total + '건</b>' +
          '<small>' + esc(firstTitle) + (total > 1 ? ' 외 ' + (total - 1) + '건' : '') + ' · 처리해 주세요</small></span>' +
          '<span class="ac-go">›</span></button>';
      }
    }

    /* 오늘의 진행 */
    html += '<div class="home-cols"><div class="col">';
    html += '<section class="section"><div class="section-head"><span class="section-title"><span class="s-ico">🔥</span>오늘의 오븐</span>' +
      '<button class="section-more" data-action="go" data-screen="quests">퀘스트 보드 ›</button></div>' +
      '<div class="panel progress-card">' + UI.ring(pct, Math.round(pct) + '%') +
      '<div><div class="progress-big">' + doneToday + ' / ' + todayQ.length + '</div><div class="progress-label">오늘의 퀘스트 완료</div></div>' +
      '<div class="progress-bar"><i style="width:' + pct + '%"></i></div></div></section>';

    var show = todayQ.slice().sort(function (a, b) {
      var rank = { submitted: 0, rework: 1, doing: 2, open: 3, approved: 4, carried: 5 };
      return ((a.source || 4) - (b.source || 4)) || ((rank[a.status] || 9) - (rank[b.status] || 9));
    }).slice(0, 4);
    html += '<section class="section"><div class="section-head"><span class="section-title">내 퀘스트</span>' +
      '<button class="section-more" data-action="add-quest">+ 추가</button></div>';
    if (!show.length) {
      html += UI.empty('🥖', '오늘의 퀘스트를 골라볼까요?',
        '자주 하는 업무는 템플릿에서 한 번에 꺼낼 수 있어요.',
        '<button class="btn btn-gold btn-sm" data-action="add-quest">템플릿에서 고르기</button>');
    } else {
      html += '<div class="quest-list">' + show.map(function (q) {
        return UI.questCard(q, { viewer: me });
      }).join('') + '</div>';
    }
    html += '</section></div><div class="col">';

    var boss = Store.get().bosses.filter(function (b) { return b.status === 'open'; })[0];
    html += '<section class="section"><div class="section-head"><span class="section-title"><span class="s-ico">⚔️</span>긴급 퀘스트</span>' +
      '<button class="section-more" data-action="go" data-screen="party">파티 ›</button></div>';
    if (boss) html += UI.bossCard(boss, { me: me });
    else html += UI.empty('🍞', '오늘은 평화로운 오븐', '진행 중인 보스가 없습니다. 내일의 마감을 미리 준비해 볼까요?');
    html += '</section>';

    var logs = Store.log().slice(0, 6);
    html += '<section class="section"><div class="section-head"><span class="section-title">길드 소식</span></div>' +
      '<div class="panel" style="padding:6px 13px">' +
      (logs.length ? '<div class="feed">' + logs.map(UI.feedItem).join('') + '</div>' : '<p style="color:var(--muted);font-size:12px;padding:10px 0">아직 소식이 없습니다.</p>') +
      '</div></section></div></div>';

    return html;
  }

  function questSort(a, b) {
    var s = (a.source || 4) - (b.source || 4);
    if (s) return s; // 사장 → 본부장 → 실장 → 팀 자체
    var o = (a.teamOrder || 99) - (b.teamOrder || 99);
    if (o) return o;  // 팀장이 정한 팀 내 순서
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return (b.createdAt || '').localeCompare(a.createdAt || '');
  }

  /* =========================================================
   * 화면: 퀘스트
   * =======================================================*/
  function screenQuests() {
    var me = S.me;
    var all = Store.get().quests;
    var scoped = all.filter(function (q) {
      if (S.questScope === 'mine') return q.ownerUid === me.uid;
      if (S.questScope === 'all') return S.questTeam === 'all' ? true : q.team === S.questTeam;
      return me.role === 'gm' ? true : q.team === me.team;
    });

    var today = U.ymd();
    var list;
    if (S.questTab === 'today') {
      list = scoped.filter(function (q) {
        return (q.date === today || q.status === 'carried') && q.status !== 'approved';
      });
    } else if (S.questTab === 'doing') {
      list = scoped.filter(function (q) {
        return q.status === 'doing' || q.status === 'submitted' || q.status === 'rework';
      });
    } else {
      list = scoped.filter(function (q) { return q.status === 'approved'; });
    }
    if (S.questPrio) list = list.filter(function (q) { return (q.source || 4) === S.questPrio; });
    list.sort(questSort);

    var counts = {
      today: scoped.filter(function (q) { return (q.date === today || q.status === 'carried') && q.status !== 'approved'; }).length,
      doing: scoped.filter(function (q) { return q.status === 'doing' || q.status === 'submitted' || q.status === 'rework'; }).length,
      done: scoped.filter(function (q) { return q.status === 'approved'; }).length
    };

    var html = '<div class="page-head"><div><h2 class="page-title">퀘스트 보드</h2>' +
      '<p class="page-sub">오늘의 업무를 수락하고, 보고하고, 인장을 받으세요</p></div>' +
      '<div class="page-actions"><button class="btn btn-gold btn-sm" data-action="add-quest">➕ 추가</button></div></div>';

    html += '<div class="seg">' +
      '<button class="' + (S.questTab === 'today' ? 'on' : '') + '" data-action="quest-tab" data-tab="today">오늘 <span class="n">' + counts.today + '</span></button>' +
      '<button class="' + (S.questTab === 'doing' ? 'on' : '') + '" data-action="quest-tab" data-tab="doing">진행중 <span class="n">' + counts.doing + '</span></button>' +
      '<button class="' + (S.questTab === 'done' ? 'on' : '') + '" data-action="quest-tab" data-tab="done">완료 <span class="n">' + counts.done + '</span></button>' +
      '</div>';

    html += '<div class="chip-row">' +
      '<button class="chip' + (S.questScope === 'mine' ? ' on' : '') + '" data-action="quest-scope" data-scope="mine">내 퀘스트</button>' +
      '<button class="chip' + (S.questScope === 'team' ? ' on' : '') + '" data-action="quest-scope" data-scope="team">' + (me.role === 'gm' ? '전체 길드' : '우리 파티') + '</button>' +
      (me.role === 'gm' ? '<button class="chip' + (S.questScope === 'all' ? ' on' : '') + '" data-action="quest-scope" data-scope="all">파티별</button>' : '') +
      '</div>';
    if (me.role === 'gm' && S.questScope === 'all') {
      html += '<div class="chip-row">' +
        '<button class="chip' + (S.questTeam === 'all' ? ' on' : '') + '" data-action="quest-team" data-team="all">전체</button>' +
        SCM.TEAM_ORDER.map(function (id) {
          return '<button class="chip' + (S.questTeam === id ? ' on' : '') + '" data-action="quest-team" data-team="' + id + '">' + SCM.TEAMS[id].icon + ' ' + SCM.TEAMS[id].name + '</button>';
        }).join('') + '</div>';
    }

    html += '<div class="chip-row">' +
      '<span class="chip-label">우선순위</span>' +
      '<button class="chip' + (!S.questPrio ? ' on' : '') + '" data-action="quest-prio" data-prio="0">전체</button>' +
      SCM.SOURCES.slice(1).map(function (s) {
        return '<button class="chip' + (S.questPrio === s.id ? ' on' : '') + '" data-action="quest-prio" data-prio="' + s.id + '">' + s.emoji + ' ' + s.short + '</button>';
      }).join('') + '</div>';

    if (!list.length) {
      var msg = S.questTab === 'done' ? '아직 승인된 퀘스트가 없어요. 첫 인장을 노려 보세요!' : '퀘스트를 추가하면 여기에 나타납니다.';
      html += UI.empty(S.questTab === 'done' ? '📭' : '📜', S.questTab === 'done' ? '완료된 퀘스트가 없습니다' : '비어 있는 퀘스트 보드', msg,
        '<button class="btn btn-gold btn-sm" data-action="add-quest">퀘스트 추가</button>');
    } else {
      html += '<div class="quest-list">' + list.map(function (q) {
        return UI.questCard(q, { viewer: me });
      }).join('') + '</div>';
    }

    html += '<p style="margin:14px 4px 0;font-size:11px;color:var(--muted-2);line-height:1.6">제목 40자 · 메모 100자까지. 금액·원가·거래처 실명은 입력할 수 없습니다.</p>';
    return html;
  }

  /* =========================================================
   * 화면: 파티
   * =======================================================*/
  function screenParty() {
    var me = S.me;
    var members = Store.getMembers();
    var bosses = Store.get().bosses;
    var teams = me.role === 'gm' ? SCM.TEAM_ORDER : [me.team];
    var html = '<div class="page-head"><div><h2 class="page-title">파티</h2>' +
      '<p class="page-sub">' + (me.role === 'gm' ? '세 파티의 오늘과 보스전' : SCM.TEAMS[me.team].party + ' · ' + SCM.TEAMS[me.team].motto) + '</p></div></div>';

    var weekly = {};
    SCM.TEAM_ORDER.forEach(function (id) { weekly[id] = 0; });
    members.forEach(function (m) { if (weekly[m.team] != null) weekly[m.team] += (m.weekXp || 0); });

    html += '<div class="party-cols"><div class="col">';
    teams.forEach(function (teamId) {
      var t = SCM.TEAMS[teamId];
      var tm = members.filter(function (m) { return m.team === teamId; });
      var activeMap = {};
      Store.get().quests.forEach(function (q) {
        if (q.status === 'doing' || q.status === 'submitted' || q.status === 'rework') {
          activeMap[q.ownerUid] = (activeMap[q.ownerUid] || 0) + 1;
        }
      });
      html += '<section class="section" style="margin-top:0"><div class="panel party-card" style="--tc:' + t.color + '">' +
        '<div class="party-head"><span class="party-crest art" style="background-image:url(' + SCM.ART[teamId] + ')"><i>' + t.icon + '</i></span>' +
        '<div><div class="party-name">' + esc(t.party) + '</div><div class="party-sub">' + esc(t.name) + ' · ' + esc(t.cls) + '</div></div>' +
        '<div class="party-xp"><b>' + U.num(weekly[teamId]) + '</b><small>이번 주 XP</small></div></div>' +
        (canManageTeam(teamId) ? '<button class="party-prio-btn" data-action="open-priority" data-team="' + teamId + '">⇅ 팀 우선순위 정하기</button>' : '') +
        '<div class="member-grid">' + tm.map(function (m) { return UI.memberCard(m, activeMap[m.uid] || 0); }).join('') + '</div>' +
        '<div style="margin-top:10px;display:flex;gap:6px;align-items:center;font-size:11px;color:var(--muted)">' +
        '<span>출근 ' + tm.filter(function (m) { return m.attendedToday; }).length + '/' + tm.length + '</span>' +
        '<span>· 오늘 완료 ' + Store.get().quests.filter(function (q) { return q.ownerUid && tm.some(function (m) { return m.uid === q.ownerUid; }) && q.status === 'approved' && q.date === U.ymd(); }).length + '건</span>' +
        '</div></div></section>';
    });

    html += '</div><div class="col"><section class="section" style="margin-top:0"><div class="section-head"><span class="section-title"><span class="s-ico">⚔️</span>보스전</span>' +
      '<span class="section-more">체크리스트를 끝내면 처치</span></div>';
    var open = bosses.filter(function (b) { return b.status === 'open'; });
    var cleared = bosses.filter(function (b) { return b.status !== 'open'; });
    if (!open.length) {
      html += UI.empty('🍞', '오늘은 평화로운 오븐', '진행 중인 보스가 없습니다. 내일의 마감을 미리 준비해 볼까요?');
    } else {
      html += open.map(function (b) { return UI.bossCard(b, { me: me }); }).join('');
    }
    html += '</section>';

    if (cleared.length) {
      html += '<section class="section"><div class="section-head"><span class="section-title">지난 보스</span></div>' +
        cleared.map(function (b) { return UI.bossCard(b, { me: me }); }).join('') + '</section>';
    }

    if (me.role !== 'gm') {
      var teamOrderP = SCM.TEAM_ORDER.slice().sort(function (a, b) { return weekly[b] - weekly[a]; });
      html += '<section class="section"><div class="section-head"><span class="section-title">다른 파티</span>' +
        '<button class="section-more" data-action="go" data-screen="guild">길드 랭킹 ›</button></div><div class="rank-teams">' +
        SCM.TEAM_ORDER.filter(function (id) { return id !== me.team; }).map(function (id) {
          return UI.teamRankRow(SCM.TEAMS[id], weekly[id], teamOrderP.indexOf(id) + 1, Math.max.apply(null, Object.keys(weekly).map(function (k) { return weekly[k]; })));
        }).join('') + '</div></section>';
    }
    html += '</div></div>';
    return html;
  }

  /* =========================================================
   * 화면: 길드
   * =======================================================*/
  function screenGuild() {
    var members = Store.getMembers();
    var me = S.me;
    var weekly = {};
    SCM.TEAM_ORDER.forEach(function (id) { weekly[id] = 0; });
    members.forEach(function (m) { if (weekly[m.team] != null) weekly[m.team] += (m.weekXp || 0); });

    var maxTeam = Math.max.apply(null, Object.keys(weekly).map(function (k) { return weekly[k]; }));
    var teamOrder = SCM.TEAM_ORDER.slice().sort(function (a, b) { return weekly[b] - weekly[a]; });

    var ranked = members.filter(function (m) { return m.role !== 'gm' && !m.rankOptOut; })
      .slice().sort(function (a, b) { return (b.weekXp || 0) - (a.weekXp || 0); });
    var top3 = ranked.slice(0, 3);

    var growthList = members.filter(function (m) { return m.role !== 'gm' && (m.prevWeekXp || 0) > 0; })
      .map(function (m) { return { m: m, rate: (m.weekXp - m.prevWeekXp) / m.prevWeekXp }; });
    var growth = growthList.filter(function (x) { return x.rate > 0; }).sort(function (a, b) { return b.rate - a.rate; })[0];
    if (!growth) {
      // 아직 이번 주가 짧으면 지난주 페이스와 비교하지 않고 선두를 보여 준다.
      var lead = ranked[0];
      growth = lead ? { m: lead, rate: null } : null;
    }
    var helper = members.filter(function (m) { return m.role !== 'gm'; }).map(function (m) {
      return { m: m, n: Store.get().bosses.reduce(function (s, b) { return s + ((b.participants || []).indexOf(m.uid) !== -1 ? 1 : 0); }, 0) };
    }).sort(function (a, b) { return b.n - a.n; })[0];

    var html = '<div class="page-head"><div><h2 class="page-title">길드</h2>' +
      '<p class="page-sub">이번 주 랭킹과 지난주 레이드 리포트</p></div></div>';

    html += '<div class="guild-cols"><div class="col">';
    html += '<section class="section" style="margin-top:0"><div class="section-head"><span class="section-title">파티 랭킹 · 이번 주</span></div>' +
      '<div class="rank-teams">' + teamOrder.map(function (id, i) {
        return UI.teamRankRow(SCM.TEAMS[id], weekly[id], i + 1, maxTeam);
      }).join('') + '</div></section>';

    html += '<section class="section"><div class="section-head"><span class="section-title">개인 랭킹 TOP 3</span>' +
      '<span class="section-more">길드마스터는 제외</span></div><div class="panel" style="padding:14px 10px 0">';
    if (!top3.length) {
      html += UI.empty('🌱', '첫 주에는 데이터가 부족해요', '성장왕은 2주차부터 집계됩니다.');
    } else {
      var order = [1, 0, 2]; // 2,1,3 배치
      html += '<div class="podium">' + order.map(function (idx) {
        var m = top3[idx];
        if (!m) return '';
        var place = idx + 1;
        return '<div class="podium-item p' + place + '"><div class="p-avatar">' + UI.avatar(m, place === 1 ? 54 : 42) + '</div>' +
          '<div class="p-name">' + esc(m.name) + '</div><div class="p-xp">' + U.num(m.weekXp) + ' XP</div>' +
          '<div class="p-base">' + place + '</div></div>';
      }).join('') + '</div>';
    }
    html += '</div></section>';

    html += '<section class="section"><div class="section-head"><span class="section-title">개인 랭킹</span>' +
      '<span class="section-more">' + ranked.length + '명 참여</span></div><div class="panel" style="padding:8px 10px">' +
      (ranked.length ? '<div class="rank-list">' + ranked.slice(0, 10).map(function (m, i) {
        return '<div class="rank-row' + (m.uid === me.uid ? ' me' : '') + '">' +
          '<span class="rank-no">' + (i + 1) + '</span>' + UI.avatar(m, 24) +
          '<span><span class="rank-name">' + esc(m.name) + (m.uid === me.uid ? ' <span style="color:var(--gold)">· 나</span>' : '') + '</span>' +
          '<span class="rank-team"> ' + esc(SCM.TEAMS[m.team] ? SCM.TEAMS[m.team].name : '') + '</span></span>' +
          '<span class="rank-xp">' + U.num(m.weekXp) + '</span></div>';
      }).join('') + '</div>' : '<p style="padding:10px;color:var(--muted);font-size:12px">참여자가 없습니다.</p>') +
      '</div><p style="font-size:10.5px;color:var(--muted-2);margin:6px 4px 0">개인 순위는 이번 주 XP 기준입니다. 랭킹 비공개를 선택한 파티원은 목록에서 빠지지만 파티 점수에는 반영됩니다.</p></section>';

    html += '</div><div class="col">';

    html += '<section class="section" style="margin-top:0"><div class="section-head"><span class="section-title">이번 주 상</span></div><div class="award-row">' +
      '<div class="award"><span class="a-ico">📈</span><div><b>' + (growth ? (growth.rate == null ? '이번 주 선두 · ' + esc(growth.m.name) : '성장왕 · ' + esc(growth.m.name)) : '성장왕 · —') + '</b>' +
      '<small>' + (growth ? (growth.rate == null ? '이번 주 ' + U.num(growth.m.weekXp) + ' XP · 지난주 ' + U.num(growth.m.prevWeekXp) + ' XP' : '지난주보다 +' + Math.round(growth.rate * 100) + '% 성장') : '2주차부터 집계됩니다') + '</small></div></div>' +
      '<div class="award"><span class="a-ico">🤝</span><div><b>도움왕 · ' + (helper && helper.n ? esc(helper.m.name) : '—') + '</b>' +
      '<small>' + (helper && helper.n ? '보스전 ' + helper.n + '회 참가' : '보스전 참가 기록이 쌓이면 집계됩니다') + '</small></div></div>' +
      '</div></section>';

    html += weeklyReportCard();

    html += '<section class="section"><div class="section-head"><span class="section-title">칭호 도감</span>' +
      '<button class="section-more" data-action="open-titles">전체 보기 ›</button></div>' +
      '<div class="panel" style="padding:12px"><div class="title-book">' +
      SCM.Titles.book(statsOf(me)).slice(0, 4).map(titleItem).join('') + '</div></div></section>';

    html += '</div></div>';
    return html;
  }

  function weeklyReportCard() {
    var w = Store.weekly();
    if (!w) {
      return '<section class="section"><div class="section-head"><span class="section-title">레이드 리포트</span></div>' +
        UI.empty('🗺️', '아직 리포트가 없습니다', '금요일 17시에 첫 레이드 리포트가 생성됩니다.');
    }
    var mvp = Store.member(w.mvp);
    var top3 = (w.top3 || []).map(function (id) { return Store.member(id); }).filter(Boolean);
    return '<section class="section"><div class="section-head"><span class="section-title">지난주 레이드 리포트</span>' +
      '<span class="section-more">' + esc(w.range) + '</span></div>' +
      '<div class="panel report-card">' +
      '<div style="display:flex;align-items:center;gap:10px"><span style="font-size:24px">📜</span>' +
      '<div><div style="font-family:var(--pixel);font-size:15px;color:var(--gold-2)">' + esc(w.weekId) + ' 결산</div>' +
      '<div class="report-range">' + esc(w.range) + ' · 파티 단위 집계</div></div></div>' +
      '<div class="report-grid">' +
      '<div class="report-stat"><b>' + w.totalDone + '</b><span>완료 퀘스트</span></div>' +
      '<div class="report-stat"><b>' + U.num(w.teams.plan.xp + w.teams.outsrc.xp + w.teams.scm.xp) + '</b><span>길드 XP</span></div>' +
      '<div class="report-stat"><b>' + w.bossKills + '</b><span>처치한 보스</span></div>' +
      '</div>' +
      '<div class="award-row" style="margin-top:10px">' +
      (mvp ? '<div class="award"><span class="a-ico">🏅</span><div><b>이번 주 MVP · ' + esc(mvp.name) + '</b><small>' + esc(SCM.TEAMS[mvp.team].name) + ' · 파티 리더 지명</small></div></div>' : '') +
      '<div class="award"><span class="a-ico">🥇</span><div><b>주간 XP TOP 3</b><small>' + top3.map(function (m) { return esc(m.name) + ' ' + U.num(m.prevWeekXp); }).join(' · ') + '</small></div></div>' +
      '</div>' +
      '<div style="margin-top:10px;font-size:11px;color:var(--muted)">🏅 명예 도장을 받은 업무</div>' +
      '<div class="honor-list">' + (w.honorQuests || []).map(function (h) {
        return '<div class="honor-item"><span class="h-ico">🟡</span>' + esc(h.title) + '</div>';
      }).join('') + '</div>' +
      '<p style="margin-top:12px;font-size:11.5px;color:var(--muted-2)">다음 주 예고 보스 — <b style="color:var(--ink-2)">' + esc(w.nextBoss || '—') + '</b></p>' +
      '</div></section>';
  }

  function titleItem(t) {
    return '<div class="title-item' + (t.unlocked ? ' unlocked' : '') + '">' +
      '<div class="t-name">' + t.emoji + ' ' + esc(t.name) + '</div>' +
      '<div class="t-desc">' + esc(t.desc) + '</div>' +
      '<div class="t-bar"><i style="width:' + t.pct + '%"></i></div>' +
      '<div class="t-prog">' + (t.unlocked ? '보유' : t.current + ' / ' + t.goal) + '</div></div>';
  }

  function statsOf(m) {
    var info = SCM.XP.levelInfo(m.xp);
    return {
      level: info.level, done: m.done || 0, streak: m.streak || 0,
      bossKills: m.bossKills || 0, outsourceDone: m.outsourceDone || 0,
      honorStamps: m.stamps ? (m.stamps.honor || 0) : 0,
      morning: m.morning || 0
    };
  }

  /* =========================================================
   * 화면: 승인함
   * =======================================================*/
  function screenApprovals() {
    if (!canApprove()) return UI.empty('🔒', '권한이 없습니다', '결재·인증은 파티 리더와 길드마스터만 볼 수 있어요.');
    var queue = approvalsForMe();
    var stamps = stampQueue();
    var vq = verifyQueueForMe();
    var peek = verifyPeekForMe();
    var html = '<div class="page-head"><div><h2 class="page-title">결재·인증</h2>' +
      '<p class="page-sub">' + (S.me.role === 'gm' ? '팀장 인증과 업무 인장을 결재합니다' : '우리 파티 팀원 인증과 업무 인장을 결재합니다') + '</p></div></div>';

    html += '<div class="banner"><span class="b-ico">🔏</span><span><b>2단계 인증</b> — 팀장 가입은 SCM실장님이, 팀원 가입은 소속 팀장님이 승인합니다. 승인 전에는 길드 데이터에 접근할 수 없어요.</span></div>';

    html += '<section class="section" style="margin-top:0"><div class="section-head"><span class="section-title">가입 인증 요청 <span style="color:var(--muted);font-weight:400">' + vq.length + '</span></span></div>';
    if (!vq.length) {
      html += '<div class="empty" style="padding:20px 14px"><span class="e-ico">📭</span><b>인증을 기다리는 사람이 없습니다</b><p>' +
        (S.me.role === 'gm' ? '새 팀장 신청이 들어오면 여기에 표시됩니다.' : '우리 파티 팀원 신청이 들어오면 여기에 표시됩니다.') + '</p></div>';
    } else {
      html += vq.map(verifyCard).join('');
    }
    if (peek.length) {
      html += '<div style="margin-top:12px"><div class="section-title" style="margin-bottom:6px">팀장이 처리 중인 팀원 신청</div>' +
        peek.map(function (m) { return verifyPeekRow(m); }).join('') + '</div>';
    }
    html += '</section>';

    html += '<section class="section"><div class="section-head"><span class="section-title">업무 승인 대기 <span style="color:var(--muted);font-weight:400">' + queue.length + '</span></span></div>';
    if (!queue.length) {
      html += UI.empty('🍞', '모두 구워졌어요', '지금은 승인할 업무 보고가 없습니다. 잠깐 차 한 잔 하세요.');
    } else {
      html += queue.map(approvalCard).join('');
    }
    html += '</section>';

    if (S.me.role === 'gm') {
      var used = honorUsedThisWeek();
      html += '<section class="section"><div class="section-head"><span class="section-title">길드마스터 도장 대기</span>' +
        '<span class="section-more">명예 도장 ' + used + ' / 10</span></div>';
      if (!stamps.length) {
        html += UI.empty('🖋️', '도장을 기다리는 업무가 없습니다', '리더가 승인한 업무에 금색 인장이나 명예 도장을 더 찍을 수 있어요.');
      } else {
        html += stamps.map(stampCard).join('');
      }
      html += '</section>';
    }
    return html;
  }

  function verifyCard(m) {
    var req = m.requestedRole || m.role || 'member';
    var t = SCM.TEAMS[m.team] || SCM.TEAMS.plan;
    return '<div class="panel approval-card verify-card" style="margin-bottom:9px">' +
      '<div class="ac-head">' + UI.face(m, 38, 'round') +
      '<div style="flex:1;min-width:0"><div class="ac-title">' + esc(m.name) + ' ' + (req === 'leader' ? '<span class="role-badge role-leader">팀장 신청</span>' : '<span class="role-badge role-member">팀원 신청</span>') + '</div>' +
      '<div class="ac-meta">' + esc(t.icon + ' ' + t.name) + ' · ' + U.ago(m.requestedAt || m.createdAt) + ' 신청</div></div>' +
      '<span class="q-status" style="--sc:#FFC65C;--sb:rgba(255,198,92,.14)">인증 대기</span></div>' +
      (m.requestedNote ? '<div class="ac-report">' + esc(m.requestedNote) + '</div>' : '') +
      '<div class="ac-route">' + (req === 'leader' ? '👑 SCM실장님 승인 필요' : '🛡️ ' + esc((leaderOf(m.team) || {}).name || '팀장') + ' 팀장님 승인 필요') + '</div>' +
      '<div class="ac-actions">' +
      '<button class="btn btn-green btn-sm" data-action="open-verify" data-id="' + esc(m.uid) + '" data-mode="approve">✓ 인증 승인</button>' +
      '<button class="btn btn-ghost btn-sm" data-action="open-verify" data-id="' + esc(m.uid) + '" data-mode="reject">반려</button>' +
      '</div></div>';
  }

  function verifyPeekRow(m) {
    var t = SCM.TEAMS[m.team] || SCM.TEAMS.plan;
    var ld = leaderOf(m.team);
    return '<div class="approved-row" style="margin-bottom:4px">' + UI.avatar(m, 24) +
      '<div class="ar-body"><div class="ar-title">' + esc(m.name) + ' <span style="color:var(--muted);font-weight:400;font-size:10.5px">' + esc(t.name) + ' 팀원 신청</span></div>' +
      '<div class="ar-meta">' + (ld ? esc(ld.name) + ' 팀장님이 확인 중' : '담당 팀장 없음') + ' · ' + U.ago(m.requestedAt || m.createdAt) + '</div></div>' +
      '<span class="q-status" style="--sc:#FFC65C;--sb:rgba(255,198,92,.14)">인증 대기</span></div>';
  }

  function leaderOf(teamId) {
    return Store.getMembers().filter(function (x) { return x.role === 'leader' && x.team === teamId; })[0] || null;
  }

  function openVerify(id, mode) {
    var m = Store.member(id);
    if (!m) return;
    var req = m.requestedRole || m.role || 'member';
    var t = SCM.TEAMS[m.team] || SCM.TEAMS.plan;
    var isApprove = mode !== 'reject';
    var html = '<div class="sheet-head"><h3 class="sheet-title" id="sheetTitle">' + (isApprove ? '가입 인증 승인' : '가입 요청 반려') + '</h3>' +
      '<button class="sheet-close" data-action="close-sheet" aria-label="닫기">✕</button></div>' +
      '<div class="sheet-body">' +
      '<div style="display:flex;gap:12px;align-items:center">' + UI.avatar(m, 52) +
      '<div><b style="font-size:16px">' + esc(m.name) + '</b>' +
      '<div style="font-size:11.5px;color:var(--muted);margin-top:3px">' + esc(t.name) + ' · ' + (req === 'leader' ? '팀장 신청' : '팀원 신청') + ' · ' + U.ago(m.requestedAt || m.createdAt) + '</div></div></div>' +
      (m.requestedNote ? '<div class="ac-report" style="margin-top:12px">' + esc(m.requestedNote) + '</div>' : '') +
      '<p style="margin-top:12px;font-size:12px;color:var(--muted);line-height:1.6">' +
      (isApprove ? '승인하면 이 사람은 길드 데이터에 접근하고 ' + (req === 'leader' ? '팀장으로서 팀원 인증을 처리' : '퀘스트를 보고') + '할 수 있습니다.' : '반려 사유는 본인에게만 보입니다. 언제든 다시 신청할 수 있습니다.') +
      '</p>' +
      (isApprove ? '' : '<div class="form-row"><label for="rejectReason">반려 사유 (60자)</label><input class="input" id="rejectReason" maxlength="60" placeholder="예: 명부 확인이 필요합니다. 길드마스터에게 문의해 주세요."></div>') +
      '<div class="sheet-actions"><button class="btn btn-ghost" data-action="close-sheet">취소</button>' +
      '<button class="btn ' + (isApprove ? 'btn-green' : 'btn-red') + '" data-action="do-verify" data-id="' + esc(m.uid) + '" data-approve="' + (isApprove ? '1' : '0') + '">' +
      (isApprove ? '✓ 인증 승인' : '반려하기') + '</button></div>' +
      '</div>';
    openSheet(html);
  }

  function doVerify(id, approve) {
    var reason = '';
    if (!approve) {
      reason = (document.getElementById('rejectReason') || {}).value || '';
      if (!reason.trim()) { toast('반려 사유를 한 줄 적어 주세요.', 'red'); return; }
      var chk = SCM.Guard.check(reason, 'comment');
      if (!chk.ok) { toast(SCM.Guard.message(chk), 'red'); return; }
    }
    var res = Store.verifyMember(id, { byUid: S.me.uid, approve: approve, reason: reason.trim() });
    if (!res || !res.ok) {
      toast(res && res.reason === 'forbidden' ? '이 요청을 처리할 권한이 없습니다.' : '이미 처리된 요청입니다.', 'red');
      closeSheet();
      return;
    }
    closeSheet();
    sfx(approve ? 'success' : 'error');
    toast(approve ? '가입을 인증했습니다. 이제 길드에 입장할 수 있어요.' : '가입 요청을 반려했습니다.', approve ? 'green' : '', approve ? '🔏' : '✉️');
  }

  function approvalCard(q) {
    var owner = Store.member(q.ownerUid);
    var d = SCM.DIFF[q.diff] || SCM.DIFF[1];
    var stamp = S.me.role === 'gm' ? 'gold' : 'silver';
    return '<div class="panel approval-card" style="margin-bottom:9px">' +
      '<div class="ac-head">' + UI.avatar(owner, 32) +
      '<div style="flex:1;min-width:0"><div class="ac-title">' + esc(q.title) + '</div>' +
      '<div class="ac-meta">' + esc(owner ? owner.name : '') + ' · ' + esc(SCM.TEAMS[q.team] ? SCM.TEAMS[q.team].name : '') + ' · ' + d.stars + ' ' + d.label + ' · +' + d.xp + ' XP</div></div>' +
      '<span class="q-status" style="--sc:#C89BFF;--sb:rgba(200,155,255,.16)">승인 대기</span></div>' +
      '<div class="q-prio" style="margin-top:8px">' + UI.sourceBadge(q, true) + UI.initiativeTag(q) + '</div>' +
      '<div class="ac-report">' + (q.memo ? esc(q.memo) : '<span style="color:var(--muted)">메모 없이 보고했습니다.</span>') +
      (q.result === 'partial' ? ' <span style="color:var(--gold-2)">(일부 완료 · 50% 지급)</span>' : '') + '</div>' +
      (q.issueFlag ? '<div class="ac-note">⚑ 이슈 있음으로 보고됨</div>' : '') +
      '<button type="button" class="cmt-toggle" data-action="toggle-cmt" data-id="' + esc(q.id) + '">💬 코멘트 남기기 <span style="color:var(--muted-2)">(선택 · +5 XP)</span></button>' +
      '<div class="cmt-wrap hidden" id="cmtwrap-' + esc(q.id) + '">' +
      '<input class="input ac-input" id="cmt-' + esc(q.id) + '" maxlength="60" placeholder="한 줄 코멘트">' +
      '</div>' +
      '<div class="ac-actions">' +
      '<button class="btn btn-green btn-sm" data-action="approve" data-id="' + esc(q.id) + '" data-stamp="' + stamp + '">' + (stamp === 'gold' ? '🟡 금색 인장' : '🔘 은색 인장') + ' 승인</button>' +
      '<button class="btn btn-ghost btn-sm" data-action="rework" data-id="' + esc(q.id) + '">✍️ 보완 요청</button>' +
      '</div></div>';
  }

  function stampCard(q) {
    var owner = Store.member(q.ownerUid);
    return '<div class="panel approval-card" style="margin-bottom:9px">' +
      '<div class="ac-head">' + UI.avatar(owner, 32) +
      '<div style="flex:1;min-width:0"><div class="ac-title">' + esc(q.title) + '</div>' +
      '<div class="ac-meta">' + esc(owner ? owner.name : '') + ' · 은색 인장 승인 완료 · ' + U.ago(q.approval && q.approval.at) + '</div></div>' +
      UI.stamp('silver', '', true) + '</div>' +
      '<div class="q-prio" style="margin-top:8px">' + UI.sourceBadge(q, true) + UI.initiativeTag(q) + '</div>' +
      (q.approval && q.approval.comment ? '<div class="ac-report" style="font-size:11.5px">' + esc(q.approval.comment) + '</div>' : '') +
      '<button type="button" class="cmt-toggle" data-action="toggle-cmt" data-id="' + esc(q.id) + '">💬 도장과 함께 코멘트 남기기 <span style="color:var(--muted-2)">(선택)</span></button>' +
      '<div class="cmt-wrap hidden" id="cmtwrap-' + esc(q.id) + '">' +
      '<input class="input ac-input" id="cmt-' + esc(q.id) + '" maxlength="60" placeholder="한 줄 코멘트">' +
      '</div>' +
      '<div class="ac-actions">' +
      '<button class="btn btn-gold btn-sm" data-action="stamp" data-id="' + esc(q.id) + '" data-stamp="gold">🟡 금색 인장 +10</button>' +
      '<button class="btn btn-ghost btn-sm" data-action="stamp" data-id="' + esc(q.id) + '" data-stamp="honor">🏅 명예 도장 +40</button>' +
      '</div></div>';
  }

  /* =========================================================
   * 화면: 설정
   * =======================================================*/
  function screenSettings() {
    var me = S.me;
    var info = SCM.XP.levelInfo(me.xp);
    var earned = SCM.Titles.earned(statsOf(me));
    var html = '<div class="page-head"><div><h2 class="page-title">설정</h2><p class="page-sub">내 캐릭터와 길드 안전 설정</p></div></div>';

    html += '<section class="panel" style="padding:14px;margin-bottom:12px"><div class="profile-line">' +
      '<span class="profile-avatar" style="width:64px;height:64px">' + UI.avatar(me, 58) + '</span>' +
      '<div style="flex:1"><div class="profile-name">' + esc(me.name) + ' <span style="font-size:12px;color:var(--muted)">Lv.' + info.level + '</span></div>' +
      '<div class="profile-meta">' + (me.role === 'gm' ? '길드마스터 · SCM실' : esc(SCM.TEAMS[me.team].name) + ' · ' + esc(UI.classLabel(me))) + '</div>' +
      '<div style="margin-top:6px">' + UI.roleBadge(me) + ' <span class="hero-title" style="margin-top:0;font-size:11px">🏅 ' + esc(SCM.Titles.displayTitle(me)) + '</span></div></div></div>' +
      '<div class="avatar-colors" style="margin-top:12px">' + ['#E8C06A', '#6CB8FF', '#FFB454', '#6EE7B7', '#C89BFF', '#FF9AA8'].map(function (c) {
        return '<button class="color-swatch' + ((me.avatarColor || '').toLowerCase() === c.toLowerCase() ? ' on' : '') + '" style="background:' + c + '" data-action="set-avatar" data-color="' + c + '" aria-label="아바타 색 ' + c + '"></button>';
      }).join('') + '</div></section>';

    html += '<div class="settings-group-title">캐릭터</div><div class="panel settings-card">' +
      '<button class="settings-row" data-action="open-titles"><span class="sr-ico">🏅</span><span class="sr-body"><b>대표 칭호</b><small>' + esc(SCM.Titles.displayTitle(me)) + ' · 보유 ' + earned.length + '개</small></span><span class="sr-go">›</span></button>' +
      '<button class="settings-row" data-action="toggle-rank"><span class="sr-ico">🫥</span><span class="sr-body"><b>개인 랭킹 비공개</b><small>' + (me.rankOptOut ? '랭킹에 표시되지 않습니다 (파티 점수는 반영)' : '이번 주 개인 랭킹에 표시됩니다') + '</small></span>' +
      '<span class="switch' + (me.rankOptOut ? ' on' : '') + '"><i></i></span></button>' +
      '<button class="settings-row" data-action="toggle-frozen"><span class="sr-ico">❄️</span><span class="sr-body"><b>휴가·교육 동결</b><small>' + (me.frozen ? '연속 기록이 동결되어 있습니다' : '휴가·교육 중에는 켜 두세요') + '</small></span>' +
      '<span class="switch' + (me.frozen ? ' on' : '') + '"><i></i></span></button>' +
      '</div>';

    html += '<div class="settings-group-title">안전</div><div class="panel settings-card">' +
      '<button class="settings-row" data-action="open-notice"><span class="sr-ico">🛡️</span><span class="sr-body"><b>기밀 입력 금지 안내</b><small>사외 서버 · 숫자와 거래처는 SAP에</small></span><span class="sr-go">›</span></button>' +
      '<button class="settings-row" data-action="open-pledge"><span class="sr-ico">📜</span><span class="sr-body"><b>내 서약 보기</b><small>첫 입장 때 동의한 내용</small></span><span class="sr-go">›</span></button>' +
      '<button class="settings-row" data-action="toggle-sound"><span class="sr-ico">' + (SCM.Sound && SCM.Sound.isMuted() ? '🔇' : '🔊') + '</span><span class="sr-body"><b>효과음</b><small>' + (SCM.Sound && SCM.Sound.isMuted() ? '꺼짐 · 사무실 모드' : '켜짐 · 버튼·인장·레벨업') + '</small></span><span class="switch' + (SCM.Sound && !SCM.Sound.isMuted() ? ' on' : '') + '"><i></i></span></button>' +
      '<button class="settings-row" data-action="toggle-ambient"><span class="sr-ico">🎵</span><span class="sr-body"><b>앰비언트</b><small>' + (SCM.Sound && SCM.Sound.isAmbient() ? '켜짐 · 아주 은은한 패드' : '꺼짐 · 필요할 때만') + '</small></span><span class="switch' + (SCM.Sound && SCM.Sound.isAmbient() ? ' on' : '') + '"><i></i></span></button>' +
      '</div>';

    if (S.me.role === 'gm') {
      html += '<div class="settings-group-title">길드마스터</div><div class="panel settings-card">' +
        '<button class="settings-row" data-action="open-roster"><span class="sr-ico">📒</span><span class="sr-body"><b>길드 명부</b><small>' + Store.getMembers().length + '명 · 데모 읽기 전용</small></span><span class="sr-go">›</span></button>' +
        '</div>';
    }

    html += '<div class="settings-group-title">데모</div><div class="panel settings-card">' +
      '<button class="settings-row" data-action="reset-demo"><span class="sr-ico">🔄</span><span class="sr-body"><b>데모 데이터 초기화</b><small>모든 퀘스트·XP를 처음 상태로 되돌립니다</small></span><span class="sr-go">›</span></button>' +
      '<button class="settings-row" data-action="logout"><span class="sr-ico">↩︎</span><span class="sr-body"><b>로그아웃</b><small>공용 기기에서는 꼭 로그아웃하세요</small></span><span class="sr-go">›</span></button>' +
      '</div>';

    html += '<p style="text-align:center;color:var(--muted-2);font-size:10.5px;margin-top:16px;line-height:1.6">삼립 SCM 길드 v' + SCM.VERSION + ' · ' + (SCM.MODE === 'firebase' ? 'Firebase 연결됨' : '데모 모드 (localStorage)') + '<br>XP는 인사평가와 무관합니다. 재미로만 쌓입니다.</p>';
    return html;
  }

  /* =========================================================
   * 시트: 퀘스트 상세
   * =======================================================*/
  function canManagePriority(q) {
    if (!S.me || !q) return false;
    return S.me.role === 'gm' || (S.me.role === 'leader' && S.me.team === q.team);
  }

  function canManageTeam(teamId) {
    if (!S.me) return false;
    return S.me.role === 'gm' || (S.me.role === 'leader' && S.me.team === teamId);
  }

  function openPriority(teamId) {
    var t = SCM.TEAMS[teamId] || SCM.TEAMS.plan;
    var list = Store.get().quests.filter(function (q) {
      return q.team === teamId && q.status !== 'approved' && q.status !== 'carried';
    }).sort(function (a, b) {
      return (a.teamOrder || 99) - (b.teamOrder || 99) || (a.source || 4) - (b.source || 4);
    });
    var html = '<div class="sheet-head"><h3 class="sheet-title" id="sheetTitle">팀 업무 우선순위</h3>' +
      '<button class="sheet-close" data-action="close-sheet" aria-label="닫기">✕</button></div>' +
      '<div class="sheet-body">' +
      '<p class="prio-hint" style="margin-top:0">' + esc(t.icon + ' ' + t.name) + ' · 순서가 위일수록 먼저 처리합니다. 지시 출처(사장→본부장→실장→팀)가 기본 정렬에 우선합니다.</p>';
    if (!list.length) {
      html += UI.empty('📭', '우선순위를 정할 업무가 없습니다', '오늘의 퀘스트를 먼저 등록해 주세요.');
    } else {
      html += list.map(function (q, i) {
        return '<div class="prio-row' + (i === 0 ? ' is-first' : '') + '">' +
          '<span class="prio-no">#' + (q.teamOrder || i + 1) + '</span>' +
          '<span class="prio-body"><span class="prio-title">' + esc(q.title) + '</span>' +
          '<span class="prio-meta">' + UI.sourceBadge(q, true) + UI.initiativeTag(q) + '</span></span>' +
          '<span class="prio-btns">' +
          '<button class="prio-btn" data-action="move-prio" data-id="' + esc(q.id) + '" data-dir="-1" data-team="' + esc(teamId) + '"' + (i === 0 ? ' disabled' : '') + ' aria-label="위로">↑</button>' +
          '<button class="prio-btn" data-action="move-prio" data-id="' + esc(q.id) + '" data-dir="1" data-team="' + esc(teamId) + '"' + (i === list.length - 1 ? ' disabled' : '') + ' aria-label="아래로">↓</button>' +
          '</span></div>';
      }).join('');
    }
    html += '<button class="btn btn-ghost btn-block" style="margin-top:10px" data-action="close-sheet">닫기</button></div>';
    openSheet(html);
  }

  function openQuest(id) {
    var q = Store.questById(id);
    if (!q) return;
    var owner = Store.member(q.ownerUid);
    var d = SCM.DIFF[q.diff] || SCM.DIFF[1];
    var canReview = q.status === 'submitted' && canApprove() && q.ownerUid !== S.me.uid &&
      (S.me.role === 'gm' || q.team === S.me.team);
    var isMine = q.ownerUid === S.me.uid;
    var html = '<div class="sheet-head"><h3 class="sheet-title" id="sheetTitle">퀘스트 상세</h3>' +
      '<button class="sheet-close" data-action="close-sheet" aria-label="닫기">✕</button></div>' +
      '<div class="sheet-body">' +
      UI.priorityLine(q) +
      '<div style="display:flex;align-items:center;gap:6px;margin-bottom:6px"><span class="q-stars" style="--dc:' + d.color + '">' + d.stars + '</span>' +
      '<span style="font-size:11px;color:var(--muted)">' + d.label + ' · ' + esc(SCM.TEAMS[q.team] ? SCM.TEAMS[q.team].name : '') + '</span>' +
      '<span class="q-xp" style="margin-left:auto">+' + UI.questXp(q) + ' XP</span></div>' +
      '<h4 style="font-size:17px;line-height:1.4;margin:2px 0 10px">' + esc(q.title) + '</h4>' +
      '<div style="display:flex;align-items:center;gap:8px;font-size:12px;color:var(--muted)">' + UI.avatar(owner, 26) +
      '<span>' + esc(owner ? owner.name : '') + ' · ' + (q.date === U.ymd() ? '오늘' : U.dateLabel(q.date)) + ' 마감</span>' +
      '<span style="margin-left:auto">' + UI.statusChip(q, S.me) + '</span></div>';

    if (q.memo) {
      html += '<div class="ac-report" style="margin-top:12px">' + esc(q.memo) + '</div>';
    }
    if (q.issueFlag) html += '<div class="ac-note">⚑ 이슈 있음으로 보고됨</div>';
    if (q.status === 'rework' && isMine && q.reworkNote) {
      html += '<div class="q-rework-note" style="margin-top:10px">✍️ ' + esc(q.reworkNote) + '</div>';
    }
    if (q.approval) {
      var by = Store.member(q.approval.byUid);
      html += '<div style="display:flex;align-items:center;gap:12px;margin-top:14px;padding:12px;border:1px solid var(--line-soft);border-radius:12px;background:rgba(232,192,106,.05)">' +
        UI.stamp(q.approval.stamp, U.shortDate(U.ymd(q.approval.at)), true) +
        '<div><b style="font-size:12.5px">' + esc((SCM.STAMPS[q.approval.stamp] || {}).label || '승인') + '</b>' +
        '<div style="font-size:11.5px;color:var(--muted);margin-top:2px">' + esc(by ? by.name : '') + ' · ' + U.ago(q.approval.at) + '</div>' +
        (q.approval.comment ? '<div style="font-size:12px;color:var(--ink-2);margin-top:5px">"' + esc(q.approval.comment) + '"</div>' : '') +
        '</div></div>';
    }

    if (q.status !== 'approved' && q.status !== 'carried') {
      if (canManagePriority(q)) {
        html += '<div class="prio-ctrl"><span>팀 내 우선순위</span><span class="prio-ctrl-btns">' +
          '<button class="prio-btn" data-action="move-prio" data-id="' + esc(q.id) + '" data-dir="-1" aria-label="우선순위 올리기">↑</button>' +
          '<b>#' + (q.teamOrder || 1) + '</b>' +
          '<button class="prio-btn" data-action="move-prio" data-id="' + esc(q.id) + '" data-dir="1" aria-label="우선순위 내리기">↓</button></span></div>' +
          '<p class="prio-hint" style="margin:4px 0 0">팀장·실장만 순서를 바꿀 수 있습니다.</p>';
      } else if (q.teamOrder) {
        html += '<p class="prio-hint" style="margin:10px 0 0">팀 우선순위 #' + q.teamOrder + ' · 팀장이 정한 순서입니다.</p>';
      }
    }

    html += '<div class="sheet-actions">';
    if (isMine && q.status === 'open') {
      html += '<button class="btn btn-gold" data-action="accept" data-id="' + esc(q.id) + '">⚔️ 수락하기</button>';
    } else if (isMine && (q.status === 'doing' || q.status === 'rework')) {
      html += '<button class="btn btn-gold" data-action="report" data-id="' + esc(q.id) + '">📜 완료 보고</button>';
    } else if (canReview) {
      html += '<button class="btn btn-green" data-action="open-approve" data-id="' + esc(q.id) + '">🔏 승인하기</button>';
      html += '<button class="btn btn-ghost" data-action="open-rework" data-id="' + esc(q.id) + '">✍️ 보완 요청</button>';
    } else {
      html += '<button class="btn btn-ghost" data-action="close-sheet">닫기</button>';
    }
    html += '</div>' +
      '<p style="margin-top:10px;font-size:10.5px;color:var(--muted-2)">XP ' + (q.status === 'approved' ? '지급 ' + (q.xpAwarded || 0) : '예정 ' + (SCM.DIFF[q.diff] || SCM.DIFF[1]).xp) + ' · 등록 ' + U.ago(q.createdAt) + '</p>' +
      '</div>';
    openSheet(html);
  }

  function openReport(id) {
    var q = Store.questById(id);
    if (!q) return;
    var html = '<div class="sheet-head"><h3 class="sheet-title" id="sheetTitle">완료 보고</h3>' +
      '<button class="sheet-close" data-action="close-sheet" aria-label="닫기">✕</button></div>' +
      '<div class="sheet-body">' +
      '<p style="font-size:13px;color:var(--ink-2);font-weight:700;margin-bottom:10px">' + esc(q.title) + '</p>' +
      '<label style="font-size:11.5px;color:var(--muted);font-weight:700">결과</label>' +
      '<div class="option-row" style="margin-top:5px" id="resultRow">' +
      '<button type="button" class="option-btn on" data-result="done">완료</button>' +
      '<button type="button" class="option-btn" data-result="partial">일부 완료</button>' +
      '<button type="button" class="option-btn" data-result="carried">내일로</button>' +
      '</div>' +
      '<p style="font-size:10.5px;color:var(--muted-2);margin-top:6px" id="resultHint">완료하면 승인 후 XP가 확정됩니다.</p>' +
      '<div class="form-row"><label for="reportMemo">한 줄 메모 <span style="color:var(--muted-2);font-weight:400">(선택 · 100자)</span></label>' +
      '<textarea class="textarea" id="reportMemo" maxlength="100" placeholder="무엇을 끝냈는지 한 줄로 적어 주세요. 금액·거래처 실명은 쓰지 마세요."></textarea>' +
      '<div class="char-count"><span id="memoCount">0</span>/100</div>' +
      '<div class="warn-inline" id="memoWarn"></div></div>' +
      '<label style="display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--ink-2);margin-top:8px">' +
      '<input type="checkbox" id="issueFlag" style="width:17px;height:17px;accent-color:#ff6b81"> ⚑ 이슈가 있습니다 (도움이 필요해요)</label>' +
      '<div class="sheet-actions"><button class="btn btn-ghost" data-action="close-sheet">취소</button>' +
      '<button class="btn btn-gold" id="submitReport" data-action="submit-report" data-id="' + esc(q.id) + '">보고하기</button></div>' +
      '<p style="margin-top:10px;font-size:10.5px;color:var(--crimson,#ff9aa8);line-height:1.5">사외 서버입니다. 금액·원가·거래처명은 절대 입력하지 마세요.</p>' +
      '</div>';
    openSheet(html);

    var memo = document.getElementById('reportMemo');
    var count = document.getElementById('memoCount');
    var warn = document.getElementById('memoWarn');
    memo.addEventListener('input', function () {
      count.textContent = memo.value.length;
      var res = SCM.Guard.check(memo.value, 'memo');
      warn.textContent = memo.value ? SCM.Guard.message(res) : '';
      warn.classList.toggle('is-error', res.errors.length > 0);
    });
    var result = 'done';
    document.getElementById('resultRow').addEventListener('click', function (e) {
      var b = e.target.closest('[data-result]');
      if (!b) return;
      result = b.getAttribute('data-result');
      Array.prototype.forEach.call(document.querySelectorAll('#resultRow .option-btn'), function (x) { x.classList.toggle('on', x === b); });
      var hint = document.getElementById('resultHint');
      hint.textContent = result === 'done' ? '완료하면 승인 후 XP가 확정됩니다.' :
        result === 'partial' ? '승인 시 XP의 50%를 받고, 내일 "이어서" 퀘스트가 생깁니다.' :
          '오늘은 XP 없이 내일로 넘깁니다. 벌점은 없습니다.';
    });
    el.sheetContent._getResult = function () { return result; };
  }

  function submitReport(id) {
    var q = Store.questById(id);
    if (!q) return;
    var memo = (document.getElementById('reportMemo') || {}).value || '';
    var issue = !!(document.getElementById('issueFlag') || {}).checked;
    var result = el.sheetContent._getResult ? el.sheetContent._getResult() : 'done';
    var check = SCM.Guard.check(memo, 'memo');
    if (memo && !check.ok) {
      toast(SCM.Guard.message(check), 'red', '⚠️');
      return;
    }
    var beforeLevel = SCM.XP.levelInfo(S.me.xp).level;
    Store.submitReport(id, { result: result, memo: memo.trim(), issueFlag: issue });
    closeSheet();
    sfx(result === 'carried' ? 'soft' : 'submit');
    if (result === 'carried') {
      toast('내일로 넘겼습니다. 벌점은 없어요.', '', '🌙');
    } else if (q.ownerUid === S.me.uid && S.me.role === 'gm') {
      var after = SCM.XP.levelInfo((Store.currentMember() || S.me).xp).level;
      toast('보고가 확정되었습니다. +' + SCM.XP.questXp(q.diff, {}) + ' XP', 'gold', '✨');
      if (after > beforeLevel) setTimeout(function () { showLevelUp(after); }, 350);
    } else {
      toast('보고 완료! 리더의 인장을 기다립니다.', 'gold', '📜');
    }
  }

  /* =========================================================
   * 시트: 승인 / 보완
   * =======================================================*/
  function openApprove(id) {
    var q = Store.questById(id);
    if (!q) return;
    var owner = Store.member(q.ownerUid);
    var stamp = S.me.role === 'gm' ? 'gold' : 'silver';
    var html = '<div class="sheet-head"><h3 class="sheet-title" id="sheetTitle">인장 찍기</h3>' +
      '<button class="sheet-close" data-action="close-sheet" aria-label="닫기">✕</button></div>' +
      '<div class="sheet-body">' +
      '<div style="display:flex;gap:10px;align-items:center">' + UI.avatar(owner, 38) +
      '<div><b style="font-size:14px">' + esc(owner ? owner.name : '') + '</b>' +
      '<div style="font-size:11.5px;color:var(--muted)">' + esc(q.title) + '</div></div></div>' +
      '<div class="ac-report" style="margin-top:12px">' + (q.memo ? esc(q.memo) : '메모 없이 보고했습니다.') + '</div>' +
      '<div class="form-row"><label for="approveComment">한 줄 코멘트 (선택, +5 XP)</label>' +
      '<input class="input" id="approveComment" maxlength="60" placeholder="예: 마감 깔끔했습니다."></div>' +
      '<div class="sheet-actions"><button class="btn btn-ghost" data-action="close-sheet">취소</button>' +
      '<button class="btn btn-green" data-action="do-approve" data-id="' + esc(q.id) + '" data-stamp="' + stamp + '">' +
      (stamp === 'gold' ? '🟡 금색 인장 승인' : '🔘 은색 인장 승인') + '</button></div>' +
      '<p style="margin-top:10px;font-size:10.5px;color:var(--muted-2)">' + (q.result === 'partial' ? '일부 완료 — XP 50% 지급, 내일 이어서 퀘스트가 생깁니다.' : '승인하면 XP가 확정됩니다.') + '</p>' +
      '</div>';
    openSheet(html);
  }

  function doApprove(id, stamp) {
    var q = Store.questById(id);
    if (!q) return;
    var comment = (document.getElementById('approveComment') || {}).value || '';
    if (comment) {
      var c = SCM.Guard.check(comment, 'comment');
      if (!c.ok) { toast(SCM.Guard.message(c), 'red', '⚠️'); return; }
    }
    var res = Store.approveQuest(id, { byUid: S.me.uid, stamp: stamp, comment: comment.trim() });
    closeSheet();
    sfx('stamp');
    setTimeout(function () { sfx('success'); }, 170);
    if (SCM.FX) SCM.FX.stampBurst();
    toast('인장을 찍었습니다. ' + (res.xp ? '+' + res.xp + ' XP' : ''), 'green', '🔏');
  }

  function openRework(id) {
    var q = Store.questById(id);
    if (!q) return;
    var html = '<div class="sheet-head"><h3 class="sheet-title" id="sheetTitle">보완 요청</h3>' +
      '<button class="sheet-close" data-action="close-sheet" aria-label="닫기">✕</button></div>' +
      '<div class="sheet-body">' +
      '<p style="font-size:12.5px;color:var(--muted);line-height:1.6">반려가 아니라 <b style="color:var(--gold-2)">마무리 요청</b>입니다. 이 내용은 본인에게만 보이고, 다른 사람에게는 그냥 진행 중으로 보입니다.</p>' +
      '<div class="form-row"><label for="reworkComment">한 줄 요청 (60자)</label>' +
      '<input class="input" id="reworkComment" maxlength="60" placeholder="예: 확인 결과를 한 줄만 더 적어 주세요."></div>' +
      '<div class="sheet-actions"><button class="btn btn-ghost" data-action="close-sheet">취소</button>' +
      '<button class="btn btn-gold" data-action="do-rework" data-id="' + esc(q.id) + '">보완 요청 보내기</button></div></div>';
    openSheet(html);
  }

  function doRework(id) {
    var comment = (document.getElementById('reworkComment') || {}).value || '';
    if (!comment.trim()) { toast('요청 내용을 한 줄 적어 주세요.', 'red'); return; }
    var c = SCM.Guard.check(comment, 'comment');
    if (!c.ok) { toast(SCM.Guard.message(c), 'red'); return; }
    Store.requestRework(id, { comment: comment.trim() });
    closeSheet();
    sfx('soft');
    toast('보완 요청을 보냈습니다. 본인에게만 보입니다.', 'gold', '✍️');
  }

  /* =========================================================
   * 시트: 퀘스트 추가
   * =======================================================*/
  function openAddQuest() {
    var me = S.me;
    var teamId = me.role === 'gm' ? 'all' : me.team;
    var t = SCM.TEAMS[teamId];
    var templates = SCM.TEMPLATES.filter(function (x) { return x.team === teamId; });
    var html = '<div class="sheet-head"><h3 class="sheet-title" id="sheetTitle">퀘스트 추가</h3>' +
      '<button class="sheet-close" data-action="close-sheet" aria-label="닫기">✕</button></div>' +
      '<div class="sheet-body">' +
      '<label style="font-size:11.5px;color:var(--muted);font-weight:700">자주 하는 업무</label>' +
      '<div class="chip-row" style="margin-top:6px">' + templates.map(function (x) {
        return '<button class="chip" data-action="pick-template" data-title="' + esc(x.title) + '" data-diff="' + x.diff + '" data-init="' + esc(x.initiative) + '" data-source="' + (x.source || 4) + '">' + esc(x.title) + '</button>';
      }).join('') + '</div>' +
      '<div class="form-row"><label for="questTitle">제목 (40자)</label>' +
      '<input class="input" id="questTitle" maxlength="40" placeholder="예: 12월 1주 생산계획 초안 작성">' +
      '<div class="char-count"><span id="titleCount">0</span>/40</div>' +
      '<div class="warn-inline" id="titleWarn"></div></div>' +
      '<div class="form-row"><label for="questInit">어떤 과제인가요? (필수)</label>' +
      '<input class="input" id="questInit" maxlength="40" list="initList" placeholder="예: 설비·라인 가동률 최적화">' +
      '<datalist id="initList">' + (SCM.INITIATIVES[teamId] || []).map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>' +
      '<div class="chip-row" style="margin-top:6px">' + (SCM.INITIATIVES[teamId] || []).map(function (x) {
        return '<button type="button" class="chip" data-action="pick-init" data-init="' + esc(x) + '">' + esc(x) + '</button>';
      }).join('') + '</div>' +
      '<div class="warn-inline" id="initWarn"></div></div>' +
      '<div class="form-row"><label>지시 출처 (우선순위)</label><div class="option-row" id="sourceRow">' +
      SCM.SOURCES.slice(1).map(function (s) {
        return '<button type="button" class="option-btn' + (s.id === 4 ? ' on' : '') + '" data-source="' + s.id + '">' + s.emoji + '<br><span style="font-size:9.5px">' + s.short + '</span></button>';
      }).join('') + '</div></div>' +
      '<div class="form-row"><label>난이도</label><div class="option-row" id="diffRow">' +
      [1, 2, 3, 4].map(function (n) {
        return '<button type="button" class="option-btn' + (n === 2 ? ' on' : '') + '" data-diff="' + n + '">' + SCM.DIFF[n].stars + '<br><span style="font-size:10px">' + SCM.DIFF[n].label + ' +' + SCM.DIFF[n].xp + '</span></button>';
      }).join('') + '</div></div>' +
      '<div class="form-row"><label>날짜</label><div class="option-row" id="dateRow">' +
      '<button type="button" class="option-btn on" data-date="today">오늘</button>' +
      '<button type="button" class="option-btn" data-date="tomorrow">내일</button></div></div>' +
      '<div class="sheet-actions"><button class="btn btn-ghost" data-action="close-sheet">취소</button>' +
      '<button class="btn btn-gold" data-action="save-quest">퀘스트 등록</button></div>' +
      '<p style="margin-top:10px;font-size:10.5px;color:var(--muted-2);line-height:1.5">하루 5개까지 등록할 수 있습니다. 금액·원가·거래처 실명은 입력되지 않습니다.</p>' +
      '</div>';
    openSheet(html);

    S.newQuest = { diff: 2, date: 'today', source: 4, initiative: '' };
    var title = document.getElementById('questTitle');
    var count = document.getElementById('titleCount');
    var warn = document.getElementById('titleWarn');
    title.addEventListener('input', function () {
      count.textContent = title.value.length;
      var res = SCM.Guard.check(title.value, 'title');
      warn.textContent = title.value ? SCM.Guard.message(res) : '';
      warn.classList.toggle('is-error', res.errors.length > 0);
    });
    var init = document.getElementById('questInit');
    var initWarn = document.getElementById('initWarn');
    init.addEventListener('input', function () {
      S.newQuest.initiative = init.value.trim();
      var res = SCM.Guard.check(init.value, 'title');
      initWarn.textContent = init.value ? SCM.Guard.message(res) : '';
      initWarn.classList.toggle('is-error', res.errors.length > 0);
    });
    document.getElementById('sourceRow').addEventListener('click', function (e) {
      var b = e.target.closest('[data-source]');
      if (!b) return;
      S.newQuest.source = Number(b.getAttribute('data-source'));
      Array.prototype.forEach.call(document.querySelectorAll('#sourceRow .option-btn'), function (x) { x.classList.toggle('on', x === b); });
    });
    document.getElementById('diffRow').addEventListener('click', function (e) {
      var b = e.target.closest('[data-diff]');
      if (!b) return;
      S.newQuest.diff = Number(b.getAttribute('data-diff'));
      Array.prototype.forEach.call(document.querySelectorAll('#diffRow .option-btn'), function (x) { x.classList.toggle('on', x === b); });
    });
    document.getElementById('dateRow').addEventListener('click', function (e) {
      var b = e.target.closest('[data-date]');
      if (!b) return;
      S.newQuest.date = b.getAttribute('data-date');
      Array.prototype.forEach.call(document.querySelectorAll('#dateRow .option-btn'), function (x) { x.classList.toggle('on', x === b); });
    });
  }

  function saveQuest() {
    var me = S.me;
    var titleEl = document.getElementById('questTitle');
    var initEl = document.getElementById('questInit');
    var title = (titleEl.value || '').trim();
    var initiative = (initEl.value || '').trim();
    var check = SCM.Guard.check(title, 'title');
    if (!check.ok) { toast(SCM.Guard.message(check), 'red', '⚠️'); titleEl.focus(); return; }
    if (!initiative) { toast('어떤 과제인지 먼저 적어 주세요.', 'red', '📌'); initEl.focus(); return; }
    var ichk = SCM.Guard.check(initiative, 'title');
    if (!ichk.ok) { toast(SCM.Guard.message(ichk), 'red', '⚠️'); initEl.focus(); return; }
    var today = U.ymd();
    var countToday = Store.get().quests.filter(function (q) { return q.ownerUid === me.uid && q.date === today; }).length;
    if (countToday >= 5) { toast('하루 5개까지 등록할 수 있어요.', 'red', '📜'); return; }
    var teamId = me.role === 'gm' ? 'all' : me.team;
    Store.createQuest({
      ownerUid: me.uid, team: teamId, title: title,
      diff: S.newQuest.diff,
      source: S.newQuest.source || 4,
      initiative: initiative,
      date: S.newQuest.date === 'tomorrow' ? U.ymd(U.addDays(new Date(), 1)) : today
    });
    closeSheet();
    sfx('accept');
    toast('퀘스트를 등록했습니다. 과제와 우선순위가 함께 표시됩니다.', 'gold', '📜');
  }

  /* =========================================================
   * 시트: 알림 / 칭호 / 안내 / 명부 / 멤버
   * =======================================================*/
  function openNotifications() {
    var logs = Store.log().filter(function (l) {
      return l.uid === S.me.uid || (S.me.role !== 'member' && (l.type === 'submit' || l.type === 'rework'));
    }).slice(0, 20);
    markNotifSeen();
    var html = '<div class="sheet-head"><h3 class="sheet-title" id="sheetTitle">알림</h3>' +
      '<button class="sheet-close" data-action="close-sheet" aria-label="닫기">✕</button></div><div class="sheet-body">';
    if (!logs.length) html += UI.empty('🔔', '새 알림이 없습니다', '인장을 받거나 보완 요청이 오면 여기에 쌓입니다.');
    else {
      html += logs.map(function (l) {
        var icons = { submit: '📜', approve: '🔏', checkin: '🌅', boss: '⚔️', levelup: '✨', stamp: '🏅', create: '➕', rework: '✍️' };
        var m = Store.member(l.uid);
        return '<div class="notif"><span class="n-ico">' + (icons[l.type] || '•') + '</span><div style="flex:1"><div>' + (m ? '<b>' + esc(m.name) + '</b> ' : '') + esc(l.text) + '</div>' +
          '<div class="n-time">' + U.ago(l.at) + '</div></div></div>';
      }).join('');
    }
    openSheet(html + '</div>');
    render();
  }

  function openTitles() {
    var me = S.me;
    var stats = statsOf(me);
    var book = SCM.Titles.book(stats);
    var html = '<div class="sheet-head"><h3 class="sheet-title" id="sheetTitle">칭호 도감</h3>' +
      '<button class="sheet-close" data-action="close-sheet" aria-label="닫기">✕</button></div><div class="sheet-body">' +
      '<p style="font-size:12px;color:var(--muted);margin-bottom:10px">레벨 칭호는 자동으로 바뀌고, 업적 칭호는 대표로 고를 수 있습니다.</p>' +
      '<div class="title-book">' + book.map(function (t) {
        return '<button class="title-item' + (t.unlocked ? ' unlocked' : '') + '" data-action="pick-title" data-title="' + t.id + '"' + (t.unlocked ? '' : ' disabled') + '>' +
          '<div class="t-name">' + t.emoji + ' ' + esc(t.name) + (SCM.Titles.displayTitle(me) === t.name ? ' <span style="color:var(--gold)">✓</span>' : '') + '</div>' +
          '<div class="t-desc">' + esc(t.desc) + '</div>' +
          '<div class="t-bar"><i style="width:' + t.pct + '%"></i></div>' +
          '<div class="t-prog">' + (t.unlocked ? '보유' : t.current + ' / ' + t.goal) + '</div></button>';
      }).join('') + '</div>' +
      '<button class="btn btn-ghost btn-block" style="margin-top:12px" data-action="pick-title" data-title="level">레벨 칭호로 되돌리기</button>' +
      '</div>';
    openSheet(html);
  }

  function openNotice() {
    var html = '<div class="sheet-head"><h3 class="sheet-title" id="sheetTitle">기밀 입력 금지 안내</h3>' +
      '<button class="sheet-close" data-action="close-sheet" aria-label="닫기">✕</button></div><div class="sheet-body">' +
      '<div class="banner is-alert" style="margin-bottom:12px"><span class="b-ico">🛡️</span><b>사외 서버입니다</b></div>' +
      '<p style="line-height:1.7;font-size:13px">' + esc(SCM.NOTICE.long) + '</p>' +
      '<ul style="margin:12px 0 0;padding-left:18px;font-size:12.5px;line-height:1.8;color:var(--ink-2)">' +
      '<li>제목 40자, 메모 100자까지만 저장됩니다.</li>' +
      '<li>5자리 이상 숫자, 금액·원가 표현은 입력 단계에서 막힙니다.</li>' +
      '<li>거래처는 실명 대신 별칭(동맹 A)으로 적어 주세요.</li>' +
      '<li>파일·사진 업로드 기능은 없습니다.</li>' +
      '<li>퀘스트 원문은 90일 후 정리하는 것을 권장합니다.</li>' +
      '</ul>' +
      '<p style="margin-top:14px;font-size:11.5px;color:var(--muted)">운영 원칙 — “여기엔 무엇을 했는지만 쓰고, 숫자와 거래처는 SAP·그룹웨어에 남긴다.”</p>' +
      '</div>';
    openSheet(html);
  }

  function openPledge() {
    var at = Store.pledgeOf(S.me.uid);
    var html = '<div class="sheet-head"><h3 class="sheet-title" id="sheetTitle">내 서약</h3>' +
      '<button class="sheet-close" data-action="close-sheet" aria-label="닫기">✕</button></div><div class="sheet-body">' +
      '<p style="font-size:13px;line-height:1.7">“' + esc(SCM.NOTICE.pledge) + '”</p>' +
      '<p style="margin-top:12px;font-size:11.5px;color:var(--muted)">' + (at ? U.dateLabel(U.ymd(at)) + ' ' + U.timeLabel(at) + ' 동의' : '아직 기록이 없습니다.') + '</p>' +
      '</div>';
    openSheet(html);
  }

  function openRoster() {
    var members = Store.getAllMembers ? Store.getAllMembers() : Store.getMembers();
    var html = '<div class="sheet-head"><h3 class="sheet-title" id="sheetTitle">길드 명부</h3>' +
      '<button class="sheet-close" data-action="close-sheet" aria-label="닫기">✕</button></div><div class="sheet-body">' +
      '<p style="font-size:11.5px;color:var(--muted);margin-bottom:10px">데모에서는 읽기 전용입니다. 실서버에서는 길드마스터만 수정할 수 있습니다.</p>' +
      '<div class="roster-list">' + members.map(function (m) {
        var st = m.status === 'pending' ? '인증 대기' : m.status === 'rejected' ? '반려' : (m.role === 'gm' ? '길드마스터' : m.role === 'leader' ? '팀장' : '팀원');
        return '<div class="roster-row">' + UI.avatar(m, 24) +
          '<span><b style="font-size:12px">' + esc(m.name) + '</b> <span style="font-size:10px;color:var(--muted)">' + esc(m.role === 'gm' ? '오븐 길드' : SCM.TEAMS[m.team].name) + '</span>' +
          '<div class="r-phone">' + esc(U.phoneFmt(m.phone)) + '</div></span>' +
          '<span class="r-role">' + esc(st) + '</span></div>';
      }).join('') + '</div></div>';
    openSheet(html);
  }

  function openMember(id) {
    var m = Store.member(id);
    if (!m) return;
    var info = SCM.XP.levelInfo(m.xp);
    var stats = statsOf(m);
    var mine = Store.get().quests.filter(function (q) { return q.ownerUid === id; });
    var recent = mine.filter(function (q) { return q.status === 'approved'; }).slice(0, 3);
    var html = '<div class="sheet-head"><h3 class="sheet-title" id="sheetTitle">' + esc(m.name) + '</h3>' +
      '<button class="sheet-close" data-action="close-sheet" aria-label="닫기">✕</button></div><div class="sheet-body">' +
      '<div style="display:flex;gap:12px;align-items:center">' + UI.face(m, 64, 'round') +
      '<div><div style="font-size:18px;font-weight:800">' + esc(m.name) + ' ' + UI.roleBadge(m) + '</div>' +
      '<div style="font-size:12px;color:var(--muted);margin-top:3px">' + (m.role === 'gm' ? '오븐 길드' : esc(SCM.TEAMS[m.team].name) + ' · ' + esc(UI.classLabel(m))) + '</div>' +
      '<div style="font-size:11.5px;color:var(--gold-2);margin-top:4px">🏅 ' + esc(SCM.Titles.displayTitle(m)) + '</div></div></div>' +
      UI.xpBlock(m, { pending: 0 }) +
      '<div class="stat-row">' +
      '<div class="stat-pill"><div class="stat-num">' + (m.streak || 0) + '</div><div class="stat-label">연속</div></div>' +
      '<div class="stat-pill"><div class="stat-num">' + U.num(m.done || 0) + '</div><div class="stat-label">완료</div></div>' +
      '<div class="stat-pill"><div class="stat-num">' + (m.stamps ? (m.stamps.silver + m.stamps.gold + m.stamps.honor) : 0) + '</div><div class="stat-label">인장</div></div>' +
      '<div class="stat-pill"><div class="stat-num">' + (m.bossKills || 0) + '</div><div class="stat-label">보스</div></div>' +
      '</div>' +
      (recent.length ? '<div style="margin-top:14px"><div class="section-title" style="margin-bottom:6px">최근 완료</div>' +
        recent.map(function (q) { return '<div class="approved-row" style="margin-top:5px"><div class="ar-body"><div class="ar-title">' + esc(q.title) + '</div><div class="ar-meta">' + U.shortDate(q.date) + ' · ' + U.num(q.xpAwarded) + ' XP</div></div>' + UI.stamp(q.approval && q.approval.stamp, '', true) + '</div>'; }).join('') + '</div>' : '') +
      '<p style="margin-top:12px;font-size:10.5px;color:var(--muted-2)">랭킹 비공개' + (m.rankOptOut ? ' · 켜짐' : ' · 꺼짐') + ' · ' + (m.attendedToday ? '오늘 출근 완료' : '오늘 미출근') + '</p>' +
      '</div>';
    openSheet(html);
  }

  /* =========================================================
   * 액션 처리
   * =======================================================*/
  function bindGlobal() {
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-action]');
      if (!t) {
        if (!e.target.closest('#userMenu') && !e.target.closest('#avatarChip')) el.userMenu.classList.add('hidden');
        return;
      }
      var a = t.getAttribute('data-action');
      var id = t.getAttribute('data-id');

      switch (a) {
        case 'go': go(t.getAttribute('data-screen')); break;
        case 'go-home': go('home'); break;
        case 'go-settings': go('settings'); break;
        case 'go-approvals': go('approvals'); break;
        case 'toggle-menu': el.userMenu.classList.toggle('hidden'); break;
        case 'close-sheet': closeSheet(); break;
        case 'checkin': doCheckin(); break;
        case 'add-quest': openAddQuest(); break;
        case 'save-quest': saveQuest(); break;
        case 'pick-template':
          var input = document.getElementById('questTitle');
          if (input) { input.value = t.getAttribute('data-title'); input.dispatchEvent(new Event('input')); }
          var initInput = document.getElementById('questInit');
          if (initInput && t.getAttribute('data-init')) {
            initInput.value = t.getAttribute('data-init');
            initInput.dispatchEvent(new Event('input'));
          }
          S.newQuest.source = Number(t.getAttribute('data-source')) || 4;
          Array.prototype.forEach.call(document.querySelectorAll('#sourceRow .option-btn'), function (x) {
            x.classList.toggle('on', Number(x.getAttribute('data-source')) === S.newQuest.source);
          });
          S.newQuest.diff = Number(t.getAttribute('data-diff'));
          Array.prototype.forEach.call(document.querySelectorAll('#diffRow .option-btn'), function (x) {
            x.classList.toggle('on', Number(x.getAttribute('data-diff')) === S.newQuest.diff);
          });
          break;
        case 'pick-init':
          var ii = document.getElementById('questInit');
          if (ii) { ii.value = t.getAttribute('data-init'); ii.dispatchEvent(new Event('input')); }
          break;
        case 'quest-tab': S.questTab = t.getAttribute('data-tab'); render(); break;
        case 'quest-scope': S.questScope = t.getAttribute('data-scope'); render(); break;
        case 'quest-team': S.questTeam = t.getAttribute('data-team'); render(); break;
        case 'quest-prio': S.questPrio = Number(t.getAttribute('data-prio')) || 0; render(); break;
        case 'move-prio':
          var mv = Store.movePriority(id, Number(t.getAttribute('data-dir')), S.me.uid);
          if (!mv.ok) {
            toast(mv.reason === 'forbidden' ? '팀장·실장만 순서를 바꿀 수 있습니다.' : '더 이상 옮길 수 없습니다.', mv.reason === 'forbidden' ? 'red' : '', '⇅');
          } else {
            sfx('ui');
            var sheetTeam = t.getAttribute('data-team');
            if (sheetTeam) openPriority(sheetTeam);
            else { closeSheet(); openQuest(id); }
          }
          break;
        case 'open-quest': openQuest(id); break;
        case 'accept': Store.acceptQuest(id); closeSheet(); sfx('accept'); toast('퀘스트를 수락했습니다. 화이팅!', 'gold', '⚔️'); break;
        case 'report': openReport(id); break;
        case 'submit-report': submitReport(id); break;
        case 'open-approve': openApprove(id); break;
        case 'do-approve': doApprove(id, t.getAttribute('data-stamp')); break;
        case 'approve':
          var cmt = (document.getElementById('cmt-' + id) || {}).value || '';
          if (cmt) { var cc = SCM.Guard.check(cmt, 'comment'); if (!cc.ok) { toast(SCM.Guard.message(cc), 'red'); break; } }
          var rr = Store.approveQuest(id, { byUid: S.me.uid, stamp: t.getAttribute('data-stamp'), comment: cmt.trim() });
          sfx('stamp');
          setTimeout(function () { sfx('success'); }, 160);
          if (SCM.FX) SCM.FX.stampBurst();
          toast('인장을 찍었습니다. +' + (rr.xp || 0) + ' XP', 'green', '🔏');
          break;
        case 'stamp':
          var cmt2 = (document.getElementById('cmt-' + id) || {}).value || '';
          var res2 = Store.approveQuest(id, { byUid: S.me.uid, stamp: t.getAttribute('data-stamp'), comment: cmt2.trim() });
          sfx('stamp');
          if (SCM.FX) SCM.FX.stampBurst();
          toast(t.getAttribute('data-stamp') === 'honor' ? '명예 도장을 찍었습니다! +40 XP' : '금색 인장을 찍었습니다. +10 XP', 'gold', '🏅');
          break;
        case 'rework': openRework(id); break;
        case 'do-rework': doRework(id); break;
        case 'open-verify': openVerify(id, t.getAttribute('data-mode')); break;
        case 'do-verify': doVerify(id, t.getAttribute('data-approve') === '1'); break;
        case 'toggle-cmt':
          var wrap = document.getElementById('cmtwrap-' + id);
          if (wrap) {
            wrap.classList.toggle('hidden');
            var inp = document.getElementById('cmt-' + id);
            if (inp && !wrap.classList.contains('hidden')) inp.focus();
          }
          break;
        case 'boss-join':
          Store.joinBoss(id, S.me.uid);
          sfx('join');
          toast('⚔️ 참전! 파티 줄에 들어갔습니다.', 'gold', '⚔️');
          break;
        case 'boss-retreat':
          if (!confirm('보스전에서 철수할까요? 참가 XP의 50%를 받습니다.')) break;
          var br = Store.closeBossRetreat(id, S.me.uid);
          toast('철수했습니다. 참가 보상 +' + (br ? br.share : 0) + ' XP', '', '🏳️');
          break;
        case 'boss-toggle':
          doBossToggle(id, Number(t.getAttribute('data-idx')), t); break;
        case 'open-member': openMember(id); break;
        case 'open-priority': openPriority(t.getAttribute('data-team')); break;
        case 'open-notifications': openNotifications(); break;
        case 'open-titles': openTitles(); break;
        case 'open-notice': openNotice(); break;
        case 'open-pledge': openPledge(); break;
        case 'open-roster': openRoster(); break;
        case 'pick-title': pickTitle(t.getAttribute('data-title')); break;
        case 'set-avatar': Store.updateMember(S.me.uid, { avatarColor: t.getAttribute('data-color') }); toast('아바타 색을 바꿨습니다.', 'green', '🎨'); break;
        case 'toggle-rank':
          Store.updateMember(S.me.uid, { rankOptOut: !S.me.rankOptOut });
          toast(S.me.rankOptOut ? '개인 랭킹에서 숨겼습니다. 파티 점수는 그대로 반영됩니다.' : '개인 랭킹에 표시됩니다.', '', '🫥');
          break;
        case 'toggle-frozen':
          Store.updateMember(S.me.uid, { frozen: !S.me.frozen });
          toast(S.me.frozen ? '연속 기록을 동결했습니다.' : '동결을 풀었습니다.', '', '❄️');
          break;
        case 'toggle-sound':
          if (SCM.Sound) {
            var muted = SCM.Sound.toggle();
            if (!muted) sfx('ui');
            render();
            toast(muted ? '효과음을 껐습니다.' : '효과음을 켰습니다.', '', muted ? '🔇' : '🔊');
          }
          break;
        case 'toggle-ambient':
          if (SCM.Sound) {
            var amb = SCM.Sound.setAmbient(!SCM.Sound.isAmbient());
            if (amb) { SCM.Sound.unlock(); SCM.Sound.setAmbient(true); }
            render();
            toast(amb ? '앰비언트를 켰습니다. 아주 은은하게 깔립니다.' : '앰비언트를 껐습니다.', '', '🎵');
          }
          break;
        case 'toggle-pending':
          S.pendingOpen = !S.pendingOpen;
          var pl = document.getElementById('pendingList');
          if (pl) pl.classList.toggle('open', S.pendingOpen);
          break;
        case 'logout': doLogout(); break;
        case 'reset-demo': doReset(); break;
        case 'tutorial-next':
          S.tutorialStep = (S.tutorialStep || 0) + 1;
          showTutorial();
          break;
        case 'tutorial-done':
          try { localStorage.setItem('scm-rpg-tutorial', '1'); } catch (err) {}
          closeSheet();
          sfx('levelup');
          break;
        case 'levelup-close': closeLevelUp(); break;
      }
    });

    window.addEventListener('hashchange', function () {
      if (el.app.classList.contains('hidden')) return;
      var h = (location.hash || '').replace('#/', '').replace('#', '');
      if (['home', 'quests', 'party', 'guild', 'approvals', 'settings'].indexOf(h) !== -1) {
        S.screen = h;
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (!el.sheet.classList.contains('hidden')) closeSheet();
        el.userMenu.classList.add('hidden');
      }
    });
  }

  function go(screen) {
    if (!canSee(screen)) {
      toast('이 화면은 파티 리더와 길드마스터만 볼 수 있어요.', 'red', '🔒');
      screen = 'home';
    }
    if (screen !== S.screen) sfx('nav');
    S.screen = screen;
    if (location.hash !== '#/' + screen) location.hash = '#/' + screen;
    el.userMenu.classList.add('hidden');
    render();
    try { el.view.focus({ preventScroll: true }); } catch (e) {}
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function doCheckin() {
    var res = Store.checkin(S.me.uid);
    if (!res.ok) { toast('오늘은 이미 출근 도장을 찍었습니다.', '', '🌅'); return; }
    flyXp('+' + res.xp + ' XP', el.view.querySelector('.hero-portrait'));
    sfx('checkin');
    if (SCM.FX) {
      var fr = el.view.querySelector('.hero-portrait');
      var r = fr ? fr.getBoundingClientRect() : { left: innerWidth / 2, top: 200, width: 0, height: 0 };
      SCM.FX.burst(r.left + r.width / 2, r.top + r.height / 2, { count: 14, colors: ['#e8c06a', '#8ff0c2', '#fff6d8'] });
    }
    toast('출근 도장! +' + res.xp + ' XP', 'gold', '🌅');
    if (res.leveled) setTimeout(function () { showLevelUp(res.level); }, 400);
  }

  function doBossToggle(id, idx, btn) {
    var before = Store.bossById(id);
    var wasDone = before && before.checklist[idx] && before.checklist[idx].done;
    var res = Store.toggleBossItem(id, idx, S.me.uid);
    if (!res) return;
    var card = document.getElementById('boss-' + id);
    if (card && !wasDone) {
      card.classList.add('shake');
      setTimeout(function () { card.classList.remove('shake'); }, 320);
      var bar = card.getBoundingClientRect();
      var sal = document.createElement('div');
      sal.className = 'float-xp';
      sal.textContent = '-25 HP';
      sal.style.left = (bar.left + bar.width / 2 - 24) + 'px';
      sal.style.top = (bar.top + 80) + 'px';
      el.fxLayer.appendChild(sal);
      setTimeout(function () { sal.remove(); }, 1100);
      sfx('hit');
    }
    if (res.cleared) {
      setTimeout(function () { showBossReward(res.share, (res.boss || {}).title); }, 500);
    }
  }

  function pickTitle(titleId) {
    Store.updateMember(S.me.uid, { displayTitle: titleId });
    closeSheet();
    toast('대표 칭호를 바꿨습니다.', 'gold', '🏅');
  }

  function doLogout() {
    Store.logout();
    if (Auth && Auth.logout) Auth.logout();
    S.me = null;
    S.pendingUid = null;
    el.app.classList.add('hidden');
    el.gate.classList.remove('hidden');
    setStep(1);
    el.codeInput.value = '';
    toast('로그아웃했습니다.', '', '↩︎');
  }

  function doReset() {
    if (!confirm('데모 데이터를 처음 상태로 되돌릴까요? 지금까지의 퀘스트와 XP가 모두 사라집니다.')) return;
    Store.resetDemo();
    try {
      localStorage.removeItem('scm-rpg-tutorial');
      localStorage.removeItem('scm-rpg-notif-seen');
      localStorage.removeItem('scm-rpg-verified-phone');
    } catch (e) {}
    location.hash = '';
    location.reload();
  }

  /* =========================================================
   * 계산 도우미
   * =======================================================*/
  function pendingInfo(m) {
    var list = Store.get().quests.filter(function (q) { return q.ownerUid === m.uid && q.status === 'submitted'; })
      .map(function (q) {
        var d = SCM.DIFF[q.diff] || SCM.DIFF[1];
        return { title: q.title, xp: Math.round(d.xp * (q.xpScale || 1) * (q.result === 'partial' ? 0.5 : 1)) };
      });
    return { total: list.reduce(function (s, x) { return s + x.xp; }, 0), list: list };
  }

  function approvalsForMe() {
    if (!canApprove()) return [];
    var me = S.me;
    return Store.get().quests.filter(function (q) {
      if (q.status !== 'submitted') return false;
      if (q.ownerUid === me.uid) return false;
      if (me.role === 'gm') return true;
      return q.team === me.team;
    });
  }

  /* ---------- 2단계 가입 인증 ---------- */
  function verifyQueueForMe() {
    if (!canApprove()) return [];
    var me = S.me;
    var pending = Store.getPending ? Store.getPending() : [];
    return pending.filter(function (m) {
      if (m.uid === me.uid) return false;
      var req = m.requestedRole || m.role || 'member';
      if (req === 'leader') return me.role === 'gm';
      return me.role === 'leader' && m.team === me.team;
    });
  }

  /* 실장이 전체 현황을 볼 때: 팀장이 처리 중인 팀원 요청(읽기 전용) */
  function verifyPeekForMe() {
    if (S.me.role !== 'gm') return [];
    var pending = Store.getPending ? Store.getPending() : [];
    return pending.filter(function (m) {
      return (m.requestedRole || m.role) !== 'leader';
    });
  }

  function sealTotal() {
    return approvalsForMe().length + verifyQueueForMe().length;
  }

  function stampQueue() {
    if (S.me.role !== 'gm') return [];
    return Store.get().quests.filter(function (q) {
      return q.status === 'approved' && q.approval && q.approval.stamp === 'silver' && q.ownerUid !== S.me.uid;
    }).slice(0, 6);
  }

  function honorUsedThisWeek() {
    var start = U.addDays(new Date(), -new Date().getDay());
    return Store.get().quests.filter(function (q) {
      return q.approval && q.approval.stamp === 'honor' && new Date(q.approval.at) >= new Date(U.ymd(start));
    }).length;
  }

  function unreadCount() {
    var logs = Store.log().filter(function (l) {
      if (new Date(l.at).getTime() <= S.notifSeen) return false;
      return l.uid === S.me.uid && ['approve', 'rework', 'stamp', 'levelup', 'boss'].indexOf(l.type) !== -1;
    });
    return Math.min(9, logs.length);
  }

  function markNotifSeen() {
    S.notifSeen = Date.now();
    try { localStorage.setItem('scm-rpg-notif-seen', String(S.notifSeen)); } catch (e) {}
  }

  /* =========================================================
   * 시트 · 토스트 · 이펙트
   * =======================================================*/
  function openSheet(inner) {
    el.sheetContent.innerHTML = inner;
    el.sheet.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeSheet() {
    el.sheet.classList.add('hidden');
    el.sheetContent.innerHTML = '';
    document.body.style.overflow = '';
    el.sheetContent._getResult = null;
  }

  function toast(msg, type, icon) {
    var d = document.createElement('div');
    d.className = 'toast ' + (type || '');
    d.innerHTML = (icon ? '<span class="t-ico">' + icon + '</span>' : '') + '<span>' + esc(msg) + '</span>';
    el.toasts.appendChild(d);
    setTimeout(function () {
      d.style.transition = 'opacity .25s, transform .25s';
      d.style.opacity = '0';
      d.style.transform = 'translateY(-6px)';
      setTimeout(function () { d.remove(); }, 280);
    }, 2600);
  }

  function flyXp(text, anchor) {
    var rect = anchor ? anchor.getBoundingClientRect() : { left: window.innerWidth / 2, top: 200, width: 0 };
    var d = document.createElement('div');
    d.className = 'float-xp';
    d.textContent = text;
    d.style.left = (rect.left + rect.width / 2 - 26) + 'px';
    d.style.top = (rect.top + 10) + 'px';
    el.fxLayer.appendChild(d);
    setTimeout(function () { d.remove(); }, 1100);
  }

  function showLevelUp(level) {
    var me = Store.currentMember() || S.me;
    var title = SCM.Titles.levelTitle(level);
    var isNew = SCM.LEVEL_TITLES.some(function (t) { return t.lv === level; });
    var html = '<div class="levelup" data-action="levelup-close"><div class="levelup-card panel">' +
      '<div class="lu-ico">✨</div><h2>LEVEL UP!</h2>' +
      '<div class="lu-lv">Lv.' + level + '</div>' +
      '<p>' + esc(me.name) + ' 님의 오븐이 한 단계 커졌습니다.</p>' +
      (isNew ? '<span class="lu-title">🏅 새 칭호 · ' + esc(title.name) + '</span>' : '<span class="lu-title">🏅 ' + esc(SCM.Titles.displayTitle(me)) + '</span>') +
      '<button class="btn btn-gold btn-block" data-action="levelup-close">계속 굽기</button>' +
      '</div>' + confettiHtml() + '</div>';
    var d = document.createElement('div');
    d.innerHTML = html;
    var node = d.firstChild;
    document.body.appendChild(node);
    fxNode = node;
    sfx('levelup');
    if (SCM.FX) SCM.FX.levelBurst();
  }

  var fxNode = null;
  function closeLevelUp() {
    if (fxNode) { fxNode.remove(); fxNode = null; }
  }

  function confettiHtml() {
    var spans = '';
    for (var i = 0; i < 18; i++) {
      spans += '<span style="left:' + (5 + Math.random() * 90) + '%;animation-delay:' + (Math.random() * .5) + 's;background:' +
        (['#E8C06A', '#F7E3A8', '#6CB8FF', '#6EE7B7', '#FFB454'][i % 5]) + '"></span>';
    }
    return '<div class="confetti" style="position:fixed;inset:0;overflow:hidden">' + spans + '</div>';
  }

  function showBossReward(share, title) {
    var html = '<div class="sheet-head"><h3 class="sheet-title" id="sheetTitle">보스 처치!</h3></div>' +
      '<div class="sheet-body" style="text-align:center;padding:6px 0 10px">' +
      '<div style="font-size:52px;margin-bottom:4px">🏆</div>' +
      '<h4 style="font-family:var(--pixel);font-size:18px;color:var(--gold-2);line-height:1.4">「' + esc(title || '보스') + '」 처치!</h4>' +
      '<p style="margin-top:10px;font-size:13px;color:var(--ink-2);line-height:1.7">참가자 모두 <b style="color:var(--gold-2)">+' + share + ' XP</b>를 받았습니다.<br>오늘 오븐은 제시간에 꺼집니다. 🍞</p>' +
      '<button class="btn btn-gold btn-block" style="margin-top:16px" data-action="close-sheet">길드로 돌아가기</button>' +
      '</div>';
    openSheet(html);
    sfx('defeat');
  }

  function showTutorial() {
    var steps = [
      { icon: '📜', title: '퀘스트를 수락하고 보고하세요', body: '오늘 할 일을 퀘스트로 등록하고, 끝나면 한 줄 메모로 보고합니다. 템플릿을 누르면 30초면 끝나요.' },
      { icon: '🔏', title: '인장이 찍히면 XP가 확정됩니다', body: '파티 리더가 은색 인장을, 길드마스터가 금색 인장을 찍습니다. 승인 전 XP는 막대에 “굽는 중”으로 표시됩니다.' },
      { icon: '🍞', title: 'XP는 인사평가와 무관합니다', body: '레벨과 칭호는 재미로만 쌓입니다. 벌점도, 꼴찌 표시도 없습니다. 휴가·교육 중에는 연속 기록을 동결할 수 있어요.' }
    ];
    var step = S.tutorialStep || 0;
    if (step >= steps.length) {
      try { localStorage.setItem('scm-rpg-tutorial', '1'); } catch (e) {}
      closeSheet();
      return;
    }
    var s = steps[step];
    var html = '<div class="sheet-head"><h3 class="sheet-title" id="sheetTitle">길드 안내 ' + (step + 1) + ' / ' + steps.length + '</h3>' +
      '<button class="sheet-close" data-action="close-sheet" aria-label="닫기">✕</button></div>' +
      '<div class="sheet-body" style="text-align:center;padding:6px 4px 4px">' +
      '<div style="font-size:46px">' + s.icon + '</div>' +
      '<h4 style="font-family:var(--pixel);font-size:17px;color:var(--gold-2);margin-top:6px">' + s.title + '</h4>' +
      '<p style="margin-top:10px;font-size:13px;color:var(--ink-2);line-height:1.7">' + s.body + '</p>' +
      '<div style="display:flex;gap:6px;justify-content:center;margin-top:16px">' +
      steps.map(function (_, i) { return '<span style="width:7px;height:7px;border-radius:50%;background:' + (i === step ? 'var(--gold)' : 'rgba(255,255,255,.2)') + '"></span>'; }).join('') + '</div>' +
      '<div class="sheet-actions"><button class="btn btn-ghost" data-action="tutorial-done">건너뛰기</button>' +
      '<button class="btn btn-gold" data-action="tutorial-next">' + (step === steps.length - 1 ? '시작하기' : '다음') + '</button></div>' +
      '</div>';
    openSheet(html);
  }

  /* =========================================================
   * 효과음 — js/sound.js 의 합성음을 앱 이벤트에 매핑
   * =======================================================*/
  function sfx(type) {
    if (!SCM.Sound) return;
    var map = {
      soft: 'ui', ui: 'ui', nav: 'nav',
      accept: 'quest', submit: 'submit', approve: 'approve', stamp: 'stamp',
      checkin: 'coin', join: 'quest', hit: 'hit', defeat: 'defeat',
      levelup: 'levelup', success: 'verify', error: 'error'
    };
    SCM.Sound.play(map[type] || type || 'ui');
  }

  document.addEventListener('DOMContentLoaded', boot);
  if (document.readyState === 'interactive' || document.readyState === 'complete') boot();
})(window);

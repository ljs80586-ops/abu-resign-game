/* =========================================================
 * 화면 부품 — 문자열 템플릿
 * =======================================================*/
(function (global) {
  'use strict';
  var SCM = (global.SCM = global.SCM || {});
  var U = SCM.U;
  var esc = U.esc;

  function team(teamId) { return SCM.TEAMS[teamId] || SCM.TEAMS.plan; }

  function teamBadge(teamId) {
    var t = team(teamId);
    return '<span class="team-badge" style="--tc:' + t.color + '">' + t.icon + ' ' + esc(t.name) + '</span>';
  }

  function roleBadge(m) {
    if (!m) return '';
    if (m.role === 'gm') return '<span class="role-badge role-gm">길드마스터</span>';
    if (m.role === 'leader') return '<span class="role-badge role-leader">파티 리더</span>';
    return '<span class="role-badge role-member">파티원</span>';
  }

  function classLabel(m) {
    if (!m) return '';
    if (m.role === 'gm') return '길드마스터';
    var t = team(m.team);
    return m.role === 'leader' ? t.clsLead : t.cls;
  }

  function avatar(m, size) {
    if (!m) return U.pixelAvatar('none', '#6b7a9c', { size: size || 32 });
    return U.pixelAvatar(m.uid + m.name, m.avatarColor || team(m.team).color, { size: size || 32 });
  }

  function avatarForColor(color, seed, size) {
    return U.pixelAvatar(seed || color, color, { size: size || 32 });
  }

  function artFor(m) {
    if (!m) return SCM.ART.plan;
    if (m.role === 'gm' || m.team === 'all') return SCM.ART.master;
    return SCM.ART[m.team] || SCM.ART.plan;
  }

  function face(m, size, cls) {
    size = size || 40;
    return '<span class="face ' + (cls || '') + '" style="width:' + size + 'px;height:' + size + 'px;background-image:url(' + artFor(m) + ')"></span>';
  }

  function xpBlock(m, opts) {
    opts = opts || {};
    var info = SCM.XP.levelInfo(m.xp);
    var pending = opts.pending || 0;
    var pendingPct = info.maxed ? 0 : Math.min(100 - info.pct, (pending / info.need) * 100);
    var wouldLevel = !info.maxed && (info.into + pending) >= info.need;
    var nextLv = info.level + 1;
    var html = '<div class="xp-wrap">' +
      '<div class="xp-top"><span>Lv.<b>' + info.level + '</b>' +
      (info.maxed ? ' · 만렙' : '') + '</span>' +
      '<span class="xp-right"><span class="xp-coin" aria-hidden="true">XP</span>' + U.num(info.total) + (info.maxed ? ' XP' : ' / ' + U.num(SCM.XP.totalForLevel(info.level + 1)) + ' XP') +
      (pending > 0 ? ' <span class="pending-tag">· +' + U.num(pending) + ' 굽는 중</span>' : '') +
      '</span></div>' +
      '<button class="xp-bar" type="button" data-action="toggle-pending" aria-label="굽는 중인 경험치 보기" style="width:100%;padding:0">' +
      '<span class="xp-fill" style="width:' + (info.maxed ? 100 : info.pct) + '%"></span>' +
      (pendingPct > 0 ? '<span class="xp-pending" style="left:' + info.pct + '%;width:' + pendingPct + '%"></span>' : '') +
      '</button>' +
      '<div class="xp-meta"><span>' + (info.maxed ? '전설의 장인' : '다음 Lv.까지 ' + U.num(info.remaining) + ' XP') + '</span>' +
      (wouldLevel ? '<span style="color:#ffd98a">승인 시 Lv.' + nextLv + '!</span>' : '<span>' + (pending ? '확정 ' + U.num(info.into) : '') + '</span>') +
      '</div>';
    if (opts.pendingList && opts.pendingList.length) {
      html += '<div class="xp-pending-list' + (opts.pendingOpen ? ' open' : '') + '" id="pendingList">';
      opts.pendingList.forEach(function (q) {
        html += '<div class="xp-pending-item"><span>' + esc(q.title) + '</span><b>+' + q.xp + '</b></div>';
      });
      html += '</div>';
    }
    return html + '</div>';
  }

  function ring(pct, label) {
    var r = 18, c = 2 * Math.PI * r;
    var off = c * (1 - Math.max(0, Math.min(100, pct)) / 100);
    return '<div class="ring" title="오늘 진행률 ' + Math.round(pct) + '%">' +
      '<svg width="46" height="46" viewBox="0 0 46 46">' +
      '<circle class="ring-track" cx="23" cy="23" r="' + r + '" fill="none" stroke-width="5"/>' +
      '<circle class="ring-fill" cx="23" cy="23" r="' + r + '" fill="none" stroke-width="5" stroke-dasharray="' + c + '" stroke-dashoffset="' + off + '"/>' +
      '</svg><span class="ring-text">' + (label != null ? label : Math.round(pct) + '%') + '</span></div>';
  }

  function stamp(type, dateText, small) {
    var cls = type || 'gold';
    var label = cls === 'honor' ? '명예' : '승인';
    return '<span class="stamp ' + cls + (small ? '' : ' stamp-anim') + '">' + label +
      (dateText ? '<small>' + esc(dateText) + '</small>' : '') + '</span>';
  }

  function statusChip(q, viewer) {
    var st = SCM.STATUS[q.status] || SCM.STATUS.open;
    if (q.status === 'rework' && viewer && viewer.uid === q.ownerUid) {
      return '<span class="q-status" style="--sc:#FFC65C;--sb:rgba(255,198,92,.14)">✍️ 마무리 중</span>';
    }
    if (q.status === 'rework') {
      return '<span class="q-status" style="--sc:#FFC65C;--sb:rgba(255,198,92,.14)">진행 중</span>';
    }
    return '<span class="q-status" style="--sc:' + st.color + ';--sb:' + st.bg + '">' + st.label + '</span>';
  }

  function questXp(q) {
    var d = SCM.DIFF[q.diff] || SCM.DIFF[1];
    var scale = q.xpScale || 1;
    var ratio = q.result === 'partial' ? 0.5 : 1;
    return q.status === 'approved' ? (q.xpAwarded || Math.round(d.xp * scale)) : Math.round(d.xp * scale * ratio);
  }

  function questXpLabel(q) {
    var d = SCM.DIFF[q.diff] || SCM.DIFF[1];
    var scale = q.xpScale || 1;
    var ratio = q.result === 'partial' ? 0.5 : 1;
    var xp = Math.round(d.xp * scale * ratio);
    if (q.status === 'approved') xp = q.xpAwarded || xp;
    return '+' + xp + ' XP';
  }

  function sourceBadge(q, compact) {
    var s = SCM.SOURCES[q && q.source] || SCM.SOURCES[4];
    return '<span class="src-badge" style="--sc:' + s.color + ';--sb:' + s.bg + '">' +
      s.emoji + ' ' + (compact ? s.short : s.label) + '</span>';
  }

  function initiativeTag(q, compact) {
    if (!q || !q.initiative) return '';
    return '<span class="q-initiative" title="과제">📌 ' + esc(q.initiative) + '</span>';
  }

  function priorityLine(q, opts) {
    opts = opts || {};
    var html = '<div class="q-prio">' + sourceBadge(q, opts.compactSource) + initiativeTag(q);
    if (q.teamOrder && opts.showOrder !== false) {
      html += '<span class="q-torder">팀 #' + q.teamOrder + '</span>';
    }
    return html + '</div>';
  }

  function questCard(q, opts) {
    opts = opts || {};
    var d = SCM.DIFF[q.diff] || SCM.DIFF[1];
    var owner = opts.members ? opts.members[q.ownerUid] : SCM.Store.member(q.ownerUid);
    var cls = 'quest-card' + (q.status === 'approved' ? ' is-approved' : '') +
      (q.status === 'submitted' ? ' is-submitted' : '') +
      (q.status === 'rework' ? ' is-rework' : '');
    var due = q.date === U.ymd() ? '오늘' : U.relDay(q.date);
    var html = '<button type="button" class="' + cls + '" style="--dc:' + d.color + '" data-action="open-quest" data-id="' + esc(q.id) + '">' +
      priorityLine(q) +
      '<div class="q-top"><span class="q-stars">' + d.stars + '</span><span class="q-diff">' + d.label + '</span>' +
      '<span class="q-xp">' + questXpLabel(q) + '</span></div>' +
      '<div class="q-title">' + esc(q.title) + '</div>' +
      '<div class="q-meta">' +
      (owner ? '<span class="q-owner">' + avatar(owner, 16) + esc(owner.name) + '</span>' : '') +
      (owner ? teamBadge(owner.team) : '') +
      '<span class="q-due">' + (q.issueFlag ? '<span class="q-issue">⚑ 이슈</span> · ' : '') + due + '</span>' +
      '</div>' +
      '<div class="q-foot">' + statusChip(q, opts.viewer) +
      (q.status === 'approved' && q.approval ? '<span style="font-size:10.5px;color:var(--muted)">' + esc((SCM.STAMPS[q.approval.stamp] || {}).label || '') + ' · ' + esc(SCM.Store.member(q.approval.byUid) ? SCM.Store.member(q.approval.byUid).name : '') + '</span>' :
        (q.status === 'submitted' ? '<span style="font-size:10.5px;color:var(--muted)">' + (q.result === 'partial' ? '일부 완료 보고' : '보고 완료') + '</span>' : '')) +
      '</div>' +
      (q.status === 'rework' && opts.viewer && opts.viewer.uid === q.ownerUid && q.reworkNote ?
        '<div class="q-rework-note">✍️ ' + esc(q.reworkNote) + '</div>' : '') +
      '</button>';
    return html;
  }

  function bossCard(b, opts) {
    opts = opts || {};
    var total = b.checklist.length;
    var done = b.checklist.filter(function (c) { return c.done; }).length;
    var hp = Math.max(0, Math.round((1 - done / total) * 100));
    var cleared = b.status === 'cleared';
    var cls = 'panel boss-card' + (cleared ? ' cleared' : '');
    var parts = b.participants.map(function (id) { return SCM.Store.member(id); }).filter(Boolean);
    var html = '<div class="' + cls + '" id="boss-' + esc(b.id) + '">' +
      '<div class="boss-art-wrap' + (cleared ? ' is-cleared' : '') + '">' +
      '<img class="boss-art" src="' + SCM.ART.boss + '" alt="반죽 골렘 보스 아트" loading="lazy" decoding="async">' +
      '<span class="boss-vignette"></span><span class="boss-eyes"></span></div>' +
      '<div class="boss-top"><span class="boss-emoji">' + (cleared ? '🏆' : '🍞') + '</span>' +
      '<div style="min-width:0"><div class="boss-name">' + esc(b.title) + '</div>' +
      '<div class="boss-sub">' + (cleared ? '처치 완료 · ' + U.ago(b.clearedAt) : (b.grade === 'raid' ? '레이드 보스 · 여러 파티 협동' : '필드 보스 · ' + U.relDay(b.deadline) + '까지')) + '</div></div>' +
      '<span class="boss-grade">' + (b.grade === 'raid' ? 'RAID' : 'FIELD') + '</span></div>' +
      (b.initiative ? '<div class="q-prio" style="margin-top:6px">' + sourceBadge(b, true) + initiativeTag(b) + '</div>' : '') +
      (!cleared ? '<div class="hp-row"><span class="hp-label">HP</span><div class="hpbar"><div class="hpfill' + (hp <= 25 ? ' crit' : hp <= 50 ? ' low' : '') + '" style="width:' + hp + '%"></div></div>' +
        '<span class="hp-num">' + hp + '%</span></div>' : '') +
      '<div class="boss-checklist">';
    b.checklist.forEach(function (c, i) {
      html += '<button type="button" class="boss-item' + (c.done ? ' done' : '') + '" data-action="boss-toggle" data-id="' + esc(b.id) + '" data-idx="' + i + '"' +
        (cleared || b.status !== 'open' ? ' disabled' : '') + '>' +
        '<span class="bi-check">' + (c.done ? '✓' : '') + '</span>' +
        '<span class="bi-text">' + esc(c.text) + '</span>' +
        (c.by ? '<span class="bi-by">' + esc((SCM.Store.member(c.by) || {}).name || '') + '</span>' : '') +
        '</button>';
    });
    html += '</div>' +
      '<div class="boss-parts">' +
      parts.slice(0, 6).map(function (m) { return avatar(m, 22); }).join('') +
      '<span>참가 ' + parts.length + '명 · 처치 시 XP ' + (b.grade === 'raid' ? SCM.XP_RULES.bossRaid : SCM.XP_RULES.bossField) + ' 분배</span></div>';
    if (!cleared && b.status === 'open') {
      var joined = opts.me && b.participants.indexOf(opts.me.uid) !== -1;
      html += '<div class="boss-actions">' +
        (joined ? '<button class="btn btn-ghost btn-sm" disabled>⚔️ 참전 중</button>' :
          '<button class="btn btn-gold btn-sm" data-action="boss-join" data-id="' + esc(b.id) + '">⚔️ 참가하기</button>') +
        '<button class="btn btn-sm btn-ghost" data-action="boss-retreat" data-id="' + esc(b.id) + '">🏳️ 철수</button>' +
        '</div>';
    }
    return html + '</div>';
  }

  function teamRankRow(t, xp, rank, maxXp) {
    var pct = maxXp ? Math.max(4, Math.round((xp / maxXp) * 100)) : 4;
    return '<div class="team-rank' + (rank === 1 ? ' first' : '') + '" style="--tc:' + t.color + '">' +
      '<span class="tr-no">' + rank + '</span>' +
      '<div class="tr-body"><div class="tr-name">' + t.icon + ' ' + esc(t.name) + ' <span style="color:var(--muted);font-weight:400;font-size:10.5px">' + esc(t.party) + '</span></div>' +
      '<div class="tr-bar"><i style="width:' + pct + '%"></i></div></div>' +
      '<span class="tr-xp">' + U.num(xp) + '</span></div>';
  }

  function memberCard(m, activeCount) {
    return '<button type="button" class="member-card" data-action="open-member" data-id="' + esc(m.uid) + '">' +
      avatar(m, 30) +
      '<span style="min-width:0"><span class="mc-name">' + esc(m.name) + '</span>' +
      '<span class="mc-meta">' + esc(classLabel(m)) + ' · Lv.' + SCM.XP.levelInfo(m.xp).level + '</span>' +
      '<small>' + (activeCount ? '진행 ' + activeCount : '오늘 대기') + '</small></span>' +
      '<span class="mc-dot' + (m.attendedToday ? ' on' : '') + '" title="' + (m.attendedToday ? '출근' : '미출근') + '"></span>' +
      '</button>';
  }

  function feedItem(log) {
    var m = SCM.Store.member(log.uid);
    var icons = { submit: '📜', approve: '🔏', checkin: '🌅', boss: '⚔️', levelup: '✨', stamp: '🏅', create: '➕', rework: '✍️' };
    return '<div class="feed-item">' +
      (m ? avatar(m, 24) : '<span style="width:24px"></span>') +
      '<div class="feed-body">' + (m ? '<b>' + esc(m.name) + '</b> ' : '') + esc(log.text) + '</div>' +
      '<span class="feed-time">' + U.ago(log.at) + '</span></div>';
  }

  function empty(icon, title, msg, action) {
    return '<div class="empty"><span class="e-ico">' + icon + '</span><b>' + esc(title) + '</b><p>' + msg + '</p>' + (action || '') + '</div>';
  }

  SCM.UI = {
    questXp: questXp,
    artFor: artFor,
    face: face,
    sourceBadge: sourceBadge,
    initiativeTag: initiativeTag,
    priorityLine: priorityLine,
    team: team,
    teamBadge: teamBadge,
    roleBadge: roleBadge,
    classLabel: classLabel,
    avatar: avatar,
    avatarForColor: avatarForColor,
    xpBlock: xpBlock,
    ring: ring,
    stamp: stamp,
    statusChip: statusChip,
    questCard: questCard,
    bossCard: bossCard,
    teamRankRow: teamRankRow,
    memberCard: memberCard,
    feedItem: feedItem,
    empty: empty,
    esc: esc
  };
})(window);

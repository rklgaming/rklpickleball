/* RKL Pickleball guide: fills the page from window.PB (assets/data.js, generated from the release's own config) and
   runs the score caller (a port of the script's shared/rules.lua), the calculators and the settings builder. */
(function () {
  'use strict';
  var PB = window.PB || {};
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var money = function (n) { return '$' + Math.round(n).toLocaleString('en-US'); };
  var set = function (id, v) { var e = $(id); if (e) e.textContent = v; };
  var setAll = function (cls, v) { document.querySelectorAll('.' + cls).forEach(function (e) { e.textContent = v; }); };
  var dur = function (s) { return s >= 60 && s % 60 === 0 ? (s / 60) + ' min' : s + ' s'; };
  var R = PB.rules || {}, T = PB.tournament || {}, RK = PB.ranking || {};

  /* ---------------------------------------------------------------- numbers from the config */
  set('verTag', 'v' + (PB.version || ''));
  var C = PB.controls || {};
  set('leaveHold', (C.leaveHold || 2000) / 1000);
  set('chargeTime', C.chargeTime); set('armTime', C.armTime); set('reach', C.reach); set('reachUp', C.reachUp);
  set('serveTime', R.serveTime); set('winByTxt', R.winBy);
  var P = PB.practice || {};
  set('idleTimeout', P.idleTimeout); set('ballsTxt', P.balls);
  if (!P.allowFriends) set('friendsTxt', '');
  set('cpuNames', ((PB.cpu || {}).names || []).join(', '));
  set('lobbyTimeout', R.lobbyTimeout ? dur(R.lobbyTimeout) : 'never');
  set('maxLeave', R.maxLeaveDistance); set('leaveGrace', R.leaveGrace);
  set('regTime', dur(T.registration)); set('noShow', T.noShow); set('finalGames', T.finalGames);
  var split = T.prizeSplit || [0.6, 0.3, 0.1];
  set('split1', Math.round(split[0] * 100)); set('split2', Math.round(split[1] * 100)); set('split3', Math.round(split[2] * 100));
  var disp = function (elo) { return Math.floor(elo / RK.eloPerPoint * 100 + 0.5) / 100; };
  set('startRating', disp(RK.startElo).toFixed(2)); set('provisional', RK.provisional); set('rankTop', RK.top);
  set('tvRange', (PB.broadcast || {}).range);
  var SB = PB.scoreboard || {};
  set('sbDist', SB.distance); set('sbTitle', SB.title);
  set('courtCount', (PB.courts || []).length); set('courtList', (PB.courts || []).join(', '));
  set('shopAccount', (PB.shop || {}).account);
  var CM = PB.commands || {};
  set('focusKey', CM.adminFocusKey);
  set('adminAce', (PB.admin || {}).ace);
  set('adminGroups', ((PB.admin || {}).groups || []).join(', '));
  ['admin', 'ranking', 'tv', 'reset', 'leave'].forEach(function (k) { setAll('cmd-' + k, CM[k]); });
  var MR = (PB.rewards || {}).match || {}, TR = (PB.rewards || {}).tournament || {};
  setAll('cfg-minRallies', MR.minRallies); setAll('cfg-cooldown', dur(MR.cooldown || 0)); setAll('cfg-stream', PB.streamDistance);
  set('minHumans', TR.minHumans);

  var rewardText = function (list) {
    if (!list || !list.length) return 'nothing';
    return list.map(function (r) {
      if (r.money) return money(r.money) + (r.account === 'bank' ? ' (bank)' : '');
      if (r.item) return (r.count || 1) + 'x ' + r.item;
      return '?';
    }).join(' + ');
  };

  /* ---------------------------------------------------------------- the rules */
  var rules = [
    ['kitchenRule', 'The kitchen', 'Volleying from the non-volley zone (2.13 m from the net) is a fault, and feet on the line count. Stepping in up to ' + R.momentum + ' s after a volley is still a fault (momentum).'],
    ['twoBounceRule', 'Two-bounce rule', 'The serve and the return must bounce before anyone may volley.'],
    ['footFault', 'Foot faults', 'Serving from inside the court or from the wrong half is a fault.'],
    ['wrongReceiver', 'Wrong receiver', 'In doubles only the player diagonal to the server may return the serve.'],
    [null, 'Serve clock', 'Serve within ' + R.serveTime + ' s after the score call, or ' + (R.serveTimeout === 'fault' ? 'it is a fault.' : 'a soft serve is hit for you.')],
    ['switchEnds', 'Switching ends', 'Teams change ends after each game, and at 6, 8 or 11 points in a deciding game.'],
    [null, 'Scoring', (R.scoring === 'rally' ? 'Rally scoring' : 'Side-out scoring (only the serving team scores)') + ', games to ' + R.points + ', win by ' + R.winBy + ', best of ' + R.games + ' by default. Every lobby picks its own.'],
    [null, 'Faults', 'Into the net, out of the court, or two bounces on your side: the rally goes to the other team.'],
    [null, 'Positions', R.positioning === 'teleport' ? 'Before each serve every player is put on their spot, so nobody loses a point walking there.' : 'Players walk to their spots before each serve.']
  ];
  $('rulesList').innerHTML = rules.map(function (r) {
    var on = r[0] ? R[r[0]] !== false : null;
    var pill = on === null ? '' : ' <span class="pill ' + (on ? 'pill--on">on' : 'pill--off">off') + '</span>';
    return '<div><h4 style="margin-top:4px">' + esc(r[1]) + pill + '</h4><p class="mini" style="margin:0">' + esc(r[2]) + '</p></div>';
  }).join('');

  /* ---------------------------------------------------------------- score caller: port of shared/rules.lua */
  var OTHER = { A: 'B', B: 'A' };
  var courtForScore = function (s) { return s % 2 === 0 ? 'R' : 'L'; };
  var Rules = {
    slotsOf: function (f) { return f === 'singles' ? { A: ['A1'], B: ['B1'] } : { A: ['A1', 'A2'], B: ['B1', 'B2'] }; },
    partner: function (m, slot) { var l = m.teamSlots[slot[0]]; for (var i = 0; i < l.length; i++) if (l[i] !== slot) return l[i]; return null; },
    playerIn: function (m, team, court) {
      var l = m.teamSlots[team];
      if (m.format === 'singles') return l[0];
      for (var i = 0; i < l.length; i++) if (m.court[l[i]] === court) return l[i];
      return l[0];
    },
    serveCourt: function (m) { return m.format === 'singles' ? courtForScore(m.score[m.serving]) : m.court[m.server]; },
    receiver: function (m) { return Rules.playerIn(m, OTHER[m.serving], Rules.serveCourt(m)); },
    courtOf: function (m, slot) { return m.format === 'singles' ? Rules.serveCourt(m) : m.court[slot]; },
    roleOf: function (m, slot) {
      var team = slot[0];
      if (m.format === 'singles') return team === m.serving ? 'server' : 'receiver';
      if (team === m.serving) return slot === m.server ? 'server' : 'serverPartner';
      return slot === Rules.receiver(m) ? 'receiver' : 'receiverPartner';
    },
    newGame: function (m, team) {
      m.score = { A: 0, B: 0 }; m.serving = team; m.court = {};
      ['A', 'B'].forEach(function (t) { m.teamSlots[t].forEach(function (s, i) { m.court[s] = i === 0 ? 'R' : 'L'; }); });
      m.server = Rules.playerIn(m, team, 'R');
      m.serverNum = (m.format === 'doubles' && m.scoring === 'sideout') ? (m.startServer || 2) : 1;
    },
    swap: function (m, team) {
      var l = m.teamSlots[team];
      if (l[1]) { var t = m.court[l[0]]; m.court[l[0]] = m.court[l[1]]; m.court[l[1]] = t; }
    },
    rallyWon: function (m, w) {
      var r = { winner: w };
      if (m.scoring === 'rally') {
        m.score[w] += 1; r.point = w;
        if (w === m.serving) { if (m.format === 'doubles') { Rules.swap(m, w); r.swapped = true; } }
        else { m.serving = w; r.sideOut = true; m.server = Rules.playerIn(m, w, courtForScore(m.score[w])); }
        m.serverNum = 1;
        return r;
      }
      if (w === m.serving) {
        m.score[w] += 1; r.point = w;
        if (m.format === 'doubles') { Rules.swap(m, w); r.swapped = true; }
      } else if (m.format === 'doubles' && m.serverNum === 1) {
        m.serverNum = 2; m.server = Rules.partner(m, m.server); r.second = true;
      } else {
        m.serving = w; m.serverNum = 1; m.server = Rules.playerIn(m, w, 'R'); r.sideOut = true;
      }
      return r;
    },
    gameWinner: function (m) {
      var a = m.score.A, b = m.score.B;
      if (a >= m.points && a - b >= m.winBy) return 'A';
      if (b >= m.points && b - a >= m.winBy) return 'B';
      return null;
    },
    call: function (m) {
      var s = m.score[m.serving], r = m.score[OTHER[m.serving]];
      return (m.format === 'doubles' && m.scoring === 'sideout') ? s + ' - ' + r + ' - ' + m.serverNum : s + ' - ' + r;
    }
  };

  var TEAM = { A: { name: 'Lime', color: '#c6f432' }, B: { name: 'Coral', color: '#ff6b5a' } };
  var nameOf = function (m, slot) { return TEAM[slot[0]].name + (m.format === 'doubles' ? ' ' + slot[1] : ''); };
  var courtWord = function (c) { return c === 'R' ? 'right' : 'left'; };
  var opt = { format: 'doubles', scoring: R.scoring || 'sideout', points: R.points || 11 };
  var M, hist, log, over;

  function newMatch() {
    M = { format: opt.format, scoring: opt.scoring, points: opt.points, winBy: R.winBy || 2, startServer: R.startServer || 2, teamSlots: Rules.slotsOf(opt.format) };
    Rules.newGame(M, 'A');
    hist = []; log = []; over = null;
    drawCaller();
  }

  // court, seen from above: 13.41 x 6.10 m at 50 px/m; Team A (Lime) on the left facing +x, Team B (Coral) on the right
  var X0 = 75, Y0 = 37, S = 50, NET = X0 + 13.41 * S / 2, MID = Y0 + 6.10 * S / 2, KIT = 2.13 * S;
  // a team's right-hand service court as it faces the net: Lime = bottom half, Coral = top half
  var courtY = function (team, c) { var bottom = (team === 'A') === (c === 'R'); return bottom ? MID + 6.10 * S / 4 : MID - 6.10 * S / 4; };
  var depthX = function (team, d) { return team === 'A' ? NET - d * S : NET + d * S; };
  var DEPTH = { server: 7.15, serverPartner: 6.35, receiver: 6.35, receiverPartner: 2.55 };

  function drawCaller() {
    var m = M, svg = '', W = 13.41 * S, H = 6.10 * S;
    svg += '<defs><marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#ffd166"/></marker></defs>';
    svg += '<rect x="' + (X0 - 30) + '" y="' + (Y0 - 26) + '" width="' + (W + 60) + '" height="' + (H + 52) + '" rx="14" fill="#0d2a3f"/>';
    svg += '<rect x="' + X0 + '" y="' + Y0 + '" width="' + W + '" height="' + H + '" fill="#1d5f8c"/>';
    svg += '<rect x="' + (NET - KIT) + '" y="' + Y0 + '" width="' + KIT * 2 + '" height="' + H + '" fill="#2a77a8"/>';
    if (!over) {
      var team = m.serving, sc = Rules.serveCourt(m), rc = Rules.courtOf(m, Rules.receiver(m));
      var other = OTHER[team];
      // the server's court (whole half box) and the target service court (kitchen line to baseline)
      var bx = function (t, c, fromNet) {
        var y = courtY(t, c) - H / 4, x1 = depthX(t, fromNet), x2 = depthX(t, 6.705);
        return '<rect x="' + Math.min(x1, x2) + '" y="' + y + '" width="' + Math.abs(x2 - x1) + '" height="' + H / 2 + '" ';
      };
      svg += bx(team, sc, 2.13) + 'fill="' + TEAM[team].color + '" opacity="0.13"/>';
      svg += bx(other, rc, 2.13) + 'fill="#ffd166" opacity="0.16"/>';
    }
    var line = function (x1, y1, x2, y2, w) { return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="#fff" stroke-width="' + (w || 3) + '"/>'; };
    svg += '<rect x="' + X0 + '" y="' + Y0 + '" width="' + W + '" height="' + H + '" fill="none" stroke="#fff" stroke-width="3"/>';
    svg += line(NET - KIT, Y0, NET - KIT, Y0 + H) + line(NET + KIT, Y0, NET + KIT, Y0 + H);
    svg += line(X0, MID, NET - KIT, MID) + line(NET + KIT, MID, X0 + W, MID);
    svg += '<line x1="' + NET + '" y1="' + (Y0 - 12) + '" x2="' + NET + '" y2="' + (Y0 + H + 12) + '" stroke="#e8edf7" stroke-width="5" stroke-dasharray="2 3"/>';
    svg += '<text x="' + (NET - KIT / 2) + '" y="' + (Y0 + H + 20) + '" fill="#93a0bd" font-size="12" text-anchor="middle" font-family="Inter">kitchen</text>';
    svg += '<text x="' + (NET + KIT / 2) + '" y="' + (Y0 + H + 20) + '" fill="#93a0bd" font-size="12" text-anchor="middle" font-family="Inter">kitchen</text>';
    svg += '<text x="' + NET + '" y="' + (Y0 - 15) + '" fill="#93a0bd" font-size="12" text-anchor="middle" font-family="Inter">net</text>';
    // players
    var pos = {};
    ['A', 'B'].forEach(function (t) {
      m.teamSlots[t].forEach(function (slot) {
        var role = over ? 'receiverPartner' : Rules.roleOf(m, slot);
        var d = over ? 4.5 : DEPTH[role];
        var c = Rules.courtOf(m, slot);
        if (over && m.format === 'singles') c = 'R';
        pos[slot] = { x: depthX(t, d), y: courtY(t, c), role: role };
      });
    });
    if (!over) {
      var sv = pos[m.server], tgtC = Rules.courtOf(m, Rules.receiver(m)), tx = depthX(OTHER[m.serving], 4.6), ty = courtY(OTHER[m.serving], tgtC);
      var cx = (sv.x + tx) / 2, cy = (sv.y + ty) / 2 - 40;
      svg += '<path d="M' + (sv.x + (m.serving === 'A' ? 18 : -18)) + ' ' + sv.y + ' Q' + cx + ' ' + cy + ' ' + tx + ' ' + ty + '" fill="none" stroke="#ffd166" stroke-width="2.5" stroke-dasharray="7 6" marker-end="url(#arr)"/>';
    }
    var ROLE = { server: 'SERVER', receiver: 'RECEIVER', serverPartner: 'partner', receiverPartner: 'partner' };
    Object.keys(pos).forEach(function (slot) {
      var p = pos[slot], t = slot[0];
      var lab = m.format === 'doubles' ? slot[1] : '';
      svg += '<circle cx="' + p.x + '" cy="' + p.y + '" r="17" fill="' + TEAM[t].color + '" stroke="#070b16" stroke-width="3"/>';
      svg += '<text x="' + p.x + '" y="' + (p.y + 6) + '" fill="#0b1020" font-size="17" font-weight="800" text-anchor="middle" font-family="Barlow Condensed, Arial Narrow, sans-serif">' + lab + '</text>';
      if (!over) {
        var hot = p.role === 'server' || p.role === 'receiver';
        svg += '<text x="' + p.x + '" y="' + (p.y - 24) + '" fill="' + (hot ? '#fff' : '#93a0bd') + '" font-size="' + (hot ? 13 : 11) + '" font-weight="' + (hot ? 800 : 600) + '" text-anchor="middle" font-family="Inter" letter-spacing=".5">' + ROLE[p.role] + '</text>';
      }
      if (!over && slot === m.server) svg += '<circle cx="' + (p.x + (t === 'A' ? 14 : -14)) + '" cy="' + (p.y + 14) + '" r="6" fill="#e8ff6a" stroke="#070b16" stroke-width="1.5"/>';
    });
    $('courtSvg').innerHTML = svg;

    set('cScoreA', m.score.A); set('cScoreB', m.score.B);
    if (over) {
      set('cCall', 'GAME');
      set('cSub', 'Team ' + TEAM[over].name + ' wins ' + m.score[over] + ' - ' + m.score[OTHER[over]] + '.');
    } else {
      set('cCall', Rules.call(m));
      var sub = nameOf(m, m.server) + ' serves from the ' + courtWord(Rules.serveCourt(m)) + ' court to ' + nameOf(m, Rules.receiver(m)) + '.';
      if (m.format === 'doubles' && m.scoring === 'sideout') {
        sub += ' Server ' + m.serverNum + ' of 2.';
        if (log.length === 0 && m.serverNum === 2) sub += ' 0-0-2 start: the first team gets one server only.';
      } else if (m.format === 'singles') {
        sub += ' The server\'s score is ' + (m.score[m.serving] % 2 === 0 ? 'even: right' : 'odd: left') + ' court.';
      }
      set('cSub', sub);
    }
    $('cWinA').disabled = $('cWinB').disabled = !!over;
    $('cWinA').style.opacity = $('cWinB').style.opacity = over ? 0.4 : 1;
    $('cUndo').disabled = hist.length === 0;
    $('cLog').innerHTML = log.slice().reverse().map(function (l) { return '<li class="' + (l.ev ? 'ev' : '') + '"><b>' + esc(l.call) + '</b><span>' + esc(l.text) + '</span></li>'; }).join('');
  }

  function rally(w) {
    if (over) return;
    hist.push(JSON.stringify({ M: M, log: log }));
    var before = M.serving, server = nameOf(M, M.server);
    var callBefore = Rules.call(M);
    var r = Rules.rallyWon(M, w);
    var text;
    if (r.point && !r.sideOut) text = 'Point ' + TEAM[w].name + '. ' + server + ' serves again' + (r.swapped ? ' after switching sides with the partner.' : '.');
    else if (r.point && r.sideOut) text = 'Point ' + TEAM[w].name + ' and the serve (rally scoring).';
    else if (r.second) text = TEAM[before].name + ' loses the rally: no point, the second server ' + nameOf(M, M.server) + ' serves.';
    else text = TEAM[before].name + ' loses the rally: side out, ' + TEAM[w].name + ' serves.';
    log.push({ call: callBefore, text: text, ev: !!(r.sideOut || r.second) });
    var g = Rules.gameWinner(M);
    if (g) { over = g; log.push({ call: 'GAME', text: 'Team ' + TEAM[g].name + ' wins ' + M.score[g] + ' - ' + M.score[OTHER[g]] + '.', ev: true }); }
    drawCaller();
  }
  $('cWinA').onclick = function () { rally('A'); };
  $('cWinB').onclick = function () { rally('B'); };
  $('cUndo').onclick = function () {
    if (!hist.length) return;
    var h = JSON.parse(hist.pop()); M = h.M; log = h.log; over = Rules.gameWinner(M);
    drawCaller();
  };
  $('cReset').onclick = newMatch;
  var seg = function (id, onPick) {
    var el = $(id);
    el.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      el.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); });
      onPick(b.getAttribute('data-v'));
    });
    return el;
  };
  var pickSeg = function (id, v) { $(id).querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-v') === String(v)); }); };
  pickSeg('cScoring', opt.scoring); pickSeg('cPoints', opt.points);
  seg('cFormat', function (v) { opt.format = v; newMatch(); });
  seg('cScoring', function (v) { opt.scoring = v; newMatch(); });
  seg('cPoints', function (v) { opt.points = +v; newMatch(); });
  newMatch();

  /* ---------------------------------------------------------------- practice */
  var modes = P.modes || {}, ICON = { machine: '🎯', singles: '🧍', doubles: '👥' }, COL = { machine: 'gold', singles: 'blue', doubles: 'lime' };
  $('modesGrid').innerHTML = ['machine', 'singles', 'doubles'].filter(function (k) { return modes[k] && modes[k].enabled !== false; }).map(function (k) {
    var md = modes[k];
    return '<div class="panel pad feat panel--' + COL[k] + '"><div class="ico">' + ICON[k] + '</div><h3>' + esc(md.label) + '</h3><p>' + esc(md.desc) +
      (k === 'machine' ? ' ' + (P.drills || []).length + ' drills, ' + P.balls + ' balls each.' : ' Pick the NPC level, the points and the scoring.') + '</p></div>';
  }).join('');
  var lv = PB.levels || [];
  var bar = function (v, max, invert) { var p = Math.max(4, Math.min(100, (invert ? (max - v) / max : v / max) * 100)); return '<div class="bar"><i style="width:' + p.toFixed(0) + '%"></i></div>'; };
  $('levelsTbl').innerHTML = '<tr><th>Level</th><th>Rating</th><th>Reaction</th><th>Errors</th><th>Run speed</th><th>Power</th><th>Shot sense</th></tr>' + lv.map(function (l) {
    return '<tr><td><span class="lvl lvl-' + esc(l.id) + '">' + esc(l.label) + '</span></td><td class="n">' + l.rating.toFixed(2) + '</td>' +
      '<td class="n">' + l.reaction.toFixed(2) + ' s' + bar(l.reaction, 0.45, true) + '</td>' +
      '<td class="n">' + Math.round(l.error * 1000) / 10 + ' %' + bar(l.error, 0.2, true) + '</td>' +
      '<td class="n">' + l.speed.toFixed(1) + ' m/s' + bar(l.speed, 6.5) + '</td>' +
      '<td class="n">' + Math.round(l.power * 100) + ' %' + bar(l.power, 1) + '</td>' +
      '<td class="n">' + Math.round(l.smart * 100) + ' %' + bar(l.smart, 1) + '</td></tr>';
  }).join('');
  var tg = P.targets || {}, STAND = { baseline: 'Baseline', kitchen: 'Kitchen line', serve: 'Serve spot' };
  $('drillsTbl').innerHTML = '<tr><th>Drill</th><th>You stand</th><th>Target zone</th><th>Next ball</th></tr>' + (P.drills || []).map(function (d) {
    var z = tg[d.target] || {};
    return '<tr><td><b>' + esc(d.label) + '</b></td><td>' + esc(STAND[d.stand] || d.stand) + '</td><td>' + esc(z.label || d.target) +
      ' <span class="mini">(' + z.yMin + '-' + z.yMax + ' m from the net)</span></td><td class="n">' + (d.serveOnly ? 'you serve' : (d.interval || 2.6) + ' s') + '</td></tr>';
  }).join('');

  /* ---------------------------------------------------------------- matches + prize calculator */
  $('matchRewards').innerHTML = '<dt>Win</dt><dd>' + rewardText(MR.win) + ' each</dd><dt>Lose</dt><dd>' + rewardText(MR.lose) + ' each</dd>' +
    '<dt>Paid when</dt><dd>' + (MR.vsCpu ? 'any match' : 'both teams have a human player') + ', at least ' + MR.minRallies + ' rallies</dd>' +
    '<dt>Once per</dt><dd>' + dur(MR.cooldown) + ' per character</dd>';
  var sizes = T.sizes || [4, 8, 16];
  $('tSize').innerHTML = sizes.map(function (s) { return '<option value="' + s + '"' + (s === T.defaultSize ? ' selected' : '') + '>' + s + ' entries</option>'; }).join('');
  $('tFee').value = T.entryFee || 1000;
  function prize() {
    var doubles = $('tFormat').value === 'doubles', size = +$('tSize').value, per = doubles ? 2 : 1;
    var maxH = size * per, humans = Math.max(0, Math.min(maxH, Math.floor(+$('tHumans').value || 0))), fee = Math.max(0, +$('tFee').value || 0);
    if (+$('tHumans').value > maxH) $('tHumans').value = maxH;
    var pool = humans * fee, rounds = Math.round(Math.log(size) / Math.log(2));
    set('tPool', money(pool));
    var cpu = maxH - humans;
    set('tInfo', size + ' ' + (doubles ? 'teams' : 'players') + ', ' + rounds + ' rounds, ' + (size - 1) + ' matches; the final is best of ' + T.finalGames + '. ' +
      (cpu > 0 ? (T.cpuFill ? cpu + ' CPU player' + (cpu > 1 ? 's fill' : ' fills') + ' the empty spots.' : cpu + ' spots stay empty (byes).') : 'Full bracket.'));
    var paid = humans >= (TR.minHumans || 2);
    var rows = [['1st', split[0], TR['1']], ['2nd', split[1], TR['2']], ['3rd-4th (each)', split[2] / 2, TR['3']]];
    var html = '<tr><th>Place</th><th>From the pool</th><th>Reward</th></tr>';
    rows.forEach(function (r) {
      var amount = Math.floor(pool * r[1]);
      var each = doubles ? ' <span class="mini">(' + money(Math.floor(amount / 2)) + ' each of 2)</span>' : '';
      html += '<tr><td><b>' + r[0] + '</b></td><td class="n">' + money(amount) + each + '</td><td>' + (paid ? rewardText(r[2]) : '<span class="mini">no: fewer than ' + TR.minHumans + ' players</span>') + '</td></tr>';
    });
    html += '<tr><td><b>Played a match</b></td><td class="n">-</td><td>' + (paid ? rewardText(TR.participation) : '-') + '</td></tr>';
    $('tTable').innerHTML = html;
  }
  ['tFormat', 'tSize', 'tHumans', 'tFee'].forEach(function (id) { $(id).addEventListener('input', prize); });
  prize();

  /* ---------------------------------------------------------------- rating calculator */
  var won = 1;
  seg('rWon', function (v) { won = +v; rate(); });
  function rate() {
    var me = (+$('rMe').value || 3.5) * RK.eloPerPoint, opp = (+$('rOpp').value || 3.5) * RK.eloPerPoint;
    var n = Math.max(0, +$('rMatches').value || 0), diff = Math.max(0, +$('rDiff').value || 0);
    var exp = 1 / (1 + Math.pow(10, (opp - me) / 400));
    var k = n < RK.provisional ? RK.kProvisional : RK.k;
    var margin = RK.marginBonus ? 1 + Math.min(0.5, diff / 22) : 1;
    var after = Math.max(100, me + k * (won - exp) * margin);
    var d = disp(after) - disp(me);
    set('rNew', disp(after).toFixed(2));
    $('rNew').className = 'big-num' + (d < 0 ? ' down' : '');
    set('rDelta', (d >= 0 ? '+' : '') + d.toFixed(2) + ' (' + (after - me >= 0 ? '+' : '') + Math.round(after - me) + ' Elo)');
    set('rExp', Math.round(exp * 100) + '%');
    set('rWhy', 'K ' + k + (n < RK.provisional ? ' (one of your first ' + RK.provisional + ' matches)' : '') + ' × (' + won + ' − ' + exp.toFixed(2) + ')' +
      (RK.marginBonus ? ' × margin ' + margin.toFixed(2) : '') + ' = ' + (after - me >= 0 ? '+' : '') + (after - me).toFixed(1) + ' Elo. The rating is Elo ÷ ' + RK.eloPerPoint + '. In doubles each team counts as the average of its two players.');
  }
  ['rMe', 'rOpp', 'rMatches', 'rDiff'].forEach(function (id) { $(id).addEventListener('input', rate); });
  rate();

  /* ---------------------------------------------------------------- slow-mo + broadcast */
  var SM = PB.slowmo || {}, trg = SM.triggers || {}, tt = SM.titles || {};
  var TRG = [['matchPoint', 'Match point', 'the rally that wins the match (always plays)'], ['gamePoint', 'Game point', 'the rally that wins a game'],
    ['ace', 'Ace', 'a serve nobody touched'], ['smashWinner', 'Smash winner', 'a smash nobody returned'],
    ['longRally', 'Epic rally', 'a rally of ' + (trg.longRally || 12) + '+ shots that ends with a winner'], ['winner', 'Any winner', 'every clean winner (many scenes)']];
  $('smTbl').innerHTML = '<tr><th>Moment</th><th>Title card</th><th></th></tr>' + TRG.map(function (t) {
    var on = !!trg[t[0]];
    return '<tr><td><b>' + t[1] + '</b><br><span class="mini">' + esc(t[2]) + '</span></td><td><code>' + esc(tt[t[0]] || tt.replay || '') + '</code></td><td><span class="pill ' + (on ? 'pill--on">on' : 'pill--off">off') + '</span></td></tr>';
  }).join('');
  $('smKv').innerHTML = '<dt>Speed</dt><dd>' + SM.speed + ' (' + (1 / SM.speed).toFixed(1) + 'x slower)' + (SM.worldSlow ? ', the whole world slows down' : '') + '</dd>' +
    '<dt>Longest replay</dt><dd>' + SM.maxTime + ' s</dd><dt>Between replays</dt><dd>' + SM.cooldown + ' s per match</dd>' +
    '<dt>Who sees it</dt><dd>the players and everyone on foot within ' + SM.spectatorRange + ' m</dd>';
  var BC = PB.broadcast || {};
  $('camTbl').innerHTML = '<tr><th>Camera</th><th>Field of view</th></tr>' + (BC.cameras || []).map(function (c) {
    return '<tr><td><b>' + esc(c.label) + '</b> <span class="mini">(' + esc(c.key) + ')</span></td><td class="n">' + c.fov + '°</td></tr>';
  }).join('');
  $('tvKeys').innerHTML = (BC.keyHints || []).map(function (h) { return '<kbd>' + esc(h[0]) + '</kbd> ' + esc(h[1]); }).join(' &nbsp;·&nbsp; ');

  /* ---------------------------------------------------------------- paddles */
  $('paddles').innerHTML = (PB.paddles || []).map(function (p) {
    return '<div class="pcard">' + (p.tag ? '<span class="tg">' + esc(p.tag) + '</span>' : '') +
      '<img src="img/paddle_' + esc(p.key) + '.webp" alt="' + esc(p.label) + '" loading="lazy" width="212" height="474">' +
      '<b>' + esc(p.label) + '</b><small>' + esc(p.desc || '') + '</small><small class="lime">' + (p.price ? money(p.price) : 'Free') + '</small></div>';
  }).join('');

  /* ---------------------------------------------------------------- commands */
  var cmds = [
    [CM.admin, 'admin', 'The court editor: courts, scoreboard, paddle stand, coach, NPCs, tournaments (' + CM.adminFocusKey + ' = back to the editor after walking).'],
    ['pickleballcourts', 'admin', 'Lists the courts in the console.'],
    [CM.ranking, 'everyone', 'The ranking and your profile, anywhere.'],
    [CM.tv, 'everyone', 'Watch the nearest live match (broadcast view), or stop watching.'],
    [CM.leave, 'everyone', 'Leave the lobby or forfeit the match.'],
    ['picklestats', 'everyone', 'F8: the courts, props and NPCs your client has built right now.'],
    [CM.reset, 'everyone', 'Closes every pickleball window if something gets stuck.']
  ];
  $('cmdTbl').innerHTML = '<tr><th>Command</th><th>Who</th><th>What</th></tr>' + cmds.map(function (c) {
    return '<tr><td><code>/' + esc(c[0]) + '</code></td><td>' + c[1] + '</td><td>' + esc(c[2]) + '</td></tr>';
  }).join('');

  /* ---------------------------------------------------------------- install checklist (remembered) */
  var KEY = 'rklpickleball.steps';
  var done = {};
  try { done = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { done = {}; }
  document.querySelectorAll('#steps li').forEach(function (li) {
    var k = li.getAttribute('data-k');
    if (done[k]) li.classList.add('done');
    li.addEventListener('click', function (e) {
      if (e.target.closest('pre, a, code')) return;
      li.classList.toggle('done'); done[k] = li.classList.contains('done');
      try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (err) { /* private mode */ }
    });
  });

  /* ---------------------------------------------------------------- settings builder */
  var lvOpts = lv.map(function (l) { return [l.id, l.label]; });
  var firstMoney = function (list) { for (var i = 0; i < (list || []).length; i++) if (list[i].money != null) return list[i].money; return 0; };
  var SR = SM.triggers || {};
  var groups = [
    { t: 'Game rules', c: 'lime', f: 'shared', items: [
      ['Config.Rules.points', 'Games to', 'sel', R.points, [[11, '11'], [15, '15'], [21, '21']]],
      ['Config.Rules.games', 'Best of', 'sel', R.games, [[1, '1 game'], [3, '3 games'], [5, '5 games']]],
      ['Config.Rules.scoring', 'Scoring', 'sel', R.scoring, [['sideout', 'Side-out (classic)'], ['rally', 'Rally']]],
      ['Config.Rules.serveTime', 'Serve clock (s)', 'num', R.serveTime],
      ['Config.Rules.serveTimeout', 'When the clock runs out', 'sel', R.serveTimeout, [['auto', 'A soft serve is hit for you'], ['fault', 'Fault']]],
      ['Config.Rules.positioning', 'Before each serve', 'sel', R.positioning, [['teleport', 'Put players on their spots'], ['none', 'Players walk there']]],
      ['Config.Rules.kitchenRule', 'Kitchen rule', 'bool', R.kitchenRule],
      ['Config.Rules.twoBounceRule', 'Two-bounce rule', 'bool', R.twoBounceRule],
      ['Config.Rules.footFault', 'Foot faults', 'bool', R.footFault],
      ['Config.Rules.wrongReceiver', 'Wrong receiver', 'bool', R.wrongReceiver],
      ['Config.Rules.switchEnds', 'Switch ends', 'bool', R.switchEnds]
    ] },
    { t: 'Server and practice', c: 'blue', f: 'shared', items: [
      ['Config.Framework', 'Framework', 'sel', PB.framework, [['auto', 'Find it by itself'], ['esx', 'ESX'], ['qb', 'QBCore'], ['qbx', 'Qbox'], ['none', 'Standalone']]],
      ['Config.Interaction', 'Join a court with', 'sel', PB.interaction, [['both', 'E prompt + ox_target'], ['key', 'E prompt only'], ['target', 'ox_target only']]],
      ['Config.StreamDistance', 'Courts show within (m)', 'num', PB.streamDistance],
      ['Config.Practice.idleTimeout', 'NPC practice ends after (s idle)', 'num', P.idleTimeout],
      ['Config.Practice.allowFriends', 'Friends may join a practice', 'bool', P.allowFriends],
      ['Config.CPU.rated', 'Matches with NPCs are rated', 'bool', (PB.cpu || {}).rated]
    ] },
    { t: 'Tournaments', c: 'gold', f: 'shared', items: [
      ['Config.Tournament.allowPlayers', 'Players may create them', 'bool', T.allowPlayers],
      ['Config.Tournament.defaultSize', 'Default bracket', 'sel', T.defaultSize, sizes.map(function (s) { return [s, s + ' entries']; })],
      ['Config.Tournament.registration', 'Registration (s)', 'num', T.registration],
      ['Config.Tournament.entryFee', 'Default entry fee', 'num', T.entryFee],
      ['Config.Tournament.feeAccount', 'Fee paid from', 'sel', T.feeAccount, [['money', 'Cash'], ['bank', 'Bank']]],
      ['Config.Tournament.cpuFill', 'Fill empty spots with CPU', 'bool', T.cpuFill],
      ['Config.Tournament.cpuLevel', 'CPU level', 'sel', T.cpuLevel, lvOpts],
      ['Config.Tournament.finalGames', 'Final: best of', 'sel', T.finalGames, [[1, '1'], [3, '3'], [5, '5']]],
      ['Config.Tournament.noShow', 'Walkover after (s)', 'num', T.noShow]
    ] },
    { t: 'Ranking and replays', c: 'coral', f: 'shared', items: [
      ['Config.Ranking.k', 'K (rating speed)', 'num', RK.k],
      ['Config.Ranking.kProvisional', 'K in the first matches', 'num', RK.kProvisional],
      ['Config.Ranking.provisional', 'First matches (count)', 'num', RK.provisional],
      ['Config.Ranking.marginBonus', 'Bigger wins count more', 'bool', RK.marginBonus],
      ['Config.SlowMo.enabled', 'Slow-mo replays', 'bool', true],
      ['Config.SlowMo.speed', 'Replay speed (0.22 = 4.5x slower)', 'num', SM.speed],
      ['Config.SlowMo.cooldown', 'Seconds between replays', 'num', SM.cooldown],
      ['Config.SlowMo.triggers.longRally', 'Epic rally from (shots, 0 = off)', 'num', SR.longRally],
      ['Config.SlowMo.triggers.winner', 'Replay every clean winner', 'bool', SR.winner],
      ['Config.SlowMo.worldSlow', 'Slow the whole world', 'bool', SM.worldSlow]
    ] },
    { t: 'Pro shop prices', c: 'gold', f: 'shared', items: [
      ['Config.PaddleShop.enabled', 'Paddle stand + own paddles', 'bool', true],
      ['Config.PaddleShop.account', 'Prices paid from', 'sel', (PB.shop || {}).account, [['money', 'Cash'], ['bank', 'Bank']]]
    ].concat((PB.paddles || []).map(function (p) { return ['price:' + p.key, p.label + ' ($, 0 = free)', 'num', p.price || 0]; })) },
    { t: 'Rewards and admins', c: 'lime', f: 'server', items: [
      ['ServerConfig.MatchRewards.win', 'Casual win ($ each)', 'money', firstMoney(MR.win)],
      ['ServerConfig.MatchRewards.lose', 'Casual loss ($ each)', 'money', firstMoney(MR.lose)],
      ['ServerConfig.MatchRewards.vsCpu', 'Pay matches against NPCs', 'bool', MR.vsCpu],
      ['ServerConfig.MatchRewards.minRallies', 'Fewest rallies for a reward', 'num', MR.minRallies],
      ['ServerConfig.MatchRewards.cooldown', 'Paid once per (s)', 'num', MR.cooldown],
      ['ServerConfig.TournamentRewards[1]', 'Tournament 1st ($)', 'money', firstMoney(TR['1'])],
      ['ServerConfig.TournamentRewards[2]', 'Tournament 2nd ($)', 'money', firstMoney(TR['2'])],
      ['ServerConfig.TournamentRewards[3]', 'Semi-finalists ($ each)', 'money', firstMoney(TR['3'])],
      ['ServerConfig.TournamentRewards.participation', 'Everyone who played ($)', 'money', firstMoney(TR.participation)],
      ['ServerConfig.AdminAce', 'Admin ace', 'text', (PB.admin || {}).ace],
      ['ServerConfig.AdminGroups', 'Admin groups (comma list)', 'list', ((PB.admin || {}).groups || []).join(', ')]
    ] }
  ];
  var SKEY = 'rklpickleball.settings', saved = {};
  try { saved = JSON.parse(localStorage.getItem(SKEY) || '{}') || {}; } catch (e) { saved = {}; }
  var allItems = [];
  $('sbGroups').innerHTML = groups.map(function (g, gi) {
    return '<div class="panel pad panel--' + g.c + '"><h3>' + esc(g.t) + '</h3>' + g.items.map(function (it, ii) {
      var id = 'sb_' + gi + '_' + ii, path = it[0], type = it[2], def = it[3];
      allItems.push({ id: id, path: path, type: type, def: def, file: g.f });
      var v = saved.hasOwnProperty(path) ? saved[path] : def;
      if (type === 'bool') return '<div class="field field--check"><input type="checkbox" id="' + id + '"' + (v ? ' checked' : '') + '><label for="' + id + '">' + esc(it[1]) + '</label></div>';
      var inp;
      if (type === 'sel') inp = '<select id="' + id + '">' + it[4].map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(v) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>';
      else if (type === 'text' || type === 'list') inp = '<input type="text" id="' + id + '" value="' + esc(v) + '">';
      else inp = '<input type="number" id="' + id + '" value="' + esc(v) + '" min="0" step="any">';
      return '<div class="field"><label for="' + id + '">' + esc(it[1]) + '</label>' + inp + '</div>';
    }).join('') + '</div>';
  }).join('');
  var lua = function (v) {
    if (typeof v === 'boolean') return v ? 'true' : 'false';
    if (typeof v === 'number') return String(v);
    return "'" + String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
  };
  function build() {
    var shared = [], server = [], prices = [], store = {};
    allItems.forEach(function (it) {
      var el = $(it.id), v;
      if (it.type === 'bool') v = el.checked;
      else if (it.type === 'num' || it.type === 'money') { v = parseFloat(el.value); if (isNaN(v) || v < 0) v = it.def; }
      else if (it.type === 'sel') { v = el.value; if (typeof it.def === 'number') v = +v; }
      else v = el.value.trim();
      if (String(v) === String(it.def)) return;
      store[it.path] = v;
      var out = it.file === 'server' ? server : shared;
      if (it.path.indexOf('price:') === 0) { prices.push(it.path.slice(6) + ' = ' + Math.round(v)); return; }
      if (it.type === 'money') out.push(it.path + ' = ' + (v > 0 ? '{ { money = ' + Math.round(v) + ' } }' : '{}'));
      else if (it.type === 'list') out.push(it.path + ' = { ' + v.split(',').map(function (s) { return s.trim(); }).filter(Boolean).map(lua).join(', ') + ' }');
      else out.push(it.path + ' = ' + lua(v));
    });
    if (prices.length) {
      shared.push('local pbPrices = { ' + prices.join(', ') + ' }');
      shared.push('for _, p in ipairs(Config.PaddleShop.paddles) do');
      shared.push('    if pbPrices[p.key] then p.price = pbPrices[p.key] end');
      shared.push('end');
    }
    $('sbShared').textContent = shared.length ? '-- my settings (from the guide\'s settings builder)\n' + shared.join('\n') : '-- nothing changed yet';
    $('sbServer').textContent = server.length ? '-- my settings (from the guide\'s settings builder)\n' + server.join('\n') : '-- nothing changed yet';
    try { localStorage.setItem(SKEY, JSON.stringify(store)); } catch (e) { /* private mode */ }
  }
  $('sbGroups').addEventListener('input', build);
  $('sbGroups').addEventListener('change', build);
  $('sbReset').onclick = function () {
    allItems.forEach(function (it) {
      var el = $(it.id);
      if (it.type === 'bool') el.checked = !!it.def; else el.value = it.def;
    });
    build();
  };
  build();

  document.querySelectorAll('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var txt = $(b.getAttribute('data-copy')).textContent;
      var ok = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy'; }, 1400); };
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(ok, function () {});
      else { var t = document.createElement('textarea'); t.value = txt; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); ok(); }
    });
  });

  /* ---------------------------------------------------------------- changelog (the release README's "What's new") */
  var md = function (s) {
    return esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>');
  };
  var renderNews = function (list) {
    var html = '';
    list.forEach(function (n) {
      var items = [];
      n.md.split('\n').forEach(function (line) {
        if (/^- /.test(line)) items.push(line.slice(2));
        else if (items.length) items[items.length - 1] += ' ' + line.trim();
      });
      html += '<h3>' + esc(n.ver) + '</h3><ul>' + items.map(function (i) { return '<li>' + md(i) + '</li>'; }).join('') + '</ul>';
    });
    $('news').insertAdjacentHTML('beforeend', html);
  };
  fetch('assets/news.json').then(function (r) { return r.json(); }).then(renderNews).catch(function () {
    $('news').insertAdjacentHTML('beforeend', '<p class="mini">See the README inside the download.</p>');
  });

  /* ---------------------------------------------------------------- nav highlight */
  var links = {};
  document.querySelectorAll('#nav a').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        Object.keys(links).forEach(function (k) { links[k].classList.toggle('on', k === e.target.id); });
        var a = links[e.target.id];
        if (a && a.scrollIntoView && window.innerWidth < 980) a.parentNode.scrollLeft = a.offsetLeft - 40;
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('section.sec').forEach(function (s) { io.observe(s); });
  }
})();

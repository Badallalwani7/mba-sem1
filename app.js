(function () {
  var D = window.DATA || { subjects: [] };
  var app = document.getElementById('app');
  var nav = document.getElementById('subnav');

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function txt(v) {
    if (v == null) return '';
    if (typeof v === 'object') {
      if (Array.isArray(v)) return v.map(txt).join(' · ');
      return Object.keys(v).map(function (k) { return txt(v[k]); }).join(' — ');
    }
    return String(v);
  }
  function inl(s) {
    return esc(txt(s)).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
  }
  function arr(a) { return Array.isArray(a) ? a : a == null ? [] : [a]; }

  var store = {
    get: function (k) { try { return JSON.parse(localStorage.getItem('mba1:' + k) || '{}'); } catch (e) { return {}; } },
    set: function (k, v) { try { localStorage.setItem('mba1:' + k, JSON.stringify(v)); } catch (e) {} }
  };

  function blocks(bs) {
    if (!bs) return '';
    if (typeof bs === 'string') bs = [{ t: 'p', x: bs }];
    return '<div class="blk">' + arr(bs).map(function (b) {
      if (typeof b === 'string') return '<p>' + inl(b) + '</p>';
      switch (b.t) {
        case 'h': return '<h4>' + inl(b.x) + '</h4>';
        case 'ul': return '<ul>' + arr(b.items).map(function (i) { return '<li>' + inl(i) + '</li>'; }).join('') + '</ul>';
        case 'ol': return '<ol>' + arr(b.items).map(function (i) { return '<li>' + inl(i) + '</li>'; }).join('') + '</ol>';
        case 'table':
          return '<div class="tw"><table>' +
            (b.head ? '<tr>' + arr(b.head).map(function (h) { return '<th>' + inl(h) + '</th>'; }).join('') + '</tr>' : '') +
            arr(b.rows).map(function (r) { return '<tr>' + arr(r).map(function (c) { return '<td>' + inl(c) + '</td>'; }).join('') + '</tr>'; }).join('') +
            '</table></div>';
        case 'flow': return flow(b.steps, b.title);
        case 'tree':
          return '<div class="tree">' + '<div class="ft">' + inl(b.title || b.root) + '</div><dl>' +
            arr(b.children).map(function (c) {
              if (typeof c === 'string') return '<dt>' + inl(c) + '</dt>';
              return '<dt>' + inl(c.x) + '</dt>' + (arr(c.sub).length ? '<dd>' + arr(c.sub).map(inl).join(' · ') + '</dd>' : '');
            }).join('') + '</dl></div>';
        case 'formula': return '<div class="formula">' + esc(txt(b.x)) + '</div>';
        case 'tip': return '<div class="tip">' + inl(b.x) + '</div>';
        case 'diagram': return '<div class="dia">' + inl(b.x) + '</div>';
        default: return b.x ? '<p>' + inl(b.x) + '</p>' : (b.items ? '<ul>' + arr(b.items).map(function (i) { return '<li>' + inl(i) + '</li>'; }).join('') + '</ul>' : '');
      }
    }).join('') + '</div>';
  }
  function flow(steps, title) {
    if (!arr(steps).length) return '';
    return '<div class="flow">' + (title ? '<div class="ft">' + inl(title) + '</div>' : '') + '<ol>' +
      arr(steps).map(function (s) { return '<li><span>' + inl(s) + '</span></li>'; }).join('') + '</ol></div>';
  }

  function sub(id) { return D.subjects.filter(function (s) { return s.id === id; })[0]; }
  function topicCount(s) { return arr(s.units).reduce(function (n, u) { return n + arr(u.topics).length; }, 0); }
  function progress(s) {
    var d = store.get(s.id), total = topicCount(s) + arr(s.pyq).length, done = 0;
    Object.keys(d).forEach(function (k) { if (d[k]) done++; });
    return total ? Math.min(100, Math.round(100 * done / total)) : 0;
  }
  function stars(n) { n = +n || 0; return n >= 3 ? '<span class="tag must">must know</span>' : n === 2 ? '<span class="tag">important</span>' : ''; }
  function srcBadge(q) {
    var label = esc(q.src || 'Standard question');
    if (q.verified) {
      var inner = '✓ ' + label;
      return /^https?:\/\//.test(q.url || '') ? '<a class="badge ok" href="' + esc(q.url) + '" target="_blank" rel="noopener">' + inner + ' ↗</a>' : '<span class="badge ok">' + inner + '</span>';
    }
    return '<span class="badge">' + label + '</span>';
  }
  function kindBadge(k) {
    if (!k) return '';
    return '<span class="badge ' + (k === 'numerical' ? 'num' : '') + '">' + esc(k) + '</span>';
  }

  /* ---------- pages ---------- */
  var ICON = { ms101: '🧠', ms102: '🧭', ms103: '📒', ms104: '📈', ms105: '💻', ms106: '🔢', ms107: '⚖️', ms108: '🌏' };
  var HUE = { ms101: 265, ms102: 200, ms103: 150, ms104: 22, ms105: 222, ms106: 330, ms107: 42, ms108: 176 };
  function hue(h) { document.body.style.setProperty('--h', h); }
  function crumb(parts) {
    var brand = document.querySelector('.brand');
    if (!parts.length) { brand.style.display = ''; nav.innerHTML = ''; return; }
    brand.style.display = 'none';
    var back = null; parts.forEach(function (p) { if (p[1]) back = p; });
    nav.innerHTML = (back ? '<a class="back" href="' + back[1] + '">‹ ' + esc(back[0]) + '</a>' : '');
  }

  function choice(href, icon, title, sub, cls) {
    return '<a class="choice ' + (cls || '') + '"' + (href ? ' href="' + href + '"' : '') + '><span class="ci">' + icon + '</span><span class="ct"><b>' + inl(title) + '</b>' + (sub ? '<small>' + inl(sub) + '</small>' : '') + '</span><span class="go">›</span></a>';
  }
  function acc(title, body, open) { return body ? '<details class="acc"' + (open ? ' open' : '') + '><summary>' + esc(title) + '</summary><div class="in">' + body + '</div></details>' : ''; }
  function page(title, sub, body) { app.innerHTML = '<div class="ph"><h1>' + esc(title) + '</h1>' + (sub ? '<p>' + inl(sub) + '</p>' : '') + '</div>' + body; }

  function home() {
    hue(168); crumb([]);
    var h = '<div class="ph home"><h1>Pick a subject</h1><button id="sbtn" class="ghost">Search</button></div>' +
      '<div id="sbox" hidden><input class="search" id="s" type="search" placeholder="Search any topic or question…" autocomplete="off"><div class="hits" id="hits"></div></div><div class="tiles">';
    D.subjects.forEach(function (s) {
      var p = s.pending ? 0 : progress(s);
      h += '<a class="tile" style="--h:' + HUE[s.id] + '" href="#/' + s.id + '"><span class="ti">' + ICON[s.id] + '</span><b>' + esc(s.short) + '</b><small>' + esc(s.title) + '</small>' +
        (s.pending ? '<em>being prepared</em>' : '<div class="bar"><i style="width:' + p + '%"></i></div>') + '</a>';
    });
    app.innerHTML = h + '</div>';
    var box = document.getElementById('sbox'), inp = document.getElementById('s'), hits = document.getElementById('hits');
    document.getElementById('sbtn').onclick = function () { box.hidden = !box.hidden; if (!box.hidden) inp.focus(); };
    inp.addEventListener('input', function () {
      var t = inp.value.trim().toLowerCase(), out = [];
      if (t.length < 3) { hits.innerHTML = ''; return; }
      D.subjects.forEach(function (s) {
        arr(s.units).forEach(function (u) {
          arr(u.topics).forEach(function (tp, i) {
            if (out.length < 20 && (tp.name || '').toLowerCase().indexOf(t) > -1)
              out.push('<a href="#/' + s.id + '/notes/t-' + u.no + '-' + i + '">' + esc(tp.name) + '<small>' + esc(s.short) + ' · Notes · Unit ' + esc(u.no) + '</small></a>');
          });
        });
        arr(s.pyq).forEach(function (q, i) {
          if (out.length < 20 && (q.q || '').toLowerCase().indexOf(t) > -1)
            out.push('<a href="#/' + s.id + '/pyq/q-' + i + '">' + esc(q.q) + '<small>' + esc(s.short) + ' · Solved question</small></a>');
        });
      });
      hits.innerHTML = out.join('') || '<div class="note">Nothing found.</div>';
    });
  }

  function menu(s) {
    var b = '#/' + s.id + '/', np = arr(s.predict).length, nq = arr(s.pyq).length, soon = 'Being prepared…';
    page(ICON[s.id] + ' ' + s.title, s.code + ' · 70 marks · pass at 28',
      '<div class="choices">' +
      choice(b + 'reels', '⚡', 'Reels', 'Swipe-up cheat cards — ' + reelCards(s).length + ' cards') +
      (np ? choice(b + 'predict', '🔥', 'Most likely questions', np + ' predictions with answers') : choice('', '🔥', 'Most likely questions', soon, 'off')) +
      (s.rdvv && arr(s.rdvv.papers).length ? choice(b + 'papers', '📄', 'Real RDVV papers', arr(s.rdvv.papers).length + ' past papers, year by year') : '') +
      choice(b + 'notes', '📚', 'Notes', topicCount(s) + ' topics across ' + arr(s.units).length + ' units') +
      (nq ? choice(b + 'pyq', '📝', 'Solved questions', nq + ' questions with model answers') : choice('', '📝', 'Solved questions', soon, 'off')) +
      (s.cram && s.cram.sheet ? choice(b + 'cram', '🌙', 'Night-before sheet', 'Everything to memorise on one page') : choice('', '🌙', 'Night-before sheet', soon, 'off')) +
      '</div>');
  }

  function start(s) {
    var p = s.pattern || {}, pat = '<p><b>' + inl(p.summary) + '</b></p>';
    if (arr(p.rows).length) pat += '<div class="tw"><table><tr><th>Part</th><th>Marks</th><th>How many</th><th>Length to write</th><th>Time</th></tr>' +
      arr(p.rows).map(function (r) { return '<tr><td>' + inl(r.part) + '</td><td>' + inl(r.marks) + '</td><td>' + inl(r.count) + '</td><td>' + inl(r.words) + '</td><td>' + inl(r.time) + '</td></tr>'; }).join('') + '</table></div>';
    if (arr(p.notes).length) pat += '<ul>' + arr(p.notes).map(function (n) { return '<li>' + inl(n) + '</li>'; }).join('') + '</ul>';
    if (p.confidence) pat += '<p class="note">How sure: ' + inl(p.confidence) + '</p>';
    var src = '<p>' + inl(s.researchNote || '') + '</p>' + (arr(s.sources).length ? '<ul>' + arr(s.sources).map(function (x) {
      var l = /^https?:\/\//.test(x.url || '') ? '<a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + inl(x.label) + '</a>' : inl(x.label);
      return '<li>' + l + (x.what ? ' — <span class="note">' + inl(x.what) + '</span>' : '') + '</li>';
    }).join('') + '</ul>' : '');
    page('Start here', '',
      acc('Do these first to pass', arr(s.passFirst).length ? '<ol class="rem">' + arr(s.passFirst).map(function (x) { return '<li>' + inl(x) + '</li>'; }).join('') + '</ol>' : '', true) +
      acc('Paper pattern and answer length', pat) +
      acc('How to write a full-marks answer', blocks(s.answerRecipe)) +
      acc('Study plan', arr(s.plan).length ? '<div class="tw"><table class="plan">' + arr(s.plan).map(function (x) { return '<tr><td>' + inl(x.slot) + '</td><td>' + inl(x.do) + '</td></tr>'; }).join('') + '</table></div>' : '') +
      acc('Which units matter most', arr(s.unitWeight).length ? '<div class="tw"><table>' + arr(s.unitWeight).map(function (x) {
        return '<tr><td><b>Unit ' + inl(x.unit) + '</b></td><td><span class="badge ' + (x.priority === 'high' ? 'hot' : '') + '">' + inl(x.priority) + '</span></td><td>' + inl(x.why) + '</td></tr>';
      }).join('') + '</table></div>' : '') +
      acc('Where this comes from', src));
  }

  function notes(s, arg) {
    var d = store.get(s.id), m = /^t-(\w+)-(\d+)$/.exec(arg || ''), uno = m ? m[1] : arg;
    var u = arr(s.units).filter(function (x) { return String(x.no) === String(uno); })[0];
    if (!u) {
      page('Notes', 'Choose a unit', '<div class="choices">' + arr(s.units).map(function (x) {
        var done = arr(x.topics).filter(function (t, i) { return d['t:' + x.no + ':' + i]; }).length;
        return choice('#/' + s.id + '/notes/' + x.no, '<b class="num">' + esc(x.no) + '</b>', x.title || 'Unit ' + x.no, arr(x.topics).length + ' topics · ' + done + ' done' + (x.priority === 'high' ? ' · **high priority**' : ''));
      }).join('') + '</div>');
      return;
    }
    var h = acc('Unit in 30 seconds', '<p>' + inl(u.gist) + '</p><p class="syl">' + inl(u.syllabus) + '</p>');
    arr(u.topics).forEach(function (t, i) {
      var k = 't:' + u.no + ':' + i;
      h += '<details class="acc topic' + (d[k] ? ' done' : '') + '" id="t-' + esc(u.no) + '-' + i + '"><summary>' + esc(t.name) + ' ' + stars(t.star) + (t.isNew ? '<span class="badge new">new</span>' : '') + '</summary><div class="in">' +
        blocks(t.blocks) + '<div class="acts"><label class="chk"><input type="checkbox" data-k="' + k + '"' + (d[k] ? ' checked' : '') + '> Done</label>' + askBtn('t', u.no + ':' + i) + '</div></div></details>';
    });
    h += acc('Memorise from this unit', arr(u.remember).length ? '<ul class="rem">' + arr(u.remember).map(function (x) { return '<li>' + inl(x) + '</li>'; }).join('') + '</ul>' : '');
    page('Unit ' + u.no, u.title || '', h);
    bindChecks(s, app);
  }

  function qmeta(q) {
    return '<span class="qm">Unit ' + esc(q.unit) + (q.marks ? ' · ' + esc(q.marks) + ' marks' : '') + (q.kind === 'numerical' ? ' · numerical' : '') + (q.verified ? ' · <span class="okc">✓ ' + esc(q.src) + '</span>' : '') + '</span>';
  }
  function answerBody(q) {
    return (q.length ? '<div class="len">Write: ' + inl(q.length) + '</div>' : '') + (q.repeats ? '<p class="rep">Repeats: ' + inl(q.repeats) + '</p>' : '') +
      flow(q.skeleton, 'Answer flow') + blocks(q.answer) + (q.theory ? '<details class="acc"><summary>If asked as theory</summary><div class="in">' + blocks(q.theory) + '</div></details>' : '') +
      (q.verified && /^https?:\/\//.test(q.url || '') ? '<p class="note"><a href="' + esc(q.url) + '" target="_blank" rel="noopener">Source paper ↗</a></p>' : '');
  }
  function qcard(s, q, i, d) {
    var k = 'q:' + i;
    return '<details class="acc q' + (d[k] ? ' done' : '') + '" id="q-' + i + '"><summary><span class="qt">' + inl(q.q) + '</span>' + qmeta(q) + '</summary><div class="in">' + answerBody(q) +
      '<div class="acts"><label class="chk"><input type="checkbox" data-k="' + k + '"' + (d[k] ? ' checked' : '') + '> Done</label>' + askBtn('q', i) + '</div></div></details>';
  }

  function pyq(s, arg) {
    var d = store.get(s.id), items = arr(s.pyq), b = '#/' + s.id + '/pyq/';
    if (/^q-\d+$/.test(arg || '')) { var anchor = arg; arg = 'all'; }
    if (!arg) {
      var units = {}, num = 0, ver = 0;
      items.forEach(function (q) { units[q.unit] = (units[q.unit] || 0) + 1; if (q.kind === 'numerical') num++; if (q.verified) ver++; });
      page('Solved questions', 'Choose a set', '<div class="choices">' +
        Object.keys(units).sort().map(function (u) { return choice(b + 'u' + u, '<b class="num">' + esc(u) + '</b>', 'Unit ' + u, units[u] + ' questions'); }).join('') +
        (num ? choice(b + 'num', '🔢', 'Numericals only', num + ' worked solutions') : '') +
        (ver ? choice(b + 'ver', '✓', 'From real papers', ver + ' questions read from actual papers') : '') +
        choice(b + 'all', '📝', 'Everything', items.length + ' questions') +
        (s.rdvv && arr(s.rdvv.papers).length ? choice('#/' + s.id + '/papers', '📄', 'Real RDVV papers by year', arr(s.rdvv.papers).length + ' papers') : '') + '</div>');
      return;
    }
    var title = arg === 'all' ? 'All solved questions' : arg === 'num' ? 'Numericals' : arg === 'ver' ? 'From real papers' : 'Unit ' + arg.slice(1) + ' questions';
    var h = items.map(function (q, i) {
      var ok = arg === 'all' || (arg === 'num' && q.kind === 'numerical') || (arg === 'ver' && q.verified) || arg === 'u' + q.unit;
      return ok ? qcard(s, q, i, d) : '';
    }).join('');
    page(title, 'Tap a question to see the answer', h);
    bindChecks(s, app);
  }

  function predict(s) {
    var items = arr(s.predict).slice().sort(function (a, b) { return (b.prob || 0) - (a.prob || 0); }), h = '';
    items.forEach(function (q) {
      var ref = q.ref ? arr(s.pyq).filter(function (x) { return x.q === q.ref; })[0] : null, src = ref || q, p = +q.prob || 0;
      h += '<details class="acc q"><summary><span class="pc' + (p >= 70 ? ' hi' : '') + '">' + p + '%</span><span class="qt">' + inl(q.q) + '</span><span class="qm">Unit ' + esc(q.unit) + (q.kind === 'numerical' ? ' · numerical' : '') + '</span></summary><div class="in">' +
        '<p class="why">Why likely: ' + inl(q.why) + '</p>' + (src.answer ? answerBody(src) : '') + '<div class="acts">' + askBtn('p', arr(s.predict).indexOf(q)) + '</div></div></details>';
    });
    page('Most likely questions', 'Estimates from repeat frequency and syllabus weight — tap to see why and the answer', h);
  }

  function cram(s) {
    var c = s.cram || {}, rem = '';
    arr(s.units).forEach(function (u) {
      if (arr(u.remember).length) rem += '<h4>Unit ' + esc(u.no) + '</h4><ul>' + arr(u.remember).map(function (x) { return '<li>' + inl(x) + '</li>'; }).join('') + '</ul>';
    });
    page('Night-before sheet', '',
      acc('The sheet', blocks(c.sheet), true) +
      acc('Formula sheet', arr(c.formulas).length ? '<div class="tw"><table><tr><th>What</th><th>Formula</th><th>Use</th></tr>' +
        arr(c.formulas).map(function (f) { return '<tr><td><b>' + inl(f.name) + '</b></td><td class="mono">' + inl(f.f) + '</td><td>' + inl(f.use) + '</td></tr>'; }).join('') + '</table></div>' : '') +
      acc('Mistakes that lose marks', arr(c.mistakes).length ? '<ul class="rem">' + arr(c.mistakes).map(function (x) { return '<li>' + inl(x) + '</li>'; }).join('') + '</ul>' : '') +
      acc('One-liners, unit by unit', rem ? '<div class="blk">' + rem + '</div>' : ''));
  }

  function bindChecks(s, pane) {
    pane.onchange = function (e) {
      var k = e.target.getAttribute && e.target.getAttribute('data-k'); if (!k) return;
      var d = store.get(s.id); d[k] = e.target.checked; store.set(s.id, d);
      var box = e.target.closest('.topic,.q'); if (box) box.classList.toggle('done', e.target.checked);
    };
  }


  function norm(x) { return plain(x).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
  function findPyq(s, text) {
    var n = norm(text); if (!n) return -1;
    var items = arr(s.pyq);
    for (var i = 0; i < items.length; i++) { var m = norm(items[i].q); if (m === n || (m.length > 25 && (m.indexOf(n) > -1 || n.indexOf(m) > -1))) return i; }
    return -1;
  }
  function papers(s, arg) {
    var R = s.rdvv || {}, ps = arr(R.papers), b = '#/' + s.id + '/papers/';
    if (!ps.length) { page('Real RDVV papers', 'Being added…', ''); return; }
    if (!arg) {
      var top = arr(R.topics).slice(0, 12);
      page('Real RDVV papers', ps.length + ' past papers · ' + esc(ps[ps.length - 1].exam) + ' to ' + esc(ps[0].exam),
        (top.length ? acc('Most repeated topics', '<div class="tw"><table><tr><th>Topic</th><th>Unit</th><th>Asked</th></tr>' + top.map(function (t) {
          return '<tr><td><b>' + inl(t.topic) + '</b><br><small class="note">' + inl(arr(t.asked).join(', ')) + '</small></td><td>' + esc(t.unit) + '</td><td>' + esc(t.count) + '×</td></tr>';
        }).join('') + '</table></div>', true) : '') +
        '<div class="choices">' + ps.map(function (p, i) { return choice(b + i, '📄', p.exam, (p.code ? p.code + ' · ' : '') + (p.scheme === 'old' ? 'old syllabus' : 'current syllabus')); }).join('') + '</div>');
      return;
    }
    var p = ps[+arg]; if (!p) { location.hash = b; return; }
    function qline(t) {
      if (!t) return '';
      var k = findPyq(s, t);
      return '<div class="pq"><p>' + inl(t) + '</p>' + (k > -1 ? '<a href="#/' + s.id + '/pyq/q-' + k + '">See answer ›</a>' : askBtn('x', t)) + '</div>';
    }
    page(p.exam, (p.code ? p.code + ' · ' : '') + '5 questions, one per unit, each 14 marks',
      (/^https?:/.test(p.url || '') ? '<p class="note" style="margin:-12px 0 16px"><a href="' + esc(p.url) + '" target="_blank" rel="noopener">See the original paper ↗</a></p>' : '') +
      arr(p.units).map(function (u) {
        return '<section class="pu"><h3>Unit ' + esc(u.unit) + '</h3>' + qline(u.either) + (u.or ? '<div class="por">Or</div>' + qline(u.or) : '') + '</section>';
      }).join(''));
  }
  /* ---------- Reels: swipe-up cheat cards ---------- */
  function plain(x) { return txt(x).replace(/\s+/g, ' ').trim(); }
  function clip(x, n) {
    x = plain(x); if (x.length <= n) return x;
    var c = x.slice(0, n), dot = c.lastIndexOf('. ');
    c = dot > n * 0.55 ? c.slice(0, dot + 1) : c.replace(/\s+\S*$/, '') + '…';
    if ((c.match(/\*\*/g) || []).length % 2) c = c.replace(/\*\*(?!.*\*\*)/, '');
    return c;
  }
  function reelCards(s) {
    var cards = [];
    arr(s.units).forEach(function (u) {
      arr(u.topics).forEach(function (t, i) {
        var bs = arr(t.blocks), c = { kind: 'topic', unit: u.no, id: 't:' + u.no + ':' + i, title: t.name, star: +t.star || 0, isNew: t.isNew, def: '', pts: [], formula: '', tip: '' };
        bs.forEach(function (b) {
          if (!b || typeof b !== 'object') return;
          if (!c.def && b.t === 'p') c.def = clip(b.x, 210);
          else if (!c.pts.length && (b.t === 'ul' || b.t === 'ol')) c.pts = arr(b.items).slice(0, 5).map(function (x) { return clip(x, 95); });
          else if (!c.pts.length && b.t === 'flow') c.pts = arr(b.steps).slice(0, 6).map(function (x) { return clip(x, 60); }), c.isFlow = true;
          else if (!c.pts.length && b.t === 'tree') c.pts = arr(b.children).slice(0, 5).map(function (k) { return typeof k === 'string' ? clip(k, 80) : '**' + plain(k.x) + '** ' + clip(arr(k.sub).map(plain).join(', '), 70); });
          else if (!c.formula && b.t === 'formula') c.formula = plain(b.x);
          else if (!c.tip && b.t === 'tip') c.tip = clip(b.x, 140);
        });
        if (!c.def && !c.pts.length) return;
        cards.push(c);
      });
      var rem = arr(u.remember);
      for (var j = 0; j < rem.length; j += 4) cards.push({ kind: 'facts', unit: u.no, id: 'f:' + u.no + ':' + j, title: 'Quick facts · Unit ' + u.no, pts: rem.slice(j, j + 4).map(function (x) { return clip(x, 120); }), star: 2 });
    });
    arr(s.predict).slice().sort(function (a, b) { return (b.prob || 0) - (a.prob || 0); }).slice(0, 8).forEach(function (q, k) {
      cards.splice(Math.min(cards.length, 4 + k * 7), 0, { kind: 'likely', unit: q.unit, id: 'p:' + arr(s.predict).indexOf(q), title: plain(q.q), prob: +q.prob || 0, star: 3 });
    });
    return cards;
  }
  function reels(s, arg) {
    var all = reelCards(s), saved = store.get(s.id + ':saved'), mode = arg || 'all';
    var cards = all.filter(function (c) { return mode === 'must' ? c.star >= 3 : mode === 'saved' ? saved[c.id] : true; });
    var h = '<div class="reels" id="reels">';
    if (!cards.length) h += '<section class="reel"><div class="rc"><p class="rk">Nothing here yet</p><h2>' + (mode === 'saved' ? 'Tap ♡ on a card to save it for later.' : 'No cards.') + '</h2></div></section>';
    cards.forEach(function (c, n) {
      var body = '';
      if (c.kind === 'likely') body = '<p class="rk">🔥 Likely question · ' + c.prob + '%</p><h2>' + inl(c.title) + '</h2><p class="rsub">Unit ' + esc(c.unit) + ' · think of 5 headings before you swipe</p>';
      else {
        body = '<p class="rk">' + (c.kind === 'facts' ? 'Remember' : 'Unit ' + esc(c.unit) + (c.star >= 3 ? ' · must know' : '') + (c.isNew ? ' · new in syllabus' : '')) + '</p><h2>' + inl(c.title) + '</h2>' +
          (c.def ? '<p class="rdef">' + inl(c.def) + '</p>' : '') +
          (c.pts.length ? (c.isFlow ? '<ol class="rflow">' : '<ul class="rpts">') + c.pts.map(function (p) { return '<li>' + inl(p) + '</li>'; }).join('') + (c.isFlow ? '</ol>' : '</ul>') : '') +
          (c.formula ? '<div class="rfx">' + esc(c.formula) + '</div>' : '') +
          (c.tip ? '<p class="rtip">' + inl(c.tip) + '</p>' : '');
      }
      var open = c.kind === 'likely' ? '#/' + s.id + '/predict' : c.kind === 'topic' ? '#/' + s.id + '/notes/t-' + c.unit + '-' + c.id.split(':')[2] : '#/' + s.id + '/notes/' + c.unit;
      var ask = c.kind === 'topic' ? askBtn('t', c.unit + ':' + c.id.split(':')[2]) : c.kind === 'likely' ? askBtn('p', c.id.split(':')[1]) : '';
      h += '<section class="reel" data-n="' + n + '"><div class="rc">' + body + '</div>' +
        '<div class="rside"><button class="rsave' + (saved[c.id] ? ' on' : '') + '" data-save="' + c.id + '" aria-label="Save">' + (saved[c.id] ? '♥' : '♡') + '</button>' +
        '<a href="' + open + '" aria-label="Open full note">↗</a>' + ask.replace('Ask Claude about this', '✦') + '</div></section>';
    });
    h += '</div><div class="rtop"><a href="#/' + s.id + '" class="rx" aria-label="Close">✕</a><div class="rmode">' +
      [['all', 'All'], ['must', 'Must know'], ['saved', 'Saved']].map(function (m) { return '<a href="#/' + s.id + '/reels/' + m[0] + '" class="' + (m[0] === mode ? 'on' : '') + '">' + m[1] + '</a>'; }).join('') +
      '</div><span class="rcount" id="rcount">1/' + Math.max(1, cards.length) + '</span></div>';
    app.innerHTML = h;
    document.body.classList.add('in-reels');
    var box = document.getElementById('reels'), cnt = document.getElementById('rcount'), posKey = s.id + ':reelpos:' + mode;
    var start = 0; try { start = +localStorage.getItem('mba1:' + posKey) || 0; } catch (e) {}
    if (start && start < cards.length) box.scrollTop = start * box.clientHeight;
    box.addEventListener('scroll', function () {
      var n = Math.round(box.scrollTop / box.clientHeight);
      cnt.textContent = (n + 1) + '/' + Math.max(1, cards.length);
      try { localStorage.setItem('mba1:' + posKey, n); } catch (e) {}
    }, { passive: true });
    box.addEventListener('click', function (e) {
      var id = e.target.getAttribute && e.target.getAttribute('data-save'); if (!id) return;
      var sv = store.get(s.id + ':saved'); sv[id] = !sv[id]; if (!sv[id]) delete sv[id]; store.set(s.id + ':saved', sv);
      e.target.classList.toggle('on', !!sv[id]); e.target.textContent = sv[id] ? '♥' : '♡';
    });
    box.tabIndex = -1; box.focus();
  }
  document.addEventListener('keydown', function (e) {
    var box = document.getElementById('reels'); if (!box || /INPUT|TEXTAREA/.test((e.target || {}).tagName)) return;
    if (e.key === 'ArrowDown' || e.key === 'j') { box.scrollBy({ top: box.clientHeight, behavior: 'smooth' }); e.preventDefault(); }
    if (e.key === 'ArrowUp' || e.key === 'k') { box.scrollBy({ top: -box.clientHeight, behavior: 'smooth' }); e.preventDefault(); }
  });

  /* ---------- Ask Claude (key stays in this browser only) ---------- */
  var MODEL = 'claude-opus-5-5';
  var chat = { subj: null, ctx: '', label: '', msgs: [], busy: false };
  function askBtn(kind, ref) { return '<button class="askb" data-ask="' + kind + '|' + esc(ref) + '">Ask Claude about this</button>'; }
  function flat(bs) {
    if (!bs) return '';
    if (typeof bs === 'string') return bs;
    return arr(bs).map(function (b) {
      if (typeof b === 'string') return b;
      var o = [];
      if (b.title) o.push(txt(b.title));
      if (b.root) o.push(txt(b.root));
      if (b.x) o.push(txt(b.x));
      if (b.head) o.push(arr(b.head).join(' | '));
      arr(b.rows).forEach(function (r) { o.push(arr(r).map(txt).join(' | ')); });
      arr(b.items).forEach(function (i) { o.push('- ' + txt(i)); });
      if (b.steps) o.push(arr(b.steps).map(txt).join(' -> '));
      arr(b.children).forEach(function (c) { o.push('- ' + (typeof c === 'string' ? c : txt(c.x) + ': ' + arr(c.sub).map(txt).join('; '))); });
      return o.join('\n');
    }).join('\n');
  }
  function key() { try { return localStorage.getItem('mba1:key') || ''; } catch (e) { return ''; } }
  function setKey(v) { try { v ? localStorage.setItem('mba1:key', v) : localStorage.removeItem('mba1:key'); } catch (e) {} }
  function md(s) {
    return esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/^#{1,4} (.+)$/gm, '<b>$1</b>').replace(/^[-*] /gm, '• ');
  }
  var drawer = document.createElement('div');
  drawer.id = 'ask';
  drawer.innerHTML = '<div class="ah"><b>Ask Claude</b><span id="actx"></span><button id="akey" title="API key">Key</button><button id="ax" aria-label="Close">✕</button></div>' +
    '<div id="alog"></div><div class="aq" id="aquick"></div>' +
    '<form id="af"><textarea id="ai" rows="2" placeholder="Ask anything about this subject…"></textarea><button type="submit">Send</button></form>';
  document.body.appendChild(drawer);
  var fab = document.createElement('button'); fab.id = 'afab'; fab.innerHTML = '<span>✦</span><b>Ask Claude</b>'; fab.setAttribute('aria-label', 'Ask Claude'); document.body.appendChild(fab);
  var alog = drawer.querySelector('#alog'), ai = drawer.querySelector('#ai');
  var QUICK = [['Explain simply', 'Explain this in very simple language with one everyday example, then give the exam version in 5 points.'],
    ['Full 14-mark answer', 'Write the complete exam answer for this, at the length I should write for 14 marks, with headings and where to draw the diagram.'],
    ['Memory trick', 'Give me a mnemonic or memory trick to remember the points of this, and a 6-line version I can write if I run out of time.'],
    ['Quiz me', 'Ask me 5 short questions on this one at a time and correct my answers.'],
    ['Similar question', 'Give me 2 differently-worded questions an examiner could ask on this same topic and outline how the answer changes.']];
  drawer.querySelector('#aquick').innerHTML = QUICK.map(function (q, i) { return '<button data-q="' + i + '">' + q[0] + '</button>'; }).join('');
  function openAsk(s, label, ctx) {
    chat.subj = s; chat.ctx = ctx || ''; chat.label = label || ''; chat.msgs = [];
    drawer.querySelector('#actx').textContent = (s ? s.code : 'General') + (label ? ' · ' + label : '');
    alog.innerHTML = key() ? '<p class="note">Ask a question, or tap a shortcut below.</p>' : keyForm();
    drawer.className = 'open'; fab.style.display = 'none';
  }
  function keyForm() {
    return '<div class="card"><p><b>One-time setup.</b> Paste your Claude API key (from console.anthropic.com → API keys). It is saved only in this browser on this device and sent only to Anthropic — it is never put in the website’s files.</p>' +
      '<input id="kin" type="password" placeholder="sk-ant-…" autocomplete="off"><button id="ksave">Save key</button> <button id="kdel">Remove saved key</button></div>';
  }
  function sys() {
    var s = chat.subj, t = 'You are an exam tutor for a first-semester MBA student at Rani Durgavati Vishwavidyalaya (RDVV), Jabalpur. Their university theory exams are days away: each paper is 70 marks, 3 hours, typically five 14-mark long answers with internal choice. They want to pass comfortably and score above average with limited preparation time.\n\n' +
      'Answer the way that helps most in that exam: start with a clear definition (with the standard author where one exists), then headed points with one line of substance each, say where a diagram, table or flowchart should be drawn and what it shows, add a short Indian business example, and end with a two-line conclusion. Use simple Indian-English exam language. For numericals, show formula, working table, steps and the final answer with a one-line interpretation, and double-check the arithmetic. Keep answers as short as the request allows; give full-length answers only when asked. If you are not sure of a fact (a section number, a year, a current figure), say so rather than guessing. Plain text with **bold** and "- " bullets only; no tables in markdown, no LaTeX.';
    if (s) {
      t += '\n\nSubject: ' + s.code + ' ' + s.title + '.\nSyllabus:\n' + arr(s.units).map(function (u) { return 'Unit ' + u.no + ': ' + txt(u.syllabus); }).join('\n');
      if (s.pattern && s.pattern.summary) t += '\nPaper pattern: ' + txt(s.pattern.summary);
    }
    if (chat.ctx) t += '\n\nThe student is currently looking at this item from their notes (' + chat.label + '):\n<notes>\n' + chat.ctx.slice(0, 12000) + '\n</notes>';
    return t;
  }
  function bubble(role, html) { var d = document.createElement('div'); d.className = 'msg ' + role; d.innerHTML = html; alog.appendChild(d); alog.scrollTop = alog.scrollHeight; return d; }
  function send(text) {
    if (chat.busy || !text.trim()) return;
    if (!key()) { alog.innerHTML = keyForm(); return; }
    chat.msgs.push({ role: 'user', content: text });
    bubble('user', esc(text));
    var out = bubble('bot', '<span class="note">Thinking…</span>'), acc = '';
    chat.busy = true;
    fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key(), 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
      body: JSON.stringify({ model: MODEL, max_tokens: 16000, stream: true, output_config: { effort: 'medium' }, system: sys(), messages: chat.msgs })
    }).then(function (r) {
      if (!r.ok) return r.json().catch(function () { return {}; }).then(function (j) {
        var m = (j.error && j.error.message) || ('HTTP ' + r.status);
        if (r.status === 401) m = 'The API key was rejected. Tap “Key” above and paste it again.';
        if (r.status === 429) m = 'Rate limit or credit limit reached on this key. Wait a minute and retry. (' + m + ')';
        throw new Error(m);
      });
      var rd = r.body.getReader(), dec = new TextDecoder(), buf = '', stop = '';
      function pump() {
        return rd.read().then(function (x) {
          if (x.done) return stop;
          buf += dec.decode(x.value, { stream: true });
          var lines = buf.split('\n'); buf = lines.pop();
          lines.forEach(function (l) {
            if (l.indexOf('data:') !== 0) return;
            var ev; try { ev = JSON.parse(l.slice(5)); } catch (e) { return; }
            if (ev.type === 'content_block_delta' && ev.delta && ev.delta.type === 'text_delta') { acc += ev.delta.text; out.innerHTML = md(acc); alog.scrollTop = alog.scrollHeight; }
            else if (ev.type === 'message_delta' && ev.delta && ev.delta.stop_reason) stop = ev.delta.stop_reason;
            else if (ev.type === 'error') throw new Error((ev.error && ev.error.message) || 'stream error');
          });
          return pump();
        });
      }
      return pump();
    }).then(function (stop) {
      if (stop === 'refusal' && !acc) { out.innerHTML = '<span class="note">Claude declined this one. Try rephrasing.</span>'; chat.msgs.pop(); return; }
      if (stop === 'max_tokens') acc += '\n\n(cut off — ask “continue”)';
      out.innerHTML = md(acc || '(no text returned)');
      chat.msgs.push({ role: 'assistant', content: acc || '(no text)' });
    }).catch(function (e) {
      out.innerHTML = '<span class="err">' + esc(e.message || e) + '</span>'; chat.msgs.pop();
    }).then(function () { chat.busy = false; });
  }
  drawer.addEventListener('click', function (e) {
    var t = e.target;
    if (t.id === 'ax') { drawer.className = ''; fab.style.display = ''; }
    else if (t.id === 'akey') alog.innerHTML = keyForm();
    else if (t.id === 'ksave') { var v = drawer.querySelector('#kin').value.trim(); if (v) { setKey(v); alog.innerHTML = '<p class="note">Key saved on this device. Ask away.</p>'; } }
    else if (t.id === 'kdel') { setKey(''); alog.innerHTML = keyForm(); }
    else if (t.getAttribute('data-q')) send(QUICK[+t.getAttribute('data-q')][1]);
  });
  drawer.querySelector('#af').addEventListener('submit', function (e) { e.preventDefault(); var v = ai.value; ai.value = ''; send(v); });
  ai.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); var v = ai.value; ai.value = ''; send(v); } });
  fab.addEventListener('click', function () { openAsk(sub(location.hash.replace(/^#\/?/, '').split('/')[0]), '', ''); });
  app.addEventListener('click', function (e) {
    var a = e.target.getAttribute && e.target.getAttribute('data-ask'); if (!a) return;
    var s = sub(location.hash.replace(/^#\/?/, '').split('/')[0]); if (!s) return;
    var k = a.slice(0, a.indexOf('|')), ref = a.slice(a.indexOf('|') + 1), label = '', ctx = '';
    if (k === 'x') { label = 'RDVV question'; ctx = 'A real RDVV question paper asked: ' + ref; }
    else if (k === 't') {
      var u = arr(s.units).filter(function (x) { return String(x.no) === ref.split(':')[0]; })[0], tp = u && arr(u.topics)[+ref.split(':')[1]];
      if (tp) { label = tp.name; ctx = 'Topic: ' + tp.name + ' (Unit ' + u.no + ')\n' + flat(tp.blocks); }
    } else {
      var q = k === 'q' ? arr(s.pyq)[+ref] : arr(s.predict)[+ref];
      if (q) {
        var src = (q.ref && arr(s.pyq).filter(function (x) { return x.q === q.ref; })[0]) || q;
        label = 'Unit ' + q.unit + ' question';
        ctx = 'Question: ' + q.q + (q.marks ? ' (' + q.marks + ' marks)' : '') + '\nModel answer in notes:\n' + flat(src.answer) + (src.theory ? '\nTheory version:\n' + flat(src.theory) : '');
      }
    }
    openAsk(s, label, ctx);
  });

  var bar = document.createElement('nav'); bar.id = 'tabbar'; document.body.appendChild(bar);
  function tabbar(s, tab) {
    if (!s || s.pending) { bar.innerHTML = ''; document.body.classList.remove('has-bar'); return; }
    document.body.classList.add('has-bar');
    bar.innerHTML = [['reels', '⚡', 'Reels'], ['predict', '🔥', 'Likely'], ['notes', '📚', 'Notes'], ['pyq', '📝', 'Solved'], ['cram', '🌙', 'Night']].map(function (t) {
      return '<a href="#/' + s.id + '/' + t[0] + '" class="' + (t[0] === tab ? 'on' : '') + '"><span>' + t[1] + '</span>' + t[2] + '</a>';
    }).join('');
  }
  function route() {
    var parts = location.hash.replace(/^#\/?/, '').split('/'), s = sub(parts[0]), tab = parts[1], arg = parts[2];
    app.onchange = null; document.body.classList.remove('in-reels'); tabbar(s, tab);
    if (!s) { home(); window.scrollTo(0, 0); return; }
    hue(HUE[s.id]);
    var names = { papers: 'Real papers', reels: 'Reels', predict: 'Most likely', notes: 'Notes', pyq: 'Solved questions', cram: 'Night-before' };
    var c = [['Subjects', '#/'], [s.short, tab ? '#/' + s.id : '']];
    if (tab && names[tab]) c.push([names[tab], arg ? '#/' + s.id + '/' + tab : '']);
    crumb(c);
    if (s.pending) { page(ICON[s.id] + ' ' + s.title, 'Content for this subject is still being prepared. Check back shortly.', ''); return; }
    var fn = { papers: papers, reels: reels, predict: predict, notes: notes, pyq: pyq, cram: cram }[tab];
    if (fn) fn(s, arg); else menu(s);
    var el = arg && /^[tq]-/.test(arg) && document.getElementById(arg);
    if (el) { el.open = true; el.scrollIntoView({ block: 'start' }); window.scrollBy(0, -64); } else window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  route();
})();

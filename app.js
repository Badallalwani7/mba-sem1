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
          return '<div class="tree">' + (b.title ? '<div class="ft">' + inl(b.title) + '</div>' : '') +
            '<span class="root">' + inl(b.root || b.title) + '</span><div class="kids">' +
            arr(b.children).map(function (c) {
              if (typeof c === 'string') return '<div class="kid"><b>' + inl(c) + '</b></div>';
              return '<div class="kid"><b>' + inl(c.x) + '</b>' + arr(c.sub).map(function (s) { return '<small>' + inl(s) + '</small>'; }).join('') + '</div>';
            }).join('') + '</div></div>';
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
  function stars(n) { n = +n || 0; return n ? '<span class="stars" title="importance">' + '★★★'.slice(0, n) + '</span>' : ''; }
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
  function home() {
    var h = '<section class="hero"><h1>Pass-first exam kit for MBA Semester 1</h1>' +
      '<p>Eight papers, 70 marks each, 28 to pass. For every subject: what to study first, crisp notes with flowcharts, previous-year questions with model answers, predicted questions with probability, and a night-before sheet.</p></section>' +
      '<input class="search" id="s" type="search" placeholder="Search any topic or question across all subjects…" autocomplete="off"><div class="hits" id="hits"></div>' +
      '<div class="grid">';
    D.subjects.forEach(function (s) {
      var p = progress(s);
      h += '<a class="sub" href="#/' + s.id + '"><div class="code">' + esc(s.code) + '</div><h3>' + esc(s.title) + '</h3>' +
        (s.pending ? '<p>Content is still being prepared…</p>' :
          '<p>' + esc(s.oneLine || '') + '</p><div class="bar"><i style="width:' + p + '%"></i></div>' +
          '<div class="stat">' + p + '% done · ' + topicCount(s) + ' topics · ' + arr(s.pyq).length + ' solved questions · ' + arr(s.predict).length + ' predictions</div>') +
        '</a>';
    });
    h += '</div>' +
      '<section class="sec"><h2>How to use this with 1–2 days per subject</h2><div class="card">' +
      flow(['Open the subject → Start here (10 min): pattern, answer recipe, pass-first list', 'Predicted tab: read the top 8–10 answers', 'Notes: all ★★★ topics, then ★★', 'PYQs: cover every unit at least twice', 'Night before: Cram sheet only']) +
      '<p class="note">Tick topics and questions as you finish them — progress is saved on this device.</p></div></section>';
    app.innerHTML = h;
    var inp = document.getElementById('s'), hits = document.getElementById('hits');
    inp.addEventListener('input', function () {
      var t = inp.value.trim().toLowerCase(), out = [];
      if (t.length < 3) { hits.innerHTML = ''; return; }
      D.subjects.forEach(function (s) {
        arr(s.units).forEach(function (u) {
          arr(u.topics).forEach(function (tp, i) {
            if (out.length < 25 && (tp.name || '').toLowerCase().indexOf(t) > -1)
              out.push('<a href="#/' + s.id + '/notes/t-' + u.no + '-' + i + '">' + esc(tp.name) + '<small>' + esc(s.code) + ' · Notes · Unit ' + esc(u.no) + '</small></a>');
          });
        });
        arr(s.pyq).forEach(function (q, i) {
          if (out.length < 25 && (q.q || '').toLowerCase().indexOf(t) > -1)
            out.push('<a href="#/' + s.id + '/pyq/q-' + i + '">' + esc(q.q) + '<small>' + esc(s.code) + ' · Solved question</small></a>');
        });
      });
      hits.innerHTML = out.join('') || '<div class="note">Nothing found.</div>';
    });
  }

  var TABS = [['start', 'Start here'], ['predict', 'Predicted'], ['notes', 'Notes'], ['pyq', 'PYQs + answers'], ['cram', 'Cram sheet']];

  function subject(s, tab, anchor) {
    if (s.pending) {
      app.innerHTML = '<div class="shead"><div class="code">' + esc(s.code) + '</div><h1>' + esc(s.title) + '</h1></div><p class="pending">Content for this subject is still being prepared. Check back shortly.</p>';
      return;
    }
    var h = '<div class="shead"><div class="code">' + esc(s.code) + ' · 70 marks · pass 28</div><h1>' + esc(s.title) + '</h1><p>' + esc(s.oneLine || '') + '</p></div><div class="tabs">';
    TABS.forEach(function (t) { h += '<a class="' + (t[0] === tab ? 'on' : '') + '" href="#/' + s.id + '/' + t[0] + '">' + t[1] + '</a>'; });
    h += '</div><div id="pane"></div>';
    app.innerHTML = h;
    var pane = document.getElementById('pane');
    ({ start: start, predict: predict, notes: notes, pyq: pyq, cram: cram }[tab] || start)(s, pane);
    if (anchor) {
      var el = document.getElementById(anchor);
      if (el) {
        var p = el;
        while (p && p !== pane) { if (p.tagName === 'DETAILS') p.open = true; p = p.parentNode; }
        var d = el.querySelector('details'); if (d) d.open = true;
        el.scrollIntoView({ block: 'start' }); window.scrollBy(0, -110);
      }
    } else window.scrollTo(0, 0);
  }

  function start(s, pane) {
    var p = s.pattern || {}, h = '';
    h += '<section class="sec"><h2>Paper pattern</h2><div class="card"><p><b>' + inl(p.summary) + '</b></p>';
    if (arr(p.rows).length) {
      h += '<div class="tw"><table><tr><th>Part</th><th>Marks</th><th>How many</th><th>Length to write</th><th>Time</th></tr>' +
        arr(p.rows).map(function (r) { return '<tr><td>' + inl(r.part) + '</td><td>' + inl(r.marks) + '</td><td>' + inl(r.count) + '</td><td>' + inl(r.words) + '</td><td>' + inl(r.time) + '</td></tr>'; }).join('') + '</table></div>';
    }
    if (arr(p.notes).length) h += '<ul>' + arr(p.notes).map(function (n) { return '<li>' + inl(n) + '</li>'; }).join('') + '</ul>';
    if (p.confidence) h += '<p class="note">Pattern confidence: ' + inl(p.confidence) + '</p>';
    h += '</div></section>';
    if (s.answerRecipe) h += '<section class="sec"><h2>How to write a full-marks answer</h2><div class="card">' + blocks(s.answerRecipe) + '</div></section>';
    if (arr(s.passFirst).length) h += '<section class="sec"><h2>Pass-first list — do these before anything else</h2><div class="card"><ol class="rem">' + arr(s.passFirst).map(function (x) { return '<li>' + inl(x) + '</li>'; }).join('') + '</ol></div></section>';
    if (arr(s.plan).length) h += '<section class="sec"><h2>Study plan</h2><div class="card"><div class="tw"><table class="plan">' + arr(s.plan).map(function (x) { return '<tr><td>' + inl(x.slot) + '</td><td>' + inl(x.do) + '</td></tr>'; }).join('') + '</table></div></div></section>';
    if (arr(s.unitWeight).length) h += '<section class="sec"><h2>Which units matter most</h2><div class="card"><div class="tw"><table>' + arr(s.unitWeight).map(function (x) {
      return '<tr><td><b>Unit ' + inl(x.unit) + '</b></td><td><span class="badge ' + (x.priority === 'high' ? 'hot' : '') + '">' + inl(x.priority) + '</span></td><td>' + inl(x.why) + '</td></tr>';
    }).join('') + '</table></div></div></section>';
    h += '<section class="sec"><h2>Where this comes from</h2><div class="card"><p>' + inl(s.researchNote || '') + '</p>';
    if (arr(s.sources).length) h += '<ul>' + arr(s.sources).map(function (x) {
      var l = /^https?:\/\//.test(x.url || '') ? '<a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + inl(x.label) + '</a>' : inl(x.label);
      return '<li>' + l + (x.what ? ' — <span class="note">' + inl(x.what) + '</span>' : '') + '</li>';
    }).join('') + '</ul>';
    h += '</div></section>';
    pane.innerHTML = h;
  }

  function notes(s, pane) {
    var d = store.get(s.id), h = '';
    arr(s.units).forEach(function (u) {
      h += '<details class="unit" id="u-' + esc(u.no) + '"><summary>Unit ' + esc(u.no) + (u.title ? ' · ' + esc(u.title) : '') + ' <span class="badge ' + (u.priority === 'high' ? 'hot' : '') + '">' + esc(u.priority || '') + '</span></summary><div class="in">' +
        '<p class="syl">' + inl(u.syllabus) + '</p><p>' + inl(u.gist) + '</p>';
      arr(u.topics).forEach(function (t, i) {
        var k = 't:' + u.no + ':' + i;
        h += '<details class="topic' + (d[k] ? ' done' : '') + '" id="t-' + esc(u.no) + '-' + i + '"><summary>' + esc(t.name) + ' ' + stars(t.star) + (t.isNew ? '<span class="badge new">new in syllabus</span>' : '') + '</summary>' +
          blocks(t.blocks) + '<label class="chk"><input type="checkbox" data-k="' + k + '"' + (d[k] ? ' checked' : '') + '> Done</label>' + askBtn('t', u.no + ':' + i) + '</details>';
      });
      if (arr(u.remember).length) h += '<div class="card" style="margin-top:12px"><h3>Memorise from this unit</h3><ul class="rem">' + arr(u.remember).map(function (x) { return '<li>' + inl(x) + '</li>'; }).join('') + '</ul></div>';
      h += '</div></details>';
    });
    pane.innerHTML = '<p class="note" style="margin-top:12px">★★★ = almost certain to be asked. Tap a unit, then a topic.</p>' + h;
    bindChecks(s, pane);
  }

  function qcard(s, q, i, d) {
    var k = 'q:' + i;
    return '<article class="card q' + (d[k] ? ' done' : '') + '" id="q-' + i + '" data-unit="' + esc(q.unit) + '" data-kind="' + esc(q.kind) + '" data-ver="' + (q.verified ? 1 : 0) + '">' +
      '<div><span class="badge">Unit ' + esc(q.unit) + '</span>' + (q.marks ? '<span class="badge">' + esc(q.marks) + ' marks</span>' : '') + kindBadge(q.kind) + srcBadge(q) + '</div>' +
      '<h3>' + inl(q.q) + '</h3>' +
      (q.repeats ? '<p class="rep">Repeats: ' + inl(q.repeats) + '</p>' : '') +
      (q.length ? '<div class="len">Write: ' + inl(q.length) + '</div>' : '') +
      answerBox(q) +
      '<label class="chk"><input type="checkbox" data-k="' + k + '"' + (d[k] ? ' checked' : '') + '> Done</label>' + askBtn('q', i) + '</article>';
  }
  function answerBox(q) {
    return '<details><summary>Show answer</summary>' + flow(q.skeleton, 'Answer flow') + blocks(q.answer) +
      (q.theory ? '<details><summary>If asked as theory</summary>' + blocks(q.theory) + '</details>' : '') + '</details>';
  }

  function pyq(s, pane) {
    var d = store.get(s.id), items = arr(s.pyq);
    var units = {}, hasNum = false, hasVer = false;
    items.forEach(function (q) { units[q.unit] = 1; if (q.kind === 'numerical') hasNum = true; if (q.verified) hasVer = true; });
    var h = '<div class="filters" id="f"><button data-f="all" class="on">All (' + items.length + ')</button>' +
      Object.keys(units).sort().map(function (u) { return '<button data-f="u' + esc(u) + '">Unit ' + esc(u) + '</button>'; }).join('') +
      (hasNum ? '<button data-f="num">Numericals</button><button data-f="th">Theory</button>' : '') +
      (hasVer ? '<button data-f="ver">✓ From real papers</button>' : '') + '</div>';
    h += items.map(function (q, i) { return qcard(s, q, i, d); }).join('');
    pane.innerHTML = h;
    bindChecks(s, pane);
    document.getElementById('f').addEventListener('click', function (e) {
      var f = e.target.getAttribute('data-f'); if (!f) return;
      [].forEach.call(this.children, function (b) { b.className = b === e.target ? 'on' : ''; });
      [].forEach.call(pane.querySelectorAll('.q'), function (el) {
        var ok = f === 'all' || (f === 'num' && el.dataset.kind === 'numerical') || (f === 'th' && el.dataset.kind !== 'numerical') ||
          (f === 'ver' && el.dataset.ver === '1') || f === 'u' + el.dataset.unit;
        el.style.display = ok ? '' : 'none';
      });
    });
  }

  function predict(s, pane) {
    var items = arr(s.predict).slice().sort(function (a, b) { return (b.prob || 0) - (a.prob || 0); });
    var h = '<p class="note" style="margin-top:12px">Probability = estimate from how often the question repeats in papers we could read plus its weight in the syllabus. Read the "why" under each one.</p>';
    items.forEach(function (q) {
      var ref = q.ref ? arr(s.pyq).filter(function (x) { return x.q === q.ref; })[0] : null;
      var src = ref || q, p = +q.prob || 0;
      h += '<article class="card q"><div class="prob' + (p >= 70 ? ' hi' : '') + '"><b>' + p + '%</b><div class="bar"><i style="width:' + p + '%"></i></div></div>' +
        '<div><span class="badge">Unit ' + esc(q.unit) + '</span>' + kindBadge(q.kind) + '</div>' +
        '<h3>' + inl(q.q) + '</h3><p class="why">Why: ' + inl(q.why) + '</p>' +
        (src.length ? '<div class="len">Write: ' + inl(src.length) + '</div>' : '') +
        (src.answer ? answerBox(src) : '') + askBtn('p', arr(s.predict).indexOf(q)) + '</article>';
    });
    pane.innerHTML = h;
  }

  function cram(s, pane) {
    var c = s.cram || {}, h = '';
    if (c.sheet) h += '<section class="sec"><h2>Night-before sheet</h2><div class="card">' + blocks(c.sheet) + '</div></section>';
    if (arr(c.formulas).length) h += '<section class="sec"><h2>Formula sheet</h2><div class="card"><div class="tw"><table><tr><th>What</th><th>Formula</th><th>Use</th></tr>' +
      arr(c.formulas).map(function (f) { return '<tr><td><b>' + inl(f.name) + '</b></td><td style="font-family:ui-monospace,Menlo,monospace">' + inl(f.f) + '</td><td>' + inl(f.use) + '</td></tr>'; }).join('') + '</table></div></div></section>';
    if (arr(c.mistakes).length) h += '<section class="sec"><h2>Mistakes that lose marks</h2><div class="card"><ul class="rem">' + arr(c.mistakes).map(function (x) { return '<li>' + inl(x) + '</li>'; }).join('') + '</ul></div></section>';
    var rem = '';
    arr(s.units).forEach(function (u) {
      if (arr(u.remember).length) rem += '<h4>Unit ' + esc(u.no) + '</h4><ul>' + arr(u.remember).map(function (x) { return '<li>' + inl(x) + '</li>'; }).join('') + '</ul>';
    });
    if (rem) h += '<section class="sec"><h2>One-liners to memorise, unit by unit</h2><div class="card blk">' + rem + '</div></section>';
    pane.innerHTML = h;
  }

  function bindChecks(s, pane) {
    pane.addEventListener('change', function (e) {
      var k = e.target.getAttribute && e.target.getAttribute('data-k'); if (!k) return;
      var d = store.get(s.id); d[k] = e.target.checked; store.set(s.id, d);
      var box = e.target.closest('.topic,.q'); if (box) box.classList.toggle('done', e.target.checked);
    });
  }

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
  var fab = document.createElement('button'); fab.id = 'afab'; fab.textContent = 'Ask Claude'; document.body.appendChild(fab);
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
    var k = a.split('|')[0], ref = a.split('|')[1], label = '', ctx = '';
    if (k === 't') {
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

  function route() {
    var parts = location.hash.replace(/^#\/?/, '').split('/');
    var s = sub(parts[0]);
    nav.innerHTML = D.subjects.map(function (x) {
      return '<a class="' + (s && x.id === s.id ? 'on' : '') + '" href="#/' + x.id + '" title="' + esc(x.title) + '">' + esc(x.short || x.code) + '</a>';
    }).join('');
    if (s) subject(s, parts[1] || 'start', parts[2]); else { home(); window.scrollTo(0, 0); }
  }
  window.addEventListener('hashchange', route);
  route();
})();

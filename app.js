(function () {
  'use strict';

  function el(id) { return document.getElementById(id); }

  var DEFAULT_DATA = {
    notes: [{
      t: 'Launch meeting',
      b: 'mtg tues!! launch moved?? → fri the 15th\nsam doing landing page\nneed logo b4 that\nask priya re budget\ncoffee machine broken (again)'
    }],
    slides: [{ t: 'My first slide', b: 'Add your points here' }]
  };

  function loadJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  var data = loadJSON('intellectea', null);
  if (!data || !Array.isArray(data.notes) || !data.notes.length) {
    data = data || {};
    data.notes = DEFAULT_DATA.notes.slice();
  }
  if (!Array.isArray(data.slides) || !data.slides.length) {
    data.slides = DEFAULT_DATA.slides.slice();
  }

  var user = loadJSON('intellectea-user', null) || { name: '', goal: '', yt: '' };
  user.todos = Array.isArray(user.todos) ? user.todos : [];
  user.classes = Array.isArray(user.classes) ? user.classes : [];
  user.alarms = Array.isArray(user.alarms) ? user.alarms : [];

  var note = 0, slide = 0, top_z = 1;

  function save() {
    try {
      localStorage.setItem('intellectea', JSON.stringify(data));
      return true;
    } catch (e) {
      return false;
    }
  }

  function keep() {
    try {
      localStorage.setItem('intellectea-user', JSON.stringify(user));
      return true;
    } catch (e) {
      return false;
    }
  }

  function button(label, fn) {
    var b = document.createElement('button');
    b.textContent = label;
    b.onclick = fn;
    return b;
  }

  function drawList(box, items, current, label, pick) {
    var container = el(box);
    container.innerHTML = '';
    items.forEach(function (item, i) {
      var b = document.createElement('button');
      b.textContent = item.t || label + ' ' + (i + 1);
      b.className = i === current ? 'on' : '';
      b.onclick = function () { pick(i); };
      container.appendChild(b);
    });
  }

  /* ---------------- Notes & Slides ---------------- */
  function preview() {
    var s = data.slides[slide];
    var box = el('slide');
    var h = document.createElement('h2');
    var ul = document.createElement('ul');

    (s.b || '').split('\n').filter(Boolean).forEach(function (p) {
      var li = document.createElement('li');
      li.textContent = p;
      ul.appendChild(li);
    });

    box.innerHTML = '';
    box.append(h, ul);
    box.dataset.th = s.th || 0;

    var k = s.sz || 1;
    h.style.fontSize = (1.5 * k) + 'em';
    ul.style.fontSize = k + 'em';
    h.style.textAlign = ul.style.textAlign = s.al || 'left';
    if (s.al === 'center') ul.style.listStylePosition = 'inside';

    if (s.img) {
      var im = document.createElement('img');
      im.src = s.img;
      im.alt = '';
      im.style.cssText = 'display:block;margin:6px auto;max-width:100%;width:' + (s.iw || 50) + '%';
      box.appendChild(im);
    }

    h.textContent = s.t || '';

    (s.shapes || []).forEach(function (sh) {
      var d = document.createElement('i'), from = null;
      d.className = 'shape ' + sh.t;
      d.style.left = sh.x + '%';
      d.style.top = sh.y + '%';
      d.onpointerdown = function (e) {
        e.stopPropagation();
        from = { x: e.clientX, y: e.clientY, l: sh.x, t: sh.y };
        d.setPointerCapture(e.pointerId);
      };
      d.onpointermove = function (e) {
        if (!from) return;
        sh.x = Math.max(0, Math.min(85, from.l + (e.clientX - from.x) / box.clientWidth * 100));
        sh.y = Math.max(0, Math.min(80, from.t + (e.clientY - from.y) / box.clientHeight * 100));
        d.style.left = sh.x + '%';
        d.style.top = sh.y + '%';
      };
      d.onpointerup = d.onpointercancel = function () {
        if (from) { from = null; save(); }
      };
      box.appendChild(d);
    });

    if (!ul.firstChild) ul.appendChild(document.createElement('li'));
    h.contentEditable = ul.contentEditable = 'true';
    h.dataset.ph = 'Click to add title';

    h.oninput = function () {
      s.t = h.textContent;
      el('sTitle').value = s.t;
      save();
      drawList('slideList', data.slides, slide, 'Slide', showSlide);
    };
    ul.oninput = function () {
      if (!ul.firstChild) ul.appendChild(document.createElement('li'));
      s.b = ul.innerText.replace(/\n+/g, '\n').trim();
      el('sBody').value = s.b;
      save();
    };

    if (el('status')) {
      el('status').textContent = 'Slide ' + (slide + 1) + ' of ' + data.slides.length;
    }
  }

  function drawNotes() { drawList('noteList', data.notes, note, 'Note', showNote); }
  function drawSlides() { drawList('slideList', data.slides, slide, 'Slide', showSlide); preview(); }

  function showNote(i) {
    note = Math.max(0, Math.min(i, data.notes.length - 1));
    el('title').value = data.notes[note].t || '';
    el('body').value = data.notes[note].b || '';
    drawNotes();
  }

  function showSlide(i) {
    slide = Math.max(0, Math.min(i, data.slides.length - 1));
    el('sTitle').value = data.slides[slide].t || '';
    el('sBody').value = data.slides[slide].b || '';
    drawSlides();
  }

  el('title').oninput = function () { data.notes[note].t = this.value; save(); drawNotes(); };
  el('body').oninput = function () { data.notes[note].b = this.value; save(); };
  el('sTitle').oninput = function () { data.slides[slide].t = this.value; save(); drawSlides(); };
  el('sBody').oninput = function () { data.slides[slide].b = this.value; save(); preview(); };

  el('addNote').onclick = function () {
    data.notes.push({ t: '', b: '' });
    save(); showNote(data.notes.length - 1);
  };
  el('addSlide').onclick = function () {
    data.slides.push({ t: '', b: '' });
    save(); showSlide(data.slides.length - 1);
  };
  el('fromNote').onclick = function () {
    data.slides.push({ t: data.notes[note].t, b: data.notes[note].b });
    save(); showSlide(data.slides.length - 1);
  };
  el('delNote').onclick = function () {
    data.notes.splice(note, 1);
    if (!data.notes.length) data.notes.push({ t: '', b: '' });
    save(); showNote(Math.max(0, note - 1));
  };
  el('delSlide').onclick = function () {
    data.slides.splice(slide, 1);
    if (!data.slides.length) data.slides.push({ t: '', b: '' });
    save(); showSlide(Math.max(0, slide - 1));
  };

  el('brew').onclick = function () {
    data.notes[note].b = (data.notes[note].b || '')
      .split('\n')
      .map(function (s) { return s.replace(/^[\s•\-\*]+/, '').replace(/\s+/g, ' ').trim(); })
      .filter(Boolean)
      .map(function (s) { return '• ' + s.charAt(0).toUpperCase() + s.slice(1); })
      .join('\n');
    save(); showNote(note);
  };

  /* ---------------- Window Manager & Taskbar ---------------- */
  function marks() {
    document.querySelectorAll('nav [data-app]').forEach(function (b) {
      var w = el(b.dataset.app);
      b.className = w && w.dataset.open ? 'on' : '';
    });
  }

  function openApp(id) {
    el('menu').hidden = true;
    var w = el(id);
    if (!w) return;
    w.hidden = false;
    w.dataset.open = '1';
    w.style.zIndex = ++top_z > 4 ? top_z : (top_z = 5);
    el('menu').style.zIndex = el('nav').style.zIndex = top_z + 1;
    marks();
  }

  document.querySelectorAll('[data-app]').forEach(function (b) {
    b.onclick = function () { openApp(b.dataset.app); };
  });

  el('menuBtn').onclick = function (e) {
    e.stopPropagation();
    el('menu').style.zIndex = el('nav').style.zIndex = Math.max(top_z + 1, 6);
    el('menu').hidden = !el('menu').hidden;
  };

  document.addEventListener('pointerdown', function (e) {
    if (!el('menu').hidden && !el('menu').contains(e.target) && !el('menuBtn').contains(e.target)) {
      el('menu').hidden = true;
    }
  });

  document.querySelectorAll('main:not(#desk)').forEach(function (m) {
    var x = document.createElement('button');
    x.textContent = '✕';
    x.className = 'close';
    x.setAttribute('aria-label', 'Close');
    x.onclick = function (e) {
      e.stopPropagation();
      m.hidden = true;
      delete m.dataset.open;
      m.classList.remove('max');
      m.style.width = m.style.height = m.style.transform = '';
      marks();
    };

    var mn = document.createElement('button');
    var mx = document.createElement('button');
    var grip = document.createElement('div');
    mn.textContent = '—';
    mn.className = 'close min';
    mn.setAttribute('aria-label', 'Minimise');
    mn.onclick = function (e) { e.stopPropagation(); m.hidden = true; };

    mx.textContent = '▢';
    mx.className = 'close maxb';
    mx.setAttribute('aria-label', 'Maximise');
    mx.onclick = function (e) { e.stopPropagation(); m.classList.toggle('max'); };

    grip.textContent = '◢';
    grip.className = 'grip';

    var s = null;
    grip.onpointerdown = function (e) {
      e.stopPropagation();
      s = { x: e.clientX, y: e.clientY, w: m.offsetWidth, h: m.offsetHeight };
      grip.setPointerCapture(e.pointerId);
    };
    grip.onpointermove = function (e) {
      if (!s) return;
      m.style.width = Math.max(220, s.w + e.clientX - s.x) + 'px';
      m.style.height = Math.max(140, s.h + e.clientY - s.y) + 'px';
    };
    grip.onpointerup = grip.onpointercancel = function () { s = null; };

    m.addEventListener('pointerdown', function () { openApp(m.id); });

    if (/^(notes|slides|files|table)View$/.test(m.id)) {
      m.append(mn, mx, grip);
    } else {
      mn.classList.add('solo');
      m.append(mn, grip);
    }
    m.appendChild(x);

    var bar = document.createElement('div'), tx = 0, ty = 0, from = null;
    bar.className = 'bar';
    m.appendChild(bar);
    bar.onpointerdown = function (e) {
      if (m.classList.contains('max')) return;
      var r = m.getBoundingClientRect();
      from = { px: e.clientX, py: e.clientY, x: tx, y: ty, left: r.left, top: r.top, w: r.width };
      bar.setPointerCapture(e.pointerId);
    };
    bar.onpointermove = function (e) {
      if (!from) return;
      var dx = Math.max(60 - from.left - from.w, Math.min(innerWidth - 60 - from.left, e.clientX - from.px));
      var dy = Math.max(-from.top, Math.min(innerHeight - 90 - from.top, e.clientY - from.py));
      tx = from.x + dx;
      ty = from.y + dy;
      m.style.transform = 'translate(' + tx + 'px,' + ty + 'px)';
    };
    bar.onpointerup = bar.onpointercancel = function () { from = null; };
  });

  /* ---------------- Profile, Playlist & Tray ---------------- */
  function showUser() {
    el('hello').textContent = user.name ? 'Hi, ' + user.name : 'IntellecTea';
    var ok = /^https:\/\/((www|m|music)\.)?(youtube\.com|youtu\.be)\//.test(user.yt || '');
    el('ytOpen').hidden = !ok;
    if (ok) el('ytOpen').href = user.yt;
  }

  [['uName', 'name'], ['uGoal', 'goal'], ['yt', 'yt']].forEach(function (f) {
    el(f[0]).value = user[f[1]] || '';
    el(f[0]).oninput = function () {
      user[f[1]] = this.value.trim();
      keep();
      showUser();
    };
  });

  var lastClock = '';
  function tick() {
    var timeStr = new Date(Date.now() + (user.offset || 0))
      .toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: !user.h24 });
    if (timeStr !== lastClock) {
      lastClock = timeStr;
      el('clock').textContent = timeStr;
    }
    el('net').textContent = navigator.onLine ? '📶' : '✈️';
  }
  setInterval(tick, 1000);
  window.addEventListener('online', tick);
  window.addEventListener('offline', tick);

  if (navigator.getBattery) {
    navigator.getBattery().then(function (bt) {
      function showBat() { el('bat').textContent = '🔋' + Math.round(bt.level * 100) + '%'; }
      showBat();
      bt.onlevelchange = showBat;
    }).catch(function () {});
  }

  /* ---------------- To-do ---------------- */
  function showTasks() {
    el('tasks').innerHTML = '';
    user.todos.forEach(function (t, i) {
      var b = document.createElement('button');
      b.textContent = '☐ ' + t;
      b.style.margin = '0 8px 8px 0';
      b.onclick = function () { user.todos.splice(i, 1); keep(); showTasks(); };
      el('tasks').appendChild(b);
    });
  }

  function addTodoTask() {
    var t = el('task').value.trim();
    if (t) { user.todos.push(t); el('task').value = ''; keep(); showTasks(); }
  }
  el('addTask').onclick = addTodoTask;
  el('task').addEventListener('keydown', function (e) { if (e.key === 'Enter') addTodoTask(); });

  /* ---------------- Audio & Focus Timer ---------------- */
  var audio = null, beeper = null, rang = '';

  function sound() {
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
  }

  function beep() {
    if (!audio) return;
    var o = audio.createOscillator();
    o.frequency.value = 880;
    o.connect(audio.destination);
    o.onended = function () { o.disconnect(); };
    o.start();
    o.stop(audio.currentTime + 0.3);
  }

  var left = 1500, end = 0;
  function showTime() {
    if (end) {
      left = Math.max(0, Math.round((end - Date.now()) / 1000));
      if (!left) {
        end = 0;
        if (audio) beep();
      }
    }
    el('time').textContent = left ? Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0') : 'Time’s up!';
  }
  function setTimer(min) { end = 0; left = min * 60; showTime(); }
  el('start').onclick = function () {
    sound();
    if (end) { showTime(); end = 0; }
    else if (left) end = Date.now() + left * 1000;
  };
  el('focus').onclick = function () { setTimer(25); };
  el('rest').onclick = function () { setTimer(5); };
  function applyCustomMin() {
    var n = Number(el('mins').value);
    if (n > 0) setTimer(Math.min(n, 600));
  }
  el('setMin').onclick = applyCustomMin;
  el('mins').addEventListener('keydown', function (e) { if (e.key === 'Enter') applyCustomMin(); });
  setInterval(showTime, 500);

  /* ---------------- Exam & Timetable ---------------- */
  function showDays() {
    if (!user.exam) { el('days').textContent = 'Pick your exam date.'; return; }
    var n = Math.round((new Date(user.exam + 'T00:00') - new Date().setHours(0, 0, 0, 0)) / 86400000);
    el('days').textContent = n > 0 ? n + (n === 1 ? ' day to go' : ' days to go') : n === 0 ? 'Exam is today. All the best!' : 'That date has passed.';
  }
  el('exam').value = user.exam || '';
  el('exam').oninput = function () { user.exam = this.value; keep(); showDays(); };

  function showClasses() {
    el('classes').innerHTML = '';
    user.classes
      .filter(function (c) { return c.day === el('day').value; })
      .sort(function (a, b) { return (a.at || '').localeCompare(b.at || ''); })
      .forEach(function (c) {
        var b = document.createElement('button');
        b.textContent = (c.at || '--:--') + '  ' + c.name;
        b.style.cssText = 'display:block;width:100%;text-align:left;margin-bottom:8px';
        b.onclick = function () { user.classes.splice(user.classes.indexOf(c), 1); keep(); showClasses(); };
        el('classes').appendChild(b);
      });
  }
  el('day').selectedIndex = (new Date().getDay() + 6) % 7;
  el('day').onchange = showClasses;
  function addClassItem() {
    var n = el('subject').value.trim();
    if (!n) return;
    user.classes.push({ day: el('day').value, at: el('at').value, name: n });
    el('subject').value = '';
    keep();
    showClasses();
  }
  el('addClass').onclick = addClassItem;
  el('subject').addEventListener('keydown', function (e) { if (e.key === 'Enter') addClassItem(); });

  /* ---------------- Settings ---------------- */
  function skin() { document.body.dataset.wall = user.wall || ''; }
  ['wall', 'h24'].forEach(function (k) {
    el(k).value = user[k] || '';
    el(k).onchange = function () { user[k] = this.value; keep(); skin(); tick(); };
  });
  el('clockAt').onchange = function () {
    if (!this.value) return;
    var p = this.value.split(':'), d = new Date(), now = d.getTime();
    user.offset = d.setHours(Number(p[0]), Number(p[1])) - now;
    keep();
    tick();
  };
  el('realTime').onclick = function () { user.offset = 0; el('clockAt').value = ''; keep(); tick(); };
  el('wipe').onclick = function () {
    if (this.textContent !== 'Tap again to erase everything') {
      this.textContent = 'Tap again to erase everything';
      return;
    }
    try { localStorage.removeItem('intellectea'); localStorage.removeItem('intellectea-user'); } catch (e) {}
    location.reload();
  };

  /* ---------------- Slides Tools & Presentation ---------------- */
  el('dup').onclick = function () {
    var copy = JSON.parse(JSON.stringify(data.slides[slide]));
    data.slides.splice(slide + 1, 0, copy);
    save();
    showSlide(slide + 1);
  };

  function moveSlide(by) {
    var to = slide + by;
    if (to < 0 || to >= data.slides.length) return;
    data.slides.splice(to, 0, data.slides.splice(slide, 1)[0]);
    save();
    showSlide(to);
  }
  el('up').onclick = function () { moveSlide(-1); };
  el('down').onclick = function () { moveSlide(1); };
  el('theme').onclick = function () {
    data.slides[slide].th = ((data.slides[slide].th || 0) + 1) % 3;
    save();
    preview();
  };

  function stage() {
    el('stage').innerHTML = el('slide').innerHTML;
    el('stage').querySelectorAll('[contenteditable]').forEach(function (n) {
      n.removeAttribute('contenteditable');
      n.removeAttribute('data-ph');
    });
    el('stage').dataset.th = el('slide').dataset.th;
  }

  el('present').onclick = function () {
    el('show').hidden = false;
    el('show').style.zIndex = top_z + 2;
    stage();
  };
  el('stage').onclick = function () {
    if (slide + 1 < data.slides.length) { showSlide(slide + 1); stage(); }
    else el('show').hidden = true;
  };
  el('exit').onclick = function () { el('show').hidden = true; };

  document.addEventListener('keydown', function (e) {
    if (el('show').hidden) return;
    if (e.key === 'Escape') {
      el('show').hidden = true;
    } else if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (slide + 1 < data.slides.length) { showSlide(slide + 1); stage(); }
      else el('show').hidden = true;
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (slide > 0) { showSlide(slide - 1); stage(); }
    }
  });

  function change(fn) {
    var s = data.slides[slide];
    fn(s);
    preview();
    if (!save()) {
      delete s.img;
      preview();
      el('pic').textContent = 'Storage full';
    }
  }

  function insertPicture(blob) {
    var url = URL.createObjectURL(blob), im = new Image();
    im.onload = function () {
      var r = Math.min(1, 800 / Math.max(im.width, im.height));
      var c = document.createElement('canvas');
      c.width = im.width * r;
      c.height = im.height * r;
      var g = c.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      change(function (s) { s.img = c.toDataURL('image/jpeg', 0.8); });
    };
    im.onerror = function () { URL.revokeObjectURL(url); };
    im.src = url;
  }

  el('pic').onclick = function () { el('picFile').click(); };
  el('picFile').onchange = function () { if (this.files[0]) insertPicture(this.files[0]); this.value = ''; };
  el('picSize').onclick = function () { change(function (s) { s.iw = (s.iw || 50) >= 100 ? 25 : (s.iw || 50) + 25; }); };
  el('noPic').onclick = function () { change(function (s) { delete s.img; }); };
  el('bigger').onclick = function () { change(function (s) { s.sz = Math.min(2, (s.sz || 1) + 0.2); }); };
  el('smaller').onclick = function () { change(function (s) { s.sz = Math.max(0.6, (s.sz || 1) - 0.2); }); };
  el('align').onclick = function () { change(function (s) { s.al = s.al === 'center' ? 'right' : s.al === 'right' ? 'left' : 'center'; }); };

  [['shRect', 'rect'], ['shCircle', 'circle'], ['shTri', 'tri'], ['shStar', 'star'], ['shLine', 'line']].forEach(function (p) {
    el(p[0]).onclick = function () { change(function (s) { s.shapes = (s.shapes || []).concat({ t: p[1], x: 40, y: 55 }); }); };
  });
  el('noShape').onclick = function () { change(function (s) { s.shapes = (s.shapes || []).slice(0, -1); }); };

  var tabs = {
    Home: ['addSlide', 'dup', 'delSlide', 'up', 'down', 'bigger', 'smaller', 'align'],
    Insert: ['pic', 'picSize', 'noPic', 'shRect', 'shCircle', 'shTri', 'shStar', 'shLine', 'noShape', 'fromNote'],
    Design: ['theme'],
    'Slide Show': ['present']
  };
  var tabRow = document.createElement('div'), statusBar = document.createElement('div');
  tabRow.id = 'tabRow';
  statusBar.id = 'status';
  function pickTab(name) {
    tabRow.querySelectorAll('button').forEach(function (b) { b.className = b.textContent === name ? 'on' : ''; });
    Object.keys(tabs).forEach(function (t) {
      tabs[t].forEach(function (id) { el('ribbon').appendChild(el(id)); el(id).hidden = t !== name; });
    });
  }
  Object.keys(tabs).forEach(function (t) { tabRow.appendChild(button(t, function () { pickTab(t); })); });
  el('slidesView').insertBefore(tabRow, el('ribbon'));
  el('slidesView').insertBefore(statusBar, el('slidesView').querySelector('.grip'));
  pickTab('Home');

  /* ---------------- Files App (IndexedDB) ---------------- */
  var activeViewUrl = null;
  function clearViewer() {
    if (activeViewUrl) { URL.revokeObjectURL(activeViewUrl); activeViewUrl = null; }
    el('viewer').innerHTML = '';
  }

  function store(mode, run) {
    var open = indexedDB.open('intellectea-files', 1);
    open.onupgradeneeded = function () { open.result.createObjectStore('f', { autoIncrement: true }); };
    open.onerror = function () { el('fileMsg').textContent = 'This browser is blocking file storage.'; };
    open.onsuccess = function () {
      var t = open.result.transaction('f', mode);
      run(t.objectStore('f'));
      t.oncomplete = function () { open.result.close(); if (mode === 'readwrite') listFiles(); };
      t.onabort = function () { el('fileMsg').textContent = 'Could not save. Storage may be full.'; };
    };
  }

  function view(f) {
    clearViewer();
    var v = el('viewer');
    if (f.type.indexOf('image/') === 0) {
      var im = document.createElement('img');
      activeViewUrl = URL.createObjectURL(f);
      im.src = activeViewUrl;
      im.style.maxWidth = '100%';
      v.append(button('Add to current slide', function () { insertPicture(f); openApp('slidesView'); }), im);
    } else if (f.type.indexOf('text/') === 0 || /\.(txt|md|py|js|html|css|json|csv)$/i.test(f.name)) {
      f.slice(0, 20000).text().then(function (t) {
        var p = document.createElement('pre');
        p.textContent = t;
        p.style.whiteSpace = 'pre-wrap';
        v.appendChild(p);
      });
    } else {
      v.textContent = 'No preview for this file type yet.';
    }
  }

  var kind = '', picked = null;
  function listFiles() {
    store('readonly', function (s) {
      var cleared = false;
      s.openCursor().onsuccess = function (e) {
        if (!cleared) { el('fileList').innerHTML = ''; cleared = true; }
        var c = e.target.result;
        if (!c) return;
        var f = c.value, key = c.key;
        var type = f.type.indexOf('image/') === 0 ? 'Pictures'
          : /\.(txt|md|pdf|docx?|pptx?|xlsx?|csv|py|js|html|css|json)$/i.test(f.name) ? 'Documents' : 'Other';
        if (!kind || kind === type) {
          var tile = button('', function () {
            el('fileList').querySelectorAll('button').forEach(function (b) { b.className = ''; });
            tile.className = 'on';
            picked = key;
            el('delFile').disabled = false;
            view(f);
          });
          var icon = document.createElement('span'), name = document.createElement('div'), size = document.createElement('small');
          icon.textContent = type === 'Pictures' ? '🖼️' : type === 'Documents' ? '📄' : '📦';
          name.textContent = f.name;
          size.textContent = Math.ceil(f.size / 1024) + ' KB';
          tile.title = f.name;
          tile.append(icon, name, size);
          el('fileList').appendChild(tile);
        }
        c.continue();
      };
    });
  }

  el('upload').onchange = function () {
    var files = Array.from(this.files);
    store('readwrite', function (s) { files.forEach(function (f) { s.add(f); }); });
    this.value = '';
  };

  el('side').querySelectorAll('button').forEach(function (b) {
    b.onclick = function () {
      el('side').querySelectorAll('button').forEach(function (o) { o.className = ''; });
      b.className = 'on';
      kind = b.dataset.k;
      picked = null;
      el('delFile').disabled = true;
      clearViewer();
      el('folder').textContent = kind || 'All files';
      listFiles();
    };
  });

  el('delFile').onclick = function () {
    if (picked === null) return;
    var key = picked;
    picked = null;
    this.disabled = true;
    clearViewer();
    store('readwrite', function (x) { x.delete(key); });
  };

  /* ---------------- Calendar & Alarms ---------------- */
  var shown = new Date();
  shown.setDate(1);
  function showCal() {
    var y = shown.getFullYear(), m = shown.getMonth(), now = new Date();
    el('month').textContent = shown.toLocaleDateString([], { month: 'long', year: 'numeric' });
    el('cal').innerHTML = '';
    ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].forEach(function (d) {
      var c = document.createElement('b');
      c.textContent = d;
      el('cal').appendChild(c);
    });
    for (var i = (shown.getDay() + 6) % 7; i > 0; i--) el('cal').appendChild(document.createElement('span'));
    for (var d = 1; d <= new Date(y, m + 1, 0).getDate(); d++) {
      var c = document.createElement('span');
      c.textContent = d;
      if (d === now.getDate() && m === now.getMonth() && y === now.getFullYear()) c.className = 'now';
      el('cal').appendChild(c);
    }
  }
  el('prev').onclick = function () { shown.setMonth(shown.getMonth() - 1); showCal(); };
  el('next').onclick = function () { shown.setMonth(shown.getMonth() + 1); showCal(); };
  el('today').onclick = function () { shown = new Date(); shown.setDate(1); showCal(); };

  function showAlarms() {
    el('alarms').innerHTML = '';
    user.alarms.forEach(function (t, i) {
      var b = button('⏰ ' + t + '   ✕', function () { user.alarms.splice(i, 1); keep(); showAlarms(); });
      b.style.margin = '0 8px 8px 0';
      el('alarms').appendChild(b);
    });
  }
  el('addAlarm').onclick = function () {
    var t = el('alarmAt').value;
    if (!t) return;
    sound();
    if (user.alarms.indexOf(t) < 0) user.alarms.push(t);
    user.alarms.sort();
    keep();
    showAlarms();
  };
  document.addEventListener('pointerdown', function () { if (user.alarms.length) sound(); });
  setInterval(function () {
    var d = new Date(Date.now() + (user.offset || 0));
    var t = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    if (t !== rang && user.alarms.indexOf(t) >= 0) {
      rang = t;
      el('ring').hidden = false;
      el('ring').style.zIndex = top_z + 3;
      clearInterval(beeper);
      beeper = setInterval(beep, 600);
    }
  }, 1000);
  el('stop').onclick = function () { el('ring').hidden = true; clearInterval(beeper); };

  /* ---------------- Init ---------------- */
  function navSize() { document.body.style.setProperty('--nav', el('nav').offsetHeight + 'px'); }
  window.addEventListener('resize', navSize);
  window.addEventListener('load', navSize);
  navSize();

  el('navLogo').src = el('logo').src;
  el('warn').hidden = true;

  skin();
  tick();
  showUser();
  showTasks();
  showDays();
  showClasses();
  listFiles();
  showCal();
  showAlarms();
  showNote(0);
  showSlide(0);

  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    navigator.serviceWorker.register('./sw.js').catch(function () {});
  }
})();
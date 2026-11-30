/* app.js — lil countdowns ♡ */
(function () {
  'use strict';

  const KEY = 'kawaii-countdown-v1';
  const ROLL_HOUR = 3;            // the day flips at 3am
  const UNDO_MS = 5000;

  /* ---------- palette ---------- */
  const PALETTE = {
    strawberry: { c: '#ffb3c8', light: '#ffe4ec', mid: '#ff9dba', deep: '#e0517f' },
    lavender:   { c: '#d7c3ff', light: '#f2eaff', mid: '#c2a6ff', deep: '#8a5ee0' },
    peach:      { c: '#ffc9a6', light: '#ffeee2', mid: '#ffb486', deep: '#e0733a' },
    mint:       { c: '#aeecce', light: '#e4fbf0', mid: '#90dfba', deep: '#2b9b6b' },
    sky:        { c: '#b5dcff', light: '#e8f4ff', mid: '#98cbff', deep: '#3b84d4' },
    butter:     { c: '#ffe796', light: '#fff9db', mid: '#ffd968', deep: '#c49512' },
    bubblegum:  { c: '#ffc0ea', light: '#ffeaf8', mid: '#ffa5de', deep: '#c6469d' },
    aqua:       { c: '#a9efea', light: '#e3fcfa', mid: '#88e4dd', deep: '#1f9f97' },
  };
  const COLOR_KEYS = Object.keys(PALETTE);

  const DONE_WORDS  = ['yay!', 'done!', 'slay ♡', 'so proud!', 'u did it!', 'queen ♡', 'yippee!', 'love that!'];
  const WATER_WORDS = ['+1 ♡', 'sip sip!', 'glug glug', 'hydrated!', 'yum ♡', '+1 cup!'];

  /* ---------- day math (3am rollover, DST safe) ---------- */
  const params = new URLSearchParams(location.search);
  let dayOffset = parseInt(params.get('dayOffset') || '0', 10) || 0;

  function dayIndex(date) {
    // wall-clock based: before 3am still counts as yesterday (Date.UTC handles day 0)
    const back = date.getHours() < ROLL_HOUR ? 1 : 0;
    return Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate() - back) / 864e5);
  }
  const today = () => dayIndex(new Date()) + dayOffset;

  /* ---------- state ---------- */
  let uid = Date.now();
  const newId = () => 't' + (uid++).toString(36);

  function seed() {
    const T = today();
    const cd = (name, interval, left, color) =>
      ({ id: newId(), kind: 'countdown', name, interval, lastDone: T - (interval - left), color });
    return {
      sound: true,
      tasks: [
        cd('hair wash', 5, 3, 'strawberry'),
        cd('laundry',   7, 6, 'lavender'),
        cd('friends',   7, 2, 'peach'),
        cd('walk',      3, 3, 'mint'),
        { id: newId(), kind: 'water', name: 'water', goal: 8, count: 0, countDay: T, color: 'sky' },
        cd('clean',     7, 1, 'butter'),
      ],
    };
  }

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && Array.isArray(s.tasks)) return s;
    } catch (e) {}
    return seed();
  }
  let state = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} };
  save();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  FX.sound.on = state.sound !== false;

  const remaining = t => t.interval - (today() - t.lastDone);
  function freshenWater() {
    let changed = false;
    for (const t of state.tasks) {
      if (t.kind === 'water' && t.countDay !== today()) { t.count = 0; t.countDay = today(); changed = true; }
    }
    if (changed) save();
  }

  /* ---------- helpers ---------- */
  const $ = s => document.querySelector(s);
  const grid = $('#grid');
  const tileEls = new Map();
  const tempMood = new Map();

  function rgba(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
  }
  function applyColor(el, key) {
    const p = PALETTE[key] || PALETTE.strawberry;
    el.style.setProperty('--c', p.c);
    el.style.setProperty('--c-light', p.light);
    el.style.setProperty('--c-mid', p.mid);
    el.style.setProperty('--c-deep', p.deep);
    el.style.setProperty('--c-under', rgba(p.deep, 0.2));
    el.style.setProperty('--c-glow', rgba(p.deep, 0.42));
    el.style.setProperty('--water-a', rgba(p.deep, 0.42));
    el.style.setProperty('--water-b', rgba(p.deep, 0.26));
    el.style.setProperty('--water-c', rgba(p.deep, 0.62));
  }
  const pick = a => a[(Math.random() * a.length) | 0];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function starPath(cx, cy, r) {
    let d = '';
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 ? r * 0.5 : r;
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rr).toFixed(2) + ' ' + (cy + Math.sin(a) * rr).toFixed(2);
    }
    return d + 'Z';
  }

  const FACE = `
  <svg viewBox="0 0 60 28" aria-hidden="true">
    <ellipse class="blush" cx="7" cy="18" rx="5.5" ry="3.2"/>
    <ellipse class="blush" cx="53" cy="18" rx="5.5" ry="3.2"/>
    <g class="m m-happy">
      <g class="eyes">
        <ellipse class="ink" cx="16" cy="11" rx="3.6" ry="4.4"/><ellipse class="ink" cx="44" cy="11" rx="3.6" ry="4.4"/>
        <circle class="shine" cx="17.3" cy="9.3" r="1.5"/><circle class="shine" cx="45.3" cy="9.3" r="1.5"/>
      </g>
      <path class="inkS" d="M24.5 16.5q2.75 3.4 5.5 0q2.75 3.4 5.5 0"/>
    </g>
    <g class="m m-soon">
      <path class="star" d="${starPath(16, 11, 6)}"/><path class="star" d="${starPath(44, 11, 6)}"/>
      <path class="ink" d="M25 15.5h10q0 7.5-5 7.5t-5-7.5z"/>
      <path class="tongue" d="M27.3 20.6q2.7-2 5.4 0q-1 2-2.7 2t-2.7-2z"/>
    </g>
    <g class="m m-late">
      <path class="inkS" d="M10.5 4.5L20 1.8"/><path class="inkS" d="M40 1.8L49.5 4.5"/>
      <g class="eyes">
        <ellipse class="ink" cx="16" cy="11.5" rx="3.4" ry="4"/><ellipse class="ink" cx="44" cy="11.5" rx="3.4" ry="4"/>
        <circle class="shine" cx="17.2" cy="10" r="1.4"/><circle class="shine" cx="45.2" cy="10" r="1.4"/>
        <circle class="shine" cx="14.8" cy="13.2" r=".8"/><circle class="shine" cx="42.8" cy="13.2" r=".8"/>
      </g>
      <path class="inkS" d="M23 20q1.75-2.6 3.5 0t3.5 0t3.5 0t3.5 0"/>
      <path class="sweat" d="M56 1q3.2 4.2 3.2 6.2a3.2 3.2 0 0 1-6.4 0q0-2 3.2-6.2z"/>
    </g>
    <g class="m m-yay">
      <path class="inkS" d="M11.5 12.5q4.5-6.5 9 0"/><path class="inkS" d="M39.5 12.5q4.5-6.5 9 0"/>
      <path class="ink" d="M23 15h14q0 9-7 9t-7-9z"/>
      <path class="tongue" d="M26.4 21.3q3.6-2.8 7.2 0q-1.3 2.5-3.6 2.5t-3.6-2.5z"/>
    </g>
    <g class="m m-party">
      <path class="star" d="${starPath(16, 11, 6.2)}"/><path class="star" d="${starPath(44, 11, 6.2)}"/>
      <path class="ink" d="M23 15h14q0 9-7 9t-7-9z"/>
      <path class="tongue" d="M26.4 21.3q3.6-2.8 7.2 0q-1.3 2.5-3.6 2.5t-3.6-2.5z"/>
    </g>
    <g class="m m-sleepy">
      <path class="inkS" d="M11.5 11q4.5 4 9 0"/><path class="inkS" d="M39.5 11q4.5 4 9 0"/>
      <ellipse class="ink" cx="30" cy="19.5" rx="2.3" ry="2.7"/>
    </g>
  </svg>`;

  const TWINKLE = '<svg viewBox="0 0 16 16"><path d="M8 0Q8 8 16 8Q8 8 8 16Q8 8 0 8Q8 8 8 0Z"/></svg>';
  const WAVE = (cls) => `<svg class="${cls}" viewBox="0 0 200 16" preserveAspectRatio="none"><path d="M0 8 Q12.5 0 25 8 T50 8 T75 8 T100 8 T125 8 T150 8 T175 8 T200 8 V16 H0Z"/></svg>`;

  /* ---------- tiles ---------- */
  function displayFor(t) {
    if (t.kind === 'water') return String(t.count);
    return String(remaining(t));
  }
  function moodFor(t) {
    if (tempMood.has(t.id)) return tempMood.get(t.id);
    if (t.kind === 'water') return t.count >= t.goal ? 'party' : t.count === 0 ? 'sleepy' : 'happy';
    const r = remaining(t);
    return r < 0 ? 'late' : r <= 1 ? 'soon' : 'happy';
  }

  function makeTile(t, i, enter) {
    const el = document.createElement('button');
    el.className = 'tile' + (enter ? ' enter' : '');
    el.dataset.id = t.id;
    el.style.setProperty('--d', (-(i * 0.73) % 4.6).toFixed(2) + 's');
    el.style.setProperty('--d2', (i * 0.55).toFixed(2) + 's');
    el.style.setProperty('--d3', (i * 1.37 % 5.5).toFixed(2) + 's');
    el.style.setProperty('--ed', (i * 0.07).toFixed(2) + 's');
    applyColor(el, t.color);

    let water = '';
    if (t.kind === 'water') {
      const bubbles = Array.from({ length: 6 }, (_, b) =>
        `<i class="bubble" style="left:${10 + b * 15}%;width:${5 + (b % 3) * 3}px;height:${5 + (b % 3) * 3}px;animation-duration:${2.4 + (b % 4) * 0.7}s;animation-delay:${-b * 0.6}s"></i>`).join('');
      water = `<div class="water"><div class="water-body"></div>${WAVE('w2')}${WAVE('w1')}${bubbles}</div>`;
    }

    el.innerHTML = `
      <div class="ring"></div>
      <div class="tile-body">
        ${water}
        <div class="gloss"></div>
        <div class="twinkle">${TWINKLE}</div>
        <div class="num"></div>
        ${t.kind === 'water' ? '<div class="of"></div>' : ''}
        <div class="face">${FACE}</div>
      </div>
      <div class="label"></div>
      <div class="tag tag-late">late!</div>
      <div class="tag tag-today">today!</div>
      <div class="tag tag-goal">goal ♡</div>`;
    el.setAttribute('aria-label', t.name);
    if (enter) setTimeout(() => el.classList.remove('enter'), 1400);

    el.addEventListener('pointerdown', () => el.classList.add('pressed'));
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev =>
      el.addEventListener(ev, () => el.classList.remove('pressed')));
    el.addEventListener('click', () => onTap(t.id));
    el.addEventListener('contextmenu', e => e.preventDefault());
    return el;
  }

  function setNum(el, text, animate, dir) {
    const box = el.querySelector('.num');
    const cur = box.querySelector('span:not(.out)');
    if (cur && cur.textContent === text) return;
    const span = document.createElement('span');
    span.textContent = text;
    if (text.length >= 3) span.classList.add('small');
    if (!animate || !cur) { box.innerHTML = ''; box.appendChild(span); return; }
    const down = dir === 'down' ? ' down' : '';
    cur.className = (cur.classList.contains('small') ? 'small ' : '') + 'out' + down;
    span.className += ' in' + down;
    box.appendChild(span);
    setTimeout(() => cur.remove(), 380);
  }

  function updateTile(t, animate, dir) {
    const el = tileEls.get(t.id);
    if (!el) return;
    applyColor(el, t.color);
    el.querySelector('.label').textContent = t.name;
    el.setAttribute('aria-label', t.name);
    setNum(el, displayFor(t), animate, dir);
    el.dataset.mood = moodFor(t);
    if (t.kind === 'water') {
      const pct = Math.min(t.count / Math.max(t.goal, 1), 1);
      el.querySelector('.water').style.height = (pct * 100).toFixed(1) + '%';
      el.querySelector('.of').textContent = '/' + t.goal;
      el.classList.toggle('goal', t.count >= t.goal);
    } else {
      el.classList.toggle('due', remaining(t) === 0);
    }
  }

  function buildGrid(enter) {
    freshenWater();
    grid.innerHTML = '';
    tileEls.clear();
    state.tasks.forEach((t, i) => {
      const el = makeTile(t, i, enter);
      tileEls.set(t.id, el);
      grid.appendChild(el);
      updateTile(t, false);
    });
    updateHeader();
  }

  function refreshAll(animate) {
    freshenWater();
    state.tasks.forEach(t => updateTile(t, animate, 'down'));
    updateHeader();
  }

  const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  function updateHeader() {
    const d = new Date(today() * 864e5);
    $('#helloDay').textContent = DAYS[d.getUTCDay()] + ' ♡';
    $('#helloDate').textContent = MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate();
    const cds = state.tasks.filter(t => t.kind === 'countdown');
    const late = cds.filter(t => remaining(t) < 0).length;
    const due = cds.filter(t => remaining(t) === 0).length;
    $('#foot').textContent =
      late ? `${late} thing${late > 1 ? 's' : ''} overdue · u got this ♡` :
      due  ? `${due} thing${due > 1 ? 's' : ''} due today ✨` :
      state.tasks.length ? 'all caught up · tap when you do it ♡' : 'tap the pencil to add something ♡';
  }

  /* ---------- tapping ---------- */
  function centerOf(el) {
    const r = el.querySelector('.tile-body').getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, r };
  }
  function squish(el) {
    el.classList.remove('squish');
    void el.offsetWidth;
    el.classList.add('squish');
    clearTimeout(el._sq);
    el._sq = setTimeout(() => el.classList.remove('squish'), 850);
  }
  function setTemp(t, mood, ms) {
    tempMood.set(t.id, mood);
    clearTimeout(tempMood['_' + t.id]);
    tempMood['_' + t.id] = setTimeout(() => { tempMood.delete(t.id); updateTile(t, false); }, ms);
  }

  function onTap(id) {
    const t = state.tasks.find(x => x.id === id);
    const el = tileEls.get(id);
    if (!t || !el) return;
    freshenWater();
    const snap = JSON.parse(JSON.stringify(t));
    const p = PALETTE[t.color] || PALETTE.strawberry;
    const { x, y, r } = centerOf(el);
    FX.haptic();
    squish(el);

    if (t.kind === 'water') {
      t.count += 1;
      t.countDay = today();
      save();
      setTemp(t, t.count >= t.goal ? 'party' : 'yay', 1300);
      updateTile(t, true, 'up');
      const water = el.querySelector('.water');
      water.classList.remove('slosh'); void water.offsetWidth; water.classList.add('slosh');
      const pct = Math.min(t.count / Math.max(t.goal, 1), 1);
      const surfaceY = r.bottom - r.height * pct;
      FX.splash(x, Math.max(r.top + 20, surfaceY), [p.deep, p.c, '#ffffff', p.mid]);
      FX.sound.bloop(t.count);
      FX.popText(x, r.top, pick(WATER_WORDS), p.deep);
      if (t.count === t.goal) setTimeout(() => celebrateGoal(t), 280);
      showUndo(`${t.name}: ${t.count} of ${t.goal} 💧`, snap);
    } else {
      const before = remaining(t);
      t.lastDone = today();
      save();
      setTemp(t, 'yay', 1700);
      updateTile(t, true, remaining(t) >= before ? 'up' : 'down');
      FX.burst(x, y, [p.c, p.deep, p.mid, '#ffffff', '#ff8fb8', '#fff3a6'], { ring: r.width * 0.85 });
      FX.sound.done();
      FX.popText(x, r.top, pick(DONE_WORDS), p.deep);
      showUndo(`${t.name} done ✨`, snap);
    }
    updateHeader();
  }

  function celebrateGoal(t) {
    FX.rain(2.5);
    FX.sound.fanfare();
    $('#bannerText').textContent = `${t.goal} ${t.name === 'water' ? 'cups' : t.name}!`;
    const b = $('#banner');
    b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
    setTimeout(() => b.classList.remove('show'), 3000);
    [0, 180, 360].forEach(ms => setTimeout(() => FX.haptic(), ms));
  }

  /* ---------- undo ---------- */
  let undoSnap = null, undoTimer = null;
  const toast = $('#toast'), toastBar = $('#toastBar');
  function showUndo(text, snap) {
    undoSnap = snap;
    $('#toastText').textContent = text;
    toast.classList.add('show');
    toastBar.style.setProperty('--t', UNDO_MS + 'ms');
    toastBar.classList.remove('run'); void toastBar.offsetWidth; toastBar.classList.add('run');
    clearTimeout(undoTimer);
    undoTimer = setTimeout(hideUndo, UNDO_MS);
  }
  function hideUndo() { toast.classList.remove('show'); undoSnap = null; }
  $('#toastUndo').addEventListener('click', () => {
    if (!undoSnap) return;
    const t = state.tasks.find(x => x.id === undoSnap.id);
    if (t) {
      Object.assign(t, undoSnap);
      save();
      tempMood.delete(t.id);
      updateTile(t, true, 'down');
      const el = tileEls.get(t.id);
      if (el) squish(el);
      FX.sound.undo();
      FX.haptic();
      updateHeader();
    }
    clearTimeout(undoTimer);
    hideUndo();
  });

  /* ---------- edit sheet ---------- */
  const sheetWrap = $('#sheetWrap'), sheetBody = $('#sheetBody');
  const ICON = {
    up:   '<svg viewBox="0 0 24 24"><path d="M6 14l6-6 6 6"/></svg>',
    down: '<svg viewBox="0 0 24 24"><path d="M6 10l6 6 6-6"/></svg>',
    del:  '<svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/></svg>',
  };

  function stepper(action, value, unit) {
    return `<div class="stepper" data-action="${action}">
      <button data-step="-1" aria-label="less">−</button>
      <output>${value}${unit ? `<small>${unit}</small>` : ''}</output>
      <button data-step="1" aria-label="more">+</button></div>`;
  }

  function cardHTML(t, i) {
    const n = state.tasks.length;
    const rows = t.kind === 'water'
      ? `<div class="row"><span class="row-label">daily goal</span>${stepper('goal', t.goal)}</div>
         <div class="row"><span class="row-label">so far today</span>${stepper('count', t.count)}</div>`
      : `<div class="row"><span class="row-label">every</span>${stepper('interval', t.interval, t.interval === 1 ? 'day' : 'days')}</div>
         <div class="row"><span class="row-label">days left now</span>${stepper('left', remaining(t))}</div>`;
    const sw = COLOR_KEYS.map(k => {
      const p = PALETTE[k];
      return `<button class="swatch${k === t.color ? ' on' : ''}" data-color="${k}" aria-label="${k}"
        style="--sc:${p.c};--sl:${p.light};--sd:${p.deep}"></button>`;
    }).join('');
    return `<div class="card" data-id="${t.id}">
      <div class="card-top">
        <input class="name-input" value="${esc(t.name)}" maxlength="24" enterkeyhint="done" aria-label="name">
        <button class="mini" data-move="-1" ${i === 0 ? 'disabled' : ''} aria-label="move up">${ICON.up}</button>
        <button class="mini" data-move="1" ${i === n - 1 ? 'disabled' : ''} aria-label="move down">${ICON.down}</button>
        <button class="mini del" aria-label="delete">${ICON.del}</button>
      </div>
      ${rows}
      <div class="swatches">${sw}</div>
    </div>`;
  }

  function renderSheet() {
    sheetBody.innerHTML =
      state.tasks.map(cardHTML).join('') +
      `<div class="add-row">
         <button class="add-btn" data-add="countdown">+ countdown</button>
         <button class="add-btn" data-add="water">+ daily counter</button>
       </div>
       <div class="settings">
         <div class="row"><span class="row-label">sounds</span><button class="toggle${state.sound !== false ? ' on' : ''}" id="soundToggle" aria-label="sounds"></button></div>
       </div>
       <div class="hint">countdowns tick down &amp; counters reset at 3am ✨<br>your stuff is saved right here on your phone</div>`;
    sheetBody.querySelectorAll('.card').forEach(c => {
      const t = state.tasks.find(x => x.id === c.dataset.id);
      if (t) applyColor(c, t.color);
    });
  }

  function openSheet() {
    renderSheet();
    sheetWrap.classList.add('open');
    FX.sound.pop();
  }
  function closeSheet() {
    document.activeElement && document.activeElement.blur();
    sheetWrap.classList.remove('open');
    buildGrid(false);
  }
  $('#editBtn').addEventListener('click', openSheet);
  $('#sheetDone').addEventListener('click', closeSheet);
  $('#sheetBackdrop').addEventListener('click', closeSheet);

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  sheetBody.addEventListener('input', e => {
    if (!e.target.classList.contains('name-input')) return;
    const t = state.tasks.find(x => x.id === e.target.closest('.card').dataset.id);
    if (!t) return;
    t.name = e.target.value.trim() || 'untitled';
    save();
    updateTile(t, false);
  });
  sheetBody.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.classList.contains('name-input')) e.target.blur();
  });

  sheetBody.addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const card = btn.closest('.card');
    const t = card && state.tasks.find(x => x.id === card.dataset.id);

    if (btn.id === 'soundToggle') {
      state.sound = !(state.sound !== false);
      FX.sound.on = state.sound;
      btn.classList.toggle('on', state.sound);
      save();
      FX.sound.pop();
      return;
    }

    if (btn.dataset.add) {
      const used = new Set(state.tasks.map(x => x.color));
      const color = COLOR_KEYS.find(k => !used.has(k)) || pick(COLOR_KEYS);
      const nt = btn.dataset.add === 'water'
        ? { id: newId(), kind: 'water', name: 'counter', goal: 5, count: 0, countDay: today(), color }
        : { id: newId(), kind: 'countdown', name: 'new thing', interval: 7, lastDone: today(), color };
      state.tasks.push(nt);
      save();
      renderSheet();
      buildGrid(false);
      FX.sound.done();
      const input = sheetBody.querySelector(`.card[data-id="${nt.id}"] .name-input`);
      if (input) {
        input.closest('.card').scrollIntoView({ behavior: 'smooth', block: 'center' });
        input.focus(); input.select();
      }
      return;
    }

    if (!t) return;

    if (btn.dataset.step) {
      const step = +btn.dataset.step;
      const action = btn.closest('.stepper').dataset.action;
      if (action === 'interval') t.interval = clamp(t.interval + step, 1, 365);
      if (action === 'left') {
        const left = clamp(remaining(t) + step, -99, 999);
        t.lastDone = today() - (t.interval - left);
      }
      if (action === 'goal')  t.goal = clamp(t.goal + step, 1, 50);
      if (action === 'count') { t.count = clamp(t.count + step, 0, 999); t.countDay = today(); }
      save();
      const vals = {
        interval: [t.interval, t.interval === 1 ? 'day' : 'days'],
        left: [remaining(t)], goal: [t.goal], count: [t.count],
      };
      // refresh every stepper on this card (interval also changes "days left")
      card.querySelectorAll('.stepper').forEach(s => {
        const [v, u] = vals[s.dataset.action];
        s.querySelector('output').innerHTML = v + (u ? `<small>${u}</small>` : '');
      });
      updateTile(t, true, step > 0 ? 'up' : 'down');
      updateHeader();
      FX.sound.tick();
      return;
    }

    if (btn.dataset.color) {
      t.color = btn.dataset.color;
      save();
      card.querySelectorAll('.swatch').forEach(s => s.classList.toggle('on', s === btn));
      applyColor(card, t.color);
      updateTile(t, false);
      FX.sound.tick();
      return;
    }

    if (btn.dataset.move) {
      const i = state.tasks.indexOf(t);
      const j = i + +btn.dataset.move;
      if (j < 0 || j >= state.tasks.length) return;
      [state.tasks[i], state.tasks[j]] = [state.tasks[j], state.tasks[i]];
      save();
      renderSheet();
      buildGrid(false);
      FX.sound.tick();
      return;
    }

    if (btn.classList.contains('del')) {
      if (!btn.classList.contains('sure')) {
        btn.classList.add('sure');
        btn.textContent = 'sure?';
        setTimeout(() => {
          if (btn.isConnected) { btn.classList.remove('sure'); btn.innerHTML = ICON.del; }
        }, 2500);
        return;
      }
      card.classList.add('removing');
      FX.sound.undo();
      setTimeout(() => {
        state.tasks = state.tasks.filter(x => x !== t);
        save();
        renderSheet();
        buildGrid(false);
      }, 300);
    }
  });

  /* ---------- day rollover ---------- */
  let lastDay = today();
  function checkDay() {
    if (today() !== lastDay) { lastDay = today(); refreshAll(true); }
  }
  function scheduleRollover() {
    const now = new Date();
    const next = new Date(now);
    next.setHours(ROLL_HOUR, 0, 2, 0);
    if (next <= now) next.setDate(next.getDate() + 1);
    setTimeout(() => { checkDay(); scheduleRollover(); }, Math.min(next - now, 2 ** 31 - 1));
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkDay(); });
  addEventListener('focus', checkDay);
  addEventListener('pageshow', checkDay);
  setInterval(checkDay, 60e3);
  scheduleRollover();

  /* ---------- go ---------- */
  buildGrid(true);

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').catch(() => {});
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController && !reloaded) { reloaded = true; location.reload(); }
    });
  }

  // little hooks for testing in the console
  window.__cd = {
    get state() { return state; },
    today, dayIndex,
    setOffset(n) { dayOffset = n; lastDay = today(); buildGrid(false); },
    reset() { localStorage.removeItem(KEY); location.reload(); },
  };
})();

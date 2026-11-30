'use strict';
// ================= data & helpers =================
const D = window.DATA, IMG = window.IMG || {};
const EV = D.events.sort((a, b) => a.y - b.y), PP = D.people, TH = D.themes, TP = D.topics, DY = D.dynasties;
const isP = x => 'n' in x;
PP.forEach(p => { const m = /^约?(前)?(\d+)/.exec(p.life || ''); p.y = m ? (m[1] ? -m[2] : +m[2]) : p.reign ? p.reign[0] : null; p.a = /^约/.test(p.life || '') });
const PPS = PP.filter(p => p.y != null).sort((a, b) => a.y - b.y);
const byId = Object.fromEntries([...EV, ...PP].map(x => [x.id, x]));
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const CAT = {政治: '#e0393e', 经济: '#f59e0b', 文化: '#8b5cf6', 科技: '#0ea5e9', 军事: '#64748b', 思想: '#10b981', 社会: '#ec4899'};
const PER = [
  {n: '史前', ic: '🔥', e: -3000, c: '#8d6e63', c2: '#bcaaa4', bg: '#f7eedf', rng: '远古 — 公元前3000年', d: '人类学会用火、种植庄稼，从山洞走进村落。'},
  {n: '古代文明', ic: '🏺', e: -500, c: '#c2410c', c2: '#fb923c', bg: '#fdf1dd', rng: '公元前3000年 — 公元前500年', d: '文字、城市和国家出现，古老文明点亮人类历史。'},
  {n: '古典时代', ic: '📜', e: 500, c: '#b91c1c', c2: '#f87171', bg: '#fdede7', rng: '公元前500年 — 公元500年', d: '孔子与苏格拉底的时代，秦汉与罗马东西并立。'},
  {n: '中古', ic: '🏯', e: 1500, c: '#15803d', c2: '#4ade80', bg: '#eef6ea', rng: '500年 — 1500年', d: '隋唐宋元繁荣昌盛，欧洲进入中世纪。'},
  {n: '近代', ic: '⚙️', e: 1900, c: '#1d4ed8', c2: '#60a5fa', bg: '#eaf2fc', rng: '1500年 — 1900年', d: '大航海、科学革命、工业革命，世界连成一体。'},
  {n: '现代', ic: '🚀', e: 1e5, c: '#7c3aed', c2: '#c084fc', bg: '#f1edfc', rng: '1900年 — 今天', d: '世界大战与和平，科技飞跃，中国走向复兴。'}
];
const period = y => PER.find(p => y < p.e);
const fmtY = (y, a) => y == null ? '' : (a ? '约' : '') + (y <= -10000 ? `${Math.round(-y / 10000)}万年前` : y < 0 ? `公元前${-y}年` : `${y}年`);
const name = x => x.n || x.t;
const icon = x => x.e || (x.reign ? '👑' : '👤');
const region = r => r === 'cn' ? '中国' : '世界';
const pic = (x, cls = '') => IMG[x.id] ? `<img loading="lazy" src="${IMG[x.id].src}" alt="${esc(name(x))}" class="${cls}">` : `<div class="ph ${cls}">${icon(x)}</div>`;
const ALIAS = {中华人民共和国: '新中国', 中华民国: '民国'};
const dynAt = y => { let r = ''; for (const d of DY) if (y >= d.s && y < d.e) r = d.n; return ALIAS[r] || r };
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]] } return a };
const pick = (a, n) => shuffle(a).slice(0, n), one = a => a[Math.random() * a.length | 0];
const ROLE = [['帝王统治者', /皇帝|国王|沙皇|女王|天皇|君主|统治者|总统|皇$|奠基者|创建者|开国/], ['思想家', /思想|哲学|宗教|佛教|儒家|道家/], ['科学发明', /科学|发明|医|天文|物理|生物|水利|航天/], ['文学艺术', /诗|文学|画|史学|书法|艺术/], ['军事将领', /军事|将|统帅/], ['探险外交', /航海|探险|外交|旅行/]];
const roleOf = p => (ROLE.find(([, re]) => re.test(p.role)) || ['其他'])[0];

// per-viewer progress: best-effort, the site works without storage
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} }
};
const seen = new Set(store.get('seen', []));
const LV = [[0, '童生', '📒'], [5, '秀才', '📗'], [15, '举人', '📘'], [30, '进士', '📙'], [50, '探花', '🌸'], [75, '榜眼', '🥈'], [100, '状元', '🏅']];
const seenEv = () => EV.filter(e => seen.has(e.id)).length;
const level = n => LV.filter(l => n >= l[0]).at(-1);
function markSeen(id) {
  if (seen.has(id)) return;
  const before = level(seenEv());
  seen.add(id); store.set('seen', [...seen]);
  const after = level(seenEv());
  if (after !== before) { toast(`${after[2]} 升级啦！你现在是「${after[1]}」`); confetti(140) }
  badge();
}
function badge() {
  const n = seenEv(), L = level(n), nx = LV[LV.indexOf(L) + 1];
  const p = nx ? (n - L[0]) / (nx[0] - L[0]) * 100 : 100;
  $('#badge').innerHTML = `<span class="ring" style="--p:${p}"><span>${L[2]}</span></span><b>${L[1]} · ${n}</b>`;
}

// ================= little effects =================
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600) }
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
function confetti(n = 80) {
  if (calm) return;
  const c = $('#confetti'), x = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight;
  const cols = ['#e0393e', '#f5a524', '#2b7fd8', '#22b07d', '#8b5cf6', '#ec4899'];
  const ps = Array.from({length: n}, () => ({x: innerWidth / 2, y: innerHeight * .35, vx: (Math.random() - .5) * 16, vy: -Math.random() * 13 - 4, r: Math.random() * 7 + 5, c: one(cols), a: Math.random() * 6, va: (Math.random() - .5) * .4}));
  let t = 0;
  (function f() {
    x.clearRect(0, 0, c.width, c.height);
    for (const p of ps) { p.x += p.vx; p.y += p.vy; p.vy += .35; p.vx *= .99; p.a += p.va; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); x.restore() }
    if (++t < 120) requestAnimationFrame(f); else x.clearRect(0, 0, c.width, c.height);
  })();
}
function tweenYear(el, to, a, from = el._v ?? to) {
  cancelAnimationFrame(el._raf);
  const t0 = performance.now();
  const f = t => {
    const k = Math.min(1, (t - t0) / 500), v = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)));
    el._v = v; el.textContent = fmtY(v, a && k === 1);
    if (k < 1) el._raf = requestAnimationFrame(f);
  };
  el._raf = requestAnimationFrame(f);
}
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), {rootMargin: '0px 0px -8% 0px'});
function swipe(el, fn) {
  let x0, y0;
  el.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY }, {passive: true});
  el.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; if (Math.abs(dx) > 60 && Math.abs(dy) < 60) fn(dx < 0 ? 1 : -1) });
}

// ================= shared bits =================
const okMark = x => seen.has(x.id) ? '<span class="seen">✓ 已读</span>' : '';
const card = x => `<div class="card reveal ${isP(x) ? 'person' : ''}" data-id="${x.id}">
  <div class="pic">${pic(x)}<div class="emo">${icon(x)}</div></div>
  <div class="in"><div class="t">${esc(name(x))}</div>
  <div class="y"><span class="tag ${x.r}">${region(x.r)}</span>${isP(x) ? esc(x.life) : `<span class="tag cat" style="--c:${CAT[x.c]}">${x.c}</span>${fmtY(x.y, x.a)}`}</div></div>${okMark(x)}</div>`;
const mini = x => `<div class="mini" data-id="${x.id}">${pic(x)}<div>${esc(name(x))}<small>${isP(x) ? esc(x.life) : fmtY(x.y, x.a)}</small></div></div>`;
const seg = (key, opts, cur) => `<div class="seg">${opts.map(([v, l]) => `<button class="${v === cur ? 'on' : ''}" data-set="${key}=${v}">${l}</button>`).join('')}</div>`;
const catChips = (key, cur) => `<div class="chips">${['全部', ...Object.keys(CAT)].map(c => `<button class="chip ${c === cur ? 'on' : ''}" style="--c:${CAT[c] || '#2d2a32'}" data-set="${key}=${c}">${c}</button>`).join('')}`;
const REG = [['all', '🌏 中外对照'], ['cn', '🇨🇳 中国'], ['w', '🌍 世界']];
// secondary filters fold into a panel so they never push content off the first screen on phones
const filters = (key, label, inner) => `<details class="filters" data-fk="${key}" ${(S.fopen[key] ?? innerWidth >= 1000) ? 'open' : ''}><summary>🎛️ 筛选<span>${label}</span></summary>${inner}</details>`;
const topicDone = t => t.ev.filter(id => seen.has(id)).length;

// ================= state & router =================
const S = {
  tl: {region: 'all', cat: '全部', people: 0, topic: ''},
  wiki: {region: 'all', cat: '全部', per: '全部', sort: 'asc', role: '全部'},
  g: {region: 'all'}, q: '', dyn: '唐', vs: null, quizTopic: null, flip: {}, fopen: {}
};
const route = () => (location.hash.replace(/^#\/?/, '') || 'home').split('/');
const TAB = {topic: 'topics', rulers: 'topics'};
let TL = null, tlRO = null;

function render(keep) {
  const [v0, arg] = route(), v = VIEWS[v0] ? v0 : 'home';
  TL = null; tlRO?.disconnect();
  $('#hud').hidden = $('#minimap').hidden = true;
  document.body.style.removeProperty('--era');
  $$('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.v === (TAB[v] || v)));
  const y = scrollY, view = $('#view');
  view.innerHTML = VIEWS[v](arg);
  if (keep) scrollTo({top: y, behavior: 'instant'});
  else { view.classList.remove('enter'); void view.offsetWidth; view.classList.add('enter'); scrollTo({top: 0, behavior: 'instant'}) }
  AFTER[v]?.(arg);
  $$('#view .reveal:not(.in)').forEach(el => io.observe(el));
}
function refreshSeen() {
  const [v] = route();
  if (v === 'timeline' || v === 'wiki') {
    $$('#view .tc[data-id],#view .card[data-id]').forEach(el => {
      if (seen.has(el.dataset.id) && !el.querySelector('.ok,.seen')) el.insertAdjacentHTML('beforeend', el.classList.contains('tc') ? '<i class="ok">✓</i>' : '<span class="seen">✓ 已读</span>');
    });
  } else if (v !== 'quiz') render(true);
}

// ================= views =================
const VIEWS = {};
const AFTER = {};

// ---------- home ----------
function pairNow() {
  const a = one(EV.filter(e => e.r === 'cn' && e.y > -2500));
  const b = EV.filter(e => e.r === 'w').sort((x, y) => Math.abs(x.y - a.y) - Math.abs(y.y - a.y))[0];
  return [a, b];
}
const vcard = x => `<div class="vcard ${x.r}" data-id="${x.id}">${pic(x)}<div class="in"><div class="y">${region(x.r)} · ${fmtY(x.y, x.a)}</div><div class="t">${x.e} ${esc(x.t)}</div></div></div>`;
const versus = ([a, b]) => `${vcard(a)}<div class="vs"><b>⚡</b>同一时期<br>相差${Math.abs(a.y - b.y)}年</div>${vcard(b)}`;
VIEWS.home = () => {
  const day = EV[Math.floor(Date.now() / 864e5) % EV.length];
  S.vs ||= pairNow();
  const floats = ['🏺', '📜', '⚔️', '🏯', '🧭', '🚀', '👑', '🐉'].map((e, i) => `<span class="float" style="left:${6 + i * 12}%;top:${i % 2 ? 62 : 10}%;animation-delay:${-i * .9}s">${e}</span>`).join('');
  return `<section class="hero">${floats}
    <h1>穿越五千年</h1><p>从北京人的第一把火，到人类登上月球。<br>跟着时间轴旅行，认识改变世界的人和事，看懂历史里的智慧。</p>
    <div class="cta"><a class="btn" href="#/timeline">⏳ 开始穿越</a><button class="btn blue" data-act="story">▶ 故事模式</button><a class="btn alt" href="#/quiz">🎮 来场挑战</a></div></section>
  <div class="stats">${[[EV.length, '历史事件'], [PP.length, '历史人物'], [TP.length + 2, '主题专题'], [seenEv(), '你已探索']].map(([n, l]) => `<div class="stat"><b>${n}</b><small>${l}</small></div>`).join('')}</div>
  <div class="sec-title"><h2>📅 今日历史故事</h2><button class="link" data-act="dice">换一个 🎲</button></div>
  <div class="daily reveal" data-id="${day.id}">${pic(day)}<div class="in"><span class="kicker">${region(day.r)} · ${fmtY(day.y, day.a)}</span><h3>${day.e} ${esc(day.t)}</h3><p>${esc(day.d)}</p>${day.q ? `<div class="box think"><b>🤔 想一想</b>${esc(day.q)}</div>` : ''}</div></div>
  <div class="sec-title"><h2>🌏 同一时刻，地球两端</h2><button class="link" data-act="versus">换一组 🔀</button></div>
  <div class="versus" id="vs">${versus(S.vs)}</div>
  <div class="sec-title"><h2>🗺️ 专题闯关</h2><a href="#/topics">全部专题 →</a></div>
  <div class="grid">${TP.slice(0, 4).map(tcard).join('')}</div>
  <div class="sec-title"><h2>✨ 更多玩法</h2></div>
  <div class="portals">
    <a class="portal" href="#/rulers" style="background:linear-gradient(135deg,#b91c1c,#f59e0b)"><i>👑</i><b>帝王谱</b><small>朝代兴亡与皇帝功过</small></a>
    <a class="portal" href="#/wiki/graph" style="background:linear-gradient(135deg,#1d4ed8,#22d3ee)"><i>🕸️</i><b>关系图谱</b><small>看人和事怎样连在一起</small></a>
    <a class="portal" href="#/topics" style="background:linear-gradient(135deg,#15803d,#a3e635)"><i>💡</i><b>以史为鉴</b><small>翻开智慧锦囊</small></a>
    <a class="portal" href="#/quiz" style="background:linear-gradient(135deg,#7c3aed,#ec4899)"><i>🧩</i><b>猜猜我是谁</b><small>看线索猜历史人物</small></a>
  </div>`;
};

// ---------- timeline ----------
function tlItems() {
  const {region: r, cat, people, topic} = S.tl;
  const tset = topic ? new Set((topic[0] === 't' ? TP : TH).find(t => t.id === topic.slice(2))?.ev) : null;
  const ev = EV.filter(e => (r === 'all' || e.r === r) && (cat === '全部' || e.c === cat) && (!tset || tset.has(e.id)));
  const pp = people && cat === '全部' && !tset ? PPS.filter(p => r === 'all' || p.r === r) : [];
  return [...ev, ...pp].sort((a, b) => a.y - b.y);
}
const tcardTL = (x, side) => isP(x)
  ? `<article class="tc person ${side} reveal" data-id="${x.id}">${pic(x)}<div class="in"><div class="y">👤 ${esc(x.life)}</div><div class="t">${esc(x.n)}</div></div>${seen.has(x.id) ? '<i class="ok">✓</i>' : ''}</article>`
  : `<article class="tc ${side} reveal" style="--c:${CAT[x.c]}" data-id="${x.id}">${pic(x)}<div class="in"><div class="y">${fmtY(x.y, x.a)}${x.dy ? ' · ' + x.dy : ''} · <span style="color:${CAT[x.c]}">${x.c}</span></div><div class="t">${x.e} ${esc(x.t)}</div></div>${seen.has(x.id) ? '<i class="ok">✓</i>' : ''}</article>`;
VIEWS.timeline = () => {
  const items = tlItems(), both = S.tl.region === 'all', rows = [];
  let k = 0;
  for (const x of items) {
    const p = period(x.y), last = rows.at(-1);
    const side = both ? (x.r === 'cn' ? 'L' : 'R') : (k++ % 2 ? 'R' : 'L');
    // pack: a China item and a world item share a row when adjacent in time
    if (both && last && !last[side] && last.p === p) last[side] = x; else rows.push({p, [side]: x});
  }
  let html = '', lastP = null;
  for (const row of rows) {
    if (row.p !== lastP) { const i = PER.indexOf(row.p); html += `<div class="era reveal" data-p="${i}" style="background:linear-gradient(135deg,${row.p.c},${row.p.c2})"><h3>${row.p.ic} ${row.p.n}</h3><div class="rng">${row.p.rng}</div><p>${row.p.d}</p></div>`; lastP = row.p }
    const f = row.L && row.R ? (row.L.y <= row.R.y ? row.L : row.R) : row.L || row.R;
    html += `<div class="trow" data-y="${f.y}" data-a="${f.a ? 1 : 0}">${row.L ? tcardTL(row.L, 'L') : ''}<i class="node"></i>${row.R ? tcardTL(row.R, 'R') : ''}</div>`;
  }
  const opts = [['', '🎯 全部专题'], ...TP.map(t => ['t:' + t.id, `${t.e} ${t.t}`]), ...TH.map(t => ['h:' + t.id, `${t.e} ${t.t.split('：')[0]}`])];
  return `<div class="row-between"><div><h2>⏳ 时间轴</h2><p class="sub">往下滑穿越时间，右侧时间条可以拖动快速跳转。</p></div><button class="btn blue" data-act="story">▶ 故事模式</button></div>
  <div class="tl-tools">
    <div class="chips">${seg('tl.region', REG, S.tl.region)}</div>
    ${filters('tl', [S.tl.cat === '全部' ? '全部类别' : S.tl.cat, S.tl.topic && opts.find(o => o[0] === S.tl.topic)[1], S.tl.people && '含人物', `${items.length} 条`].filter(Boolean).join(' · '),
      `<div class="chips"><button class="chip ${S.tl.people ? 'on' : ''}" style="--c:var(--purple)" data-set="tl.people=${S.tl.people ? 0 : 1}">👤 显示人物</button></div>
      ${catChips('tl.cat', S.tl.cat)}</div>
      <select class="pick" data-change="tl.topic">${opts.map(([v, l]) => `<option value="${v}" ${v === S.tl.topic ? 'selected' : ''}>${l}</option>`).join('')}</select>`)}
  </div>
  <div class="tl">${both ? '<div class="tl-head"><div class="cn">🇨🇳 中国</div><div></div><div class="w">🌍 世界</div></div>' : '<div class="tl-head" style="grid-template-columns:1fr"><div></div></div>'}
  ${html || '<p class="empty">这个组合下没有内容，换个筛选试试 🙂</p>'}</div>`;
};
AFTER.timeline = () => {
  const rows = $$('.trow');
  if (!rows.length) return;
  TL = {rows: rows.map(el => ({el, y: +el.dataset.y, a: +el.dataset.a})), eras: $$('.era').map(el => ({el, p: PER[+el.dataset.p]})), active: null};
  $('#hud').hidden = $('#minimap').hidden = false;
  $('#hudYear')._v = undefined;
  tlRO = new ResizeObserver(tlMeasure); tlRO.observe($('.tl'));
};
function tlMeasure() {
  if (!TL) return;
  const top = el => el.getBoundingClientRect().top + scrollY, tl = $('.tl');
  TL.rows.forEach(r => r.top = top(r.el));
  TL.eras.forEach(e => e.top = top(e.el));
  TL.start = top(tl); TL.end = TL.start + tl.offsetHeight;
  const tot = TL.end - TL.start;
  $('#mmSegs').innerHTML = TL.eras.map((e, i) => `<div style="height:${((TL.eras[i + 1]?.top ?? TL.end) - (i ? e.top : TL.start)) / tot * 100}%;background:${e.p.c}"><span>${e.p.n}</span></div>`).join('');
  tlScroll();
}
function tlScroll() {
  if (!TL?.start) return;
  const mid = scrollY + innerHeight * .45;
  let lo = 0, hi = TL.rows.length - 1, i = 0;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (TL.rows[m].top <= mid) { i = m; lo = m + 1 } else hi = m - 1 }
  const r = TL.rows[i];
  if (TL.active !== r) {
    TL.active?.el.classList.remove('active'); r.el.classList.add('active'); TL.active = r;
    const p = period(r.y);
    tweenYear($('#hudYear'), r.y, r.a);
    $('#hudEra').textContent = p.n;
    $('#hudCn').textContent = '🇨🇳 此时中国：' + (dynAt(r.y) || '远古');
    document.body.style.setProperty('--era', p.bg);
  }
  $('#mmThumb').style.top = Math.min(1, Math.max(0, (mid - TL.start) / (TL.end - TL.start))) * 100 + '%';
}
let scrollRaf;
addEventListener('scroll', () => { cancelAnimationFrame(scrollRaf); scrollRaf = requestAnimationFrame(tlScroll) }, {passive: true});
addEventListener('resize', () => tlMeasure());
{ // minimap scrubbing: drag along the bar to fly through time
  const mm = $('#minimap'); let on = false;
  const to = e => { const r = mm.getBoundingClientRect(), f = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)); scrollTo({top: TL.start + f * (TL.end - TL.start) - innerHeight * .45, behavior: 'instant'}) };
  mm.addEventListener('pointerdown', e => { if (!TL) return; on = true; mm.setPointerCapture(e.pointerId); $('#hud').classList.add('big'); to(e) });
  mm.addEventListener('pointermove', e => on && to(e));
  ['pointerup', 'pointercancel'].forEach(t => mm.addEventListener(t, () => { on = false; $('#hud').classList.remove('big') }));
}

// ---------- story mode ----------
let ST = null;
function openStory(list, i = 0) {
  if (!list.length) return toast('这里没有可播放的故事');
  ST = {list, i, auto: null, y: null};
  document.body.style.overflow = 'hidden';
  $('#story').hidden = false;
  drawStory(1);
}
function drawStory(dir) {
  const x = ST.list[ST.i], src = IMG[x.id]?.src || '';
  markSeen(x.id);
  $('#story').innerHTML = `<div class="st-bg" style="background-image:url('${src}')"></div><div class="st-stage">
    <div class="st-top"><button class="st-btn" data-st="close">✕ 退出</button><div class="st-bar"><i style="width:${(ST.i + 1) / ST.list.length * 100}%"></i></div><span>${ST.i + 1}/${ST.list.length}</span><button class="st-btn" data-st="auto">${ST.auto ? '⏸ 暂停' : '▶ 自动播放'}</button></div>
    <div class="st-card ${dir > 0 ? 'go-next' : 'go-prev'}"><div class="st-pic">${pic(x)}</div><div>
      <div class="st-year" id="stYear"></div>
      <div style="margin-top:8px"><span class="tag ${x.r}">${region(x.r)}</span><span class="tag cat" style="--c:${CAT[x.c]}">${x.c}</span>${x.dy ? `<span class="tag">${x.dy}</span>` : ''}</div>
      <div class="st-title">${x.e} ${esc(x.t)}</div>
      <div class="st-text">${esc(x.d)}${x.q ? `<p>🤔 <b>想一想：</b>${esc(x.q)}</p>` : ''}</div>
      <button class="st-btn" style="margin-top:10px" data-st="more">📖 看完整故事</button></div></div>
    <div class="st-nav"><button class="st-btn" data-st="prev" ${ST.i ? '' : 'disabled'}>← 上一个</button><button class="st-btn" data-st="next">${ST.i < ST.list.length - 1 ? '下一个 →' : '🎉 完成'}</button></div></div>`;
  tweenYear($('#stYear'), x.y, x.a, ST.y ?? x.y);
  ST.y = x.y;
}
function storyAct(a) {
  if (!ST) return;
  if (a === 'close') { clearInterval(ST.auto); ST = null; $('#story').hidden = true; document.body.style.overflow = ''; refreshSeen(); return }
  if (a === 'more') return openItem(ST.list[ST.i].id);
  if (a === 'auto') { if (ST.auto) { clearInterval(ST.auto); ST.auto = null } else ST.auto = setInterval(() => storyAct('next'), 7000); return drawStory(0) }
  const n = ST.i + (a === 'next' ? 1 : -1);
  if (n < 0) return;
  if (n >= ST.list.length) { clearInterval(ST.auto); ST.auto = null; confetti(160); toast(`🎉 你看完了这 ${ST.list.length} 个故事！`); return }
  ST.i = n; drawStory(a === 'next' ? 1 : -1);
}
swipe($('#story'), d => storyAct(d > 0 ? 'next' : 'prev'));

// ---------- detail sheet ----------
let SH = null;
function openItem(id, dir = 0) {
  const x = byId[id]; if (!x) return;
  SH = id; markSeen(id); $('#suggest').hidden = true;
  $('#sheetBody').innerHTML = sheetHTML(x);
  if (dir) $('#sheetBody .sh-body').classList.add(dir > 0 ? 'go-next' : 'go-prev');
  const dlg = $('#sheet'); if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0;
}
function shStep(d) {
  const x = byId[SH], list = isP(x) ? PPS : EV, i = list.indexOf(x) + d;
  if (list[i]) openItem(list[i].id, d);
}
const tale = (x, h) => x.story ? `<div class="sh-sec">${h}<small>约 ${Math.max(1, Math.round(x.story.join('').length / 400))} 分钟读完</small></div><div class="tale">${x.story.map(p => `<p>${esc(p)}</p>`).join('')}</div>` : '';
const facts = x => x.fun ? `<div class="box fun"><b>✨ 你知道吗</b><ul>${x.fun.map(f => `<li>${esc(f)}</li>`).join('')}</ul></div>` : '';
function sheetHTML(x) {
  const list = isP(x) ? PPS : EV, i = list.indexOf(x), prev = list[i - 1], next = list[i + 1];
  const hero = `<div class="sh-hero">${pic(x)}<button class="sh-x" data-act="shclose" aria-label="关闭">✕</button>
    <div class="ttl"><div class="y">${isP(x) ? esc(x.life) : fmtY(x.y, x.a)}</div><h3>${icon(x)} ${esc(name(x))}</h3></div></div>`;
  let body;
  if (isP(x)) {
    const evs = EV.filter(e => (e.p || []).includes(x.id));
    const same = x.y == null ? [] : PPS.filter(p => p !== x && Math.abs(p.y - x.y) < 60 && p.r !== x.r).slice(0, 6);
    body = `<div><span class="tag ${x.r}">${region(x.r)}</span><span class="tag">${esc(x.role)}</span>${x.dyn ? `<span class="tag">${x.dyn}</span>` : ''}</div>
      ${x.reign ? `<div class="box" style="background:#fff3da"><b>👑 在位 / 掌权：${fmtY(x.reign[0])} — ${fmtY(x.reign[1])}（约${x.reign[1] - x.reign[0]}年）</b></div>` : ''}
      <p class="lead">${esc(x.bio)}</p>${x.quote ? `<div class="box quote">“${esc(x.quote)}”</div>` : ''}
      ${tale(x, '📖 人物传记')}
      ${x.keys ? `<div class="sh-sec">🗓️ 人生大事</div><ol class="keys">${x.keys.map(([y, t]) => `<li><b>${esc(y)}</b>${esc(t)}</li>`).join('')}</ol>` : ''}
      ${facts(x)}
      ${x.gong ? `<div class="sh-sec">⚖️ 功过评说</div><div class="gg"><div class="g"><b>👍 功</b>${esc(x.gong)}</div><div class="b"><b>👎 过</b>${esc(x.guo || '—')}</div></div>
        <div class="box think"><b>🤔 想一想</b>评价历史人物要“一分为二”：既看到功劳，也看到过错。你会怎样评价${esc(x.n)}？</div>` : ''}
      ${evs.length ? `<div class="sh-sec">📜 相关事件</div><div class="minis">${evs.map(mini).join('')}</div>` : ''}
      ${same.length ? `<div class="sh-sec">🌏 同时代的${x.r === 'cn' ? '外国' : '中国'}人物</div><div class="minis">${same.map(mini).join('')}</div>` : ''}`;
  } else {
    const other = EV.filter(e => e.r !== x.r).sort((a, b) => Math.abs(a.y - x.y) - Math.abs(b.y - x.y)).slice(0, 4);
    const rel = [...new Set([...(x.rel || []), ...EV.filter(e => (e.rel || []).includes(x.id)).map(e => e.id)])].map(r => byId[r]);
    body = `<div><span class="tag ${x.r}">${region(x.r)}</span><span class="tag cat" style="--c:${CAT[x.c]}">${x.c}</span>${x.dy ? `<span class="tag">${x.dy}</span>` : ''}<span class="tag">${period(x.y).n}</span></div>
      <p class="lead">${esc(x.d)}</p>
      ${tale(x, '📖 详细经过')}${facts(x)}
      ${x.q ? `<div class="box think"><b>🤔 想一想</b>${esc(x.q)}</div>` : ''}
      ${x.l ? `<div class="box lesson"><b>💡 以史为鉴</b>${esc(x.l)}</div>` : ''}
      ${x.p ? `<div class="sh-sec">👤 关键人物</div><div class="minis">${x.p.map(p => mini(byId[p])).join('')}</div>` : ''}
      ${rel.length ? `<div class="sh-sec">🔗 前因后果</div><div class="minis">${rel.map(mini).join('')}</div>` : ''}
      <div class="sh-sec">🌏 同一时期的${x.r === 'cn' ? '世界' : '中国'}</div><div class="minis">${other.map(mini).join('')}</div>`;
  }
  const credit = IMG[x.id]?.ai ? '图片：AI 生成的示意插画，并非历史原貌' : IMG[x.id] ? `图片：<a href="${IMG[x.id].page}" target="_blank" rel="noopener">维基百科「${esc(x.w)}」</a>` : '';
  return hero + `<div class="sh-body">${body}
    <div class="sh-nav"><button class="btn alt" data-act="shprev" ${prev ? '' : 'disabled'}>← 上一个</button><button class="btn alt" data-act="shnext" ${next ? '' : 'disabled'}>下一个 →</button></div>
    <div class="credit">${credit}</div></div>`;
}
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') $('#sheet').close() });
$('#sheet').addEventListener('close', refreshSeen);
swipe($('#sheet'), shStep);

// ---------- topics ----------
const tcard = t => { const n = topicDone(t); return `<a class="tcard reveal" style="--c:${t.c}" href="#/topic/${t.id}"><span class="ic">${t.e}</span><h3>${t.t}</h3><small>${t.sub}</small>
  <div class="pbar"><i style="width:${n / t.ev.length * 100}%"></i></div><div class="stars-line">${n === t.ev.length ? '🏅 已通关' : `⭐ ${n}/${t.ev.length} 站`}${store.get('tdone', []).includes(t.id) ? ' · 🎓 测验通过' : ''}</div></a>` };
VIEWS.topics = () => {
  const cnR = PP.filter(p => p.reign && p.r === 'cn'), wR = PP.filter(p => p.reign && p.r === 'w');
  const bgs = list => `<div class="bgs">${list.filter(p => IMG[p.id]).slice(0, 4).map(p => pic(p)).join('')}</div>`;
  return `<h2>🗺️ 专题探索</h2><p class="sub">选一个主题，一站一站闯关，点亮所有星星！</p>
  <div class="feature">
    <a class="fcard reveal" href="#/rulers">${bgs(cnR)}<div class="in"><h3>👑 中国帝王谱</h3><p>从夏商周到清朝，看朝代如何兴起、繁荣、衰亡；${cnR.length}位帝王的功与过。</p><span class="btn alt">进入 →</span></div></a>
    <a class="fcard blue reveal" href="#/rulers/w">${bgs(wR)}<div class="in"><h3>🌍 世界统治者</h3><p>从汉谟拉比到维多利亚女王，${wR.length}位改变世界的统治者。</p><span class="btn alt">进入 →</span></div></a>
  </div>
  <div class="sec-title"><h2>🚩 闯关专题</h2></div>
  <div class="grid">${TP.map(tcard).join('')}</div>
  <div class="sec-title"><h2>💡 以史为鉴 · 智慧锦囊</h2><span class="count">点卡片翻开</span></div>
  <div class="wgrid">${TH.map(t => `<div class="flip reveal ${S.flip[t.id] ? 'on' : ''}" data-act="flip" data-k="${t.id}"><div class="fi">
    <div class="fr"><div class="ic">${t.e}</div><h3>${t.t.split('：')[0]}</h3><small>${t.t.split('：')[1] || ''}</small><small style="margin-top:10px">👆 翻开锦囊</small></div>
    <div class="bk"><h3>${t.e} ${t.t}</h3>${esc(t.d)}<div class="chips wrap">${t.ev.map(id => `<button class="chip" data-id="${id}">${byId[id].e} ${byId[id].t}</button>`).join('')}</div><div class="box think" style="margin:8px 0 0"><b>🤔 联系生活</b>${t.ask}</div></div></div></div>`).join('')}</div>
  <div class="sec-title"><h2>🗣️ 名人名言</h2></div>
  <div class="qwall">${PP.filter(p => p.quote).map(p => `<div class="qcard" data-id="${p.id}">“${esc(p.quote)}”<small>—— ${p.n}</small></div>`).join('')}</div>`;
};
VIEWS.topic = id => {
  const t = TP.find(t => t.id === id); if (!t) return VIEWS.topics();
  const evs = t.ev.map(i => byId[i]).sort((a, b) => a.y - b.y), n = topicDone(t), nextI = evs.findIndex(e => !seen.has(e.id));
  return `<a href="#/topics" class="chip">← 全部专题</a>
  <section class="hero" style="margin-top:12px;background:linear-gradient(135deg,${t.c}33,#fff 70%);text-align:left;padding:24px">
    <div style="font-size:48px">${t.e}</div><h2 style="font-size:34px">${t.t}</h2><p style="margin:6px 0 10px">${t.intro}</p>
    <div class="pbar" style="--c:${t.c};max-width:360px"><i style="width:${n / evs.length * 100}%"></i></div><div class="stars-line">⭐ 已点亮 ${n}/${evs.length} 站 · 点击圆圈开始学习</div></section>
  <div class="path" style="--c:${t.c}"><svg></svg>${evs.map((e, i) => `<div class="step ${i % 2 ? 'even' : ''} ${seen.has(e.id) ? 'done' : ''} ${i === nextI ? 'next' : ''} reveal" data-id="${e.id}">
    <div class="dot"><span class="num">${seen.has(e.id) ? '★' : i + 1}</span>${pic(e)}</div><div class="lbl"><small>${fmtY(e.y, e.a)} · ${region(e.r)}</small><b>${e.e} ${esc(e.t)}</b></div></div>`).join('')}</div>
  <div class="finish">${nextI < 0 ? `<div style="font-size:48px">🏆</div><h3>恭喜通关「${t.t}」！</h3><p>来做个专题小测验，检验一下学习成果吧！</p><button class="btn" data-act="tquiz" data-k="${t.id}">🎓 开始专题测验</button>`
    : `<div style="font-size:40px">🔒</div><h3>还差 ${evs.length - n} 站</h3><p>点亮全部星星，解锁专题小测验！</p><button class="btn" data-id="${evs[nextI].id}">继续下一站 →</button>`}</div>`;
};
AFTER.topic = () => {
  const path = $('.path'); if (!path) return;
  requestAnimationFrame(() => {
    if (!path.isConnected) return; // user already navigated away
    const pr = path.getBoundingClientRect();
    const pts = [...path.querySelectorAll('.dot')].map(d => { const r = d.getBoundingClientRect(); return [r.left - pr.left + r.width / 2, r.top - pr.top + r.height / 2] });
    const dPath = pts.map((p, i) => i ? `C ${pts[i - 1][0]} ${(pts[i - 1][1] + p[1]) / 2}, ${p[0]} ${(pts[i - 1][1] + p[1]) / 2}, ${p[0]} ${p[1]}` : `M ${p[0]} ${p[1]}`).join(' ');
    path.querySelector('svg').innerHTML = `<path d="${dPath}" fill="none" stroke="var(--c)" stroke-width="5" stroke-linecap="round" class="trail"/>`;
  });
};

// ---------- rulers & dynasties ----------
VIEWS.rulers = arg => {
  const w = arg === 'w';
  const rulers = PP.filter(p => p.reign && p.r === (w ? 'w' : 'cn')).sort((a, b) => a.reign[0] - b.reign[0]);
  const maxR = Math.max(...rulers.map(p => p.reign[1] - p.reign[0]));
  const rcard = p => `<div class="card person reveal" data-id="${p.id}"><div class="pic">${pic(p)}<div class="emo">👑</div></div><div class="in"><div class="t">${esc(p.n)}</div>
    <div class="y">${p.dyn ? `<span class="tag">${p.dyn}</span>` : ''}在位 ${fmtY(p.reign[0])}—${fmtY(p.reign[1])}</div><div class="reignbar"><i style="width:${(p.reign[1] - p.reign[0]) / maxR * 100}%"></i></div></div>${okMark(p)}</div>`;
  const head = `<a href="#/topics" class="chip">← 全部专题</a><div class="row-between" style="margin-top:10px"><h2>${w ? '🌍 世界统治者' : '👑 中国帝王谱'}</h2>${seg('nav', [['cn', '🇨🇳 中国帝王'], ['w', '🌍 世界统治者']], w ? 'w' : 'cn')}</div>`;
  if (w) return head + `<p class="sub">不同国家、不同时代的统治者，有的开疆拓土，有的推动改革，也都有自己的过错。点卡片看“功过评说”。</p><div class="grid">${rulers.map(rcard).join('')}</div>`;
  return head + `<p class="sub">朝代从上往下排成一条时间线，色块越高，朝代存在的时间越长。点一个朝代展开它的故事。</p>
  <div class="dline">${DY.map(x => {
    const yrs = Math.min(x.e, new Date().getFullYear()) - x.s, on = x.n === S.dyn;
    return `<div class="drow ${on ? 'on' : ''}" style="--c:${x.c}"><div class="dyear">${x.s < 0 ? '前' + -x.s : x.s}</div><div class="dmain">
      <button class="dyn" style="min-height:${Math.max(64, Math.round(yrs * .2))}px" data-set="dyn=${on ? '' : x.n}" aria-expanded="${on}"><b>${x.n}</b><small>${yrs}年 · ${x.up}</small><i>${on ? '收起 ▲' : '展开 ▼'}</i></button></div>
      ${on ? dynPanel(x) : ''}</div>`;
  }).join('')}</div>
  <div class="sec-title"><h2>🔄 历史周期率</h2></div>
  <div class="box lesson"><b>为什么朝代总是兴了又亡？</b>纵观两千多年，许多王朝都走过相似的路：开国时励精图治，盛世时骄傲享乐，后期腐败、民不聊生，最后被推翻。1945年，黄炎培在延安对毛泽东说，历史上许多政权“其兴也勃焉，其亡也忽焉”，希望找到跳出这个周期率的办法。</div>
  <div class="cycle">${['🏗️ 建立新朝', '🌱 休养生息', '🌸 太平盛世', '🍷 骄傲享乐', '😫 民不聊生', '🔥 起义外患', '🏚️ 王朝覆灭'].map((s, i) => `<span style="animation-delay:${i * .08}s">${s}</span><i>${i < 6 ? '→' : '↺'}</i>`).join('')}</div>
  <div class="sec-title"><h2>🤓 帝王冷知识</h2></div>
  <div class="facts">${[['15年', '秦朝是最短命的大一统王朝之一，二世而亡'], ['61年', '康熙在位61年，是中国在位时间最长的皇帝'], ['唯一', '武则天是中国历史上唯一的正统女皇帝'], ['3岁', '末代皇帝溥仪3岁登基，6岁退位'], ['2100多年', '从秦始皇称帝到清朝灭亡，帝制延续了两千一百多年'], ['4万多首', '乾隆一生写了四万多首诗，几乎和《全唐诗》一样多']].map(([b, s]) => `<div class="fact reveal"><b>${b}</b>${s}</div>`).join('')}</div>
  <div class="sec-title"><h2>👑 帝王卡牌</h2><span class="count">金色条 = 在位时长</span></div>
  <div class="grid">${rulers.map(rcard).join('')}</div>`;
};
function dynPanel(d) {
  const rulers = PP.filter(p => p.dyn === d.n && p.r === 'cn'), evs = EV.filter(e => e.r === 'cn' && e.y >= d.s && e.y < d.e);
  const end = d.e > 2050 ? '今天' : fmtY(d.e), yrs = Math.min(d.e, new Date().getFullYear()) - d.s;
  return `<div class="dpanel" style="--c:${d.c}">
    <div class="dfacts"><div><b>⏱️ 时间</b>${fmtY(d.s)} — ${end}（${yrs}年）</div><div><b>🏛️ 都城</b>${d.cap}</div><div><b>👑 开创者</b>${d.f}</div>
    <div><b>🌸 兴盛</b>${d.up}</div>${d.down ? `<div><b>🍂 衰亡</b>${d.down}</div>` : ''}</div>
    ${rulers.length ? `<div class="sh-sec">👑 这个朝代的帝王</div><div class="minis">${rulers.map(mini).join('')}</div>` : ''}
    ${evs.length ? `<div class="sh-sec">📜 这个朝代的大事</div><div class="minis">${evs.map(mini).join('')}</div>` : ''}</div>`;
}
AFTER.rulers = () => { if (S.dynJump) { S.dynJump = false; $('.drow.on')?.scrollIntoView({block: 'start'}) } };

// ---------- encyclopedia ----------
VIEWS.wiki = (tab = 'events') => {
  const W = S.wiki, q = S.q.toLowerCase(), match = x => !q || JSON.stringify(x).toLowerCase().includes(q);
  const tabs = seg('wikitab', [['events', '📜 事件'], ['people', '👤 人物'], ['graph', '🕸️ 图谱']], tab);
  const qchip = S.q ? `<button class="chip on" data-act="clearq">🔍 “${esc(S.q)}” ✕</button>` : '';
  let body;
  if (tab === 'people') {
    const list = PP.filter(p => match(p) && (W.region === 'all' || p.r === W.region) && (W.role === '全部' || roleOf(p) === W.role)).sort((a, b) => (a.y ?? 0) - (b.y ?? 0));
    body = `<div class="chips">${qchip}${seg('wiki.region', REG, W.region)}</div>
      ${filters('people', W.role === '全部' ? '全部身份' : W.role, `<div class="chips">${['全部', ...ROLE.map(r => r[0]), '其他'].map(r => `<button class="chip ${r === W.role ? 'on' : ''}" data-set="wiki.role=${r}">${r}</button>`).join('')}</div>`)}
      <p class="count">共 ${list.length} 位人物</p><div class="grid">${list.map(card).join('') || '<p class="empty">没有找到</p>'}</div>`;
  } else if (tab === 'graph') {
    body = `<div class="chips">${seg('g.region', REG, S.g.region)}</div>
      <p class="legend">⚪ 白色圆圈是事件，照片是人物 · 金色线 = 因果关联 · 点一下节点看它的“朋友圈”</p><div id="graphBox"></div>`;
  } else {
    let list = EV.filter(e => match(e) && (W.region === 'all' || e.r === W.region) && (W.cat === '全部' || e.c === W.cat) && (W.per === '全部' || period(e.y).n === W.per));
    if (W.sort === 'desc') list = [...list].reverse();
    body = `<div class="chips">${qchip}${seg('wiki.region', REG, W.region)}</div>
      ${filters('events', [W.cat === '全部' ? '全部类别' : W.cat, W.per === '全部' ? '全部时期' : W.per, W.sort === 'desc' ? '从今到古' : '从古到今'].join(' · '),
        `<div class="chips">${seg('wiki.sort', [['asc', '⬇️ 从古到今'], ['desc', '⬆️ 从今到古']], W.sort)}</div>
        ${catChips('wiki.cat', W.cat)}</div>
        <div class="chips">${['全部', ...PER.map(p => p.n)].map(p => `<button class="chip ${p === W.per ? 'on' : ''}" data-set="wiki.per=${p}">${PER.find(x => x.n === p)?.ic || '🗓️'} ${p}</button>`).join('')}</div>`)}
      <p class="count">共 ${list.length} 个事件</p><div class="grid">${list.map(card).join('') || '<p class="empty">没有找到，换个词试试？</p>'}</div>`;
  }
  return `<h2>📚 历史百科</h2><p class="sub">按地区、类别、时期、身份筛选；顶部搜索框可以随时查找。</p><div class="chips">${tabs}</div>${body}`;
};
AFTER.wiki = tab => tab === 'graph' && drawGraph();
function drawGraph() {
  const box = $('#graphBox');
  if (!window.d3) { box.innerHTML = '<p class="empty">关系图谱需要联网加载，请检查网络后刷新。</p>'; return }
  const W = box.clientWidth, H = box.clientHeight, keep = x => S.g.region === 'all' || x.r === S.g.region;
  const nodes = [...EV, ...PP].filter(keep).map(x => ({id: x.id, x0: x})), has = new Set(nodes.map(n => n.id)), links = [];
  EV.forEach(e => {
    (e.p || []).forEach(p => has.has(e.id) && has.has(p) && links.push({source: e.id, target: p, k: 1}));
    (e.rel || []).forEach(r => has.has(e.id) && has.has(r) && links.push({source: e.id, target: r, k: 2}));
  });
  box.insertAdjacentHTML('beforeend', '<div id="gInfo" hidden></div>');
  const svg = d3.select(box).insert('svg', '#gInfo').attr('viewBox', [0, 0, W, H]);
  svg.append('defs').html('<clipPath id="cc"><circle r="14"/></clipPath>');
  const g = svg.append('g');
  const zoom = d3.zoom().scaleExtent([.2, 5]).on('zoom', ev => g.attr('transform', ev.transform));
  svg.call(zoom).on('dblclick.zoom', null);
  const color = d => d.x0.r === 'cn' ? '#e0393e' : '#2b7fd8';
  const link = g.append('g').selectAll('line').data(links).join('line').attr('stroke', d => d.k === 2 ? '#f5a524' : '#d9cdb8').attr('stroke-width', d => d.k === 2 ? 2.5 : 1.2);
  const node = g.append('g').selectAll('g').data(nodes).join('g').style('cursor', 'pointer')
    // taps are detected here: on touch screens d3.zoom swallows the synthetic click
    .call(d3.drag().on('start', (ev, d) => { d.moved = 0; d.fx = d.x; d.fy = d.y })
      .on('drag', (ev, d) => { if (!d.moved++) sim.alphaTarget(.3).restart(); d.fx = ev.x; d.fy = ev.y })
      .on('end', (ev, d) => { sim.alphaTarget(0); d.fx = d.fy = null; if (d.moved < 3) focus(d) }));
  node.append('circle').attr('r', 24).attr('fill', 'transparent'); // bigger tap target
  const ppl = node.filter(d => isP(d.x0)), evn = node.filter(d => !isP(d.x0));
  ppl.append('circle').attr('r', 16).attr('fill', color);
  ppl.filter(d => IMG[d.id]).append('image').attr('href', d => IMG[d.id].src).attr('x', -14).attr('y', -14).attr('width', 28).attr('height', 28).attr('preserveAspectRatio', 'xMidYMid slice').attr('clip-path', 'url(#cc)');
  evn.append('circle').attr('r', 15).attr('fill', '#fff').attr('stroke', d => CAT[d.x0.c]).attr('stroke-width', 3);
  evn.append('text').text(d => d.x0.e).attr('text-anchor', 'middle').attr('dy', '.35em').attr('font-size', 15);
  node.append('text').text(d => name(d.x0)).attr('x', 19).attr('dy', '.35em').attr('font-size', 11).attr('fill', color).attr('paint-order', 'stroke').attr('stroke', '#fff').attr('stroke-width', 3);
  // ponytail: naive force layout; fine for ~200 nodes, switch to canvas if data grows past ~1000
  const sim = d3.forceSimulation(nodes)
    .force('link', d3.forceLink(links).id(d => d.id).distance(d => d.k === 2 ? 75 : 50))
    .force('charge', d3.forceManyBody().strength(-140))
    .force('x', d3.forceX(d => W / 2 + (d.x0.r === 'cn' ? -W / 6 : W / 6)).strength(.08))
    .force('y', d3.forceY(H / 2).strength(.08))
    .stop().tick(300);
  const draw = () => { link.attr('x1', d => d.source.x).attr('y1', d => d.source.y).attr('x2', d => d.target.x).attr('y2', d => d.target.y); node.attr('transform', d => `translate(${d.x},${d.y})`) };
  draw(); sim.on('tick', draw);
  const [x0, x1] = d3.extent(nodes, d => d.x), [y0, y1] = d3.extent(nodes, d => d.y);
  const k0 = Math.max(.6, Math.min(W / (x1 - x0 + 140), H / (y1 - y0 + 80), 1.5)); // phones: stay tappable, pan to explore
  svg.call(zoom.transform, d3.zoomIdentity.translate(W / 2, H / 2).scale(k0).translate(-(x0 + x1) / 2, -(y0 + y1) / 2));
  const info = $('#gInfo');
  const focus = d => {
    if (!d) { node.transition().style('opacity', 1); link.transition().style('opacity', 1); info.hidden = true; return }
    const nb = new Set([d.id]);
    links.forEach(l => { if (l.source.id === d.id) nb.add(l.target.id); if (l.target.id === d.id) nb.add(l.source.id) });
    node.transition().style('opacity', n => nb.has(n.id) ? 1 : .1);
    link.transition().style('opacity', l => l.source.id === d.id || l.target.id === d.id ? 1 : .04);
    const x = d.x0;
    info.innerHTML = `${pic(x)}<div><b>${icon(x)} ${esc(name(x))}</b><br><small>${isP(x) ? esc(x.life) : fmtY(x.y, x.a)} · 关联 ${nb.size - 1} 个</small></div><button class="btn" data-id="${x.id}">详情</button><button class="icon-btn" data-act="gclear" aria-label="取消选中">✕</button>`;
    info.hidden = false;
    svg.transition().duration(700).call(zoom.transform, d3.zoomIdentity.translate(W / 2, H / 2.4).scale(Math.max(1.5, d3.zoomTransform(svg.node()).k)).translate(-d.x, -d.y));
  };
  ACT.gclear = () => focus(null);
}

// ---------- quiz & games ----------
const QGEN = [
  pool => { // which came first
    const a = one(pool.filter(x => x.y > -5000)), b = a && one(EV.filter(x => x !== a && x.y > -5000 && Math.abs(x.y - a.y) >= 40));
    if (!b) return null;
    const f = a.y < b.y ? a : b;
    return {q: '下面哪件事<b>更早</b>发生？', opts: shuffle([a.t, b.t]), ans: f.t, ev: a, why: `${a.t}：${fmtY(a.y, a.a)}；${b.t}：${fmtY(b.y, b.a)}`};
  },
  pool => { // which year
    const e = one(pool.filter(x => x.y > -3000)); if (!e) return null;
    const near = [...new Set(EV.map(x => x.y))].filter(y => y > -3000 && Math.abs(y - e.y) >= 8).sort((a, b) => Math.abs(a - e.y) - Math.abs(b - e.y)).slice(0, 12);
    return {q: `「${e.t}」发生在哪一年？`, opts: shuffle([e.y, ...pick(near, 3)]).map(y => fmtY(y)), ans: fmtY(e.y), ev: e, why: `${e.t}：${fmtY(e.y, e.a)}`};
  },
  pool => { // who
    const e = one(pool.filter(x => x.p)); if (!e) return null;
    const p = byId[e.p[0]], wrong = pick(PP.filter(x => !e.p.includes(x.id) && x.r === p.r), 3);
    return {q: `和「${e.t}」关系最密切的人物是？`, opts: shuffle([p, ...wrong]).map(x => x.n), ans: p.n, ev: e, why: `${p.n}：${p.bio}`};
  },
  pool => { // same time, other side of the world
    const e = one(pool.filter(x => x.y > -1500)); if (!e) return null;
    const others = EV.filter(x => x.r !== e.r).sort((a, b) => Math.abs(a.y - e.y) - Math.abs(b.y - e.y)), right = others[0];
    const wrong = pick(others.filter(x => Math.abs(x.y - e.y) > 300), 3);
    return {q: `${e.r === 'cn' ? '中国' : '世界上'}发生「${e.t}」（${fmtY(e.y, e.a)}）前后，${e.r === 'cn' ? '世界上' : '中国'}正在发生什么？`, opts: shuffle([right, ...wrong]).map(x => x.t), ans: right.t, ev: right, why: `${right.t}：${fmtY(right.y, right.a)}`};
  },
  pool => { // which dynasty
    const bad = ['远古', '近代', '现代'], e = one(pool.filter(x => x.dy && !bad.includes(x.dy))); if (!e) return null;
    const wrong = pick([...new Set(EV.map(x => x.dy).filter(d => d && d !== e.dy && !bad.includes(d)))], 3);
    return {q: `「${e.t}」发生在哪个朝代 / 时期？`, opts: shuffle([e.dy, ...wrong]), ans: e.dy, ev: e, why: `${e.t}：${e.dy}，${fmtY(e.y, e.a)}`};
  },
  pool => { // category
    const e = one(pool); const wrong = pick(Object.keys(CAT).filter(c => c !== e.c && c !== '社会'), 3);
    return {q: `「${e.t}」主要属于哪一类历史？`, opts: shuffle([e.c, ...wrong]), ans: e.c, ev: e, why: `${e.t}：${e.d.slice(0, 40)}…`};
  }
];
function makeQuiz(pool, n) {
  const out = [], qs = new Set();
  for (let g = 0; out.length < n && g < 300; g++) { const q = one(QGEN)(pool); if (q && !qs.has(q.q)) { qs.add(q.q); out.push(q) } }
  return out;
}
const GAMES = {
  quick: {e: '⚡', t: '快问快答', d: '10道题，连续答对有连击！', bg: 'linear-gradient(135deg,#f97316,#e0393e)'},
  order: {e: '🔢', t: '时间排序', d: '按先后顺序点击事件，3颗心别用光！', bg: 'linear-gradient(135deg,#0ea5e9,#6366f1)'},
  who: {e: '🕵️', t: '猜猜我是谁', d: '根据线索猜历史人物，线索越少分越高！', bg: 'linear-gradient(135deg,#8b5cf6,#ec4899)'}
};
let G = null;
VIEWS.quiz = () => `<h2>🎮 历史挑战</h2><p class="sub">边玩边学，看看你能拿几颗星！</p>
  <div class="games" id="games">${Object.entries(GAMES).map(([k, g]) => `<button class="game reveal" style="background:${g.bg}" data-game="${k}"><span class="best">最高 ${store.get('best_' + k, 0)}</span><i>${g.e}</i><h3>${g.t}</h3><small>${g.d}</small></button>`).join('')}</div>
  <div class="play" id="play" hidden></div>`;
AFTER.quiz = () => { if (S.quizTopic) { const t = TP.find(t => t.id === S.quizTopic); S.quizTopic = null; startGame('quick', t) } };
function startGame(k, topic) {
  $('#games').hidden = true; $('#play').hidden = false;
  if (k === 'quick') G = {k, list: makeQuiz(topic ? topic.ev.map(i => byId[i]) : EV, topic ? 6 : 10), i: 0, score: 0, combo: 0, topic};
  if (k === 'order') G = {k, round: 0, hearts: 3, score: 0};
  if (k === 'who') G = {k, round: 0, score: 0, used: []};
  if (k === 'order') newOrder(); else if (k === 'who') newWho(); else drawGame();
  $('#play').scrollIntoView({block: 'start'});
}
const playTop = (left, right, frac) => `<div class="qtop"><button class="chip" data-act="games">← 换个游戏</button><span>${left}</span><span>${right}</span></div><div class="qprog"><i style="width:${frac * 100}%"></i></div>`;
function finish(score, max, msg) {
  const k = G.k, best = Math.max(store.get('best_' + k, 0), score); store.set('best_' + k, best);
  const r = score / max, stars = r >= .85 ? 3 : r >= .6 ? 2 : r >= .3 ? 1 : 0;
  if (G.topic && r >= .8) store.set('tdone', [...new Set([...store.get('tdone', []), G.topic.id])]);
  if (stars >= 2) confetti(stars * 60);
  $('#play').innerHTML = `<div class="result"><div class="stars">${[0, 1, 2].map(i => `<span style="animation-delay:${i * .2}s">${i < stars ? '⭐' : '☆'}</span>`).join('')}</div>
    <h3 style="font-size:26px;margin:8px 0">${score} / ${max} 分</h3><p>${msg || ['再接再厉，历史很有趣的！', '不错哦，继续加油！', '很棒，你是历史小达人！', '太厉害了，历史学霸！'][stars]}${G.topic && r >= .8 ? '<br>🎓 专题测验通过！' : ''}</p>
    <p class="count">最高纪录：${best}</p><button class="btn" data-game="${k}">再玩一次</button> <button class="btn alt" data-act="games">换个游戏</button></div>`;
}
function drawGame() {
  if (G.i >= G.list.length) return finish(G.score, G.list.length);
  const q = G.list[G.i];
  $('#play').innerHTML = playTop(`${G.topic ? '🎓 ' + G.topic.t : '⚡ 快问快答'} · 第 ${G.i + 1}/${G.list.length} 题`, G.combo >= 2 ? `<span class="combo">🔥 连对 ${G.combo}</span>` : `得分 ${G.score}`, G.i / G.list.length)
    + `<div class="qtext">${q.q}</div><div class="opts">${q.opts.map((o, i) => `<button class="opt" data-ans="${i}">${esc(o)}</button>`).join('')}</div><div id="fb"></div>`;
}
function quickAnswer(btn) {
  const q = G.list[G.i], ok = btn.textContent === String(q.ans);
  $$('.opt').forEach(b => { b.disabled = true; if (b.textContent === String(q.ans)) b.classList.add('ok') });
  if (ok) { G.score++; G.combo++; if (G.combo >= 3) confetti(40) } else { G.combo = 0; btn.classList.add('bad'); $('#play').classList.add('shake'); setTimeout(() => $('#play').classList.remove('shake'), 500) }
  $('#fb').innerHTML = `<div class="fb">${ok ? (G.combo >= 3 ? `🔥 ${G.combo} 连对！` : '✅ 答对了！') : '❌ 差一点！'} ${esc(q.why)}</div>
    <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-act="qnext">${G.i < G.list.length - 1 ? '下一题 →' : '看成绩 🏁'}</button><button class="btn alt" data-id="${q.ev.id}">📖 读这个故事</button></div>`;
}
function newOrder() {
  let evs;
  do evs = pick(EV.filter(e => e.y > -3500), 4); while (evs.some((a, i) => evs.some((b, j) => i !== j && Math.abs(a.y - b.y) < 60)));
  Object.assign(G, {evs, sorted: [...evs].sort((a, b) => a.y - b.y), picked: {}});
  drawOrder();
}
function drawOrder() {
  const n = Object.keys(G.picked).length, done = n === 4;
  $('#play').innerHTML = playTop(`🔢 第 ${G.round + 1}/5 轮`, `${'❤️'.repeat(G.hearts)}${'🤍'.repeat(3 - G.hearts)} · ${G.score}分`, (G.round + n / 4) / 5)
    + `<div class="qtext">${done ? '🎉 排对啦！' : `按时间先后点击，先点<b>最早</b>发生的 👆`}</div><div class="ordgrid">${G.evs.map(e => `<button class="ord ${G.picked[e.id] ? 'picked' : ''}" data-ord="${e.id}"><span class="n">${G.picked[e.id] || '?'}</span>${pic(e)}<b>${e.e} ${esc(e.t)}</b>${G.picked[e.id] ? `<span class="yr">${fmtY(e.y, e.a)}</span>` : ''}</button>`).join('')}</div>
    ${done ? `<div style="margin-top:14px"><button class="btn" data-act="onext">${G.round < 4 ? '下一轮 →' : '看成绩 🏁'}</button></div>` : ''}`;
}
function orderTap(btn) {
  const id = btn.dataset.ord, n = Object.keys(G.picked).length;
  if (G.picked[id] || n === 4) return;
  if (id === G.sorted[n].id) {
    G.picked[id] = n + 1; G.score++;
    if (n === 3) { G.score += 2; confetti(60) }
    drawOrder();
  } else {
    G.hearts--; btn.classList.add('shake');
    if (!G.hearts) return setTimeout(() => finish(G.score, 30, `💔 心用完啦！正确顺序是：${G.sorted.map(e => e.t).join(' → ')}`), 600);
    setTimeout(drawOrder, 450);
    toast(`💡 提示：${G.sorted[n].t} 更早`);
  }
}
const mask = (s, p) => {
  const toks = [p.n, ...p.n.split(/[·（）()\s]/), p.n.length >= 5 ? p.n.slice(-2) : '', p.n.length >= 5 ? p.n.slice(-3) : ''].filter(t => t && t.length > 1).sort((a, b) => b.length - a.length);
  return toks.reduce((acc, t) => acc.split(t).join('〇〇'), s);
};
function newWho() {
  const p = one(PP.filter(x => IMG[x.id] && !G.used.includes(x.id)));
  G.used.push(p.id);
  G.p = p; G.shown = 2; G.done = false;
  G.clues = [['🌏 地区', p.r === 'cn' ? '中国' : '外国'], ['📅 年代', p.life], p.quote && ['🗣️ 名言', mask(p.quote, p)], p.gong && ['👍 功绩', mask(p.gong, p)], ['📖 生平', mask(p.bio, p)], ['🎭 身份', mask(p.role, p)]].filter(Boolean);
  G.opts = shuffle([p, ...pick(PP.filter(x => x !== p && x.r === p.r), 3)]);
  drawWho();
}
function drawWho() {
  const pts = Math.max(1, G.clues.length - G.shown + 1);
  $('#play').innerHTML = playTop(`🕵️ 第 ${G.round + 1}/5 位`, `得分 ${G.score}`, G.round / 5)
    + `<div class="mystery ${G.done ? 'show' : ''}">${pic(G.p)}</div><div class="qtext" style="text-align:center">${G.done ? esc(G.p.n) : '我是谁？'}</div>
    <div class="clues">${G.clues.slice(0, G.done ? 99 : G.shown).map(([k, v]) => `<div class="clue"><b>${k}</b>${esc(v)}</div>`).join('')}</div>
    ${!G.done && G.shown < G.clues.length ? `<button class="chip" data-act="clue">💡 再给一条线索（现在答对得 ${pts} 分）</button>` : ''}
    <div class="opts" style="margin-top:12px">${G.opts.map(o => `<button class="opt ${G.done && o === G.p ? 'ok' : ''}" data-who="${o.id}" ${G.done ? 'disabled' : ''}>${esc(o.n)}</button>`).join('')}</div>
    ${G.done ? `<div class="fb">${G.msg}</div><div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-act="wnext">${G.round < 4 ? '下一位 →' : '看成绩 🏁'}</button><button class="btn alt" data-id="${G.p.id}">📖 看人物</button></div>` : ''}`;
}
function whoAnswer(btn) {
  const ok = btn.dataset.who === G.p.id, pts = Math.max(1, G.clues.length - G.shown + 1);
  if (ok) { G.score += pts; confetti(50) }
  G.done = true; G.msg = ok ? `✅ 答对了！+${pts} 分` : `❌ 不是${esc(byId[btn.dataset.who].n)}哦。`;
  drawWho();
  if (!ok) $$('.opt').find(b => b.dataset.who === btn.dataset.who)?.classList.add('bad');
}

// ================= search =================
{
  const q = $('#q'), sg = $('#suggest');
  let hl = -1;
  q.addEventListener('input', () => {
    const t = q.value.trim(); hl = -1;
    if (!t) { sg.hidden = true; return }
    const L = t.toLowerCase(), hit = x => name(x).toLowerCase().includes(L) ? 0 : 1;
    const res = [...EV, ...PP].filter(x => JSON.stringify(x).toLowerCase().includes(L)).sort((a, b) => hit(a) - hit(b));
    const dyn = DY.filter(d => d.n.includes(t));
    sg.innerHTML = dyn.map(d => `<div class="sg" data-dyn="${d.n}"><div class="ph">👑</div><div><b>朝代：${d.n}</b><small>${fmtY(d.s)} — ${d.e > 2050 ? '今天' : fmtY(d.e)}</small></div></div>`).join('')
      + res.slice(0, 7).map(x => `<div class="sg" data-id="${x.id}">${pic(x)}<div><b>${icon(x)} ${esc(name(x))}</b><small>${isP(x) ? esc(x.life + ' · ' + x.role) : fmtY(x.y, x.a) + ' · ' + region(x.r) + ' · ' + x.c}</small></div></div>`).join('')
      + (res.length ? `<div class="sg-more" data-act="searchall">查看全部 ${res.length} 条结果 →</div>` : dyn.length ? '' : '<div class="empty">没找到，换个词试试？</div>');
    sg.hidden = false;
  });
  q.addEventListener('keydown', e => {
    const items = $$('#suggest .sg');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); hl = (hl + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; items.forEach((x, i) => x.classList.toggle('hl', i === hl)) }
    if (e.key === 'Enter') { e.preventDefault(); hl >= 0 && items[hl] ? items[hl].click() : ACT.searchall() }
    if (e.key === 'Escape') sg.hidden = true;
  });
  q.addEventListener('blur', () => setTimeout(() => sg.hidden = true, 200));
  q.addEventListener('focus', () => q.value.trim() && (sg.hidden = false));
}

// ================= events =================
const go = h => location.hash === h ? render() : (location.hash = h);
const ACT = {
  story: () => { const [v] = route(); openStory(v === 'timeline' ? tlItems().filter(x => !isP(x)) : EV, v === 'timeline' && TL?.active ? Math.max(0, tlItems().filter(x => !isP(x)).findIndex(x => x.y >= TL.active.y)) : 0) },
  dice: () => { $('#dice').classList.remove('roll'); void $('#dice').offsetWidth; $('#dice').classList.add('roll'); const un = EV.filter(e => !seen.has(e.id)); setTimeout(() => openItem(one(un.length ? un : EV).id), 350) },
  versus: () => { S.vs = pairNow(); $('#vs').innerHTML = versus(S.vs) },
  shclose: () => $('#sheet').close(), shprev: () => shStep(-1), shnext: () => shStep(1),
  flip: t => { t.classList.toggle('on'); S.flip[t.dataset.k] = t.classList.contains('on') },
  tquiz: t => { S.quizTopic = t.dataset.k; go('#/quiz') },
  games: () => { G = null; $('#play').hidden = true; $('#games').hidden = false },
  qnext: () => { G.i++; drawGame() },
  onext: () => { G.round++; G.round < 5 ? newOrder() : finish(G.score, 30) },
  clue: () => { G.shown++; drawWho() },
  wnext: () => { G.round++; G.round < 5 ? newWho() : finish(G.score, 5 * G.clues.length - 5) },
  searchall: () => { S.q = $('#q').value.trim(); $('#suggest').hidden = true; $('#q').blur(); go('#/wiki/events') },
  clearq: () => { S.q = ''; $('#q').value = ''; render(true) }
};
document.addEventListener('click', e => {
  const t = e.target.closest('[data-st],[data-set],[data-act],[data-game],[data-dyn],[data-ans],[data-ord],[data-who],[data-id]');
  if (!t || t.disabled) return;
  const d = t.dataset;
  if (d.st) return storyAct(d.st);
  if (d.set) {
    const [k, v] = d.set.split('='), [a, b] = k.split('.');
    if (a === 'nav') return go(v === 'w' ? '#/rulers/w' : '#/rulers');
    if (a === 'dyn') S.dynJump = !!v;
    if (a === 'wikitab') return go('#/wiki/' + v);
    if (b) S[a][b] = /^\d$/.test(v) ? +v : v; else S[a] = v;
    return render(true);
  }
  if (d.act) return ACT[d.act]?.(t, e);
  if (d.game) return startGame(d.game);
  if (d.dyn) { S.dyn = d.dyn; S.dynJump = true; $('#suggest').hidden = true; return go('#/rulers') }
  if (d.ans != null) return quickAnswer(t);
  if (d.ord) return orderTap(t);
  if (d.who) return whoAnswer(t);
  if (d.id) { e.preventDefault(); openItem(d.id) }
});
document.addEventListener('toggle', e => { const k = e.target.dataset?.fk; if (k) S.fopen[k] = e.target.open }, true);
document.addEventListener('change', e => {
  const k = e.target.dataset.change; if (!k) return;
  const [a, b] = k.split('.'); S[a][b] = e.target.value; render(true);
});
document.addEventListener('keydown', e => {
  if ($('#sheet').open) { if (e.key === 'ArrowRight') shStep(1); if (e.key === 'ArrowLeft') shStep(-1); return }
  if (ST) { if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); storyAct('next') } if (e.key === 'ArrowLeft') storyAct('prev'); if (e.key === 'Escape') storyAct('close') }
});
$('#dice').onclick = ACT.dice;
$('#badge').onclick = () => {
  const n = seenEv(), L = level(n), nx = LV[LV.indexOf(L) + 1];
  toast(nx ? `${L[2]} ${L[1]}：已探索 ${n} 个故事，再读 ${nx[0] - n} 个升为「${nx[1]}」` : `🏅 状元！你已经探索了 ${n} 个故事`);
};
addEventListener('hashchange', () => render());
badge();
render();

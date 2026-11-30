const {events: EV, people: PP, themes: TH, dynasties: DY} = window.DATA;
const IMG = window.IMG || {};
EV.sort((a, b) => a.y - b.y);
const byId = Object.fromEntries([...EV, ...PP].map(x => [x.id, x]));
const isPerson = x => 'n' in x;
const CATS = ['政治', '经济', '文化', '科技', '军事', '思想', '社会'];
const PERIODS = [['史前', -1e7, -3000], ['古代文明', -3000, -500], ['古典时代', -500, 500], ['中古', 500, 1500], ['近代', 1500, 1900], ['现代', 1900, 1e4]];
const period = y => PERIODS.find(p => y >= p[1] && y < p[2])[0];
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const regionName = r => r === 'cn' ? '中国' : '世界';
const fmtY = (y, a) => (a ? '约' : '') + (y < -10000 ? `${Math.round(-y / 10000)}万年前` : y < 0 ? `公元前${-y}年` : `${y}年`);
const name = x => isPerson(x) ? x.n : x.t;
const icon = x => x.e || (x.r === 'cn' ? '🧑‍🏫' : '🧑‍🔬');
const img = id => IMG[id]?.src;

// per-viewer progress (best-effort; site works without storage)
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} }
};
const seen = new Set(store.get('seen', []));
const markSeen = id => { seen.add(id); store.set('seen', [...seen]); showProgress() };
const showProgress = () => $('#progress').textContent = `📖 ${[...seen].filter(i => byId[i] && !isPerson(byId[i])).length}/${EV.length}`;

const match = (x, q) => !q || JSON.stringify(x).toLowerCase().includes(q.toLowerCase());
const card = x => `<div class="card ${isPerson(x) ? 'person' : ''}" data-id="${x.id}">
  <div class="pic" ${img(x.id) ? `style="background-image:url('${img(x.id)}')"` : ''}>${img(x.id) ? '' : icon(x)}</div>
  <div class="in"><div class="t">${img(x.id) ? icon(x) + ' ' : ''}${esc(name(x))}</div>
  <div class="y"><span class="tag ${x.r}">${regionName(x.r)}</span>${isPerson(x) ? esc(x.life) : fmtY(x.y, x.a) + ' · ' + x.c}</div></div></div>`;
const chip = (id, label) => `<a class="chip" href="#" data-id="${id}">${label}</a>`;
const chips = (key, opts, cur) => opts.map(o => `<button class="chip ${o === cur ? 'on' : ''}" data-${key}="${o}">${o}</button>`).join('');

// ---------- views ----------
const state = {region: '全部', cat: '全部', per: '全部', q: '', gr: '全部'};
const views = {
  timeline() {
    const list = EV.filter(e => match(e, state.q));
    let lastP = '', rows = '';
    // pack: a China event and the next world event share one row when adjacent
    const packed = [];
    for (const e of list) {
      const last = packed.at(-1);
      if (last && !last[e.r] && last.p === period(e.y)) last[e.r] = e; else packed.push({p: period(e.y), [e.r]: e});
    }
    const item = e => e ? `<div class="tli ${e.r} ${seen.has(e.id) ? 'seen' : ''}" data-id="${e.id}" data-y="${e.y}">
        <div class="y">${fmtY(e.y, e.a)}${e.dy ? ' · ' + e.dy : ''}</div><div class="t">${e.e} ${esc(e.t)}</div></div>` : '<div></div>';
    for (const row of packed) {
      if (row.p !== lastP) { rows += `<div class="era" id="era-${row.p}"><span>${row.p}</span></div>`; lastP = row.p }
      rows += `<div class="row"><i class="dot"></i>${item(row.cn)}${item(row.w)}</div>`;
    }
    return `<h2>🕰️ 时间长河</h2><p class="sub">左边是中国，右边是世界——同一高度上的事件大致发生在同一时期。点任意卡片看故事。</p>
      <div class="bar scroll">${PERIODS.map(p => `<button class="chip" data-jump="era-${p[0]}">${p[0]}</button>`).join('')}</div>
      <div class="bar scroll"><b style="white-space:nowrap;align-self:center">朝代：</b>${DY.map(d => `<button class="chip" data-dy="${d[1]}" title="${fmtY(d[1])}—${d[2] > 2050 ? '今' : fmtY(d[2])}">${d[0]}</button>`).join('')}</div>
      <div class="tl"><div class="tl-head"><div class="cn">🇨🇳 中国</div><div class="w">🌍 世界</div></div>${rows || '<p class="empty">没有找到</p>'}</div>`;
  },
  events() {
    const list = EV.filter(e => match(e, state.q) && (state.region === '全部' || regionName(e.r) === state.region)
      && (state.cat === '全部' || e.c === state.cat) && (state.per === '全部' || period(e.y) === state.per));
    const ppl = state.q ? PP.filter(p => match(p, state.q)) : [];
    return `<h2>🔍 事件库</h2><p class="sub">按地区、类别、时期筛选，或在顶部搜索。共 ${list.length} 个事件。</p>
      <div class="bar">${chips('region', ['全部', '中国', '世界'], state.region)}</div>
      <div class="bar scroll">${chips('cat', ['全部', ...CATS], state.cat)}</div>
      <div class="bar scroll">${chips('per', ['全部', ...PERIODS.map(p => p[0])], state.per)}</div>
      ${ppl.length ? `<h3>相关人物</h3><div class="grid">${ppl.map(card).join('')}</div><h3>相关事件</h3>` : ''}
      <div class="grid">${list.map(card).join('') || '<p class="empty">没有找到，换个词试试？</p>'}</div>`;
  },
  people() {
    const list = PP.filter(p => match(p, state.q) && (state.region === '全部' || regionName(p.r) === state.region));
    return `<h2>👤 历史人物</h2><p class="sub">历史是人创造的。点开看看他们做了什么、说过什么。</p>
      <div class="bar">${chips('region', ['全部', '中国', '世界'], state.region)}</div>
      <div class="grid">${list.map(card).join('') || '<p class="empty">没有找到</p>'}</div>`;
  },
  graph() {
    return `<h2>🕸️ 关系图谱</h2><p class="sub">事件之间有因果，人物和事件相互关联。拖动、缩放探索，点节点看详情。</p>
      <div class="bar">${chips('gr', ['全部', '中国', '世界'], state.gr)}</div>
      <p class="legend">● <span style="color:var(--cn)">红色</span>=中国 ● <span style="color:var(--w)">蓝色</span>=世界 · 圆点是人物，表情是事件 · 线条越粗越是因果关联</p>
      <div id="graphBox"></div>`;
  },
  lessons() {
    const quotes = PP.filter(p => p.quote);
    return `<h2>💡 以史为鉴</h2><p class="sub">“以史为镜，可以知兴替。”——唐太宗。把相似的历史放在一起，规律就看出来了。</p>
      ${TH.map(t => `<div class="theme"><h3>${t.e} ${t.t}</h3><p>${t.d}</p>
        <div class="links">${t.ev.map(id => chip(id, `${byId[id].e} ${byId[id].t}`)).join('')}</div>
        <div class="box think"><b>🤔 联系生活</b>${t.ask}</div></div>`).join('')}
      <h2>🗣️ 名人名言</h2><div class="quotes">${quotes.map(p => `<div class="q" data-id="${p.id}">“${esc(p.quote)}”<br><small>—— ${p.n}</small></div>`).join('')}</div>`;
  },
  quiz() { return `<h2>🏆 历史挑战</h2><p class="sub">每轮10题，答完看看你能得几颗星！最高分：${store.get('best', 0)}/10</p><div class="quiz" id="quizBox"></div>` }
};

function render() {
  const v = (location.hash.slice(1) || 'timeline');
  const view = views[v] ? v : 'timeline';
  document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + view));
  $('#view').innerHTML = views[view]();
  if (view === 'graph') drawGraph();
  if (view === 'quiz') newQuiz();
}

// ---------- detail ----------
function openItem(id) {
  const x = byId[id]; if (!x) return;
  markSeen(id);
  const pic = img(id) ? `<img class="hero" src="${img(id)}" alt="${esc(name(x))}">` : `<div class="hero-emoji">${icon(x)}</div>`;
  const credit = IMG[id]?.ai ? '<div class="credit">图片：AI 生成的示意插画，并非历史原貌</div>' : IMG[id] ? `<div class="credit">图片：<a href="${IMG[id].page}" target="_blank" rel="noopener">维基百科「${esc(x.w)}」</a></div>` : '';
  let body;
  if (isPerson(x)) {
    const evs = EV.filter(e => (e.p || []).includes(id));
    body = `<h3>${esc(x.n)}</h3><div><span class="tag ${x.r}">${regionName(x.r)}</span><span class="tag">${esc(x.life)}</span><span class="tag">${esc(x.role)}</span></div>
      <p>${esc(x.bio)}</p>${x.quote ? `<div class="box quote">“${esc(x.quote)}”</div>` : ''}
      <b>相关事件</b><div class="links">${evs.map(e => chip(e.id, `${e.e} ${e.t}`)).join('')}</div>`;
  } else {
    const other = EV.filter(e => e.r !== x.r).sort((a, b) => Math.abs(a.y - x.y) - Math.abs(b.y - x.y)).slice(0, 3);
    const rel = [...new Set([...(x.rel || []), ...EV.filter(e => (e.rel || []).includes(id)).map(e => e.id)])];
    body = `<h3>${x.e} ${esc(x.t)}</h3>
      <div><span class="tag ${x.r}">${regionName(x.r)}</span><span class="tag">${fmtY(x.y, x.a)}</span>${x.dy ? `<span class="tag">${x.dy}</span>` : ''}<span class="tag">${x.c}</span><span class="tag">${period(x.y)}</span></div>
      <p>${esc(x.d)}</p>
      ${x.q ? `<div class="box think"><b>🤔 想一想</b>${esc(x.q)}</div>` : ''}
      ${x.l ? `<div class="box lesson"><b>💡 以史为鉴</b>${esc(x.l)}</div>` : ''}
      ${x.p ? `<b>👤 关键人物</b><div class="links">${x.p.map(p => chip(p, byId[p].n)).join('')}</div>` : ''}
      ${rel.length ? `<p><b>🔗 前因后果 / 相关事件</b></p><div class="links">${rel.map(r => chip(r, `${byId[r].e} ${byId[r].t}`)).join('')}</div>` : ''}
      <p><b>🌏 同一时期的${x.r === 'cn' ? '世界' : '中国'}</b></p><div class="links">${other.map(e => chip(e.id, `${fmtY(e.y, e.a)} ${e.t}`)).join('')}</div>`;
  }
  $('#modalBody').innerHTML = pic + `<div class="mb">${body}${credit}</div>`;
  if (!$('#modal').open) $('#modal').showModal();
  $('#modal').scrollTop = 0;
}

// ---------- graph ----------
function drawGraph() {
  const box = $('#graphBox'), W = box.clientWidth, H = box.clientHeight;
  const keep = x => state.gr === '全部' || regionName(x.r) === state.gr;
  const nodes = [...EV, ...PP].filter(keep).map(x => ({id: x.id, x0: x}));
  const has = new Set(nodes.map(n => n.id)), links = [];
  EV.forEach(e => {
    (e.p || []).forEach(p => has.has(e.id) && has.has(p) && links.push({source: e.id, target: p, k: 1}));
    (e.rel || []).forEach(r => has.has(e.id) && has.has(r) && links.push({source: e.id, target: r, k: 2}));
  });
  const svg = d3.select(box).append('svg').attr('viewBox', [0, 0, W, H]);
  const g = svg.append('g');
  const zoom = d3.zoom().scaleExtent([.2, 4]).on('zoom', ev => g.attr('transform', ev.transform));
  svg.call(zoom);
  const link = g.append('g').selectAll('line').data(links).join('line')
    .attr('stroke', d => d.k === 2 ? '#d4a017' : '#ccc').attr('stroke-width', d => d.k === 2 ? 2 : 1);
  const node = g.append('g').selectAll('g').data(nodes).join('g').style('cursor', 'pointer')
    .on('click', (ev, d) => openItem(d.id))
    .call(d3.drag().on('start', (ev, d) => { if (!ev.active) sim.alphaTarget(.3).restart(); d.fx = d.x; d.fy = d.y })
      .on('drag', (ev, d) => { d.fx = ev.x; d.fy = ev.y })
      .on('end', (ev, d) => { if (!ev.active) sim.alphaTarget(0); d.fx = d.fy = null }));
  const color = d => d.x0.r === 'cn' ? '#c0392b' : '#2471a3';
  node.filter(d => isPerson(d.x0)).append('circle').attr('r', 9).attr('fill', color).attr('stroke', '#fff').attr('stroke-width', 2);
  node.filter(d => !isPerson(d.x0)).append('text').text(d => d.x0.e).attr('text-anchor', 'middle').attr('dy', '.35em').attr('font-size', 20);
  node.append('text').text(d => name(d.x0)).attr('x', 13).attr('dy', '.35em').attr('font-size', 11).attr('fill', color)
    .attr('paint-order', 'stroke').attr('stroke', '#fff').attr('stroke-width', 3);
  // ponytail: naive force layout; fine for ~150 nodes, switch to canvas if data grows past ~1000
  const sim = d3.forceSimulation(nodes)
    .force('link', d3.forceLink(links).id(d => d.id).distance(d => d.k === 2 ? 70 : 45))
    .force('charge', d3.forceManyBody().strength(-120))
    .force('x', d3.forceX(d => W / 2 + (d.x0.r === 'cn' ? -W / 6 : W / 6)).strength(.08))
    .force('y', d3.forceY(H / 2).strength(.08))
    .stop().tick(300); // settle the layout up front so we can zoom-to-fit immediately
  const draw = () => {
    link.attr('x1', d => d.source.x).attr('y1', d => d.source.y).attr('x2', d => d.target.x).attr('y2', d => d.target.y);
    node.attr('transform', d => `translate(${d.x},${d.y})`);
  };
  draw();
  sim.on('tick', draw);
  const [x0, x1] = d3.extent(nodes, d => d.x), [y0, y1] = d3.extent(nodes, d => d.y);
  const k = Math.min(W / (x1 - x0 + 120), H / (y1 - y0 + 60), 1.5);
  svg.call(zoom.transform, d3.zoomIdentity.translate(W / 2, H / 2).scale(k).translate(-(x0 + x1) / 2, -(y0 + y1) / 2));
}

// ---------- quiz ----------
const pick = (a, n) => [...a].sort(() => Math.random() - .5).slice(0, n);
const shuffle = a => pick(a, a.length);
const QGEN = [
  () => { // which came first
    const [a, b] = pick(EV.filter(e => e.y > -5000), 2);
    if (Math.abs(a.y - b.y) < 30) return null;
    const first = a.y < b.y ? a : b;
    return {q: '下面哪件事<b>更早</b>发生？', opts: [a, b].map(e => e.t), ans: first.t, ev: first, why: `${a.t}：${fmtY(a.y, a.a)}；${b.t}：${fmtY(b.y, b.a)}`};
  },
  () => { // which year
    const e = pick(EV.filter(e => e.y > -3000), 1)[0];
    const ys = [...new Set(pick(EV.filter(x => x.y !== e.y && x.y > -3000), 6).map(x => x.y))].slice(0, 3);
    return {q: `「${e.t}」发生在哪一年？`, opts: shuffle([e.y, ...ys]).map(y => fmtY(y)), ans: fmtY(e.y), ev: e, why: `${e.t}：${fmtY(e.y, e.a)}`};
  },
  () => { // who
    const e = pick(EV.filter(e => e.p), 1)[0], p = byId[e.p[0]];
    const wrong = pick(PP.filter(x => !e.p.includes(x.id)), 3);
    return {q: `和「${e.t}」关系最密切的人物是？`, opts: shuffle([p, ...wrong]).map(x => x.n), ans: p.n, ev: e, why: `${p.n}：${p.bio}`};
  },
  () => { // same era across China / world
    const e = pick(EV.filter(e => e.r === 'cn' && e.y > -1500), 1)[0];
    const world = EV.filter(x => x.r === 'w').sort((a, b) => Math.abs(a.y - e.y) - Math.abs(b.y - e.y));
    const right = world[0], wrong = pick(world.filter(x => Math.abs(x.y - e.y) > 300), 3);
    return {q: `中国「${e.t}」（${fmtY(e.y, e.a)}）前后，世界上发生了什么？`, opts: shuffle([right, ...wrong]).map(x => x.t), ans: right.t, ev: right, why: `${right.t}：${fmtY(right.y, right.a)}`};
  },
  () => { // which dynasty
    const e = pick(EV.filter(e => e.dy && !['远古', '近代', '现代'].includes(e.dy)), 1)[0];
    const wrong = pick([...new Set(EV.map(x => x.dy).filter(d => d && d !== e.dy && !['远古', '近代', '现代'].includes(d)))], 3);
    return {q: `「${e.t}」发生在哪个朝代/时期？`, opts: shuffle([e.dy, ...wrong]), ans: e.dy, ev: e, why: `${e.t}：${e.dy}，${fmtY(e.y, e.a)}`};
  }
];
let Q = {};
function newQuiz() { Q = {i: 0, score: 0, list: []}; while (Q.list.length < 10) { const q = pick(QGEN, 1)[0](); q && Q.list.push(q) } showQ() }
function showQ() {
  const box = $('#quizBox');
  if (Q.i >= 10) {
    const best = Math.max(store.get('best', 0), Q.score); store.set('best', best);
    const stars = Q.score >= 9 ? 3 : Q.score >= 6 ? 2 : Q.score >= 3 ? 1 : 0;
    box.innerHTML = `<div class="stars pop">${'⭐'.repeat(stars) + '☆'.repeat(3 - stars)}</div>
      <p class="qtext" style="text-align:center">答对 ${Q.score}/10 题！${['再接再厉，历史很有趣的！', '不错，继续加油！', '很棒，你是历史小达人！', '太厉害了，历史学霸！'][stars]}</p>
      <div style="text-align:center"><button class="big" id="again">再来一轮</button></div>`;
    return;
  }
  const q = Q.list[Q.i];
  box.innerHTML = `<div class="qmeta"><span>第 ${Q.i + 1}/10 题</span><span>得分 ${Q.score}</span></div>
    <div class="qtext">${q.q}</div><div class="opts">${q.opts.map(o => `<button class="opt">${esc(o)}</button>`).join('')}</div><div id="fb"></div>`;
}
function answer(btn) {
  const q = Q.list[Q.i], ok = btn.textContent === String(q.ans);
  document.querySelectorAll('.opt').forEach(b => { b.disabled = true; if (b.textContent === String(q.ans)) b.classList.add('ok') });
  if (!ok) btn.classList.add('bad'); else { Q.score++; btn.classList.add('pop') }
  $('#fb').innerHTML = `<p>${ok ? '✅ 答对了！' : '❌ 差一点！'} ${esc(q.why)}</p>
    <button class="big" id="next">${Q.i < 9 ? '下一题 →' : '看成绩'}</button> <button class="big alt" data-id="${q.ev.id}">📖 读这个故事</button>`;
}

// ---------- events ----------
document.addEventListener('click', e => {
  const t = e.target.closest('[data-id],[data-region],[data-cat],[data-per],[data-gr],[data-jump],[data-dy],.opt,#next,#again,.close');
  if (!t) return;
  if (t.matches('.close')) return $('#modal').close();
  if (t.dataset.id) { e.preventDefault(); return openItem(t.dataset.id) }
  if (t.matches('.opt')) return answer(t);
  if (t.id === 'next') { Q.i++; return showQ() }
  if (t.id === 'again') return newQuiz();
  if (t.dataset.jump) return document.getElementById(t.dataset.jump)?.scrollIntoView({behavior: 'smooth', block: 'center'});
  if (t.dataset.dy) {
    const el = [...document.querySelectorAll('.tli.cn')].find(x => +x.dataset.y >= +t.dataset.dy);
    if (el) { el.scrollIntoView({behavior: 'smooth', block: 'center'}); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop') }
    return;
  }
  for (const k of ['region', 'cat', 'per', 'gr']) if (t.dataset[k]) state[k] = t.dataset[k];
  render();
});
$('#modal').addEventListener('click', e => { if (e.target === $('#modal')) $('#modal').close() });
let timer;
$('#q').addEventListener('input', e => {
  clearTimeout(timer);
  timer = setTimeout(() => {
    state.q = e.target.value.trim();
    if (state.q && !['timeline', 'events', 'people'].includes(location.hash.slice(1))) location.hash = 'events'; else render();
  }, 200);
});
$('#dice').onclick = () => { const unseen = EV.filter(e => !seen.has(e.id)); openItem(pick(unseen.length ? unseen : EV, 1)[0].id) };
window.addEventListener('hashchange', render);
showProgress();
render();

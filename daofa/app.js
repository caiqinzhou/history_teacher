/* 道法小课堂 · 七年级上册。路由：#/home #/k/<课-框>[/<知识点序号>] #/search[/<词>] #/exam #/practice[/<模式>/<单元>] #/sheet */
const D = window.DF, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], V = $('#view');
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const CN = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二', '十三'];
const TYPE = {是: ['是什么', 't-is'], 为: ['为什么', 't-why'], 怎: ['怎么做', 't-how']};
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]] } return a };

/* ---------- 数据预处理 ---------- */
const KM = {};
D.K.forEach((k, i) => {
  [k.l, k.n] = k.id.split('-').map(Number); k.i = i;
  k.u = D.units.find(u => u.ls.some(x => x[0] === k.l)); k.lt = k.u.ls.find(x => x[0] === k.l)[1];
  KM[k.id] = k;
});
const loc = k => `第${CN[k.u.n]}单元 › 第${CN[k.l]}课 ${k.lt} › 第${CN[k.n]}框`;
const short = k => `第${CN[k.l]}课第${CN[k.n]}框`;
const ITEMS = {};
D.K.forEach(k => {
  k.quiz.forEach((q, i) => ITEMS[`${k.id}q${i}`] = {id: `${k.id}q${i}`, k, kind: '选择', q: q[0], opts: q[1], ans: q[2], why: q[3]});
  k.traps.forEach((t, i) => ITEMS[`${k.id}t${i}`] = {id: `${k.id}t${i}`, k, kind: '判断', q: t[0], opts: ['✅ 对', '❌ 错'], ans: t[1] ? 0 : 1, why: t[2]});
});

/* ---------- 进度（只存本机，读写失败也能用） ---------- */
const S = (() => { let s; try { s = JSON.parse(localStorage.getItem('df7a')) } catch {} s = s || {}; s.done = s.done || {}; s.wrong = s.wrong || {}; s.n = s.n || 0; s.ok = s.ok || 0; return s })();
const save = () => { try { localStorage.setItem('df7a', JSON.stringify(S)) } catch {} };
function ring() {
  const n = Object.keys(S.done).length, r = $('#ring');
  r.style.setProperty('--p', n / D.K.length * 100); r.innerHTML = `<span>${n}</span>`; r.title = `已学会 ${n} / ${D.K.length} 框`;
}

/* ---------- 小工具 ---------- */
let toastT;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2400) }
function confetti(n = 90) {
  if (calm) return;
  const c = $('#confetti'), x = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight;
  const cols = ['#16a34a', '#f5a524', '#2b7fd8', '#e0457b', '#8b5cf6', '#e98a0c'];
  const ps = Array.from({length: n}, () => ({x: innerWidth / 2, y: innerHeight * .35, vx: (Math.random() - .5) * 16, vy: -Math.random() * 13 - 4, r: Math.random() * 7 + 5, c: cols[Math.random() * 6 | 0], a: Math.random() * 6, va: (Math.random() - .5) * .4}));
  let t = 0;
  (function f() {
    x.clearRect(0, 0, c.width, c.height);
    for (const p of ps) { p.x += p.vx; p.y += p.vy; p.vy += .35; p.a += p.va; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); x.restore() }
    if (++t < 110) requestAnimationFrame(f); else x.clearRect(0, 0, c.width, c.height);
  })();
}
function swipe(el, fn) {
  let x0, y0;
  el.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY }, {passive: true});
  el.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) fn(dx < 0 ? 1 : -1) }, {passive: true});
}
const badge = t => `<span class="ty ${TYPE[t][1]}">${TYPE[t][0]}</span>`;
const kws = p => p[3].split(' ').map(w => `<span class="kw">${esc(w)}</span>`).join('');

/* 一道题（选择 / 判断）——课内小测、易错辨析、练习共用 */
const qHTML = (it, n) => `<div class="q" data-qid="${it.id}">
  <div class="q-h">${n ? `<b class="q-n">${n}</b>` : ''}<span class="tag">${it.kind}</span></div>
  ${it.q.split('\n').map((l, i) => i ? `<p class="q-sub">${esc(l)}</p>` : `<p class="q-t">${esc(l)}</p>`).join('')}
  <div class="opts${it.opts.length === 2 ? ' two' : ''}">${it.opts.map((o, i) => `<button class="opt" data-act="ans" data-o="${i}">${it.opts.length > 2 ? `<b>${'ABCD'[i]}</b>` : ''}${esc(o)}</button>`).join('')}</div>
  <div class="why" hidden></div></div>`;

/* 一个知识点卡片 */
const ptHTML = (k, p, i, hlq) => `<div class="pt" id="p${i}" style="--c:${k.u.c}">
  <div class="pt-h">${badge(p[0])}<h4>${hlq ? hl(p[1], hlq) : esc(p[1])}</h4></div>
  <ol class="ans" data-act="peek">${p[2].map(a => `<li>${hlq ? hl(a, hlq) : esc(a)}</li>`).join('')}</ol>
  <div class="kws">${kws(p)}</div></div>`;

const caseHTML = c => `<div class="case" style="--c:${D.units.find(u => u.ls.some(x => x[0] === c.l)).c}">
  <div class="case-m"><b>📰 材料</b>${esc(c.m)}</div>
  <p class="case-q"><b>❓ 设问</b>${esc(c.q)}</p>
  <button class="btn alt sm" data-act="caseShow">🙋 想好了，看参考答案</button>
  <div class="case-a" hidden><b>✅ 参考答案（每条都是得分点，点一下打勾自评）</b>
    <ul>${c.a.map(a => `<li data-act="tick">${esc(a)}</li>`).join('')}</ul>
    <p class="score">已答到 <b>0</b> / ${c.a.length} 个得分点</p>
    <p class="tip">💡 答题思路：${esc(c.tip)}</p></div></div>`;

/* ---------- 搜索：二字词组 + 稀有度加权，长题目也能定位 ---------- */
const norm = s => s.replace(/[^一-龥a-zA-Z0-9]/g, '');
const grams = s => { s = norm(s); const g = new Set(); if (s.length === 1) g.add(s); for (let i = 0; i < s.length - 1; i++) g.add(s.slice(i, i + 2)); return g };
const DOCS = [];
D.K.forEach(k => k.pts.forEach((p, i) => DOCS.push({k, i, p, text: norm(p[1] + p[2].join('') + p[3]), head: norm(p[1] + p[3] + k.t)})));
D.cases.forEach(c => DOCS.push({c, text: norm(c.m + c.q + c.a.join('')), head: norm(c.q)}));
const DF = {};
DOCS.forEach(d => { d.g = grams(d.text); d.g.forEach(g => DF[g] = (DF[g] || 0) + 1) });
const idf = g => DF[g] ? Math.log(1 + DOCS.length / DF[g]) : 0;
function search(q) {
  const qs = grams(q), nq = norm(q);
  if (!qs.size) return {qs, res: []};
  const res = DOCS.map(d => {
    let s = 0;
    for (const g of qs) if (g.length === 1 ? d.text.includes(g) : d.g.has(g)) s += idf(g) * (d.head.includes(g) ? 1.6 : 1);
    if (nq.length >= 2 && d.text.includes(nq)) s += 8;
    return {d, s};
  }).filter(r => r.s > 0).sort((a, b) => b.s - a.s);
  const top = res[0]?.s || 0;
  return {qs, res: res.filter(r => r.s >= top * .35).slice(0, 24)};
}
function hl(t, qs) {
  const gs = [...qs].filter(g => qs.size <= 4 || DF[g] <= DOCS.length * .1), m = new Uint8Array(t.length);
  for (const g of gs) { let i = -1; while ((i = t.indexOf(g, i + 1)) > -1) for (let j = 0; j < g.length; j++) m[i + j] = 1 }
  let o = '', on = 0;
  for (let i = 0; i < t.length; i++) { if (m[i] !== on) { o += m[i] ? '<mark>' : '</mark>'; on = m[i] } o += esc(t[i]) }
  return o + (on ? '</mark>' : '');
}
function renderResults() {
  const q = $('#sq').value.trim(), box = $('#sres');
  history.replaceState(null, '', '#/search' + (q ? '/' + encodeURIComponent(q) : ''));
  if (!q) { box.innerHTML = ''; return }
  const {qs, res} = search(q);
  if (!res.length) { box.innerHTML = `<p class="empty">没找到。换个关键词试试，比如“友谊”“生命”“规划”。</p>`; return }
  const byK = {};
  res.forEach(r => r.d.k && (byK[r.d.k.id] = (byK[r.d.k.id] || 0) + r.s));
  const ranked = Object.entries(byK).sort((a, b) => b[1] - a[1]), best = ranked.filter(r => r[1] >= ranked[0][1] * .45).slice(0, 3).map(([id]) => KM[id]);
  box.innerHTML = `<div class="where"><b>📍 答案最可能在：</b>${best.map(k => `<a class="chip" style="--c:${k.u.c}" href="#/k/${k.id}">${short(k)} · ${esc(k.t)}</a>`).join('')}</div>
  <p class="sub">找到 ${res.length} 条相关内容，黄色是匹配到的词。</p>` +
  res.map(({d}) => d.k ? `<div class="hit"><a class="hit-loc" href="#/k/${d.k.id}/${d.i}">${d.k.e} ${loc(d.k)} · ${esc(d.k.t)} →</a>${ptHTML(d.k, d.p, d.i, qs)}</div>`
    : `<div class="hit"><span class="hit-loc">📝 材料分析题 · 第${CN[d.c.l]}课</span><div class="case-m">${hl(d.c.m, qs)}</div><p class="case-q">${hl(d.c.q, qs)}</p><ul class="mini-a">${d.c.a.map(a => `<li>${hl(a, qs)}</li>`).join('')}</ul></div>`).join('');
}

/* ---------- 页面 ---------- */
const R = {};
R.home = () => {
  const n = Object.keys(S.done).length, last = KM[S.last], days = Math.floor(Date.now() / 864e5), ids = Object.keys(ITEMS), daily = ITEMS[ids[days % ids.length]];
  return `<section class="hero">
    <div class="hero-in"><h1>道法小课堂</h1><p>七年级上册 · 4 个单元 · 13 课 · 26 框<br>每一框都有<b>小故事</b>、<b>大白话</b>、<b>口诀</b>和<b>易错题</b>；开卷考用<b>找答案</b>一秒定位。</p>
    <div class="cta">${last ? `<a class="btn" href="#/k/${last.id}">▶ 继续学：${esc(last.t)}</a>` : `<a class="btn" href="#/k/1-1">▶ 从第一框开始</a>`}<a class="btn alt" href="#/exam">🎯 开卷考秘籍</a></div></div>
    <div class="hero-art" aria-hidden="true"><span>🌱</span><span>🏡</span><span>💚</span><span>🌈</span></div></section>
  <div class="portals">
    <a class="portal" href="#/search" style="--c:#2b7fd8"><i>🔍</i><b>找答案</b><small>粘贴题目，定位到课本</small></a>
    <a class="portal" href="#/practice/quiz" style="--c:#e98a0c"><i>🎮</i><b>选择闯关</b><small>10 题一关</small></a>
    <a class="portal" href="#/practice/cards" style="--c:#8b5cf6"><i>🃏</i><b>背书卡</b><small>翻一翻，记得牢</small></a>
    <a class="portal" href="#/practice/case" style="--c:#16a34a"><i>📝</i><b>材料题</b><small>学会答大题</small></a></div>
  <div class="daily"><div class="row-between"><h3>🎲 每日一问</h3><small>${loc(daily.k)}</small></div>${qHTML(daily)}</div>
  <div class="row-between"><h2>📚 课本目录</h2><span class="sub">已学会 ${n} / ${D.K.length} 框</span></div>
  ${D.units.map(u => `<section class="unit" style="--c:${u.c};--bg:${u.bg}">
    <h3><span>${u.e}</span>第${CN[u.n]}单元 ${u.t}</h3>
    ${u.ls.map(([l, t]) => `<div class="lesson"><h4>第${CN[l]}课 ${t}</h4><div class="ktiles">${D.K.filter(k => k.l === l).map(k => `<a class="ktile${S.done[k.id] ? ' done' : ''}" href="#/k/${k.id}"><i>${k.e}</i><span><small>第${CN[k.n]}框</small><b>${esc(k.t)}</b></span></a>`).join('')}</div></div>`).join('')}
  </section>`).join('')}`;
};

R.k = (id, pi) => {
  const k = KM[id] || D.K[0], u = k.u, prev = D.K[k.i - 1], next = D.K[k.i + 1], c = D.cases.find(x => x.l === k.l);
  S.last = k.id; save();
  document.body.style.setProperty('--era', u.bg);
  return `<article class="kpage" style="--c:${u.c};--bg:${u.bg}">
  <a class="crumb" href="#/home">← ${loc(k)}</a>
  <h1 class="ktitle"><i>${k.e}</i>${esc(k.t)}${S.done[k.id] ? '<span class="donebadge">✓ 已学会</span>' : ''}</h1>
  <div class="hook"><b>💬 一句话说清</b>${esc(k.hook)}</div>
  <section class="sec"><h3>📖 小故事</h3><div class="story">${k.story.map(p => `<p>${esc(p)}</p>`).join('')}</div></section>
  <section class="sec"><div class="row-between"><h3>🧠 知识点 <small>${k.pts.length} 条</small></h3>
    <div class="seg" role="tablist"><button data-act="mode" data-m="0" class="${S.recite ? '' : 'on'}">👀 看答案</button><button data-act="mode" data-m="1" class="${S.recite ? 'on' : ''}">🙈 背一背</button></div></div>
    <p class="sub legend">${badge('是')}${badge('为')}${badge('怎')} 对应考试的三类设问。背诵模式下点答案区域显示。</p>
    <div class="pts${S.recite ? ' recite' : ''}">${k.pts.map((p, i) => ptHTML(k, p, i)).join('')}</div></section>
  <div class="memo"><b>🎵 记忆口诀</b>${esc(k.memo)}</div>
  <section class="sec"><h3>⚠️ 易错辨析 <small>先判断，再看解析</small></h3>${k.traps.map((t, i) => qHTML(ITEMS[`${k.id}t${i}`], i + 1)).join('')}</section>
  <section class="sec"><h3>🎯 随堂小测</h3>${k.quiz.map((q, i) => qHTML(ITEMS[`${k.id}q${i}`], i + 1)).join('')}</section>
  ${c ? `<section class="sec"><h3>📝 本课材料题 <small>开卷考的大头</small></h3>${caseHTML(c)}</section>` : ''}
  <div class="life"><b>🤔 联系生活</b>${esc(k.life)}</div>
  <button class="btn big${S.done[k.id] ? ' alt' : ''}" data-act="done" data-id="${k.id}">${S.done[k.id] ? '✓ 已学会（再点取消）' : '🌟 这一框我学会了'}</button>
  <div class="pager">${prev ? `<a class="btn alt" href="#/k/${prev.id}">← ${esc(prev.t)}</a>` : '<span></span>'}${next ? `<a class="btn alt" href="#/k/${next.id}">${esc(next.t)} →</a>` : ''}</div></article>`;
};

R.search = q => `<h2>🔍 找答案</h2><p class="sub">输入关键词，或者把<b>整道题目粘贴进来</b>，自动找出相关的知识点，并告诉你在课本第几课第几框。</p>
  <div class="sbox"><textarea id="sq" rows="2" placeholder="例如：友谊的特质 / 怎样对待老师的批评 / 粘贴一道材料题…" aria-label="搜索"></textarea><button class="icon-btn" data-act="clear" title="清空">✕</button></div>
  <div class="chips">${['友谊', '人生价值', '集体主义', '家风', '生命特点', '安全意识', '学习', '梦想', '顺境逆境', '他人评价'].map(w => `<a class="chip" href="#/search/${w}">${w}</a>`).join('')}</div>
  <div id="sres"></div>`;

const EX = [
  ['🧐', '开卷考的真相', `<p>开卷≠不用学。真实情况是：<b>时间根本不够你从头翻书</b>，而且题目考的是“用课本知识分析材料”，书上找不到现成答案。</p>
    <ul><li>能拿高分的同学，<b>八成的题不用翻书</b>就知道答案在哪一课；</li><li>翻书只是用来“抄准教材原话”，让答案更规范；</li><li>所以目标是：<b>熟悉课本结构 + 会定位 + 会组织答案</b>。</li></ul>`],
  ['🗂️', '考前：把课本变成“工具书”', `<ol><li><b>彩色标签</b>：每一课贴一个侧边标签，写上课题（如“6 友谊”）。四个单元用四种颜色。</li>
    <li><b>自制目录页</b>：在课本扉页写“关键词 → 页码”。本站的 <a href="#/sheet">📋 速查表</a> 可以直接打印，对照着在空格里填页码。</li>
    <li><b>三种记号</b>：在书上用 ○ 圈“是什么”，△ 标“为什么”，□ 框“怎么做”。考试时一看设问就知道找哪种记号。</li>
    <li><b>先背目录</b>：4 个单元、13 课、26 框的题目要能背出来——这是你在书里“导航”的地图。</li></ol>`],
  ['⏱️', '考场：时间这样分', `<ul><li>拿到卷子先<b>通读设问</b>，标出每道大题考哪一课。</li><li><b>选择题尽量不翻书</b>，每题约 1 分钟，拿不准的先做记号。</li><li>把时间留给材料分析题：<b>先列要点草稿，再翻书核对教材原话</b>。</li><li>最后 5 分钟检查有没有漏答小问、有没有写序号。</li></ul>`],
  ['✅', '选择题四招', `<ol><li><b>排错法</b>：说法本身错的先划掉。看到“一定、所有、只要…就、完全、根本、唯一”这类绝对化的词要警惕。</li>
    <li><b>排无关</b>：说法正确但和题干无关的，也不能选。</li>
    <li><b>组合题巧排除</b>：①②③④类题，先找出一个肯定错的，含它的选项全部排除，常常只剩一个。</li>
    <li><b>抓题眼</b>：圈出题干的关键词（“这说明”“启示我们”“体现了”），想一想对应哪一框。</li></ol>`],
  ['✍️', '大题：三步审题 + 答题公式', `<div class="steps"><div><b>①看设问</b>问的是什么？是什么 / 为什么 / 怎么做 / 评析 / 启示？有几小问？</div><div><b>②圈材料</b>谁？做了什么？结果怎样？每个动作都对应一句教材话。</div><div><b>③定位置</b>用关键词定位到第几课第几框，翻书核对原话。</div></div>
    <p class="formula">答案 = <b>观点</b>（亮明态度） + <b>教材原话</b>（得分关键） + <b>结合材料</b>（说明你看懂了）</p>
    <p>写法：<b>分条、标序号</b>（①②③），一条一个意思；每条尽量用课本里的词。</p>`],
  ['📐', '七种设问怎么答', `<table class="tpl"><tr><th>设问</th><th>答法</th></tr>
    <tr><td>体现了什么 / 是什么</td><td>直接写教材名词：“体现了……”（如“友谊是平等的、双向的”）</td></tr>
    <tr><td>为什么 / 有什么意义</td><td>从<b>个人 → 他人（家庭）→ 集体 → 社会 → 国家</b>几个角度找理由</td></tr>
    <tr><td>怎么做 / 提建议</td><td>从<b>思想认识 + 实际行动</b>两方面，或从个人、家庭、学校、社会几个主体写</td></tr>
    <tr><td>评析 / 辨析</td><td>判断（正确 / 错误 / 片面）+ 理由（教材）+ 正确做法</td></tr>
    <tr><td>启示 / 收获</td><td>“我们要……”，把材料里的好做法翻译成教材话</td></tr>
    <tr><td>认同吗 / 驳斥</td><td>先亮观点，再分条说理由</td></tr>
    <tr><td>倡议 / 寄语</td><td>“让我们……”“我们要……”，3 条以上，格式完整</td></tr></table>`],
  ['🗣️', '口语 → 教材话', `<table class="tpl"><tr><th>你想说的</th><th>考试这样写</th></tr>
    <tr><td>别跟爸妈吵</td><td>以爱和尊重为前提沟通交流，学会换位思考，主动化解矛盾</td></tr>
    <tr><td>别乱交朋友</td><td>理性辨别、慎重选择，与正直、诚信的人交朋友</td></tr>
    <tr><td>不能帮朋友干坏事</td><td>交友需要讲原则，坚持正确立场，积极规劝</td></tr>
    <tr><td>别熬夜</td><td>养成健康的生活方式，起居有常</td></tr>
    <tr><td>挨批评别生气</td><td>批评是关心、提醒和劝诫，要理解老师的良苦用心</td></tr>
    <tr><td>班里的事大家一起干</td><td>树立主人翁意识，各负其责、各尽其能</td></tr>
    <tr><td>别怕失败</td><td>逆境中鼓足勇气、迎难而上，增强生命韧性</td></tr>
    <tr><td>干什么工作都光荣</td><td>任何工作都是社会需要的，没有高低贵贱之分</td></tr></table>`],
  ['❌', '最常见的失分点', `<ul><li>只抄材料，不写教材知识；</li><li>只背教材，不联系材料（答成“万能空话”）；</li><li>写成一大段，没有序号，阅卷老师找不到得分点；</li><li>漏答小问（“评析”只判断不说理由，“为什么+怎么做”只答一半）；</li><li>用口语、网络语代替教材术语。</li></ul>`],
  ['👨‍👩‍👧', '给家长和老师：怎样把孩子教好', `<ol><li><b>先讲故事再讲道理</b>：每一框先读“小故事”，问孩子“如果是你，你会怎么做？”，再看知识点——孩子会发现课本说的就是自己的生活。</li>
    <li><b>让孩子当“小老师”</b>：学完一框，请孩子用 3 分钟把它讲给你听。讲得出来，才是真懂（这就是“费曼学习法”）。</li>
    <li><b>用身边事出题</b>：看新闻、遇到家庭小矛盾时，问一句“这和道法课哪一框有关？”，比刷题更管用。</li>
    <li><b>每周一道材料题</b>：用本站的 <a href="#/practice/case">📝 材料题</a>，让孩子先写，再对照得分点自评，重点看“有没有教材话、有没有序号”。</li>
    <li><b>错题本比题海重要</b>：练习里答错的题会自动进 <a href="#/practice/wrong">📕 错题本</a>，考前专攻它。</li>
    <li><b>多鼓励少说教</b>：道法课讲的是做人，家长的言传身教就是最好的“材料”。</li></ol>`]
];
R.exam = () => `<h2>🎯 开卷考秘籍</h2><p class="sub">开卷考比的不是谁翻书快，而是谁更熟悉课本、更会组织答案。</p>
  <details class="tocd"><summary>📑 本页目录 <span>${EX.length} 节，点一下展开</span></summary><div class="toc">${EX.map((x, i) => `<a class="chip" href="#/exam" data-act="jump" data-to="ex${i}">${x[0]} ${x[1]}</a>`).join('')}</div></details>
  ${EX.map((x, i) => `<section class="tipcard" id="ex${i}"><h3>${x[0]} ${x[1]}</h3>${x[2]}</section>`).join('')}
  <section class="tipcard"><h3>🧪 现学现用：一道材料题的完整思路</h3>${caseHTML(D.cases[3])}</section>`;

/* ---------- 练习 ---------- */
let P = null;   // 进行中的一局：{m, list, i, right}
const unitChips = (m, u) => `<div class="chips"><a class="chip${u ? '' : ' on'}" href="#/practice/${m}">全部</a>${D.units.map(x => `<a class="chip${+u === x.n ? ' on' : ''}" style="--c:${x.c}" href="#/practice/${m}/${x.n}">${x.e} 第${CN[x.n]}单元</a>`).join('')}</div>`;
const inUnit = (k, u) => !u || k.u.n === +u;
R.practice = (m, u) => {
  if (m === 'quiz' || m === 'judge' || m === 'wrong') {
    const pool = m === 'wrong' ? Object.keys(S.wrong).filter(id => ITEMS[id]) : Object.values(ITEMS).filter(it => it.kind === (m === 'quiz' ? '选择' : '判断') && inUnit(it.k, u)).map(it => it.id);
    const title = {quiz: '🎮 选择闯关', judge: '⚡ 判断闪电战', wrong: '📕 错题本'}[m];
    if (!pool.length) return `<a class="crumb" href="#/practice">← 练习</a><h2>${title}</h2><p class="empty">${m === 'wrong' ? '错题本是空的，太棒了！做错的题会自动收进这里。' : '没有题目。'}</p>`;
    P = {m, u, list: m === 'wrong' ? shuffle(pool) : shuffle(pool).slice(0, m === 'quiz' ? 10 : 15), i: 0, right: 0, title};
    return `<a class="crumb" href="#/practice">← 练习</a><h2>${title}</h2>${m === 'wrong' ? '<p class="sub">答对的题会自动移出错题本。</p>' : unitChips(m, u)}<div id="play">${playHTML()}</div>`;
  }
  if (m === 'cards') {
    P = {m, list: shuffle(D.K.filter(k => inUnit(k, u)).flatMap(k => k.pts.map((p, i) => [k, p, i]))), i: 0, know: 0};
    return `<a class="crumb" href="#/practice">← 练习</a><h2>🃏 背书卡</h2><p class="sub">看问题，先在心里答，再点卡片翻面。也可以左右滑动。</p>${unitChips(m, u)}<div id="play">${cardHTML()}</div>`;
  }
  if (m === 'case') return `<a class="crumb" href="#/practice">← 练习</a><h2>📝 材料题演练</h2><p class="sub">先自己在纸上写答案，再看参考答案，给自己的得分点打勾。</p>${unitChips(m, u)}
    ${D.cases.filter(c => !u || D.units[u - 1].ls.some(x => x[0] === c.l)).map(c => `<h3 class="case-t">第${CN[c.l]}课 · ${esc(D.units.flatMap(x => x.ls).find(x => x[0] === c.l)[1])}</h3>${caseHTML(c)}`).join('')}`;
  const nw = Object.keys(S.wrong).length;
  return `<h2>🎮 练习</h2><p class="sub">已做 ${S.n} 题，正确率 ${S.n ? Math.round(S.ok / S.n * 100) : 0}%</p>
  <div class="games">
    <a class="game" href="#/practice/quiz" style="--c:#e98a0c"><i>🎮</i><b>选择闯关</b><small>随机 10 道选择题，含 ①②③④ 组合题</small></a>
    <a class="game" href="#/practice/judge" style="--c:#e0457b"><i>⚡</i><b>判断闪电战</b><small>15 个易错说法，对还是错？</small></a>
    <a class="game" href="#/practice/cards" style="--c:#8b5cf6"><i>🃏</i><b>背书卡</b><small>${DOCS.filter(d => d.k).length} 张知识点卡，翻面背诵</small></a>
    <a class="game" href="#/practice/case" style="--c:#16a34a"><i>📝</i><b>材料题演练</b><small>13 道大题，对照得分点自评</small></a>
    <a class="game" href="#/practice/wrong" style="--c:#2b7fd8"><i>📕</i><b>错题本</b><small>${nw ? `还有 ${nw} 道错题` : '暂时没有错题'}</small></a></div>`;
};
function playHTML() {
  if (P.i >= P.list.length) {
    const r = P.right / P.list.length;
    if (r >= .8) setTimeout(() => confetti(150), 200);
    return `<div class="result"><div class="big-e">${r >= .8 ? '🏆' : r >= .6 ? '👍' : '💪'}</div><h3>答对 ${P.right} / ${P.list.length}</h3><p>${r >= .8 ? '太厉害了！' : r >= .6 ? '不错，再接再厉！' : '没关系，错题已经收进错题本，回去看看那几框吧。'}</p>
    <div class="cta"><button class="btn" data-act="again">🔄 再来一局</button><a class="btn alt" href="#/practice/wrong">📕 错题本</a></div></div>`;
  }
  return `<div class="bar"><i style="width:${P.i / P.list.length * 100}%"></i></div><p class="sub">第 ${P.i + 1} / ${P.list.length} 题 · 答对 ${P.right}</p>
    ${qHTML(ITEMS[P.list[P.i]])}<button class="btn next" data-act="next" hidden>下一题 →</button>`;
}
function cardHTML() {
  if (!P.list.length) return '<p class="empty">没有卡片。</p>';
  const [k, p] = P.list[P.i];
  return `<div class="bar"><i style="width:${(P.i + 1) / P.list.length * 100}%"></i></div><p class="sub">第 ${P.i + 1} / ${P.list.length} 张</p>
  <div class="flip" data-act="flip" style="--c:${k.u.c}"><div class="face front"><small>${loc(k)}</small>${badge(p[0])}<h3>${esc(p[1])}</h3><span class="hint">👆 点一下翻面</span></div>
    <div class="face back"><small>${esc(k.t)}</small><ol>${p[2].map(a => `<li>${esc(a)}</li>`).join('')}</ol></div></div>
  <div class="cta center"><button class="btn alt" data-act="card" data-d="-1"${P.i ? '' : ' disabled'}>← 上一张</button><button class="btn" data-act="flip">🔄 翻面</button><button class="btn alt" data-act="card" data-d="1"${P.i < P.list.length - 1 ? '' : ' disabled'}>下一张 →</button></div>`;
}

R.sheet = () => {
  const idx = {};
  D.K.forEach(k => k.pts.forEach((p, i) => p[3].split(' ').forEach(w => (idx[w] = idx[w] || []).some(x => x[0] === k) || idx[w].push([k, i]))));
  const col = new Intl.Collator('zh-Hans-CN-u-co-pinyin');
  return `<div class="row-between"><h2>📋 开卷速查表</h2><button class="btn no-print" data-act="print">🖨️ 打印 / 存为 PDF</button></div>
  <p class="sub no-print">全部知识点按课排列，后面附关键词索引。打印出来，对照课本在“P___”处填上页码，考前就有了一份自己的目录（考试能否携带资料请按学校规定）。</p>
  <div class="chips no-print"><a class="chip" href="#/sheet" data-act="jump" data-to="kwi">🔤 跳到关键词索引</a></div>
  <div class="sheet">${D.units.map(u => `<h3 style="color:${u.c}">${u.e} 第${CN[u.n]}单元 ${u.t}</h3>${u.ls.map(([l, t]) => `<h4>第${CN[l]}课 ${t}</h4>${D.K.filter(k => k.l === l).map(k => `<div class="sk"><h5><a href="#/k/${k.id}">第${CN[k.n]}框 ${esc(k.t)}</a><span>课本 P____</span></h5>
    ${k.pts.map(p => `<p><b>${TYPE[p[0]][0][0]}</b>${esc(p[1])}<span>${p[2].map((a, i) => `${p[2].length > 1 ? '①②③④⑤⑥⑦⑧'[i] : ''}${esc(a)}`).join('')}</span></p>`).join('')}</div>`).join('')}`).join('')}`).join('')}
  <h3 id="kwi">🔤 关键词索引（按拼音排序）</h3><div class="kwi">${Object.keys(idx).sort(col.compare).map(w => `<div><b>${esc(w)}</b>${idx[w].map(([k, i]) => `<a href="#/k/${k.id}/${i}">${k.l}-${k.n}</a>`).join(' ')}</div>`).join('')}</div></div>`;
};

/* ---------- 交互（事件委托） ---------- */
const ACT = {
  ans(t) {
    const box = t.closest('.q'); if (box.classList.contains('done')) return;
    const it = ITEMS[box.dataset.qid], o = +t.dataset.o, ok = o === it.ans;
    box.classList.add('done', ok ? 'good' : 'bad');
    box.querySelectorAll('.opt').forEach((b, i) => { b.disabled = true; b.classList.toggle('right', i === it.ans); b.classList.toggle('wrong', i === o && !ok) });
    const w = box.querySelector('.why'); w.hidden = false;
    w.innerHTML = `<b>${ok ? '🎉 答对了！' : `🤔 正确答案：${it.opts.length > 2 ? 'ABCD'[it.ans] : it.opts[it.ans]}`}</b> ${esc(it.why)} ${box.closest('.kpage') ? '' : `<a href="#/k/${it.k.id}">📖 复习「${esc(it.k.t)}」</a>`}`;
    S.n++; if (ok) { S.ok++; delete S.wrong[it.id] } else S.wrong[it.id] = 1; save();
    if (P && box.closest('#play')) { P.right += ok; const nx = $('#play .next'); nx.hidden = false; nx.focus({preventScroll: true}) }
  },
  next() { P.i++; $('#play').innerHTML = playHTML(); $('#play').scrollIntoView({block: 'nearest'}) },
  again() { route() },
  mode(t) { S.recite = t.dataset.m === '1'; save(); $('.pts').classList.toggle('recite', S.recite); t.parentNode.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === t)) },
  peek(t) { if (t.closest('.recite')) t.classList.toggle('show') },
  done(t) {
    const id = t.dataset.id;
    if (S.done[id]) delete S.done[id]; else { S.done[id] = 1; confetti(); toast(`🌟 学会了「${KM[id].t}」！已学会 ${Object.keys(S.done).length} / ${D.K.length} 框`) }
    save(); ring(); route(true);
  },
  caseShow(t) { t.hidden = true; t.nextElementSibling.hidden = false },
  tick(t) { t.classList.toggle('on'); const c = t.closest('.case-a'); c.querySelector('.score b').textContent = c.querySelectorAll('li.on').length },
  flip() { $('.flip')?.classList.toggle('on') },
  card(t) { const n = P.i + +t.dataset.d; if (n < 0 || n >= P.list.length) return; P.i = n; $('#play').innerHTML = cardHTML() },
  clear() { $('#sq').value = ''; renderResults(); $('#sq').focus() },
  print() { print() },
  jump(t, e) { e.preventDefault(); document.getElementById(t.dataset.to)?.scrollIntoView({behavior: calm ? 'auto' : 'smooth'}) }
};
document.addEventListener('click', e => { const t = e.target.closest('[data-act]'); if (t && ACT[t.dataset.act]) ACT[t.dataset.act](t, e) });
document.addEventListener('keydown', e => {
  if (P?.m === 'cards' && $('.flip') && !/TEXTAREA|INPUT/.test(document.activeElement.tagName)) {
    if (e.key === 'ArrowRight') ACT.card({dataset: {d: 1}}); else if (e.key === 'ArrowLeft') ACT.card({dataset: {d: -1}}); else if (e.key === ' ') { e.preventDefault(); ACT.flip() }
  }
});

/* ---------- 路由 ---------- */
function route(keepScroll) {
  const [v, a, b] = location.hash.slice(2).split('/').map(decodeURIComponent);
  const view = R[v] ? v : 'home';
  $$('nav a').forEach(x => x.classList.toggle('on', x.dataset.v === (view === 'k' ? 'home' : view)));
  if (view !== 'k') document.body.style.removeProperty('--era');
  P = null;
  const y = scrollY;
  V.innerHTML = `<div class="enter">${R[view](a, b)}</div>`;
  document.title = (view === 'k' && KM[a] ? KM[a].t + ' · ' : '') + '道法小课堂 · 七年级上册';
  if (view === 'search') {
    const q = $('#sq'); q.value = a || ''; q.addEventListener('input', renderResults); renderResults();
    if (!matchMedia('(pointer:coarse)').matches) q.focus();
  }
  if (view === 'practice' && P?.m === 'cards') swipe($('#play'), d => ACT.card({dataset: {d}}));
  if (view === 'k' && b != null) { const el = document.getElementById('p' + b); if (el) { el.scrollIntoView({block: 'center'}); el.classList.add('flash') } }
  else scrollTo(0, keepScroll === true ? y : 0);
}
addEventListener('hashchange', route);
// 课文页左右滑动切换上一框 / 下一框（底部也有按钮）
swipe(V, d => { const k = location.hash.startsWith('#/k/') && KM[location.hash.split('/')[2]], n = k && D.K[k.i + d]; if (n) location.hash = '#/k/' + n.id });
ring(); route();

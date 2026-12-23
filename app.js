/* D1 多元表現綜整心得寫作引導：互動程式（題目、範例、罐頭句清單都在 data.js） */
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const KEY = 'd1-guide.v1';
const BLANK = '＿＿';
const MAX_TARGETS = 6;
const MAX_FULL = 4; // 寫一整段的超過這個數量，就提醒改成一兩句帶過
const FIELDS = ['why', 'process', 'problem', 'gain'];
const KINDS = Object.keys(D1.kinds);
const STEPS = [
  { label: '我與目標', title: '先選科別和想申請的校系', intro: '後面的問題會跟著你的科別和目標科系調整。' },
  { label: '盤點', title: '列出做過的事，各記一件小事', intro: '沒得獎、只是社員，都可以列。重要的是那件只有你知道的小事。' },
  { label: '找主線', title: '挑幾件事，找出它們的關係', intro: 'D-1 叫「綜整」。教授想知道的是：這幾件事放在一起，看得出你是什麼樣的人。' },
  { label: '寫經驗', title: '一件一件寫', intro: '每一件選一種講法。主角寫一段，配角一兩句帶過。' },
  { label: '綜整', title: '把幾件事接成一篇', intro: '先寫接點，再寫開場和收尾，最後接到想念的系。' },
  { label: '完成與檢查', title: '完成我的 D-1 多元表現綜整心得', intro: '網站會標出別人也會寫的句子。改好以後，選一種版面再匯出。' },
];
const FINAL = STEPS.length - 1;

/* ---------- 狀態 ---------- */
const uid = () => 'n' + Math.random().toString(36).slice(2, 8);
// note 是只有他知道的小事，ask 是換過幾次題目，one 是一兩句帶過的內容，cap 是照片圖說
const newItem = (kind = 'C5', name = '') => ({ id: uid(), kind, name, time: '', role: '', result: '', note: '', rare: '', ask: 0, angle: '', title: '', why: '', process: '', problem: '', gain: '', one: '', cap: '' });
// pick 是這個志願要寫的幾件（照順序），brief 是其中一兩句帶過的，tick 是 C 項要勾選的
const newTarget = () => ({ school: '', dept: '', cat: '', catManual: false, guide: '', link: '', pick: [], brief: [], tick: [], layout: '', over: '', ticks: {}, drafts: {}, edited: {} });
const fresh = () => ({ v: 1, sv: 2, step: 0, voc: '', vocOther: '', seed: 1 + Math.floor(Math.random() * 2e9), core: '', line: '', pairs: {}, joints: {}, items: [], intro: '', common: '', outro: '', targets: [newTarget()], cur: 0, hcur: '' });

// 舊版草稿沒有 sv：打 ★ 的變成每個志願要寫的幾件；多了「找主線」這一步，步驟編號往後移
function upgrade(saved) {
  const old = !saved.sv;
  const s = { ...fresh(), ...saved, sv: 2 };
  const seen = new Set();
  const stars = [];
  s.items = (saved.items || []).map(({ star, ...i }) => {
    const it = { ...newItem(), ...i };
    if (seen.has(it.id)) it.id = uid(); // 舊版的編號偶爾會重複
    seen.add(it.id);
    if (star) stars.push(it.id);
    return it;
  });
  s.targets = saved.targets.map((t) => ({ ...newTarget(), ...(old ? { pick: [...stars], over: 'all' } : {}), ...t }));
  if (old) s.step = [0, 1, 3, 4, 5][saved.step] ?? 0;
  s.cur = Math.min(Math.max(0, s.cur | 0), s.targets.length - 1);
  s.step = Math.min(Math.max(0, s.step | 0), FINAL);
  return s;
}
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved?.v === 1 && Array.isArray(saved.targets) && saved.targets.length) return upgrade(saved);
  } catch {}
  return fresh();
}
let S = load();
let mine = null; // 試用範例時，暫存學生自己的稿
let demo = false;
const ui = { pick: {}, pair: 0, ask: 0 };
let saveTimer = 0;

function write() {
  saveTimer = 0;
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
    $('#save-status').textContent = '已自動儲存在這台裝置的瀏覽器';
  } catch {
    $('#save-status').textContent = '這個瀏覽器無法儲存，請記得複製或下載。';
  }
}
function save() {
  if (demo) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(write, 250);
}
function flush() {
  if (!saveTimer) return;
  clearTimeout(saveTimer);
  write();
}

const T = () => S.targets[S.cur];
const vocName = () => (S.voc === '其他' ? S.vocOther.trim() : S.voc) || '高職';
const vocInfo = () => D1.vocs[S.voc] || null;
const cat = () => D1.cats[T().cat] || D1.cats.other;
const targetName = (t = T()) => [t.school, t.dept].filter(Boolean).join(' ') || '（尚未填校系）';
const itemById = (id) => S.items.find((i) => i.id === id);
const nameOf = (it) => it.name.trim() || '（還沒取名）';
const picked = (t = T()) => t.pick.map(itemById).filter(Boolean);
const isBrief = (it, t = T()) => t.brief.includes(it.id);
const fullItems = (t = T()) => picked(t).filter((it) => !isBrief(it, t));
const hasText = (it) => FIELDS.some((k) => it[k].trim());
// 舊草稿沒有選講法，用跟舊版一樣的順序，內容不會變
const angleOf = (it) => D1.angles[it.angle] || (hasText(it) ? D1.plain : null);
const lineOf = () => D1.lines[S.line] || null;
const layoutOf = (t = T()) => (D1.layouts[t.layout] ? t.layout : lineOf()?.layout || 'story');
const jointKey = (a, b) => `${a.id}-${b.id}`;

/* ---------- 工具 ---------- */
const esc = (v = '') => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ext = (url, label) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
const btn = (act, label, cls = 'outline', extra = '') => `<button type="button" class="btn ${cls}" data-act="${act}" ${extra}>${label}</button>`;
const blanks = (text) => (String(text).match(/＿＿/g) || []).length;
const norm = (s) => String(s).replace(/[^\u4e00-\u9fffA-Za-z0-9]/g, '');
const count = (s) => String(s).replace(/\s/g, '').length;
const short = (s, n = 40) => (s.length > n ? s.slice(0, n) + '…' : s);
const quote = (s, n) => `「${short(s.trim().replace(/。$/, ''), n).replace(/「/g, '『').replace(/」/g, '』')}」`;
const sentences = (text) => (String(text).match(/[^。！？!?\n]+[。！？!?]*[」』”]?/g) || []).map((s) => s.trim()).filter(Boolean);
const fillVars = (s, v = {}) => s.replaceAll('{school}', T().school.trim() || '這所學校').replaceAll('{dept}', T().dept.trim() || '想念的系').replaceAll('{a}', v.a || '').replaceAll('{b}', v.b || '');
const searchUrl = () => 'https://www.google.com/search?q=' + encodeURIComponent(`${T().school} ${T().dept} 課程地圖`.trim());
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.codePointAt(0)) % 2147483647, 7);
function grams(text, n) {
  const s = norm(text);
  const set = new Set();
  for (let i = 0; i + n <= s.length; i++) set.add(s.slice(i, i + n));
  return set;
}
const overlap = (a, b) => { let n = 0; a.forEach((x) => { if (b.has(x)) n += 1; }); return n; };

// 欄位路徑：t.link、<項目編號>.why、j.a-b（接點）、p.a-b-same（兩件擺在一起的答案）、core
function slot(path) {
  const [scope, key] = path.split('.');
  if (!key) return [S, scope];
  if (scope === 't') return [T(), key];
  if (scope === 'j') return [S.joints, key];
  if (scope === 'p') return [S.pairs, key];
  return [itemById(scope), key];
}
const getPath = (path) => { const [o, k] = slot(path); return o?.[k] ?? ''; };
const setPath = (path, value) => { const [o, k] = slot(path); if (o) o[k] = value; };

/* ---------- GoTech 指引解析 ---------- */
const HEAD = /^(彈性學習時間(學習成果)?|(高中)?自主學習(計畫與成果)?|社團活動經驗|擔任幹部經驗|服務學習經驗|競賽表現|非修課紀錄之成果作品|檢定證照|特殊優良表現證明)([（(][^）)]*[）)])?[、，,\s]*/;
const kindOfHead = (s) => (/彈性|自主/.test(s) ? 'C1' : KINDS.find((k) => s.startsWith(D1.kinds[k].name)));
// 頁面上是分頁：學生點自己的群再複製，只會有一份 C 清單；貼了好幾份時，用自己群的那一份
function parseGuide(text) {
  const g = { empty: !String(text || '').trim(), groups: [], notes: {}, d1: [] };
  const lists = [];
  const loose = [];
  let list = { kinds: [], limit: 0 };
  let area = 'c';
  let heads = [];
  for (let line of String(text || '').split(/\n+/)) {
    line = line.trim();
    if (!line || line === '多元表現') continue;
    const [, code1, name1, gap, more] = line.match(/^(D\s*-?\s*1[.、：:\s]*)?(多元表現綜整心得)?([：:\s]*)(.*)$/);
    if (code1 || name1) { area = 'd1'; if (more) g.d1.push(code1 || gap ? more : line); continue; }
    if (/^D\s*-?\s*[23]|^學習歷程自述$/.test(line)) { area = 'end'; continue; }
    if (area === 'end') continue;
    if (area === 'd1') { g.d1.push(line); continue; }
    if (/^\d{2}\s*\S{1,12}(群|類)$/.test(line)) { g.groups.push(line); continue; }
    const limit = line.match(/至多\D{0,6}(\d+)\s*件/);
    if (limit) { list.limit = Number(limit[1]); lists.push(list); list = { kinds: [], limit: 0 }; heads = []; continue; }
    const code = line.match(/^C\s*-?\s*([1-8])[.、：:\s]*/);
    if (code) { list.kinds.push(`C${code[1]}`); heads = [`C${code[1]}`]; }
    let rest = code ? line.slice(code[0].length) : line;
    const names = [];
    for (let m = rest.match(HEAD); m && m[0]; m = rest.match(HEAD)) { names.push(kindOfHead(m[0])); rest = rest.slice(m[0].length); }
    if (names.length && !code) heads = names;
    rest = rest.replace(/^[：:。\s]+/, '');
    if (!rest) continue;
    if (heads.length) heads.forEach((k) => { (g.notes[k] = g.notes[k] || []).push(names.length && !code ? line : rest); });
    else loose.push(line);
  }
  if (list.kinds.length) lists.push(list);
  if (!g.d1.length && !lists.length) g.d1 = loose; // 只貼了 D-1 的說明，沒有標題
  const own = g.groups.findIndex((x) => x.startsWith(vocInfo()?.group || '--'));
  const pick = (lists.length === g.groups.length && lists[own]) || lists[0] || list;
  return { ...g, kinds: [...new Set(pick.kinds)], limit: pick.limit };
}
const asksIn = (lines) => { const text = lines.join('\n').replace(/多元表現綜整心得/g, ''); return D1.asks.filter((a) => a.re.test(text)); };

/* ---------- 罐頭句、細節、相似度 ---------- */
// part 是 intro（開場）、item（單件經驗）、sum（收尾）
function scanCanned(text, part) {
  const list = sentences(text);
  const hits = [];
  for (const c of D1.canned) {
    if (c.only && part && c.only !== part) continue;
    const found = [];
    for (const s of list) {
      const m = s.match(c.re);
      if (m && !(c.unless && c.unless.test(s))) found.push({ tag: c.tag, ask: c.ask, sentence: s, word: m[0], at: list.indexOf(s) });
    }
    if (found.length >= (c.min || 1)) hits.push(...(c.min ? found.slice(0, 1) : found));
  }
  // 同一句只提醒一次，照出現順序排
  const seen = new Set();
  return hits.filter((h) => !seen.has(h.sentence) && seen.add(h.sentence)).sort((a, b) => a.at - b.at);
}
// 「第一次」「一張紙」「高二分組」「十分重要」不算數字；「八分鐘」「二十一次」「兩百份」「19.9」才算
const UNITS = '次個張支分元塊天週周秒人頁筆句杯組節圈遍倍趟箱條片顆粒包盒袋瓶桶碗盤桌場份'; // 也可以接在「半」後面
const MORE_UNITS = '位名項種件本篇題間家台臺首根棒隻雙枝把套堂道則部座幅輛刀';
const LONG_UNITS = '小時|公[分尺斤里克升]|毫米|度(?!過|假)|門課|通電話';
const NUMBER = new RegExp(`\\d|半(?:[${UNITS}]|${LONG_UNITS})|(?:[二兩三四五六七八九十百千]|萬(?!一))[一二兩三四五六七八九十百千萬]*[多幾餘來]?(?:[${UNITS}${MORE_UNITS}]|${LONG_UNITS})`);
const NOT_NUMBER = new RegExp(`第\\s*[\\d一二三四五六七八九十百]+|(?:[高國][一二三]|[大專小][一二三四五六])(?!倍|${LONG_UNITS})|百分之?百|萬分(?!之)|三分鐘熱度`, 'g');
const hasNumber = (s) => NUMBER.test(s.replace(NOT_NUMBER, '，')
  .replace(/([二兩三四五六七八九十百]?)(十分(?!鐘|之)|四周)/g, (m, before) => (before ? m : '，')));
const DETAIL = [
  ['數字', { test: hasNumber }],
  ['人物', /老師|師傅|同學|學長|學姊|學姐|學弟|學妹|社長|社員|組員|隊友|選手|教練|監評|評審|館員|外師|阿姨|叔叔|伯伯|客人|店長|老闆|同事|爸|媽|阿公|阿嬤|奶奶|爺爺|長輩|哥|姊|弟|妹/],
  ['原話', /「[^」]*[你我他她嗎吧呢啊了？！，][^」]*」|[“"][A-Za-z][^”"]*[”"]/],
  ['時間', /那天|那一天|當天|早上|中午|下午|晚上|午休|放學|下課|高一|高二|高三|國中|寒假|暑假|月底|段考|期中|期末|開學前|學期|週末|假日|傍晚|半夜|凌晨|第.{1,3}[次天週節]|第.{1,3}個星期|\d+\s*月|星期|隔天|前一天/],
];
const detailsIn = (text) => DETAIL.filter(([, re]) => re.test(text)).map(([k]) => k);

function ownNames(t) {
  const g = D1.schools[schoolGroup(t.school)] || [];
  const dept = t.dept.trim();
  return [t.school.trim(), ...g.map((n) => `國立${n}`), ...g, dept, dept.replace(/[（(].*$/, '').trim(), dept.replace(/系.*$/, '系')].filter((x) => x && x.length > 2).sort((a, b) => b.length - a.length);
}
const strip = (text, names) => names.reduce((s, n) => s.replaceAll(n, '。'), String(text));
function schoolGroup(name) {
  return name ? D1.schools.findIndex((g) => g.some((n) => name.includes(n))) : -1;
}
// 先比對長校名，「南台科大」才不會被當成「台科大」
const schoolNames = D1.schools.flatMap((g, i) => g.map((n) => [n, i])).sort((a, b) => b[0].length - a[0].length);
function schoolsIn(text) {
  const found = new Set();
  let rest = text;
  for (const [n, i] of schoolNames) if (rest.includes(n)) { found.add(i); rest = rest.replaceAll(n, '■'); }
  return found;
}
// 抄範例只比「別人的故事」。網站給的開頭、「」裡的課名、證照全名、英文字，學生寫一樣很正常，先拿掉
const siteWords = [];
JSON.stringify(D1, (k, v) => { if (k === 'start') siteWords.push(...v.map(norm)); return v; });
const siteRe = new RegExp(siteWords.filter((s) => s.length > 3).sort((a, b) => b.length - a.length).join('|'));
const storyGrams = (text, n) => new Set(sentences(text.replace(/「[^」]{2,14}」|[\u4e00-\u9fff]{2,16}[甲乙丙]級(檢定)?|[A-Za-z]+/g, '。'))
  .flatMap((s) => norm(s).split(siteRe)).flatMap((s) => [...grams(s, n)]));
const COPY_RUN = 15; // 整句照抄：連續 15 個字一樣。再短會碰到誰都會寫的話
const COPY_PART = 0.2; // 抄來改幾個字：整段有兩成和同一篇範例一樣
// 罐頭版對照不用比，scanCanned 會提醒
const sampleRuns = storyGrams([...D1.examples.flatMap((e) => [e.core, e.intro, ...e.items.map((i) => i.text), e.common, e.link]), ...Object.values(D1.contrast).map((c) => c.good)].join('\n'), COPY_RUN);
const sampleParts = D1.examples.flatMap((e) => [...e.items.map((i) => i.text), `${e.intro}${e.common}${e.link}`]).map((s) => storyGrams(s, 4));
function copiedFrom(text, t) {
  const list = sentences(strip(text, ownNames(t)));
  const same = list.find((s) => overlap(storyGrams(s, COPY_RUN), sampleRuns));
  if (same) return same;
  const own = storyGrams(text, 4);
  const from = own.size < 40 ? null : sampleParts.find((g) => overlap(own, g) / own.size > COPY_PART);
  const like = (s) => overlap(storyGrams(s, 4), from);
  return from ? list.sort((a, b) => like(b) - like(a))[0] : '';
}
// 收尾所有志願共用，只比「接到系上」那一段有沒有只換系名
function twinTarget(t) {
  const linkGrams = (x) => grams(strip(x.link, [...ownNames(x), '貴系', '貴校']), 4);
  const a = linkGrams(t);
  if (a.size < 20) return null;
  let best = null;
  for (const o of S.targets) {
    if (o === t) continue;
    const b = linkGrams(o);
    if (b.size < 20) continue;
    const r = overlap(a, b) / Math.min(a.size, b.size);
    if (r > 0.7 && r > (best?.r || 0)) best = { r, name: targetName(o) };
  }
  return best;
}

/* ---------- 共用元件 ---------- */
function targetBar(note = '') {
  const select = S.targets.length > 1
    ? `<select data-change="switch-target" aria-label="切換志願">${S.targets.map((t, i) => `<option value="${i}" ${i === S.cur ? 'selected' : ''}>${esc(targetName(t))}</option>`).join('')}</select>`
    : `<b>${esc(targetName())}</b>`;
  return `<div class="target-bar"><span class="tb-label">正在寫</span>${select}
    <button type="button" class="link-btn" data-act="goto" data-step="0">修改校系</button>
    ${note ? `<p class="bar-note">${esc(note)}</p>` : ''}</div>`;
}
const navButtons = (next) => `<div class="nav">${S.step ? btn('back', '← 上一步') : '<span></span>'}${next ? btn('next', next, 'primary') : ''}</div>`;
// 手機上側欄排在最下面，所以把指引另外放在題目上方（電腦上不顯示這一份）
const narrowGuide = (kind) => `<details class="narrow-only"><summary>這個系會問什麼？</summary>${guideCard(kind)}</details>`;

// 選一種講法：選好後收起來，只留「換一種」。marks 是要標在旁邊的小字
function picker(id, act, items, cur, marks = {}) {
  if (cur && !ui.pick[id]) {
    const it = items.find(([k]) => k === cur);
    return `<div class="picked"><span><b>${esc(it[1])}</b>　${esc(it[2])}</span><button type="button" class="link-btn" data-act="repick" data-v="${id}">換一種</button></div>`;
  }
  return `<div class="picks" role="group">${items.map(([k, name, desc]) => `<button type="button" class="pick" data-act="${act}" data-v="${k}" aria-pressed="${k === cur}"><b>${esc(name)}${marks[k] ? `<span class="pill">${esc(marks[k])}</span>` : ''}</b><span>${esc(desc)}</span></button>`).join('')}</div>`;
}
const listOf = (obj) => Object.entries(obj).map(([k, v]) => [k, v.name, v.desc]);

function card(path, q, num, { vars, extra = '', own = '', rows = 4 } = {}) {
  const value = getPath(path);
  const title = fillVars(q.t, vars);
  const start = q.start || [];
  return `<section class="q" data-card="${path}">
    <div class="q-head"><span class="q-num">${num}</span><h4>${esc(title)}</h4></div>
    ${q.help ? `<p class="q-help">${esc(fillVars(q.help, vars))}</p>` : ''}
    <ul class="asks">${q.ask.map((a) => `<li>${esc(fillVars(a, vars))}</li>`).join('')}</ul>
    ${extra}
    <textarea data-path="${path}" rows="${rows}" ${rows < 3 ? 'class="low"' : ''} aria-label="${esc(title)}" placeholder="想到什麼先寫什麼，之後再修。">${esc(value)}</textarea>
    ${start.length || own ? `<div class="tags starts" data-starts="${path}" ${value.trim() ? 'hidden' : ''}><span class="tag-note">不知道怎麼開頭？</span>${own ? `<button type="button" class="tag want" data-act="start" data-path="${path}" data-text="${esc(own)}">放進我記下的小事</button>` : ''}${start.map((s) => `<button type="button" class="tag" data-act="start" data-path="${path}" data-text="${esc(s)}">${esc(s)}……</button>`).join('')}</div>` : ''}
    <p class="live" data-live="${path}">${liveNote(path, value)}</p>
  </section>`;
}
const partOf = (path) => (path === 'intro' ? 'intro' : /^(common|outro|t\.link)$/.test(path) ? 'sum' : 'item');
function liveNote(path, value) {
  const text = value.trim();
  if (!text) return '';
  if (path === 'core') {
    const m = text.match(D1.adjectives);
    return m ? `<span class="can">「${esc(m[0])}」是形容詞，很多人都能用。</span>換成動作：遇到什麼事，你會先做什麼？` : '<span class="ok">✓ 換成同班同學的名字，也成立嗎？</span>不成立，就是你的。';
  }
  if (path.endsWith('.title')) return D1.genericTitle.test(text) ? '<span class="can">這個標題誰都能用。</span>從這一段挑一樣東西、一個數字或一句話。' : '';
  if (path.endsWith('.cap')) return D1.genericCap.test(text) ? '<span class="can">看不出你在做什麼。</span>寫你手上拿著什麼、正在做哪一步。' : '';
  const n = blanks(text);
  if (n) return `<span class="can">還有 ${n} 個＿＿要填</span><button type="button" class="link-btn" data-act="next-blank" data-path="${path}">跳到空格</button>`;
  const hit = scanCanned(text, partOf(path))[0];
  if (hit) return `<span class="can">「${esc(short(hit.word, 18))}」很多人都會寫。</span>${esc(hit.ask)}`;
  if (partOf(path) !== 'item' || /^[jp]\./.test(path)) return '';
  const has = detailsIn(text);
  if (has.length) return `<span class="ok">✓ 有${has.join('、')}</span>`;
  return text.length > 20 ? '再加一個細節：數字、時間，或誰說的一句話。' : '';
}
function contrastBox(kind, open) {
  const c = D1.contrast[kind];
  return `<details class="contrast" ${open ? 'open' : ''}><summary>先看差別：罐頭版和個人版</summary>
    <div class="vs"><div class="vs-bad"><b>罐頭版</b><p>${esc(c.bad)}</p></div><div class="vs-good"><b>個人版</b><p>${esc(c.good)}</p></div></div>
    <ul class="plain small">${c.why.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></details>`;
}
function recall(rows) {
  const list = rows.filter(([, v]) => v && v.trim());
  if (!list.length) return '';
  return `<div class="recall"><b>你寫過的，可以接著用</b><ul class="plain">${list.map(([k, v]) => `<li><span class="muted">${esc(k)}</span> ${esc(short(v.trim(), 90))}</li>`).join('')}</ul></div>`;
}

/* ---------- 頁面：0 我與目標 ---------- */
function pageTarget() {
  const vocs = [...Object.keys(D1.vocs), '其他'];
  const t = T();
  return `<section class="panel">
      <h3 class="panel-title"><span class="dot">1</span>我的高職科別</h3>
      <div class="chips big">${vocs.map((v) => `<button type="button" class="chip" data-act="voc" data-v="${v}" aria-pressed="${S.voc === v}">${v}</button>`).join('')}</div>
      ${S.voc === '其他' ? `<label class="field"><span>科別名稱</span><input data-path="vocOther" value="${esc(S.vocOther)}" placeholder="例如：電機科"></label>` : ''}
    </section>
    <section class="panel">
      <h3 class="panel-title"><span class="dot">2</span>我想申請的校系</h3>
      ${targetTabs()}
      <div class="two">
        <label class="field"><span>學校</span><input data-path="t.school" value="${esc(t.school)}" placeholder="例如：國立虎尾科技大學" autocomplete="off"></label>
        <label class="field"><span>科系（組）</span><input data-path="t.dept" value="${esc(t.dept)}" placeholder="例如：企業管理系" autocomplete="off"></label>
      </div>
      <div class="field"><span>科系類型 <span class="muted">（依系名自動判斷，不對可以改）</span></span>
        <div class="chips" id="cat-chips">${catChips()}</div></div>
      <p class="hint">經驗和主線所有志願共用。要挑哪幾件、怎麼接到系上，每個志願分開寫。</p>
    </section>
    <section class="panel gotech">
      <h3 class="panel-title"><span class="dot">3</span>到 GoTech 查這個系想看什麼</h3>
      <ol class="howto">
        <li>打開 ${ext(D1.links.gotech, 'GoTech 備審資料準備指引查詢平台')}，選「四技二專甄選入學」和你申請的學年度。</li>
        <li>找到 <b id="gotech-name">${esc(targetName())}</b>，打開它的「備審資料準備指引」。</li>
        <li>在「<b>多元表現</b>」那一格，先點你報考的群，再複製整段（C-1～C-8 和說明）。</li>
        <li>把「<b>D-1 多元表現綜整心得</b>」的說明也複製，一起貼到下面。</li>
      </ol>
      <div class="actions">${btn('open-gotech', '開啟 GoTech ↗', 'primary')}</div>
      <label class="field"><span>貼上這個系的指引 <span class="muted">（沒貼也可以先寫）</span></span>
        <textarea data-path="t.guide" rows="6" placeholder="C-2 社團活動經驗&#10;C-5 競賽表現&#10;（……至多擇優 2 件呈現即可）&#10;D-1 多元表現綜整心得&#10;……">${esc(t.guide)}</textarea></label>
      <div id="guide-preview">${guidePreview()}</div>
    </section>
    ${navButtons('下一步：盤點 →')}`;
}
function targetTabs() {
  return `<div class="target-tabs">${S.targets.map((t, i) => `<button type="button" class="ttab" data-act="pick-target" data-i="${i}" aria-pressed="${i === S.cur}">${esc([t.school.replace(/^國立/, ''), t.dept].filter(Boolean).join(' ') || `志願 ${i + 1}`)}</button>`).join('')}
    ${S.targets.length < MAX_TARGETS ? '<button type="button" class="ttab add" data-act="add-target">＋ 新增志願</button>' : ''}
    ${S.targets.length > 1 ? '<button type="button" class="link-btn danger" data-act="del-target">刪除這個志願</button>' : ''}</div>`;
}
function catChips() {
  return Object.entries(D1.cats).map(([k, c]) => `<button type="button" class="chip small" data-act="cat" data-v="${k}" aria-pressed="${T().cat === k}">${esc(c.name)}</button>`).join('');
}
function guidePreview() {
  const g = parseGuide(T().guide);
  if (g.empty) {
    return `<div class="guide-box sample"><p class="guide-state">還沒貼上本系指引。多數系的 D-1 會問這些：</p>
      <p>${D1.asks.filter((a) => a.share > 40).map((a) => `${a.label}（${a.share}%）`).join('、')}</p>
      <p>${D1.guideStats.few}% 的系，C 項最多只收 2 件；${D1.guideStats.notCount}% 的系寫明重質不重量。先求寫得深。</p>
      <p class="small muted">% 是有多少比例的系這樣寫。來源：${D1.askNote}。</p></div>`;
  }
  const asks = asksIn(g.d1);
  return `<div class="guide-box"><p class="guide-state">✓ 已讀取本系指引，寫的時候會顯示在旁邊。</p>
    ${g.kinds.length ? `<div><b>C 項收這幾類${g.limit ? `，最多 ${g.limit} 件` : ''}</b><br>${g.kinds.map((k) => `<span class="pill">${esc(D1.kinds[k].short)}</span>`).join('')}</div>` : '<p>沒有看到 C-1～C-8 的清單。有的話一起貼上來，最後會幫你算可以勾幾件。</p>'}
    ${g.groups.length > 1 ? `<p class="small">這個系收好幾個群（${esc(g.groups.join('、'))}），確認你貼的是自己報考的那一群。</p>` : ''}
    ${g.d1.length ? `<div class="guide-sec"><b>D-1 的說明</b><ul class="plain">${g.d1.map((l) => `<li>${esc(l)}</li>`).join('')}</ul></div>` : '<p>沒有看到 D-1 的說明。它在「多元表現」下面那一格。</p>'}
    ${asks.length ? `<p>所以要寫到：${asks.map((a) => a.label).join('、')}</p>` : ''}
    ${D1.notCount.test(T().guide) ? '<p>這個系寫明重質不重量。挑兩三件，寫深一點就好。</p>' : ''}
  </div>`;
}

/* ---------- 頁面：1 盤點 ---------- */
// 同一張證照，全班看到的第一題也不一樣：用學生自己的種子和項目編號決定
const digAsk = (it) => { const list = D1.kinds[it.kind].dig; return list[(hash(`${S.seed}${it.id}`) + it.ask) % list.length]; };
function pageInventory() {
  const g = parseGuide(T().guide);
  const certs = (vocInfo()?.certs || []).filter((n) => !S.items.some((i) => i.name === n));
  return `<section class="panel">
      <h3 class="panel-title">想一想，你做過哪些事？</h3>
      <p class="hint">不用每一類都有。點一類，就會多一張卡片。</p>
      <div class="picks">${KINDS.map((k) => `<button type="button" class="pick" data-act="add-item" data-k="${k}"><b>＋ ${esc(D1.kinds[k].short)}${g.kinds.includes(k) ? '<span class="pill">這個系有收</span>' : ''}</b><span>${esc(D1.kinds[k].find)}</span></button>`).join('')}</div>
      ${certs.length ? `<div class="tags"><span class="tag-note">科裡常考的證照</span>${certs.map((n) => `<button type="button" class="tag" data-act="add-item" data-k="C7" data-n="${esc(n)}">＋ ${esc(n)}</button>`).join('')}</div>` : ''}
    </section>
    <div class="items" id="items">${S.items.length ? S.items.map(itemCard).join('') : '<p class="empty">還沒有任何一件事。從上面點一類開始。</p>'}</div>
    <p class="hint callout" id="inv-sum">${invSum()}</p>
    ${navButtons('下一步：找主線 →')}`;
}
function invSum() {
  const n = S.items.filter((i) => i.note.trim()).length;
  if (n < 2) return '先幫兩三件最有感覺的事，各記一件小事。其他的有空再補。';
  return `有 ${n} 件記了小事，可以往下找主線了。`;
}
function itemCard(it) {
  const f = (key, name, ph) => `<label class="field"><span>${name}</span><input data-path="${it.id}.${key}" value="${esc(it[key])}" placeholder="${ph}"></label>`;
  const q = digAsk(it);
  return `<article class="item" data-item="${it.id}">
    <div class="item-top">
      <select data-kind="${it.id}" aria-label="類別">${KINDS.map((k) => `<option value="${k}" ${k === it.kind ? 'selected' : ''}>${esc(D1.kinds[k].name)}</option>`).join('')}</select>
      <button type="button" class="link-btn danger" data-act="del-item" data-id="${it.id}" aria-label="刪除「${esc(nameOf(it))}」">刪除</button>
    </div>
    <div class="item-fields">${f('name', '名稱', '活動、比賽或證照的名字')}${f('time', '時間', '例如：高二上')}${f('role', '我的角色', '例如：社員、排班')}${f('result', '結果', '沒有就空著')}</div>
    <div class="dig-q"><b>${esc(q)}</b><button type="button" class="link-btn" data-act="dig-next" data-id="${it.id}">換一題</button></div>
    <textarea data-path="${it.id}.note" rows="2" aria-label="${esc(q)}" placeholder="用一句話記下來。沒感覺就換一題。">${esc(it.note)}</textarea>
    <p class="live" data-live="${it.id}.note">${liveNote(`${it.id}.note`, it.note)}</p>
    <div class="rates" ${it.note.trim() ? '' : 'hidden'}>${rates(it)}</div>
  </article>`;
}
function rates(it) {
  return `<div class="rate"><span>全班有幾個人也寫得出這一句？</span><div class="chips">${D1.rarity.map(([v, name]) => `<button type="button" class="chip small" data-act="rate" data-id="${it.id}" data-v="${v}" aria-pressed="${it.rare === v}">${name}</button>`).join('')}</div></div>
    ${it.rare === '3' ? '<p class="live"><span class="can">再縮小一點：</span>是哪一天？你看到、聽到什麼？改到只剩你寫得出來。</p>' : ''}`;
}

/* ---------- 頁面：2 找主線 ---------- */
function pageLine() {
  // 先放「只有我」的，沒記小事的排最後
  const rank = (i) => (i.note.trim() ? Number(i.rare || 2.5) : 9);
  const items = [...S.items].sort((a, b) => rank(a) - rank(b));
  const others = D1.examples.filter((e) => e.voc !== S.voc).slice(0, 3);
  return `${targetBar('主線講的是你這個人，每個志願都一樣。要挑哪幾件，可以照系調整。')}${narrowGuide()}
    <section class="panel">
      <h3 class="panel-title"><span class="dot">1</span>挑 2～4 件來寫</h3>
      ${items.length ? `<p class="hint">不用挑最厲害的，挑你講得出畫面的。</p><ul class="notes">${items.map(pickRow).join('')}</ul>` : `<div class="empty big">還沒有列出做過的事。<div class="actions center">${btn('back', '← 先回去盤點', 'primary')}</div></div>`}
    </section>
    <section class="panel">
      <h3 class="panel-title"><span class="dot">2</span>兩件擺在一起看</h3>
      <div id="duo">${duo()}</div>
      <div id="found">${foundList()}</div>
    </section>
    <section class="panel">
      <h3 class="panel-title"><span class="dot">3</span>它們是怎麼連在一起的？</h3>
      <div id="line-pick">${linePick()}</div>
      <div class="field"><span>用一句話寫出主線</span>
        <textarea data-path="core" rows="2" aria-label="我的主線" placeholder="遇到什麼事的時候，我會先做什麼">${esc(S.core)}</textarea></div>
      <p class="live" data-live="core">${liveNote('core', S.core)}</p>
      <p class="small muted">別人的主線：${others.map((e) => `「${esc(e.core)}」`).join('')}。寫不出來沒關係，寫完經驗再回來。</p>
    </section>
    <section class="panel">
      <h3 class="panel-title"><span class="dot">4</span>排順序、分輕重</h3>
      ${orderList()}
    </section>
    ${navButtons('下一步：寫經驗 →')}`;
}
function pickRow(it) {
  const on = T().pick.includes(it.id);
  const rare = D1.rarity.find(([v]) => v === it.rare)?.[1];
  return `<li${on ? ' class="on"' : ''}><p><b>${esc(nameOf(it))}</b>${it.note.trim() ? `<br>${esc(it.note.trim())}` : ''}</p>
    <div class="note-foot"><span class="pill">${esc(D1.kinds[it.kind].short)}</span>${rare ? `<span class="pill${it.rare === '1' ? ' star' : ''}">${rare}</span>` : ''}
    ${btn('pick', on ? '✓ 已挑' : '挑這件', `${on ? 'primary' : 'outline'} small`, `data-id="${it.id}" aria-pressed="${on}"`)}</div></li>`;
}
// 給「兩件擺在一起」用：沒記小事的（例如舊草稿），改放他寫過的第一句
const glimpse = (it) => it.note.trim() || it.one.trim() || sentences(FIELDS.map((k) => it[k]).join('。'))[0] || '';
const pairList = () => { const l = picked(); return l.flatMap((a, i) => l.slice(i + 1).map((b) => [a, b])); };
function duoNow() {
  const all = pairList();
  const i = ui.pair % (all.length || 1);
  return { all, pair: all[i], q: D1.pairAsks[(S.seed + i * 3 + ui.ask) % D1.pairAsks.length] };
}
function duo() {
  const { all, pair, q } = duoNow();
  if (!pair) return '<p class="hint">先挑兩件，這裡會把它們擺在一起問你。</p>';
  const [a, b] = pair;
  const path = `p.${[a.id, b.id].sort().join('-')}-${q.line}`;
  const side = (it, tag) => `<div class="vs-side"><b>${tag}　${esc(nameOf(it))}</b><p>${esc(glimpse(it) || '（還沒記小事）')}</p></div>`;
  return `<div class="vs">${side(a, 'A')}${side(b, 'B')}</div>
    <div class="dig-q"><b>${esc(q.q)}</b></div>
    <textarea data-path="${path}" rows="2" aria-label="${esc(q.q)}" placeholder="一句話就好。答不出來就換一題。">${esc(getPath(path))}</textarea>
    <div class="actions">${btn('ask-next', '換一題', 'outline small')}${all.length > 1 ? btn('pair-next', '換一對', 'outline small') : ''}</div>`;
}
// 答得出來的，才是真的有關係
function found(t = T()) {
  return Object.entries(S.pairs).map(([key, text]) => {
    const [a, b, line] = key.split('-');
    return { a: itemById(a), b: itemById(b), line, text: String(text).trim(), on: t.pick.includes(a) && t.pick.includes(b) };
  }).filter((x) => x.on && x.a && x.b && x.text && D1.lines[x.line]);
}
function foundList() {
  const list = found();
  if (!list.length) return '';
  return `<div class="recall"><b>你找到的關係</b><ul class="plain">${list.map((x) => `<li>${esc(x.text)}<span class="via">${esc(nameOf(x.a))} × ${esc(nameOf(x.b))}　→ ${esc(D1.lines[x.line].name)}</span></li>`).join('')}</ul></div>`;
}
const linePick = () => picker('line', 'line', listOf(D1.lines), D1.lines[S.line] ? S.line : '', Object.fromEntries(found().map((x) => [x.line, '你答過'])));
function orderList() {
  const list = picked();
  if (!list.length) return '<p class="hint">挑好之後，在這裡排順序。</p>';
  return `<p class="hint">${lineOf() ? esc(lineOf().order) : '最有畫面的放第一個。'}有一兩件寫深就夠，其他一兩句帶過。</p>
    <ol class="order">${list.map((it, i) => `<li><b>${esc(nameOf(it))}</b>
      <span class="moves">${i ? btn('move', '↑', 'outline small', `data-id="${it.id}" data-d="-1" aria-label="把「${esc(nameOf(it))}」往前移"`) : ''}${i < list.length - 1 ? btn('move', '↓', 'outline small', `data-id="${it.id}" data-d="1" aria-label="把「${esc(nameOf(it))}」往後移"`) : ''}</span>
      ${depthChips(it)}</li>`).join('')}</ol>`;
}
const depthChips = (it) => `<div class="chips">${[['full', '寫一段'], ['brief', '一兩句帶過']].map(([v, name]) => `<button type="button" class="chip small" data-act="depth" data-id="${it.id}" data-v="${v}" aria-pressed="${isBrief(it) === (v === 'brief')}">${name}</button>`).join('')}</div>`;

/* ---------- 頁面：3 寫經驗 ---------- */
const metaOf = (it) => [it.time, it.role, it.result].map((v) => (v || '').trim()).filter(Boolean).join('｜');
const itemDone = (it, t = T()) => (isBrief(it, t) ? Boolean(it.one.trim()) && !blanks(it.one) : Boolean(it.process.trim() && it.problem.trim()) && !blanks(FIELDS.map((k) => it[k]).join('')));
function pageWrite() {
  const list = picked();
  if (!list.length) return `${targetBar()}<div class="empty big">還沒有挑要寫的事。<div class="actions center">${btn('back', '← 回去挑兩件', 'primary')}</div></div>${navButtons()}`;
  if (!list.some((i) => i.id === S.hcur)) S.hcur = list[0].id;
  const it = itemById(S.hcur);
  const n = list.indexOf(it);
  return `${targetBar()}${narrowGuide(it.kind)}
    <div class="h-tabs">${list.map((i, j) => `<button type="button" class="htab${i === it ? ' on' : ''}${itemDone(i) ? ' done' : ''}" data-act="pick-h" data-id="${i.id}" aria-pressed="${i === it}"><span>${itemDone(i) ? '✓' : j + 1}</span>${esc(nameOf(i))}</button>`).join('')}</div>
    <div class="h-head"><span class="kind-tag">${esc(D1.kinds[it.kind].short)}</span><h3>${esc(nameOf(it))}</h3>
      ${metaOf(it) ? `<p class="muted">${esc(metaOf(it))}</p>` : ''}
      ${it.note.trim() ? `<p>你記下的小事：${esc(it.note.trim())}</p>` : ''}
      ${depthChips(it)}</div>
    ${isBrief(it) ? briefCard(it) : fullCards(it)}
    <div class="nav">${n ? btn('pick-h', `← ${esc(short(nameOf(list[n - 1]), 12))}`, 'outline', `data-id="${list[n - 1].id}"`) : btn('back', '← 上一步')}
      ${n < list.length - 1 ? btn('pick-h', `下一件：${esc(short(nameOf(list[n + 1]), 12))} →`, 'primary', `data-id="${list[n + 1].id}"`) : btn('next', '下一步：綜整 →', 'primary')}</div>`;
}
function briefCard(it) {
  return `${card(`${it.id}.one`, D1.summary.one, 1, { own: it.note.trim() })}
    ${hasText(it) ? '<p class="hint">之前寫的長版還留著，改回「寫一段」就會出現。</p>' : ''}`;
}
function fullCards(it) {
  const an = angleOf(it);
  const used = Object.fromEntries(fullItems().filter((x) => x !== it && x.angle).map((x) => [x.angle, '另一件用過']));
  const kind = D1.kinds[it.kind];
  return `${contrastBox(it.kind, !hasText(it))}
    <div class="field"><span>從哪裡開始講？</span>${picker(`a-${it.id}`, 'angle', listOf(D1.angles), D1.angles[it.angle] ? it.angle : '', used)}</div>
    ${an ? `${an.beats.map((b, i) => card(`${it.id}.${b.k}`, { ...b, ask: [...b.ask, kind.ask[b.k]] }, i + 1, { own: i ? '' : it.note.trim() })).join('')}
    <section class="q">
      <p class="bar" data-bar="${it.id}">${detailBar(it)}</p>
      <label class="field"><span>幫這一段取小標題</span><input data-path="${it.id}.title" value="${esc(it.title)}" placeholder="這一段裡的一樣東西、一個數字或一句話"></label>
      <p class="live" data-live="${it.id}.title">${liveNote(`${it.id}.title`, it.title)}</p>
      <label class="field"><span>配一張照片，寫圖說 <span class="muted">可以之後再補</span></span><input data-path="${it.id}.cap" value="${esc(it.cap)}" placeholder="我正在做什麼、我在照片的哪裡"></label>
      <p class="live" data-live="${it.id}.cap">${liveNote(`${it.id}.cap`, it.cap)}</p>
      <p class="small muted">適合的照片：${esc(kind.photo)}</p>
    </section>` : ''}`;
}
function detailBar(it) {
  const has = detailsIn(FIELDS.map((k) => it[k]).join('。'));
  return `<b>這一段的細節</b>${DETAIL.map(([k]) => `<span class="${has.includes(k) ? 'ok' : 'muted'}">${has.includes(k) ? '✓' : '○'} ${k}</span>`).join('')}`;
}

/* ---------- 頁面：4 綜整 ---------- */
function pageSummary() {
  const list = picked();
  const line = lineOf();
  const merge = (base, more) => ({ ...base, ask: [...(more?.ask || []), ...base.ask], start: more?.start || base.start });
  const last = (it) => sentences(isBrief(it) ? it.one : storyText(it)).pop();
  let n = 0;
  const joints = list.slice(1).map((b, i) => {
    const a = list[i];
    const end = last(a);
    return card(`j.${jointKey(a, b)}`, line?.joint || D1.summary.joint, n += 1, { rows: 2, vars: { a: nameOf(a), b: nameOf(b) }, extra: end ? `<p class="q-help">「${esc(nameOf(a))}」最後寫到：${esc(short(end, 60))}</p>` : '' });
  });
  const courses = cat().courses;
  const search = `<p class="small muted">${ext(searchUrl(), '搜尋這個系的課程地圖 ↗')}${courses.length ? `　找找看有沒有：${esc(courses.join('、'))}。課名以系網寫的為準。` : ''}</p>`;
  return `${targetBar('開場、接點和收尾所有志願共用。「接到系上」每個志願分開寫。')}${narrowGuide()}
    ${contrastBox('whole', !S.intro.trim() && !S.common.trim())}
    ${line ? '' : '<p class="hint callout">還沒選「它們是怎麼連在一起的」。<button type="button" class="link-btn" data-act="goto" data-step="2">先回去選</button>，下面的問題會更準。</p>'}
    ${recall([['主線', S.core], ...found().map((x) => ['你找到的關係', x.text])])}
    ${joints.length ? `<section class="exp link-exp"><div class="exp-head"><h3>一、接點</h3></div><p class="hint">會放在後面那一件的開頭，一句話就好。</p>${joints.join('')}</section>` : `<p class="hint callout">${list.length ? '只挑了一件，沒有東西可以接。' : '還沒有挑要寫的事。'}<button type="button" class="link-btn" data-act="goto" data-step="2">回去再挑一件</button></p>`}
    <section class="exp"><div class="exp-head"><h3>二、開場和收尾</h3></div>
      ${card('intro', merge(D1.summary.intro, line?.open), n += 1)}
      ${card('common', merge(D1.summary.common, line?.sum), n += 1)}
      ${card('t.link', D1.summary.link, n += 1, { extra: search })}
      ${S.outro.trim() ? card('outro', D1.summary.outro, n += 1) : ''}</section>
    ${navButtons('完成並檢查 →')}`;
}

/* ---------- 組稿 ---------- */
function sentence(text) {
  const s = String(text || '').trim().replace(/\s*\n+\s*/g, '');
  if (!s || /[。！？!?…][」』”）)]*$/.test(s)) return s;
  return s.replace(/[，、,；;：:]$/, '') + '。';
}
const storyText = (it) => (angleOf(it) || D1.plain).beats.map((b) => sentence(it[b.k])).join('');
function listText(t) {
  const items = t.over === 'all' ? S.items : picked(t);
  return KINDS.map((k) => {
    const its = items.filter((i) => i.kind === k && i.name.trim());
    if (!its.length) return '';
    const part = (v, l, r) => (v.trim() ? `${l}${v.trim()}${r}` : '');
    return `${D1.kinds[k].name}\n${its.map((i) => `・${i.name.trim()}${part(i.time, '（', '）')}${part(i.role, '｜', '')}${part(i.result, '｜', '')}`).join('\n')}`;
  }).filter(Boolean).join('\n\n');
}
function sectionsFor(t = T()) {
  const list = picked(t);
  return [
    { key: 'intro', part: 'intro', title: '開場', text: sentence(S.intro), step: 4 },
    ...(t.over ? [{ key: 'list', part: 'list', title: '一覽表', text: listText(t), step: 1 }] : []),
    ...list.map((it, i) => {
      const brief = isBrief(it, t);
      const joint = i ? sentence(S.joints[jointKey(list[i - 1], it)]) : '';
      return { key: `h-${it.id}`, part: 'item', item: it, brief, title: brief ? nameOf(it) : it.title.trim() || nameOf(it), text: joint + (brief ? sentence(it.one) : storyText(it)), step: 3 };
    }),
    { key: 'sum', part: 'sum', title: '收尾', text: [S.common, t.link, S.outro].map(sentence).filter(Boolean).join('\n\n'), step: 4 },
  ];
}
function syncDrafts(t = T()) {
  const secs = sectionsFor(t);
  secs.forEach((s) => { if (!t.edited[s.key] || t.drafts[s.key] === undefined) { t.drafts[s.key] = s.text; t.edited[s.key] = false; } });
  return secs;
}
const draftOf = (t, key) => (t.drafts[key] || '').trim();

/* ---------- 檢查 ---------- */
function checks(t, sec) {
  const text = draftOf(t, sec.key);
  const list = [];
  const add = (level, msg, hit) => list.push({ level, msg, hit });
  if (!text) { add('bad', '這一段還是空的。'); return list; }
  const n = blanks(text);
  if (n) add('bad', `還有 ${n} 個「＿＿」沒有填。`);
  if (/[A-Z][12]\d{8}|09\d{2}[- ]?\d{3}[- ]?\d{3}/.test(text)) add('bad', '這裡有身分證字號或電話號碼，請刪掉。');
  if (sec.part === 'list') return list;
  const own = schoolGroup(t.school);
  const others = [...schoolsIn(text)].filter((g) => g !== own).map((g) => D1.schools[g][0]);
  if (others.length) add('warn', `文中提到「${others.join('、')}」。如果是從別校的稿改過來，記得改成${t.school ? `「${t.school}」` : '目前的學校'}；如果你真的想提到這所學校，可以忽略。`);
  const copied = demo ? '' : copiedFrom(text, t);
  if (copied) add('warn', '這句和網站的範例很像。範例是別人的故事，換成你自己的。', { sentence: copied });
  if (sec.item && !sec.brief) {
    const it = sec.item;
    const miss = DETAIL.map(([k]) => k).filter((k) => !detailsIn(text).includes(k));
    if (miss.length > 2) add('warn', `這一段還沒有${miss.join('、')}。補上一兩個，畫面才會出來。`);
    const rest = sentences(text).filter((s) => !D1.award.test(s)).join('');
    if (count(rest) < count(text) / 2) add('warn', '把名次和證照蓋住，這一段剩不到一半。補一件準備時發生的事。');
    const empty = (angleOf(it)?.beats || []).filter((b) => !it[b.k].trim());
    if (hasText(it) && empty.length && !t.edited[sec.key]) add('tip', `還有 ${empty.length} 格沒寫：「${empty[0].t}」`);
    const title = it.title.trim();
    if (!title || title === it.name.trim()) add('tip', `小標題${title ? '只寫了活動名稱' : '還沒有寫'}。從這一段挑一樣東西、一個數字或一句話。`);
    else if (D1.genericTitle.test(title)) add('tip', `小標題「${title}」誰都能用，換成這一段裡的東西。`);
  }
  if (sec.part === 'sum') {
    const dept = t.dept.replace(/[（(].*$|(系|科|學程|學士班).*$/, '').trim(); // 「資訊管理系」寫成「資訊管理」也算有提到
    if (!t.edited.sum && !S.common.trim()) add('warn', '還沒有收尾。幾件事放在一起，才看得到什麼？');
    if (!t.edited.sum && !t.link.trim()) add('warn', '還沒有接到想念的系。你帶得進去什麼？還缺什麼？');
    else if (dept && !text.includes(dept) && !/貴系|系上/.test(text)) add('tip', '沒有提到系名或「貴系」，看不出這是寫給誰的。');
    const twin = twinTarget(t);
    if (twin) add('warn', `接到系上的那幾句，有 ${Math.round(twin.r * 100)}% 和「${twin.name}」一樣。兩個系教的東西不同，換一件用得上的經驗。`);
  }
  const canned = scanCanned(text, sec.part);
  canned.slice(0, 4).forEach((h) => add('can', h.ask, h));
  if (canned.length > 4) add('can', `還有 ${canned.length - 4} 句也是很多人會寫的。先改上面幾句，改完這裡會更新。`);
  return list;
}
// 看整篇：有沒有接起來、是不是每一段都同一個模子
const pairsOf = (text) => new Set((text.match(/[\u4e00-\u9fff]+/g) || []).flatMap((w) => [...w].slice(1).map((c, i) => w[i] + c)));
const commonPairs = (() => {
  const n = new Map();
  D1.examples.forEach((e) => pairsOf([e.intro, ...e.items.map((i) => i.text), e.common, e.link].join('。')).forEach((g) => n.set(g, (n.get(g) || 0) + 1)));
  return new Set([...n].filter(([, c]) => c > 3).map(([g]) => g));
})();
function wholeChecks(t, secs) {
  const list = [];
  const add = (level, msg, hit) => list.push({ level, msg, hit });
  const all = picked(t);
  const full = fullItems(t);
  const text = (it) => draftOf(t, `h-${it.id}`);
  if (!all.length) { add('bad', '還沒有挑要寫的事。回到「找主線」挑兩件以上。'); return list; }
  if (all.length === 1) add('warn', '只有一件事，沒有東西可以綜整。再挑一件，一兩句帶過也可以。');
  if (!full.length) add('warn', '每一件都只有一兩句。挑一件最有畫面的，改成「寫一段」。');
  if (full.length > MAX_FULL) add('tip', `有 ${full.length} 件都寫一整段。留兩三件寫深，其他改成一兩句帶過。`);
  if (all.length > 1) {
    if (!S.core.trim()) add('warn', '還沒有主線。少了主線，幾件事只是排在一起。');
    const loose = all.slice(1).filter((it, i) => !(S.joints[jointKey(all[i], it)] || '').trim() && !t.edited[`h-${it.id}`]);
    if (loose.length) add('warn', `${loose.map((it) => `「${nameOf(it)}」`).join('、')}和前一件還沒有接起來。在「綜整」補一句接點。`);
  }
  const ends = full.map((it) => sentences(text(it)).pop() || '').filter((s) => D1.lesson.test(s));
  if (ends.length > 1) add('can', `有 ${ends.length} 件都用「學會、培養」這類的話結尾，讀起來像同一個模子。留一件就好，其他停在你後來真的做的事。`, { sentence: ends[0] });
  const heads = full.map((it) => norm(text(it)).slice(0, 3)).filter((s) => s.length === 3);
  const twice = heads.find((h, i) => heads.indexOf(h) !== i);
  if (twice) add('tip', `有幾件都從「${twice}」開始寫。換一件，從畫面或一句話開始。`);
  if (full.length > 2 && full.every((it) => it.angle && it.angle === full[0].angle)) add('tip', '每一件都用同一種講法。換掉一件，讀起來才不會一樣。');
  const seen = new Map();
  full.forEach((it) => sentences(text(it)).filter((s) => count(s) > 11).forEach((s) => {
    if (seen.has(s) && seen.get(s) !== it.id) add('warn', '這句在兩件事裡都出現。每件事帶給你的東西不一樣，換一句。', { sentence: s });
    seen.set(s, it.id);
  }));
  const core = [...pairsOf(S.core)].filter((g) => !commonPairs.has(g));
  const body = pairsOf(secs.filter((s) => s.part !== 'list').map((s) => draftOf(t, s.key)).join('。'));
  if (core.length && body.size > 80 && !core.some((g) => body.has(g))) add('tip', `主線${quote(S.core, 30)}用到的詞，全文都沒有出現。看看開場或收尾，讀的人看得出來嗎？`);
  // 指引問到、但是每一件都還沒寫
  asksIn(parseGuide(t.guide).d1).forEach((a) => {
    if (FIELDS.includes(a.field) && full.length && full.every((it) => !it[a.field].trim() && !t.edited[`h-${it.id}`])) add('warn', `這個系的指引有問「${a.label}」，你每一件都還沒寫到。`);
    if (a.field === 'cap' && full.length && full.every((it) => !it.cap.trim())) add('tip', '這個系的指引提到佐證。幫每件事配一張照片，寫好圖說。');
  });
  return list;
}
function markHit({ sentence: s, word }) {
  if (!word) return esc(short(s, 60));
  const at = s.indexOf(word);
  const from = Math.max(0, at - 18);
  const to = Math.min(s.length, at + word.length + 18);
  return `${from ? '…' : ''}${esc(s.slice(from, at))}<mark>${esc(word)}</mark>${esc(s.slice(at + word.length, to))}${to < s.length ? '…' : ''}`;
}
function checkList(list) {
  if (!list.length) return '<li class="good">✓ 沒有發現問題</li>';
  const icon = { bad: '✗', warn: '!', tip: '💡', can: '🥫' };
  return list.map((c) => `<li class="${c.level}"><span aria-hidden="true">${icon[c.level]}</span><div>${c.hit ? `<q>${markHit(c.hit)}</q>` : ''}${esc(c.msg)}</div></li>`).join('');
}

/* ---------- 換名字測試、面試追問 ---------- */
// 沒有數字、人物、原話、時間的句子，最容易換人也成立
function plainLines(t, secs) {
  return secs.filter((s) => s.part !== 'list').flatMap((s) => sentences(draftOf(t, s.key)).filter((x) => count(x) > 11 && !detailsIn(x).length && !scanCanned(x, s.part).length)).slice(0, 5);
}
function interview(t) {
  const out = [];
  const full = fullItems(t).filter((it) => draftOf(t, `h-${it.id}`));
  const num = full.flatMap((it) => sentences(draftOf(t, `h-${it.id}`))).find(hasNumber);
  if (num) out.push(`你寫${quote(num, 40)}。這個數字怎麼來的？有照片或紀錄嗎？`);
  full.slice(0, 2).forEach((it) => out.push(`「${nameOf(it)}」：${(angleOf(it) || D1.plain).follow}`));
  if (picked(t).length > 1) out.push('這幾件事如果只能留一件，你會留哪一件？為什麼？');
  const left = S.items.filter((i) => i.name.trim() && !t.pick.includes(i.id)).sort((a, b) => t.tick.includes(b.id) - t.tick.includes(a.id))[0];
  if (left) out.push(`你還做過「${nameOf(left)}」，為什麼沒有寫進來？`);
  if (t.dept.trim()) out.push(`進了${t.dept.trim()}，這些經驗裡第一個用得上的是哪一件？`);
  return [...new Set(out)];
}

/* ---------- 頁面：5 完成 ---------- */
function pageFinal() {
  const t = T();
  const secs = syncDrafts(t);
  save();
  return `${targetBar()}
    <div id="summary">${summary(t, secs)}</div>
    <section class="final-sec"><div class="final-head"><h3>整篇看起來</h3></div>
      <ul class="checks" id="whole">${checkList(wholeChecks(t, secs))}</ul>
      <button type="button" class="link-btn" data-act="goto" data-step="2">← 回到「找主線」調整</button></section>
    ${secs.map((s) => `<section class="final-sec">
      <div class="final-head"><h3>${esc(s.title)}</h3><span class="count" data-count="${s.key}">${count(t.drafts[s.key])} 字</span></div>
      ${s.item ? `<p class="muted small">${esc([s.brief ? '一兩句帶過' : nameOf(s.item), metaOf(s.item)].filter(Boolean).join('｜'))}</p>` : ''}
      ${t.edited[s.key] && t.drafts[s.key] !== s.text ? `<div class="notice">你在這裡直接改過這段，所以前面的答案改了不會自動更新。${btn('regen', '用前面的答案重新產生', 'outline small', `data-k="${s.key}"`)}</div>` : ''}
      <textarea data-draft="${s.key}" rows="${s.brief ? 3 : 7}" class="${s.brief ? 'low' : ''}" aria-label="${esc(s.title)}">${esc(t.drafts[s.key])}</textarea>
      <ul class="checks" data-checks="${s.key}">${checkList(checks(t, s))}</ul>
      <button type="button" class="link-btn" data-act="goto" data-step="${s.step}" ${s.item ? `data-h="${s.item.id}"` : ''}>← 回到「${STEPS[s.step].label}」修改答案</button>
    </section>`).join('')}
    <section class="panel">${guideTicks()}</section>
    <section class="panel" id="c-ticks">${tickPanel()}</section>
    <section class="panel" id="tests">${testsPanel(t, secs)}</section>
    <section class="panel" id="layout">${layoutPanel()}</section>
    <section class="panel export">
      <h3 class="panel-title">匯出</h3>
      <div class="actions">${btn('copy', '複製全文', 'primary')}${btn('download', '下載文字檔')}${btn('print', '列印草稿')}${btn('copy-sheet', '複製給老師的討論單')}</div>
      <p class="feedback" id="feedback" role="status"></p>
      <p class="hint">貼到 Word 或 Google 文件，版面會一起過去，再換上自己的照片。116 學年度的規定是一個 PDF、4 MB 以內，不能放影片和聲音；每年請以${ext(D1.links.rules, '當年度簡章')}為準。</p>
      <details class="ai"><summary>想請 AI 幫忙？</summary>
        <p class="hint">讓 AI 挑問題，不要讓它代寫。這些指令都要求 AI 不編造、不換掉你的話。貼上前先刪掉姓名等個資。</p>
        <div class="actions">${btn('copy-prof', '請 AI 當教授挑罐頭句')}${btn('copy-ai', '請 AI 只改錯字和不通順')}</div>
        <p class="hint">用過 AI 的地方，自己要說得出來。${ext(D1.links.handbook, '官方《準備手冊》')}提醒：內容要查證，觀點和反思要自己寫。</p>
      </details>
    </section>
    ${navButtons()}`;
}
function summary(t, secs) {
  const all = [...wholeChecks(t, secs), ...secs.flatMap((s) => checks(t, s))];
  const bad = all.filter((c) => c.level === 'bad').length;
  const can = secs.reduce((n, s) => n + (s.part === 'list' ? 0 : scanCanned(draftOf(t, s.key), s.part).length), 0);
  const total = secs.reduce((n, s) => n + count(draftOf(t, s.key)), 0);
  const line = bad ? `先修正紅色 ✗ 的 ${bad} 個地方。` : can ? `有 ${can} 句很多人都會寫（🥫）。照著下面的問題，換成你自己的事。` : '沒有發現罐頭句。大聲念一遍，確認每一句都是真的、都像你會說的話。';
  return `<div class="summary ${bad ? 'has-bad' : can ? 'has-can' : 'all-good'}"><p><b>${esc(targetName(t))}</b>｜${picked(t).length} 件經驗｜全文約 ${total} 字</p><p>${line}</p></div>`;
}
function guideTicks() {
  const t = T();
  const g = parseGuide(t.guide);
  const own = g.d1.length > 0;
  const rows = own ? g.d1.map((l, j) => [`d${j}`, l]) : D1.asks.filter((a) => a.share > 40).map((a, j) => [`c${j}`, `${a.label}（${a.share}% 的系會問）`]);
  return `<h3 class="panel-title">對照${own ? '本系' : '常見'}指引：我有寫到嗎？</h3>
    ${rows.map(([id, l]) => `<label class="tick"><input type="checkbox" data-tick="${id}" ${t.ticks[id] ? 'checked' : ''}><span>${esc(l)}</span></label>`).join('')}`;
}
// C 項是另外勾選上傳的：件數有上限，所以跟 D-1 一起想
function tickPanel() {
  const t = T();
  const g = parseGuide(t.guide);
  const head = '<h3 class="panel-title">C 項要勾哪幾件？</h3>';
  if (!g.kinds.length) return `${head}<p class="hint">C 項是另外勾選的，每個系收的類別和件數不同，${D1.guideStats.few}% 的系最多只收 2 件。<button type="button" class="link-btn" data-act="goto" data-step="0">貼上本系指引</button>，這裡會幫你算。</p>`;
  const can = S.items.filter((i) => i.name.trim() && g.kinds.includes(i.kind));
  const on = can.filter((i) => t.tick.includes(i.id));
  const out = picked(t).filter((i) => !g.kinds.includes(i.kind));
  const miss = picked(t).filter((i) => can.includes(i) && !on.includes(i));
  return `${head}<p class="hint">這個系收 ${esc(g.kinds.map((k) => D1.kinds[k].short).join('、'))}${g.limit ? `，最多 ${g.limit} 件` : ''}。D-1 寫到的先勾，審查的人才能對照。</p>
    ${can.length ? can.map((i) => `<label class="tick"><input type="checkbox" data-ctick="${i.id}" ${on.includes(i) ? 'checked' : ''}><span>${esc(nameOf(i))}${t.pick.includes(i.id) ? ' <span class="pill">D-1 有寫</span>' : ''}</span></label>`).join('') : '<p>你列的事，這個系的 C 項都沒有收這一類。</p>'}
    ${g.limit && on.length > g.limit ? `<p class="live"><span class="can">最多 ${g.limit} 件，你勾了 ${on.length} 件。</span>拿掉沒有寫進 D-1 的。</p>` : on.length ? `<p class="ok">已勾 ${on.length} 件${g.limit ? `／最多 ${g.limit} 件` : ''}</p>` : ''}
    ${miss.length && on.length && (!g.limit || on.length < g.limit) ? `<p class="small">還可以勾：${esc(miss.map(nameOf).join('、'))}</p>` : ''}
    ${out.length ? `<p class="small muted">「${esc(out.map(nameOf).join('、'))}」這一類，這個系的 C 項不收。D-1 寫到時，照片和說明要放清楚。</p>` : ''}
    <p class="small muted">這裡只是幫你先想好，真正勾選要到甄選入學的網站上做。</p>`;
}
function testsPanel(t, secs) {
  const plain = plainLines(t, secs);
  const qs = interview(t);
  return `<h3 class="panel-title">送出前，做兩個測試</h3>
    <div class="test"><h4>換成同學的名字</h4>
      ${plain.length ? `<p class="hint">這幾句沒有數字、人物、原話或時間。換成同班同學的名字，還成立嗎？成立的，就補一個細節或刪掉。</p><ul class="plain swap">${plain.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : '<p class="ok">✓ 每一句都有細節，換人就不成立。</p>'}</div>
    <div class="test"><h4>面試追問</h4><p class="hint">每一題都能講三十秒，才算是你的故事。</p>
      <ol class="plain">${qs.map((q) => `<li>${esc(q)}</li>`).join('')}</ol></div>`;
}

/* ---------- 版面 ---------- */
const thumb = (bars) => `<svg viewBox="0 0 96 64" aria-hidden="true">${bars.map(([x, y, w, h, c]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="b-${c}"/>`).join('')}</svg>`;
function layoutPanel() {
  const t = T();
  const cur = layoutOf(t);
  return `<h3 class="panel-title">選一種版面</h3>
    <div class="picks layouts" role="group">${Object.entries(D1.layouts).map(([k, l]) => `<button type="button" class="pick" data-act="layout" data-v="${k}" aria-pressed="${k === cur}">${thumb(l.bars)}<b>${esc(l.name)}${lineOf()?.layout === k ? '<span class="pill">建議</span>' : ''}</b><span>${esc(l.desc)}</span></button>`).join('')}</div>
    <p class="hint">${esc(D1.layouts[cur].tip)}</p>
    <div class="rate"><span>要放一覽表嗎？</span><div class="chips">${D1.overs.map(([v, name]) => `<button type="button" class="chip small" data-act="over" data-v="${v}" aria-pressed="${t.over === v}">${name}</button>`).join('')}</div></div>
    <details class="preview" open><summary>預覽</summary><div id="preview">${docHtml(docOf(t), cur)}</div></details>`;
}
const docOf = (t = T()) => ({
  core: S.core.trim().replace(/。$/, ''), sub: targetName(t), intro: draftOf(t, 'intro'), list: t.over ? draftOf(t, 'list') : '',
  items: picked(t).map((it) => ({ ...it, brief: isBrief(it, t), text: draftOf(t, `h-${it.id}`) })), sum: draftOf(t, 'sum'),
});
const paras = (text) => String(text || '').split(/\n+/).filter((l) => l.trim()).map((l) => `<p>${esc(l.trim())}</p>`).join('');
// 用表格排版，貼到 Word 或 Google 文件時版面才會留著
function docHtml(d, layout) {
  const info = (...v) => v.map((x) => (x || '').trim()).filter(Boolean);
  const title = (x) => (x.brief ? '' : `<h2>${esc((x.title || '').trim() || nameOf(x))}</h2>`);
  // 小標題已經是活動名稱，就不要再印一次
  const name = (x) => ([nameOf(x), ''].includes((x.title || '').trim()) ? '' : x.name);
  const body = (x, ...v) => `${title(x)}${!x.brief && v.length ? `<p class="meta">${esc(v.join('｜'))}</p>` : ''}${paras(x.text)}`;
  const all = (x) => body(x, ...info(name(x), x.time, x.role, x.result));
  const table = (rows, border = 0) => `<table border="${border}" cellpadding="8">${rows.join('')}</table>`;
  const wide = (x) => `<tr><td colspan="2">${all(x)}</td></tr>`;
  const full = d.items.filter((x) => !x.brief);
  const photo = (x) => `<td class="ph">照片<br>${esc((x.cap || '').trim() || '（圖說寫你正在做什麼）')}</td>`;
  const parts = {
    story: () => d.items.map(all).join(''),
    photo: () => table(d.items.map((x) => (x.brief ? wide(x) : `<tr>${full.indexOf(x) % 2 ? `<td>${all(x)}</td>${photo(x)}` : `${photo(x)}<td>${all(x)}</td>`}</tr>`))),
    table: () => table(d.items.map((x) => `<tr><th>${info(x.name, x.time, x.role, x.result).map(esc).join('<br>')}</th><td>${body(x)}</td></tr>`), 1),
    time: () => table(d.items.map((x) => `<tr><th>${esc((x.time || '').trim())}</th><td>${body(x, ...info(name(x), x.role, x.result))}</td></tr>`)),
    pair: () => (full.length < 2 ? parts.story() : table(d.items.map((x) => (x === full[1] ? '' : x === full[0] ? `<tr><td class="half">${all(x)}</td><td class="half">${all(full[1])}</td></tr>` : wide(x))))),
  };
  return `<div class="doc l-${layout}"><h1>${esc(d.core || '多元表現綜整心得')}</h1><p class="p-sub">${esc(d.core ? `多元表現綜整心得｜${d.sub}` : d.sub)}</p>
    ${paras(d.intro)}${d.list ? `<div class="list">${paras(d.list)}</div>` : ''}${parts[layout]()}${paras(d.sum)}</div>`;
}

/* ---------- 側欄 ---------- */
function sidebar() {
  const step = S.step;
  const parts = [];
  const coach = `<div class="side-card"><h3>想不起細節？</h3><p>把指令貼到 ChatGPT 或 Gemini，請它一次問你一題。它只問，不幫你寫。</p>${btn('copy-coach', '複製「請 AI 訪問我」', 'outline small')}<p class="feedback small" id="coach-feedback" role="status"></p></div>`;
  const samples = `<div class="side-card"><h3>卡住再看範例</h3><p>六個科、六種連法。先看別科的，學怎麼把事情接起來，不要抄句子。</p>${btn('examples', '看範例', 'outline small')}</div>`;
  const core = `<div class="side-card core"><h3>我的主線</h3>${S.core.trim() ? `<p><b>${esc(S.core.trim())}</b></p>` : '<p>還沒寫。寫完這一步，再回去想一次。</p>'}<button type="button" class="link-btn" data-act="goto" data-step="2">${S.core.trim() ? '修改' : '去寫主線'}</button></div>`;
  if (step === 0) {
    parts.push(`<div class="side-card accent"><h3>D-1 不是獎狀清單</h3><ol class="plain"><li><b>先盤點</b>：每件事記一個只有你知道的細節</li><li><b>再找主線</b>：兩件擺在一起，看出關係</li><li><b>最後抓罐頭句</b>：誰都能寫的，換掉</li></ol><p>網站只負責問，不會幫你造句。</p></div>`);
    parts.push(`<div class="side-card"><h3>審查的人怎麼說</h3><ul class="plain">
      <li>寫為什麼選這幾件、學到什麼、怎麼重新認識自己（${ext(D1.links.handbook, '官方準備手冊')}）</li>
      <li>質重於量，而且要自己寫（${ext(D1.links.focus, '審查重點')}）</li>
      <li>用自己的邏輯排，不要寫成流水帳（${ext(D1.links.collego, 'ColleGo! 專欄')}）</li>
      <li>說得出做了哪件事能力才變好，少寫感想（${ext(D1.links.prof, '中山大學教授')}）</li></ul></div>`);
  } else if (step === 1) {
    parts.push(`<div class="side-card accent"><h3>什麼是好的小事？</h3><ul class="plain"><li><b>小</b>：寫「哪一次」，不要寫「三年來」</li><li><b>看得到</b>：有東西、有聲音、有數字</li><li><b>說得出來</b>：面試問三題都答得出來</li></ul><p>失敗、出糗、沒做完的都可以，通常比得獎好寫。</p></div>`);
    parts.push(`<div class="side-card"><h3>題目跟同學不一樣？</h3><p>對。就算是同一張證照，每個人看到的問題也不同。</p></div>`, coach);
  } else if (step === 2) {
    parts.push(`<div class="side-card accent"><h3>怎麼看出關係？</h3><p>不要找「都學會了什麼」，那樣每個人都一樣。找你在兩個地方<b>做了什麼</b>。</p><ul class="plain"><li>答得出來的那一題，就是你的連法</li><li>每一題都答不出來，就換一件事</li></ul></div>`);
    parts.push(guideCard(), samples, coach);
  } else if (step === 3) {
    parts.push(core, guideCard(itemById(S.hcur)?.kind), coach, samples);
  } else if (step === 4) {
    parts.push(core, guideCard(), samples, coach);
  } else {
    parts.push(`<div class="side-card accent"><h3>🥫 是什麼意思？</h3><p>這句話很多人都會寫。不一定錯，但教授看過太多次。照旁邊的問題，換成你自己的事。</p></div>`);
    parts.push(`<div class="side-card"><h3>送出前最後檢查</h3><ul class="plain"><li>校名、系名都正確</li><li>照片裡看得出你在做什麼</li><li>證照和獎狀上的身分證字號有遮住</li><li>檔案在期限前上傳，確認後就不能改</li></ul></div>`);
    if (S.targets.length > 1) parts.push('<div class="side-card"><h3>其他志願</h3><p>用上方的選單切換。每個系可以挑不同的事，「接到系上」要各寫各的。</p></div>');
    parts.push(`<div class="side-card"><h3>接著寫 D-2</h3><p>D-1 寫過的事，在 D-2 換一件，或只用一句帶過。</p>${ext(D1.links.d2, '前往 D2 學習歷程自述引導 ↗')}</div>`);
  }
  return parts.join('');
}
// kind 有給的話，多放這個系對這一類經驗的說明
function guideCard(kind) {
  const g = parseGuide(T().guide);
  const notes = g.notes[kind] || [];
  const ul = (rows) => `<ul class="plain">${rows.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>`;
  if (g.d1.length || notes.length) {
    return `<div class="side-card accent guide-card"><h3>這個系的指引</h3>${g.d1.length ? ul(g.d1) : ''}${notes.length ? `<p><b>${esc(D1.kinds[kind].short)}</b></p>${ul(notes)}` : ''}</div>`;
  }
  return `<div class="side-card accent guide-card"><h3>多數系的 D-1 會問</h3><ul class="plain">${D1.asks.filter((a) => a.share > 40).map((a) => `<li>${a.label} <b>${a.share}%</b></li>`).join('')}</ul>
    <p class="small muted">${D1.askNote}。每個系不同，<button type="button" class="link-btn" data-act="goto" data-step="0">貼上本系指引</button>最準。</p></div>`;
}

/* ---------- 步驟列與畫面 ---------- */
function stepDone(i) {
  const t = T();
  const list = picked(t);
  const full = (...v) => v.every((x) => x.trim() && !blanks(x));
  if (i === 0) return Boolean(S.voc && t.school && t.dept);
  if (i === 1) return S.items.filter((x) => glimpse(x)).length > 1;
  if (i === 2) return Boolean(list.length > 1 && S.core.trim() && lineOf());
  if (i === 3) return list.length > 0 && list.every((x) => itemDone(x, t));
  if (i === 4) return full(S.intro, S.common, t.link) && list.slice(1).every((b, j) => full(S.joints[jointKey(list[j], b)] || ''));
  return [2, 3, 4].every(stepDone) && !sectionsFor(t).some((s) => !draftOf(t, s.key) || blanks(draftOf(t, s.key)));
}
function stepNav() {
  return STEPS.map((s, i) => {
    const done = stepDone(i);
    return `<button type="button" class="step${i === S.step ? ' current' : ''}${done ? ' done' : ''}" data-act="goto" data-step="${i}" ${i === S.step ? 'aria-current="step"' : ''}><span class="n">${done && i !== S.step ? '✓' : i + 1}</span><span class="t">${s.label}</span></button>`;
  }).join('');
}
const focusKey = (el) => (el?.dataset && (el.dataset.act || el.dataset.path) ? JSON.stringify(el.dataset) : '');
function render(focus = false) {
  const kept = focusKey(document.activeElement);
  const s = STEPS[S.step];
  const body = [pageTarget, pageInventory, pageLine, pageWrite, pageSummary, pageFinal][S.step]();
  $('#steps').innerHTML = stepNav();
  $('#sheet').innerHTML = `<p class="step-label">步驟 ${S.step + 1}／${STEPS.length}</p><h2 id="step-title" tabindex="-1">${s.title}</h2><p class="intro">${s.intro}</p>${body}`;
  $('#sidebar').innerHTML = sidebar();
  $('#demo-banner').hidden = !demo;
  if (focus) {
    $('#step-title').focus({ preventScroll: true });
    $('.step.current')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    const top = $('#steps').getBoundingClientRect().top + window.scrollY - 8;
    if (window.scrollY > top) window.scrollTo({ top, behavior: 'smooth' });
  } else if (kept) {
    // 重新產生畫面後，把鍵盤焦點放回原本的按鈕
    $$('[data-act],[data-path]', $('#sheet')).find((el) => focusKey(el) === kept)?.focus({ preventScroll: true });
  }
}
function go(step) {
  S.step = Math.max(0, Math.min(FINAL, step));
  ui.pick = {};
  save();
  render(true);
}

/* ---------- 文字框 ---------- */
const areaOf = (path) => $(`textarea[data-path="${path}"]`);
const commit = (area) => area.dispatchEvent(new Event('input', { bubbles: true }));
function selectNextBlank(area) {
  let pos = area.value.indexOf(BLANK, area.selectionEnd || 0);
  if (pos < 0) pos = area.value.indexOf(BLANK);
  if (pos < 0) return;
  area.focus();
  area.setSelectionRange(pos, pos + BLANK.length);
}
function addStart(path, text) {
  const area = areaOf(path);
  if (!area) return;
  area.value = text;
  commit(area);
  area.focus();
  area.setSelectionRange(area.value.length, area.value.length);
}

/* ---------- 匯出 ---------- */
function exportText(t = T()) {
  const d = docOf(t);
  const item = (x) => (x.brief ? x.text : `【${x.title.trim() || nameOf(x)}】\n（${[nameOf(x), metaOf(x)].filter(Boolean).join('｜')}）\n${x.text}`);
  return `${[`D-1 多元表現綜整心得\n${targetName(t)}`, d.core && `主線：${d.core}`, d.intro, d.list, ...d.items.map(item), d.sum].filter(Boolean).join('\n\n')}\n`;
}
function fillPrint() {
  syncDrafts();
  $('#print-copy').innerHTML = docHtml(docOf(), layoutOf());
}
async function copy(text, html) {
  try {
    if (html && window.ClipboardItem) {
      const blob = (v, type) => new Blob([v], { type });
      await navigator.clipboard.write([new ClipboardItem({ 'text/plain': blob(text, 'text/plain'), 'text/html': blob(html, 'text/html') })]);
    } else await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;opacity:0';
    document.body.append(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}
async function copyTo(box, text, done, html) {
  const ok = await copy(text, html);
  const el = $(box);
  if (el) el.textContent = ok ? done : '這個瀏覽器無法複製，請改用下載。';
}
// 給老師的討論單：老師幾分鐘就能看出學生有什麼素材、主線是什麼、卡在哪裡
function teacherSheet(t = T()) {
  const secs = sectionsFor(t);
  const rare = (r) => D1.rarity.find(([v]) => v === r)?.[1] || '還沒判斷';
  const row = (c) => `${c.hit ? `${quote(c.hit.sentence, 40)}→ ` : ''}${c.msg}`;
  const block = (title, rows) => (rows.length ? `\n${title}\n${rows.map((r) => `・${r}`).join('\n')}\n` : '');
  const line = (it) => `${nameOf(it)}${it.note.trim() ? `：${it.note.trim()}（${rare(it.rare)}）` : '（還沒記小事）'}`;
  return `D1 討論單\n科別：${vocName()}　目標：${targetName(t)}\n主線：${S.core.trim() || '（還沒寫）'}\n連法：${lineOf()?.name || '（還沒選）'}\n${
    block('要寫的事', picked(t).map((it) => `${line(it)}｜${isBrief(it, t) ? '一兩句帶過' : `講法：${angleOf(it)?.name || '還沒選'}`}`))}${
    block('他找到的關係', found(t).map((x) => `${nameOf(x.a)} × ${nameOf(x.b)}：${x.text}`))}${
    block('沒有挑進來的', S.items.filter((it) => !t.pick.includes(it.id)).map(line))}${
    block('整篇要改的地方', wholeChecks(t, secs).map(row))}${
    secs.map((s) => block(`還要改的地方：${s.title}`, checks(t, s).map(row))).join('')}${
    block('面試可能會問', interview(t))}
我想問老師的問題
・
`;
}
const guideText = () => { const l = parseGuide(T().guide).d1; return l.length ? `\n這個系的 D-1 指引：\n${l.join('\n')}\n` : ''; };
function aiCoachPrompt() {
  const it = itemById(S.hcur);
  const notes = (list) => list.map((x) => `・${nameOf(x)}${glimpse(x) ? `：${glimpse(x)}` : ''}`).join('\n');
  const [doing, focus, now] = {
    1: ['現在還在盤點做過的事', '從下面挑一件我寫得最籠統的，問我當時看到、聽到、做了什麼、花了多久、旁邊有誰。', notes(S.items)],
    2: ['現在要找出幾件事的關係', '問我在這幾件事裡做了什麼動作、別人把什麼交給我、哪裡相反，讓我自己看出關係。不要直接告訴我答案。', notes(picked())],
    3: [`正在寫「${it ? nameOf(it) : ''}」`, '問我當時看到、聽到、做了什麼、花了多久、旁邊有誰。我講得太籠統，就追問到有畫面為止。', it ? (isBrief(it) ? it.one : storyText(it)) || glimpse(it) : ''],
  }[S.step] || ['正在寫開場、收尾和跟科系的連結', '問我這幾件事放在一起看得到什麼，還有哪一件在這個系用得上、為什麼。', [S.intro, S.common, T().link].filter((x) => x.trim()).join('\n') || notes(picked())];
  return `請你當訪問員，不要當寫手。
我是高職${vocName()}的學生，想申請${targetName()}，正在寫 D-1 多元表現綜整心得，${doing}。
1. 一次只問我一個問題，總共問五題，等我回答再問下一題。
2. ${focus}
3. 不要幫我寫句子，不要舉例，也不要稱讚我。
4. 五題問完，用條列整理我說過的事實，照我的原話，不要加形容詞。
${S.core.trim() ? `\n我的主線：${S.core.trim()}` : ''}${guideText()}
我目前寫的：
${now || '（還沒寫）'}`;
}
function aiProfPrompt() {
  return `請你當科技大學的審查教授。你一天要看很多份備審，每份只有幾分鐘。下面是我的 D-1 多元表現綜整心得。
1. 用一句話說，讀完你覺得我是什麼樣的人。看不出來就直接說看不出來。
2. 找出最多五句「換成別的學生也能寫」的句子，引用原句，說明為什麼。
3. 指出哪兩件事中間接不起來。
4. 根據我寫的經歷，問我三個面試會追問的問題。
不要幫我改寫，也不要給我替代的句子，我要自己改。
${guideText()}
${exportText()}`;
}
function aiPolishPrompt() {
  return `請幫我檢查下面這份 D-1 多元表現綜整心得，只改錯字、標點和不通順的地方。
1. 保留我的用詞和語氣。不要換成比較漂亮的詞，不要加形容詞、成語、排比或結語。
2. 不可以新增我沒寫的經驗、數字、證照、名次或課程。
3. 用條列列出每一處修改：原文 → 改後 → 原因。沒有問題的句子不要動。
4. 看不懂的地方直接問我，不要自己猜。

${exportText()}`;
}

/* ---------- 範例視窗 ---------- */
// 預設先開別科的範例，而且每個學生看到的不同：全班都讀同一份自己科的範例，寫出來就會像
function showExamples(index) {
  const others = D1.examples.filter((e) => e.voc !== S.voc);
  const i = index ?? D1.examples.indexOf(others[S.seed % others.length]);
  const e = D1.examples[i];
  $('#ex-tabs').innerHTML = D1.examples.map((x, j) => `<button type="button" class="ttab" data-ex="${j}" aria-pressed="${i === j}">${esc(x.voc)}${x.voc === S.voc ? '（我的科）' : ''}</button>`).join('');
  $('#ex-body').innerHTML = `<p class="small muted">先看別科的：看他挑了哪幾件、怎麼接起來。自己科的最後再看，才不會被牽著走。</p>
    <p><span class="pill">連法：${D1.lines[e.line].name}</span><span class="pill">版面：${D1.layouts[e.layout].name}</span>${e.items.filter((x) => x.angle).map((x) => `<span class="pill">${esc(D1.kinds[x.kind].short)}：${D1.angles[x.angle].name}</span>`).join('')}</p>
    <div class="ex-notes"><b>哪裡不像罐頭？</b><ul>${e.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></div>
    ${docHtml({ core: e.core, sub: `${e.voc} → ${e.school} ${e.dept}`, intro: e.intro, items: e.items, sum: `${e.common}\n${e.link}` }, e.layout)}
    <p class="small muted">範例學生是虛構的，課名只示範寫法，請以各校系網為準。六份的連法都不同，講法和版面也跟著變，因為每個人的事不同。照抄的句子，最後一步會被標出來。</p>`;
  if (!$('#examples').open) $('#examples').showModal();
  $('#ex-body').scrollTop = 0;
}

/* ---------- 試用一份稿 ---------- */
function openDemo() {
  if (!demo) { flush(); mine = S; }
  demo = true;
  const { target, ...d } = JSON.parse(JSON.stringify(D1.demo));
  S = upgrade({ ...fresh(), ...d, targets: [target] });
  ui.pair = ui.ask = 0;
  go(1);
}
function exitDemo() {
  demo = false;
  S = mine || load();
  mine = null;
  go(S.step);
}

/* ---------- 事件 ---------- */
const toggle = (list, id, on = !list.includes(id)) => (on ? [...list.filter((x) => x !== id), id] : list.filter((x) => x !== id));
const redraw = () => { save(); render(); };
const ACTIONS = {
  goto: (el) => { if (el.dataset.h) S.hcur = el.dataset.h; go(Number(el.dataset.step)); },
  next: () => go(S.step + 1),
  back: () => go(S.step - 1),
  voc: (el) => { S.voc = el.dataset.v; redraw(); },
  cat: (el) => { T().cat = el.dataset.v; T().catManual = true; redraw(); },
  'pick-target': (el) => { S.cur = Number(el.dataset.i); redraw(); },
  'add-target': () => {
    // 新志願先沿用同樣幾件事，再照系調整
    const { pick, brief } = T();
    S.targets.push({ ...newTarget(), pick: [...pick], brief: [...brief] });
    S.cur = S.targets.length - 1;
    redraw();
    $('input[data-path="t.school"]')?.focus();
  },
  'del-target': () => {
    if (!confirm(`確定刪除「${targetName()}」這個志願，以及它的完成稿嗎？做過的事和主線會留著。`)) return;
    S.targets.splice(S.cur, 1);
    S.cur = Math.max(0, S.cur - 1);
    redraw();
  },
  'open-gotech': () => window.open(D1.links.gotech, '_blank', 'noopener'),
  'add-item': (el) => {
    const it = newItem(el.dataset.k, el.dataset.n || '');
    S.items.push(it);
    redraw();
    const box = $(`[data-item="${it.id}"]`);
    box.scrollIntoView({ block: 'center', behavior: 'smooth' });
    $(it.name ? 'textarea' : 'input', box).focus({ preventScroll: true });
  },
  'del-item': (el) => {
    const { id } = el.dataset;
    const it = itemById(id);
    if ((hasText(it) || it.note.trim() || it.one.trim()) && !confirm(`確定刪除「${nameOf(it)}」嗎？寫過的內容會一起刪掉。`)) return;
    S.items = S.items.filter((i) => i.id !== id);
    S.targets.forEach((t) => {
      ['pick', 'brief', 'tick'].forEach((k) => { t[k] = toggle(t[k], id, false); });
      delete t.drafts[`h-${id}`];
      delete t.edited[`h-${id}`];
    });
    redraw();
  },
  'dig-next': (el) => {
    const it = itemById(el.dataset.id);
    it.ask += 1;
    save();
    $(`[data-item="${it.id}"]`).outerHTML = itemCard(it);
    $(`[data-act="dig-next"][data-id="${it.id}"]`).focus({ preventScroll: true });
  },
  rate: (el) => {
    const { id, v } = el.dataset;
    const it = itemById(id);
    it.rare = it.rare === v ? '' : v;
    save();
    $(`[data-item="${id}"] .rates`).innerHTML = rates(it);
    $(`[data-item="${id}"] [data-act="rate"][data-v="${v}"]`).focus({ preventScroll: true });
  },
  pick: (el) => { const t = T(); t.pick = toggle(t.pick, el.dataset.id); redraw(); },
  'ask-next': () => { ui.ask += 1; drawDuo('ask-next'); },
  'pair-next': () => { ui.pair += 1; drawDuo('pair-next'); },
  line: (el) => { S.line = el.dataset.v; ui.pick.line = false; redraw(); },
  move: (el) => {
    const t = T();
    const list = picked(t).map((i) => i.id);
    const at = list.indexOf(el.dataset.id);
    list.splice(at + Number(el.dataset.d), 0, ...list.splice(at, 1));
    t.pick = list;
    redraw();
    // 移到最前或最後時，原本那顆按鈕會消失，把焦點放到剩下的那一顆
    if (document.activeElement === document.body) $(`[data-act="move"][data-id="${el.dataset.id}"]`)?.focus({ preventScroll: true });
  },
  depth: (el) => { const t = T(); t.brief = toggle(t.brief, el.dataset.id, el.dataset.v === 'brief'); redraw(); },
  'pick-h': (el) => { S.hcur = el.dataset.id; ui.pick = {}; save(); render(true); },
  angle: (el) => { itemById(S.hcur).angle = el.dataset.v; ui.pick[`a-${S.hcur}`] = false; redraw(); },
  repick: (el) => { ui.pick[el.dataset.v] = true; render(); },
  start: (el) => addStart(el.dataset.path, el.dataset.text),
  'next-blank': (el) => selectNextBlank(areaOf(el.dataset.path)),
  layout: (el) => { T().layout = el.dataset.v; save(); $('#layout').innerHTML = layoutPanel(); $(`[data-act="layout"][data-v="${el.dataset.v}"]`).focus({ preventScroll: true }); },
  over: (el) => { T().over = el.dataset.v; redraw(); },
  regen: (el) => {
    if (!confirm('用前面的答案重新產生這一段？你在這裡直接改的文字會被取代。')) return;
    T().edited[el.dataset.k] = false;
    redraw();
  },
  copy: () => copyTo('#feedback', exportText(), '已複製全文，可以貼到 Word 或 Google 文件。', docHtml(docOf(), layoutOf())),
  'copy-sheet': () => copyTo('#feedback', teacherSheet(), '已複製討論單，可以貼給老師。裡面有你的素材、主線和還要改的句子。'),
  'copy-ai': () => copyTo('#feedback', aiPolishPrompt(), '已複製，貼到 ChatGPT 或 Gemini 即可。'),
  'copy-prof': () => copyTo('#feedback', aiProfPrompt(), '已複製，貼到 ChatGPT 或 Gemini 即可。'),
  'copy-coach': () => copyTo('#coach-feedback', aiCoachPrompt(), '已複製，貼到 ChatGPT 或 Gemini。'),
  download: () => {
    const t = T();
    const url = URL.createObjectURL(new Blob(['\ufeff' + exportText()], { type: 'text/plain;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `D1-${(t.school + t.dept) || '多元表現綜整心得'}.txt` });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    $('#feedback').textContent = '已下載文字檔。';
  },
  print: () => { fillPrint(); window.print(); },
  examples: () => showExamples(),
  'close-examples': () => $('#examples').close(),
  demo: openDemo,
  'exit-demo': exitDemo,
  reset: () => {
    if (!confirm('確定清除這台裝置上的所有草稿嗎？這個動作無法復原。')) return;
    clearTimeout(saveTimer);
    saveTimer = 0;
    demo = false;
    mine = null;
    try { localStorage.removeItem(KEY); } catch {}
    S = fresh();
    ui.pick = {};
    render(true);
  },
};
function drawDuo(act) {
  $('#duo').innerHTML = duo();
  $(`#duo [data-act="${act}"]`)?.focus({ preventScroll: true });
}

document.addEventListener('click', (ev) => {
  const tab = ev.target.closest('[data-ex]');
  if (tab) { showExamples(Number(tab.dataset.ex)); return; }
  const el = ev.target.closest('[data-act]');
  if (el) ACTIONS[el.dataset.act]?.(el);
});

document.addEventListener('change', (ev) => {
  const el = ev.target;
  const t = T();
  if (el.dataset.change === 'switch-target') { S.cur = Number(el.value); ui.pick = {}; redraw(); }
  if (el.dataset.kind) { const it = itemById(el.dataset.kind); it.kind = el.value; save(); $(`[data-item="${it.id}"]`).outerHTML = itemCard(it); $(`[data-kind="${it.id}"]`).focus(); }
  if (el.dataset.tick) { t.ticks[el.dataset.tick] = el.checked; save(); }
  if (el.dataset.ctick) { t.tick = toggle(t.tick, el.dataset.ctick, el.checked); save(); $('#c-ticks').innerHTML = tickPanel(); $(`[data-ctick="${el.dataset.ctick}"]`).focus(); }
});

document.addEventListener('input', (ev) => {
  const el = ev.target;
  if (el.dataset.path) {
    const { path } = el.dataset;
    setPath(path, el.value);
    if (path === 't.dept' && !T().catManual) {
      const guess = D1.guessCat(el.value);
      if (guess !== T().cat) { T().cat = guess; $('#cat-chips').innerHTML = catChips(); }
    }
    if (path === 't.school' || path === 't.dept') { $('#gotech-name').textContent = targetName(); $('.target-tabs').outerHTML = targetTabs(); }
    if (path === 't.guide') $('#guide-preview').innerHTML = guidePreview();
    if (path.endsWith('.note')) { $('.rates', el.closest('.item')).hidden = !el.value.trim(); $('#inv-sum').textContent = invSum(); }
    if (path.startsWith('p.')) { $('#found').innerHTML = foundList(); $('#line-pick').innerHTML = linePick(); }
    const live = $(`[data-live="${path}"]`);
    if (live) live.innerHTML = liveNote(path, el.value);
    const starts = $(`[data-starts="${path}"]`);
    if (starts) starts.hidden = Boolean(el.value.trim());
    const bar = $(`[data-bar="${path.split('.')[0]}"]`);
    if (bar) bar.innerHTML = detailBar(itemById(path.split('.')[0]));
  } else if (el.dataset.draft !== undefined) {
    const k = el.dataset.draft;
    const t = T();
    t.drafts[k] = el.value;
    t.edited[k] = true;
    const secs = sectionsFor(t);
    $(`[data-checks="${k}"]`).innerHTML = checkList(checks(t, secs.find((s) => s.key === k)));
    $(`[data-count="${k}"]`).textContent = `${count(el.value)} 字`;
    $('#summary').innerHTML = summary(t, secs);
    $('#whole').innerHTML = checkList(wholeChecks(t, secs));
    $('#tests').innerHTML = testsPanel(t, secs);
    $('#preview').innerHTML = docHtml(docOf(t), layoutOf(t));
  } else return;
  $('#steps').innerHTML = stepNav();
  save();
});

$('#examples').addEventListener('click', (ev) => { if (ev.target === $('#examples')) $('#examples').close(); });
window.addEventListener('pagehide', flush);
window.addEventListener('beforeprint', fillPrint); // 直接按 Ctrl+P 也印得出完成稿
render();

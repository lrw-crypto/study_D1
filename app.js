/* D1 多元表現綜整心得寫作引導 */
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const KEY = 'd1-guide.v1';
const BLANK = '＿＿';
const MAX_TARGETS = 6;
const STEPS = [
  { label: '我與目標', title: '先選科別和想申請的校系', intro: '填好之後，網站會依目標科系提醒你哪些多元表現比較重要。' },
  { label: '盤點表現', title: '盤點我的多元表現', intro: '先把高職三年做過的比賽、證照、幹部、社團、服務……全部列出來，再挑 2～4 項最能代表你的打上 ★。' },
  { label: '重點經驗', title: '深入寫打 ★ 的重點經驗', intro: '每一項都照「小標題 → 動機 → 過程 → 困難與解決 → 收穫」寫。教授最想看的是過程和反思，不是獎狀。' },
  { label: '綜整連結', title: '綜整心得：串起來、接到科系', intro: '寫一段前言介紹自己，再把幾項經驗的共同收穫串起來，最後接到目標科系。' },
  { label: '完成與檢查', title: '完成我的 D1 多元表現綜整心得', intro: '系統已把你的答案組成完整的心得。先修掉空格和提醒，再複製或下載去排版。' },
];

/* ---------- 狀態 ---------- */
let uid = Date.now() % 100000;
const newItem = (kind = 'C5', name = '') => ({ id: `n${uid++}`, kind, name, time: '', result: '', role: '', star: false, title: '', why: '', process: '', problem: '', gain: '' });
const newTarget = () => ({ school: '', dept: '', cat: '', catManual: false, guide: '', link: '', drafts: {}, edited: {} });
const fresh = () => ({ v: 1, step: 0, voc: '', vocOther: '', items: [], intro: '', common: '', outro: '', targets: [newTarget()], cur: 0, hcur: '' });

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved?.v === 1 && Array.isArray(saved.targets) && saved.targets.length) {
      const s = { ...fresh(), ...saved };
      s.targets = s.targets.map((t) => ({ ...newTarget(), ...t }));
      s.items = (s.items || []).map((i) => ({ ...newItem(), ...i }));
      s.cur = Math.min(Math.max(0, s.cur | 0), s.targets.length - 1);
      s.step = Math.min(Math.max(0, s.step | 0), STEPS.length - 1);
      return s;
    }
  } catch {}
  return fresh();
}
let S = load();
let demo = false;
const ui = { open: {} };
let saveTimer = 0;
function save() {
  if (demo) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
      $('#save-status').textContent = '已自動儲存在這台裝置的瀏覽器';
    } catch {
      $('#save-status').textContent = '這個瀏覽器無法儲存，請記得複製或下載。';
    }
  }, 250);
}

const T = () => S.targets[S.cur];
const vocName = () => (S.voc === '其他' ? S.vocOther.trim() : S.voc) || '高職';
const cat = () => D1.cats[T().cat] || D1.cats.other;
const targetName = (t = T()) => [t.school, t.dept].filter(Boolean).join(' ') || '（尚未填校系）';
const stars = () => S.items.filter((i) => i.star);
const itemById = (id) => S.items.find((i) => i.id === id);
const kindLabel = (k) => `${D1.kinds[k]?.name || ''}`;

/* ---------- 工具 ---------- */
const esc = (v = '') => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ext = (url, label) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
const btn = (act, label, cls = 'outline', extra = '') => `<button type="button" class="btn ${cls}" data-act="${act}" ${extra}>${label}</button>`;
const blanks = (text) => (String(text).match(/＿＿/g) || []).length;
function fillVars(tpl, item) {
  const t = T();
  const school = t.school.trim();
  const dept = t.dept.trim();
  return tpl
    .replaceAll('{schoolDept}', school || dept ? `${school}${dept || '貴系'}` : '貴系')
    .replaceAll('{school}', school || '貴校')
    .replaceAll('{dept}', dept || '貴系')
    .replaceAll('{name}', item?.name || BLANK);
}
function getPath(path) {
  const [scope, key] = path.split('.');
  if (!key) return S[scope] ?? '';
  if (scope === 't') return T()[key] ?? '';
  return itemById(scope)?.[key] ?? '';
}
function setPath(path, value) {
  const [scope, key] = path.split('.');
  if (!key) S[scope] = value;
  else if (scope === 't') T()[key] = value;
  else { const it = itemById(scope); if (it) it[key] = value; }
}

/* ---------- GoTech 指引 ---------- */
function guideInfo(text) {
  const raw = String(text || '').trim();
  const lines = raw.split(/\n+/).map((l) => l.trim()).filter((l) => l.length > 1);
  const kinds = D1.kindOrder.filter((k) => D1.kinds[k].match.test(raw));
  return { sample: !raw, lines, kinds };
}
const wantedKinds = () => {
  const g = guideInfo(T().guide);
  return g.kinds.length ? g.kinds : cat().want;
};

/* ---------- 範例 ---------- */
function matchExample() {
  return D1.examples.find((e) => e.voc === S.voc) || D1.examples.find((e) => D1.guessCat(e.dept) === T().cat) || D1.examples[0];
}
function exampleHighlight(kind) {
  const all = D1.examples.flatMap((e) => e.highlights.map((h) => ({ ...h, voc: e.voc })));
  return all.find((h) => h.kind === kind) || matchExample().highlights[0];
}
const optExample = (o, item) => o.ex[item?.kind] || o.ex.all || Object.values(o.ex)[0];

/* ---------- 問題卡 ---------- */
let cardCount = 0;
const cardDefs = {};
function card(path, q, { tags = [], tagNote = '', wanted = [], item = null } = {}) {
  cardDefs[path] = { q, item };
  cardCount += 1;
  const value = getPath(path);
  return `<section class="q" data-card="${path}">
    <div class="q-head"><span class="q-num">${cardCount}</span><h3>${esc(fillVars(q.title, item))}</h3></div>
    <p class="q-help">${esc(fillVars(q.help, item))}</p>
    <div class="chips" role="group" aria-label="可以選的寫法">${q.options.map((o, i) => `<button type="button" class="chip" data-act="opt" data-path="${path}" data-i="${i}" aria-pressed="${ui.open[path] === i}">${esc(o.label)}</button>`).join('')}</div>
    <div class="opt-panel" data-panel="${path}">${optPanel(path)}</div>
    <textarea data-path="${path}" rows="${q.rows || 4}" placeholder="點上面的選項加入句型，把＿＿換成你的內容；也可以直接寫。">${esc(value)}</textarea>
    <div class="q-foot"><span class="blank-note" data-blanks="${path}">${blankNote(value)}</span>
      ${tags.length ? `<div class="tags"><span class="tag-note">${esc(tagNote || '點一下填入空格')}</span>${tags.map((t) => `<button type="button" class="tag${wanted.includes(t) ? ' want' : ''}" data-act="fill" data-path="${path}" data-text="${esc(t)}">${esc(t)}</button>`).join('')}</div>` : ''}
    </div>
  </section>`;
}
function blankNote(value) {
  const n = blanks(value);
  return n ? `還有 ${n} 個＿＿要填 <button type="button" class="link-btn" data-act="next-blank">跳到空格</button>` : value.trim() ? '<span class="ok">✓ 已填寫</span>' : '';
}
function optPanel(path) {
  const i = ui.open[path];
  const def = cardDefs[path];
  if (i === undefined || !def) return '';
  const o = def.q.options[i];
  return `<div class="tpl-box"><p class="tpl"><span class="label">句型</span>${esc(fillVars(o.tpl, def.item))}</p>
    <p class="ex"><span class="label">例句</span>${esc(optExample(o, def.item))}</p>
    <div class="tpl-actions">${btn('insert', '＋ 加入這個句型', 'primary small', `data-path="${path}" data-i="${i}"`)}
    <span class="tpl-tip">例句只是參考，請換成你自己的經驗。</span></div></div>`;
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
      <p class="hint">多元表現的經驗所有志願共用；「和科系的連結」會依每個志願分開寫。</p>
    </section>
    <section class="panel gotech">
      <h3 class="panel-title"><span class="dot">3</span>到 GoTech 查這個系採計哪些多元表現</h3>
      <ol class="howto">
        <li>打開 ${ext(D1.links.gotech, 'GoTech 備審資料準備指引查詢平台')}，選「四技二專甄選入學」和你申請的學年度。</li>
        <li>找到 <b>${esc(targetName())}</b>，打開它的「備審資料準備指引」。</li>
        <li>把「<b>多元表現</b>」（C-1～C-8）和「<b>D-1 多元表現綜整心得</b>」兩格的說明複製，貼到下面。</li>
      </ol>
      <div class="actions">${btn('open-gotech', '開啟 GoTech ↗', 'primary')}</div>
      <label class="field"><span>貼上這個系的多元表現與 D-1 準備指引 <span class="muted">（沒貼也可以先寫）</span></span>
        <textarea data-path="t.guide" rows="6" placeholder="例如：C-5 競賽表現：說明參賽過程、遇到的困難與解決方式。&#10;C-7 檢定證照：與本系相關之證照。&#10;D-1 多元表現綜整心得：綜合說明多元表現的學習歷程與反思。">${esc(t.guide)}</textarea></label>
      <div id="guide-preview">${guidePreview()}</div>
    </section>
    ${navButtons('開始盤點多元表現 →')}`;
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
  const g = guideInfo(T().guide);
  const w = wantedKinds();
  return `<div class="guide-box${g.sample ? ' sample' : ''}">
    <p class="guide-state">${g.sample ? `還沒貼上本系指引。依科系類型，通常比較重視：` : '✓ 已讀取本系指引，這個系提到的多元表現：'}</p>
    <p>${w.length ? w.map((k) => `<span class="pill">${k} ${D1.kinds[k].short}</span>`).join('') : '<span class="muted">（先填科系，或貼上指引）</span>'}</p>
    ${g.sample ? '' : `<p class="small muted">盤點時這些類別會用 ◎ 標出來。</p>`}
  </div>`;
}

/* ---------- 頁面：1 盤點 ---------- */
function pageInventory() {
  const sugg = [...(D1.vocs[S.voc] || []), ...D1.commonItems];
  const have = new Set(S.items.map((i) => i.name));
  const want = wantedKinds();
  return `${targetBar()}
    <section class="panel">
      <h3 class="panel-title">快速加入常見項目 <span class="muted">（點了再改成你的真實名稱）</span></h3>
      <div class="chips">${sugg.map(([k, n]) => `<button type="button" class="chip small" data-act="quick-add" data-k="${k}" data-n="${esc(n)}" ${have.has(n) ? 'disabled' : ''}>＋ ${esc(n)}</button>`).join('')}</div>
      <div class="add-row"><span>或自己新增：</span>${D1.kindOrder.map((k) => `<button type="button" class="chip small kind-chip" data-act="add-item" data-k="${k}">${want.includes(k) ? '◎ ' : ''}${k} ${D1.kinds[k].short}</button>`).join('')}</div>
    </section>
    ${balance()}
    <div class="items" id="items">${S.items.length ? S.items.map(itemRow).join('') : '<p class="empty">還沒有任何項目。從上面點選加入吧！比賽沒得獎、社團只是社員，也都可以列。</p>'}</div>
    ${navButtons('下一步：深入寫重點經驗 →')}`;
}
function itemRow(it, n) {
  const k = D1.kinds[it.kind];
  return `<article class="item${it.star ? ' starred' : ''}" data-item="${it.id}">
    <div class="item-top">
      <select data-path="${it.id}.kind" aria-label="類別">${D1.kindOrder.map((c) => `<option value="${c}" ${c === it.kind ? 'selected' : ''}>${c} ${D1.kinds[c].name}</option>`).join('')}</select>
      <button type="button" class="star-btn" data-act="star" data-id="${it.id}" aria-pressed="${it.star}">${it.star ? '★ 要深入寫' : '☆ 選為重點'}</button>
      <button type="button" class="link-btn danger" data-act="del-item" data-id="${it.id}" aria-label="刪除第 ${n + 1} 項">刪除</button>
    </div>
    <div class="item-fields">
      <label class="field"><span>名稱</span><input data-path="${it.id}.name" value="${esc(it.name)}" placeholder="例如：${esc(k.desc.split('，')[0])}"></label>
      <label class="field small-f"><span>時間</span><input data-path="${it.id}.time" value="${esc(it.time)}" placeholder="例如：高二上"></label>
      <label class="field small-f"><span>成果</span><input data-path="${it.id}.result" value="${esc(it.result)}" placeholder="名次／級別／時數"></label>
      <label class="field small-f"><span>我的角色</span><input data-path="${it.id}.role" value="${esc(it.role)}" placeholder="例如：組長、社員"></label>
    </div>
  </article>`;
}
function balance() {
  const counts = {};
  S.items.forEach((i) => { counts[i.kind] = (counts[i.kind] || 0) + 1; });
  const want = wantedKinds();
  const sc = stars().length;
  const starKinds = new Set(stars().map((i) => i.kind));
  const tips = [];
  if (!S.items.length) tips.push('先列出所有做過的，再來挑選。');
  else {
    if (sc === 0) tips.push('還沒有選重點。按「☆ 選為重點」挑 2～4 項最能代表你的。');
    if (sc > 4) tips.push(`你選了 ${sc} 項重點。質重於量，建議留 2～4 項深入寫，其他放在一覽表就好。`);
    if (sc >= 2 && starKinds.size === 1) tips.push('重點經驗都是同一類。教授喜歡看到不同面向（例如一項比賽＋一項幹部或服務）。');
    const missing = want.filter((k) => !counts[k]);
    if (missing.length) tips.push(`這個系重視的「${missing.map((k) => D1.kinds[k].short).join('、')}」你還沒有列，想想有沒有相關經驗。`);
  }
  return `<div class="balance" id="balance">
    <div class="kind-bar">${D1.kindOrder.map((k) => `<span class="kb${counts[k] ? ' has' : ''}${want.includes(k) ? ' want' : ''}" title="${D1.kinds[k].name}">${want.includes(k) ? '◎' : ''}${D1.kinds[k].short} <b>${counts[k] || 0}</b></span>`).join('')}</div>
    <p class="bal-sum">共 ${S.items.length} 項，★ 重點 ${sc} 項</p>
    ${tips.map((t) => `<p class="bal-tip">💡 ${esc(t)}</p>`).join('')}
  </div>`;
}

/* ---------- 頁面：2 重點經驗 ---------- */
function pageHighlights() {
  const list = stars();
  if (!list.length) {
    return `${targetBar()}<div class="empty big">還沒有選重點經驗。回到上一步，在想深入寫的項目按「☆ 選為重點」。<div class="actions center">${btn('back', '← 回去選重點', 'primary')}</div></div>${navButtons()}`;
  }
  if (!list.some((i) => i.id === S.hcur)) S.hcur = list[0].id;
  const it = itemById(S.hcur);
  const idx = list.indexOf(it);
  const k = D1.kinds[it.kind];
  const traits = D1.traits;
  const want = cat().skills;
  return `${targetBar()}
    <div class="h-tabs" role="tablist">${list.map((i, n) => `<button type="button" class="htab${i.id === it.id ? ' on' : ''}${hDone(i) ? ' done' : ''}" data-act="pick-h" data-id="${i.id}" role="tab" aria-selected="${i.id === it.id}"><span>${hDone(i) ? '✓' : n + 1}</span>${esc(i.name || '未命名')}</button>`).join('')}</div>
    <div class="h-head"><span class="kind-tag">${it.kind} ${esc(k.name)}</span><h3>${esc(it.name || '（未命名）')}</h3>
      <p class="muted">${esc([it.time, it.role, it.result].filter(Boolean).join('｜'))}</p>
      <p class="photo">📷 建議放的佐證照片：${esc(k.photo)}</p></div>
    ${D1.highlight.map((q) => card(`${it.id}.${q.key}`, q, { item: it, ...(q.key === 'gain' ? { tags: traits, wanted: want, tagNote: '能力（框起來的是這類科系重視的）' } : {}) })).join('')}
    <div class="nav">${idx > 0 ? btn('pick-h', `← 上一個：${esc(list[idx - 1].name || '')}`, 'outline', `data-id="${list[idx - 1].id}"`) : btn('back', '← 上一步')}
      ${idx < list.length - 1 ? btn('pick-h', `下一個：${esc(list[idx + 1].name || '')} →`, 'primary', `data-id="${list[idx + 1].id}"`) : btn('next', '下一步：綜整連結 →', 'primary')}</div>`;
}
const hDone = (i) => ['title', 'why', 'process', 'problem', 'gain'].every((k) => i[k].trim()) && !blanks([i.title, i.why, i.process, i.problem, i.gain].join(''));

/* ---------- 頁面：3 綜整 ---------- */
function pageSummary() {
  const names = stars().map((i) => i.name).filter(Boolean);
  return `${targetBar('前言、共同收穫和結語所有志願共用；「和科系的關係」依志願分開寫。')}
    ${D1.summary.map((q) => card(q.key === 'link' ? 't.link' : q.key, q, q.key === 'common' ? { tags: [...names, ...D1.traits.slice(0, 8)], tagNote: '你的重點經驗與能力' } : q.key === 'link' ? { tags: cat().skills, tagNote: '這類科系重視的能力' } : {})).join('')}
    ${navButtons('完成並檢查 →')}`;
}

/* ---------- 組稿 ---------- */
function sentence(text) {
  const s = String(text || '').trim().replace(/\s*\n+\s*/g, '');
  if (!s) return '';
  return /[。！？!?」』）)]$/.test(s) ? s : s.replace(/[，、,；;：:]$/, '') + '。';
}
function listText() {
  return D1.kindOrder.map((k) => {
    const its = S.items.filter((i) => i.kind === k && i.name.trim());
    if (!its.length) return '';
    return `${D1.kinds[k].name}\n${its.map((i) => `・${i.name.trim()}${i.time ? `（${i.time.trim()}）` : ''}${i.role ? `｜${i.role.trim()}` : ''}${i.result ? `｜${i.result.trim()}` : ''}`).join('\n')}`;
  }).filter(Boolean).join('\n\n');
}
const hBody = (i) => ['why', 'process', 'problem', 'gain'].map((k) => sentence(i[k])).join('');
function sectionsFor(t = T()) {
  const secs = [
    { key: 'intro', title: '前言', text: sentence(S.intro) },
    { key: 'list', title: '多元表現一覽', text: listText() },
    ...stars().map((i, n) => ({ key: `h-${i.id}`, title: `重點經驗${'一二三四五六七八'[n] || n + 1}：${i.title.trim() || i.name}`, sub: `${kindLabel(i.kind)}｜${i.name}`, text: hBody(i), item: i })),
    { key: 'sum', title: '綜整心得', text: [sentence(S.common), sentence(t.link), sentence(S.outro)].filter(Boolean).join('\n\n') },
  ];
  return secs;
}
function syncDrafts(t = T()) {
  const secs = sectionsFor(t);
  secs.forEach((s) => { if (!t.edited[s.key] || t.drafts[s.key] === undefined) { t.drafts[s.key] = s.text; t.edited[s.key] = false; } });
  return secs;
}

/* ---------- 檢查 ---------- */
const schoolGroup = (name) => (name ? D1.schools.findIndex((g) => g.some((n) => name.includes(n))) : -1);
function checks(t, sec) {
  const text = t.drafts[sec.key] || '';
  const list = [];
  if (!text.trim()) return sec.key === 'list' ? [{ level: 'bad', msg: '還沒有列出任何多元表現。' }] : [{ level: 'bad', msg: '這一段還是空的。' }];
  const b = blanks(text) + (sec.item ? blanks(sec.item.title) : 0);
  if (b) list.push({ level: 'bad', msg: `還有 ${b} 個「＿＿」沒有填。` });
  const own = schoolGroup(t.school);
  const others = new Set();
  D1.schools.forEach((g, gi) => { if (gi !== own && g.some((n) => text.includes(n))) others.add(g[0]); });
  if (others.size) list.push({ level: 'warn', msg: `文中提到「${[...others].join('、')}」。如果是從別校的稿改過來，記得改成${t.school ? `「${t.school}」` : '目前的學校'}。` });
  if (sec.item) {
    const i = sec.item;
    if (!i.title.trim()) list.push({ level: 'warn', msg: '還沒有小標題。' });
    else if (i.title.trim() === i.name.trim()) list.push({ level: 'tip', msg: '小標題只寫了活動名稱，試著寫出這段經驗的意義。' });
    if (!i.problem.trim()) list.push({ level: 'warn', msg: '缺少「困難與解決」，這是教授最想看的部分。' });
    if (!i.gain.trim()) list.push({ level: 'warn', msg: '缺少「收穫」。只寫過程、沒有反思，會像流水帳。' });
    if (!/\\d|[一二三四五六七八九十兩幾]+(?:次|個|名|週|周|天|小時|分鐘|分|年|人|項|張|盤|學期|月|頁|筆|元|級)/.test(text)) list.push({ level: 'tip', msg: '加一個數字（時間、次數、名次、人數）會更具體。' });
  }
  if (sec.key === 'list') {
    const noRes = S.items.filter((i) => i.name.trim() && !i.time.trim());
    if (noRes.length) list.push({ level: 'tip', msg: `有 ${noRes.length} 項沒有寫時間（例如高二上），補上會更清楚。` });
  }
  if (sec.key === 'sum') {
    const deptShort = t.dept.replace(/[（(].*$/, '').trim();
    if (!t.link.trim()) list.push({ level: 'warn', msg: '還沒有寫「和目標科系的關係」，教授會看不出你為什麼適合這個系。' });
    else if (deptShort && !text.includes(deptShort) && !text.includes('貴系')) list.push({ level: 'tip', msg: '綜整心得沒有提到系名或「貴系」。' });
  }
  D1.vague.forEach(([re, msg]) => { if (re.test(text)) list.push({ level: 'tip', msg }); });
  return list;
}
function globalChecks(t) {
  const list = [];
  const st = stars();
  if (!st.length) list.push({ level: 'bad', msg: '沒有任何重點經驗。至少挑 1～2 項深入寫。' });
  if (st.length > 4) list.push({ level: 'tip', msg: `重點經驗有 ${st.length} 項，質重於量，建議精簡到 2～4 項。` });
  if (st.length >= 2 && new Set(st.map((i) => i.kind)).size === 1) list.push({ level: 'warn', msg: '重點經驗都是同一類，可以換一項不同類型的，呈現更多面向。' });
  const want = wantedKinds();
  const missing = want.filter((k) => !S.items.some((i) => i.kind === k));
  if (missing.length) list.push({ level: 'tip', msg: `這個系重視的「${missing.map((k) => D1.kinds[k].name).join('、')}」沒有列出來。` });
  // 重複句子
  const seen = new Map();
  const dup = new Set();
  st.forEach((i) => {
    (t.drafts[`h-${i.id}`] || '').split(/[。！？]/).map((s) => s.trim()).filter((s) => s.length >= 12).forEach((s) => {
      if (seen.has(s) && seen.get(s) !== i.id) dup.add(s.slice(0, 16));
      seen.set(s, i.id);
    });
  });
  if (dup.size) list.push({ level: 'warn', msg: `不同經驗裡有一樣的句子（例如「${[...dup][0]}…」）。每項反思要寫出不同的收穫。` });
  return list;
}

/* ---------- 頁面：4 完成 ---------- */
function pageFinal() {
  const t = T();
  const secs = syncDrafts(t);
  save();
  const g = globalChecks(t);
  return `${targetBar()}
    <div class="summary" id="summary">${summaryBox(secs, g)}</div>
    ${g.length ? `<ul class="checks global">${checkList(g)}</ul>` : ''}
    ${secs.map((s) => {
      const changed = t.edited[s.key] && t.drafts[s.key] !== s.text;
      const back = s.key === 'list' ? 1 : s.item ? 2 : 3;
      return `<section class="final-sec">
        <div class="final-head"><h3>${esc(s.title)}</h3><span class="count" data-count="${s.key}">${(t.drafts[s.key] || '').replace(/\s/g, '').length} 字</span></div>
        ${s.sub ? `<p class="muted small">${esc(s.sub)}${s.item ? `｜📷 ${esc(D1.kinds[s.item.kind].photo)}` : ''}</p>` : ''}
        ${changed ? `<div class="notice">你在這裡直接改過這段，前面的答案改了不會自動更新。${btn('regen', '用前面的答案重新產生', 'outline small', `data-k="${s.key}"`)}</div>` : ''}
        <textarea data-draft="${s.key}" rows="${s.key === 'list' ? 8 : 7}" aria-label="${esc(s.title)}">${esc(t.drafts[s.key])}</textarea>
        <ul class="checks" data-checks="${s.key}">${checkList(checks(t, s))}</ul>
        <button type="button" class="link-btn" data-act="goto" data-step="${back}" ${s.item ? `data-h="${s.item.id}"` : ''}>← 回到「${STEPS[back].label}」修改答案</button>
      </section>`;
    }).join('')}
    <section class="panel export">
      <h3 class="panel-title">匯出與排版</h3>
      <div class="actions">${btn('copy', '複製全文', 'primary')}${btn('download', '下載文字檔')}${btn('print', '列印／存成 PDF')}</div>
      <div class="layout-tips">
        <p><b>排版建議</b>（D1 是圖文並茂的 PDF，可以用 Word、Google 簡報或 Canva 製作）</p>
        <ol>
          <li>封面：學校、科系、姓名、高職科別。</li>
          <li>第一頁放「多元表現一覽」，讓教授快速看完全部。</li>
          <li>每個重點經驗一到兩頁：小標題＋文字＋2～3 張照片，每張照片寫一行說明。</li>
          <li>最後一頁放綜整心得與科系連結。</li>
          <li>以 PDF 上傳，檔案大小和頁數請看當年度簡章（不能放影音）。</li>
        </ol>
      </div>
      <details class="ai"><summary>想請 AI 幫忙潤稿？</summary>
        <p class="hint">複製指令貼到 ChatGPT 或 Gemini。AI 改完一定要逐句檢查：沒做過的事不能寫，面試時教授會問。貼上前請刪掉姓名等個資。</p>
        <div class="actions">${btn('copy-ai', '複製 AI 潤稿指令')}</div>
      </details>
      <p class="feedback" id="feedback" role="status"></p>
    </section>
    ${navButtons()}`;
}
function summaryBox(secs, g) {
  const t = T();
  const total = secs.reduce((n, s) => n + (t.drafts[s.key] || '').replace(/\s/g, '').length, 0);
  const bad = [...g, ...secs.flatMap((s) => checks(t, s))].filter((c) => c.level === 'bad').length;
  return `<p><b>${esc(targetName())}</b>｜${stars().length} 項重點經驗｜全文約 ${total} 字</p>
    <p>${bad ? `還有 ${bad} 個需要修正的地方（紅色 ✗）。` : '沒有發現必須修正的地方。請再讀一遍，確認每一句都是真的。'}</p>`;
}
function refreshSummary() {
  const secs = sectionsFor();
  const box = $('#summary');
  const g = globalChecks(T());
  box.innerHTML = summaryBox(secs, g);
  const bad = [...g, ...secs.flatMap((s) => checks(T(), s))].some((c) => c.level === 'bad');
  box.className = `summary ${bad ? 'has-bad' : 'all-good'}`;
}
function checkList(list) {
  if (!list.length) return '<li class="good">✓ 沒有發現問題</li>';
  return list.map((c) => `<li class="${c.level}"><span aria-hidden="true">${{ bad: '✗', warn: '!', tip: '💡' }[c.level]}</span> ${esc(c.msg)}</li>`).join('');
}

/* ---------- 共用 ---------- */
function targetBar(note = '') {
  const picker = S.targets.length > 1
    ? `<select data-change="switch-target" aria-label="切換志願">${S.targets.map((t, i) => `<option value="${i}" ${i === S.cur ? 'selected' : ''}>${esc(targetName(t))}</option>`).join('')}</select>`
    : `<b>${esc(targetName())}</b>`;
  return `<div class="target-bar"><span class="tb-label">正在寫</span>${picker}
    <button type="button" class="link-btn" data-act="goto" data-step="0">修改校系</button>
    ${note ? `<p class="bar-note">${esc(note)}</p>` : ''}</div>`;
}
const navButtons = (next) => `<div class="nav">${S.step ? btn('back', '← 上一步') : '<span></span>'}${next ? btn('next', next, 'primary') : ''}</div>`;

function sidebar() {
  const step = S.step;
  const ex = matchExample();
  const parts = [];
  if (step === 0) {
    parts.push(`<div class="side-card accent"><h3>D1 是什麼？</h3><p>把高職三年的課外表現（比賽、證照、幹部、社團、服務……）<b>挑重點、寫過程、做反思</b>，再接到你想讀的科系。</p>
      <p>不是獎狀的集合，而是「這些經驗讓我變成什麼樣的人」。</p></div>`);
    parts.push(`<div class="side-card"><h3>教授想看到什麼？</h3><ul class="plain">
      <li><b>看得到素養</b>：你的角色、成長和學到的能力</li><li><b>和科系連結</b>：經驗怎麼延續到大學</li><li><b>不偏食</b>：呈現不同類型的經驗</li><li><b>質重於量</b>：挑影響最深的寫</li><li><b>深度反思</b>：為什麼參加、遇到什麼困難、得到什麼啟發</li></ul>
      <p class="small">整理自 ${ext(D1.links.handbook, '招策會《升學四技二專學習歷程備審資料準備手冊》')}</p></div>`);
    parts.push(`<div class="side-card"><h3>先看別人怎麼寫</h3><p>${D1.examples.map((e) => e.voc).join('、')}各有一份完整範例。</p>${btn('examples', '看完整範例', 'outline small')}</div>`);
  } else if (step === 1) {
    const ex1 = matchExample();
    parts.push(`<div class="side-card accent"><h3>怎麼挑重點？</h3><ul class="plain"><li>和目標科系最有關的</li><li>過程中遇到困難、你有改變的</li><li>你有負責重要角色的</li><li>不同類型各挑一項</li></ul><p class="small">沒選重點的項目，還是會出現在「多元表現一覽」裡。</p></div>`);
    parts.push(`<div class="side-card"><h3>範例的一覽表：${esc(ex1.voc)}</h3><ul class="plain small">${ex1.items.map(([k, n, tm, r]) => `<li>${esc(n)}${tm ? `（${esc(tm)}）` : ''}${r ? `｜${esc(r)}` : ''}</li>`).join('')}</ul>${btn('examples', '看完整範例', 'outline small')}</div>`);
  } else if (step === 2) {
    const it = itemById(S.hcur);
    if (it) {
      const h = exampleHighlight(it.kind);
      parts.push(`<div class="side-card"><h3>範例（${esc(D1.kinds[h.kind].short)}）：${esc(h.title)}</h3><p class="ex-snippet">${esc(h.text)}</p>${btn('examples', '看更多範例', 'outline small')}</div>`);
    }
    const g = guideInfo(T().guide);
    if (!g.sample) parts.push(`<div class="side-card accent"><h3>本系指引</h3><ul class="plain small">${g.lines.slice(0, 8).map((l) => `<li>${esc(l)}</li>`).join('')}</ul></div>`);
    parts.push(`<div class="side-card"><h3>想不起細節？</h3><p>複製指令到 ChatGPT 或 Gemini，AI 會根據你寫的內容問你 3 個問題。</p>${btn('copy-coach', '複製「請 AI 追問我」', 'outline small')}<p class="feedback small" id="coach-feedback" role="status"></p></div>`);
  } else if (step === 3) {
    parts.push(`<div class="side-card"><h3>範例前言：${esc(ex.voc)}</h3><p class="ex-snippet">${esc(ex.intro)}</p></div>`);
    parts.push(`<div class="side-card"><h3>範例綜整與連結</h3><p class="ex-snippet">${esc(ex.common)}<br><br>${esc(ex.link)}</p>${btn('examples', '看完整範例', 'outline small')}</div>`);
  } else {
    parts.push(`<div class="side-card accent"><h3>書審老師常給的建議</h3><ul class="plain">${D1.reviewerTips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul><p class="small muted">整理自老師提供的書審回饋範例</p></div>`);
    parts.push(`<div class="side-card"><h3>下一步：D2 學習歷程自述</h3><p>D1 寫完後，可以接著寫 D2。D1 寫過的經驗，在 D2 用一兩句帶過、重點放在「為什麼選這個系」。</p>${ext(D1.links.d2, '前往 D2 寫作引導 ↗')}</div>`);
  }
  return parts.join('');
}

function stepDone(i) {
  const t = T();
  if (i === 0) return Boolean(S.voc && t.school && t.dept);
  if (i === 1) return S.items.length > 0 && stars().length > 0;
  if (i === 2) return stars().length > 0 && stars().every(hDone);
  if (i === 3) return Boolean(S.intro.trim() && S.common.trim() && t.link.trim()) && !blanks(S.intro + S.common + t.link + S.outro);
  return [1, 2, 3].every(stepDone) && !Object.values(t.drafts).some(blanks);
}
function stepNav() {
  return STEPS.map((s, i) => `<button type="button" class="step${i === S.step ? ' current' : ''}${stepDone(i) ? ' done' : ''}" data-act="goto" data-step="${i}" ${i === S.step ? 'aria-current="step"' : ''}>
    <span class="n">${stepDone(i) && i !== S.step ? '✓' : i + 1}</span><span class="t">${s.label}</span></button>`).join('');
}
function render(focus = false) {
  cardCount = 0;
  const s = STEPS[S.step];
  const body = [pageTarget, pageInventory, pageHighlights, pageSummary, pageFinal][S.step]();
  $('#steps').innerHTML = stepNav();
  $('#sheet').innerHTML = `<p class="step-label">步驟 ${S.step + 1}／${STEPS.length}</p><h2 id="step-title" tabindex="-1">${s.title}</h2><p class="intro">${s.intro}</p>${body}`;
  $('#sidebar').innerHTML = sidebar();
  $('#demo-banner').hidden = !demo;
  if (S.step === 4) refreshSummary();
  if (focus) {
    $('#step-title').focus({ preventScroll: true });
    const top = $('#steps').getBoundingClientRect().top + window.scrollY - 8;
    if (window.scrollY > top) window.scrollTo({ top, behavior: 'smooth' });
  }
}
function go(step) {
  S.step = Math.max(0, Math.min(STEPS.length - 1, step));
  ui.open = {};
  save();
  render(true);
}

/* ---------- 插入文字 ---------- */
function selectNextBlank(area, from = 0) {
  let pos = area.value.indexOf(BLANK, from);
  if (pos < 0) pos = area.value.indexOf(BLANK);
  if (pos < 0) return false;
  area.focus();
  area.setSelectionRange(pos, pos + BLANK.length);
  return true;
}
const commit = (area) => area.dispatchEvent(new Event('input', { bubbles: true }));
function insertTemplate(path, i) {
  const def = cardDefs[path];
  const area = $(`textarea[data-path="${path}"]`);
  if (!def || !area) return;
  const text = fillVars(def.q.options[i].tpl, def.item);
  const current = area.value.replace(/\s+$/, '');
  const joiner = !current ? '' : path.endsWith('.title') ? '，' : /[。！？」]$/.test(current) ? '' : '。';
  const start = current.length + joiner.length;
  area.value = current + joiner + text;
  commit(area);
  if (!selectNextBlank(area, start)) { area.focus(); area.setSelectionRange(area.value.length, area.value.length); }
}
function fillText(path, text) {
  const area = $(`textarea[data-path="${path}"]`);
  if (!area) return;
  let a = area.selectionStart;
  let b = area.selectionEnd;
  if (area.value.slice(a, b) !== BLANK) {
    const pos = area.value.indexOf(BLANK);
    if (pos >= 0) { a = pos; b = pos + BLANK.length; } else { a = b = area.value.length; }
  }
  area.value = area.value.slice(0, a) + text + area.value.slice(b);
  commit(area);
  if (!selectNextBlank(area, a + text.length)) { area.focus(); area.setSelectionRange(a + text.length, a + text.length); }
}

/* ---------- 匯出 ---------- */
function exportText(t = T()) {
  const secs = sectionsFor(t);
  return `D1 多元表現綜整心得\n${targetName(t)}\n\n${secs.map((s) => `【${s.title}】${s.sub ? `\n（${s.sub}）` : ''}\n${(t.drafts[s.key] ?? s.text).trim()}`).join('\n\n')}\n`;
}
async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {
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
function aiPolishPrompt() {
  const t = T();
  const g = guideInfo(t.guide);
  return `你是台灣技專校院四技二專甄選入學的備審輔導老師。請幫我潤飾下面這份 D1 多元表現綜整心得。
申請校系：${targetName(t)}；我的高職科別：${vocName()}。
規則：
1. 只能使用我寫到的經驗、數字和想法，不可以新增我沒做過的比賽、證照、名次或活動。
2. 保留高職生自然、真誠的語氣，不要用華麗空泛的詞。
3. 每段先給修改後的版本，再用條列說明你改了哪裡。
4. 每個重點經驗的反思要寫出不同的收穫，不要重複。
5. 如果有地方不夠具體，請在最後列出最多 3 個問題問我，不要自己編。
${g.sample ? '' : `\n這個系的多元表現與 D-1 準備指引：\n${t.guide.trim()}\n`}
${exportText(t)}`;
}
function aiCoachPrompt() {
  const it = itemById(S.hcur);
  return `你是台灣技專校院四技二專甄選入學的備審輔導老師。我正在寫 D1 多元表現綜整心得裡的一項重點經驗。
申請校系：${targetName()}；我的高職科別：${vocName()}。
經驗：${it ? `${D1.kinds[it.kind].name}｜${it.name}｜${[it.time, it.role, it.result].filter(Boolean).join('｜')}` : ''}
請根據我目前寫的內容，問我 3 個簡單、具體、高職生容易回答的問題，幫我想起更多細節（例如當時的數字、我負責的部分、遇到的困難、別人的回饋）。不要幫我寫內容，只要問問題。

我目前寫的：
${it ? [it.title, hBody(it)].filter(Boolean).join('\n') || '（還沒寫）' : '（還沒寫）'}`;
}

/* ---------- 範例視窗 ---------- */
function showExamples(index) {
  const i = index ?? D1.examples.indexOf(matchExample());
  const e = D1.examples[i];
  $('#ex-tabs').innerHTML = D1.examples.map((x, j) => `<button type="button" class="ttab" data-ex="${j}" aria-pressed="${i === j}">${esc(x.voc)}</button>`).join('');
  const grouped = D1.kindOrder.map((k) => {
    const its = e.items.filter(([kk]) => kk === k);
    return its.length ? `<p><b>${D1.kinds[k].name}</b><br>${its.map(([, n, tm, r]) => `・${esc(n)}${tm ? `（${esc(tm)}）` : ''}${r ? `｜${esc(r)}` : ''}`).join('<br>')}</p>` : '';
  }).join('');
  $('#ex-body').innerHTML = `<p class="ex-meta">${esc(e.voc)} → <b>${esc(e.school)} ${esc(e.dept)}</b></p>
    <div class="ex-notes"><b>寫得好的地方</b><ul>${e.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></div>
    <h3>前言</h3><p class="ex-text">${esc(e.intro)}</p>
    <h3>多元表現一覽</h3><div class="ex-list">${grouped}</div>
    ${e.highlights.map((h, j) => `<h3>重點經驗${'一二三'[j]}：${esc(h.title)}</h3><p class="muted small">${esc(D1.kinds[h.kind].name)}</p><p class="ex-text">${esc(h.text)}</p>`).join('')}
    <h3>綜整心得</h3><p class="ex-text">${esc(e.common)}</p><p class="ex-text">${esc(e.link)}</p>
    <p class="small muted">範例學生是虛構的，只示範結構和寫法。不要照抄，教授看得出來。</p>`;
  if (!$('#examples').open) $('#examples').showModal();
  $('#ex-body').scrollTop = 0;
}

/* ---------- 試用範例資料 ---------- */
function openDemo() {
  demo = true;
  ui.open = {};
  S = fresh();
  const e = D1.examples[0];
  S.voc = e.voc;
  Object.assign(S.targets[0], { school: e.school, dept: e.dept, cat: D1.guessCat(e.dept) });
  S.items = e.items.map(([k, n, tm, r]) => Object.assign(newItem(k, n), { time: tm, result: r }));
  const [a, b] = S.items;
  Object.assign(a, {
    star: true, role: '簡報選手', title: '一碗簡報，如同牛肉麵般的用心調味',
    why: '高二下拿到行銷比賽佳作後，我發現自己很喜歡想點子、做美編，於是主動加入簡報隊。',
    process: '我花了一年準備，每天練習一份簡報，並且把每次的版型和配色存成範本。',
    problem: '今年的比賽取消了模擬賽和試題發布，我必須準備各種可能的主題。我的做法是整理錯題、拆解歷屆文案，並用零碎時間背簡報常用的數值。',
    gain: '雖然最後沒有拿到獎，但我的學科拿到 97.5 分，這段經歷讓我學會面對失敗、不逃避。',
  });
  Object.assign(b, {
    star: true, role: '組長', title: '凝聚想法，成就金句',
    why: '我在行銷實務課學到品牌推廣，想透過比賽試試看自己能不能把課堂學到的策略用出來。',
    process: '在團隊中我擔任組長，負責依照組員特質分配資料蒐集、邏輯分析和簡報美編。',
    problem: '大家寫的金句都太長，我建議從「這一小鍋」這個關鍵詞延伸，一邊討論一邊刪字，最後完成更有力的金句。',
    gain: '最後拿下校內第一名和全國佳作。這次經驗讓我學會＿＿，也培養了團隊合作的能力。',
  });
  S.intro = e.intro;
  S.common = e.common;
  S.targets[0].link = e.link;
  S.step = 2;
  S.hcur = a.id;
  render(true);
}
function exitDemo() {
  demo = false;
  ui.open = {};
  S = load();
  render(true);
}

/* ---------- 事件 ---------- */
document.addEventListener('click', async (ev) => {
  const exTab = ev.target.closest('[data-ex]');
  if (exTab) { showExamples(Number(exTab.dataset.ex)); return; }
  const el = ev.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const act = el.dataset.act;
  const path = el.dataset.path;
  switch (act) {
    case 'goto': if (el.dataset.h) S.hcur = el.dataset.h; go(Number(el.dataset.step)); break;
    case 'next': go(S.step + 1); break;
    case 'back': go(S.step - 1); break;
    case 'voc': S.voc = el.dataset.v; save(); render(); break;
    case 'cat': T().cat = el.dataset.v; T().catManual = true; save(); $('#cat-chips').innerHTML = catChips(); $('#guide-preview').innerHTML = guidePreview(); break;
    case 'pick-target': S.cur = Number(el.dataset.i); ui.open = {}; save(); render(); break;
    case 'add-target':
      S.targets.push(newTarget()); S.cur = S.targets.length - 1; save(); render();
      $('input[data-path="t.school"]')?.focus();
      break;
    case 'del-target':
      if (confirm(`確定刪除「${targetName()}」這個志願嗎？`)) { S.targets.splice(S.cur, 1); S.cur = Math.max(0, S.cur - 1); save(); render(); }
      break;
    case 'quick-add':
    case 'add-item': {
      const it = newItem(el.dataset.k, el.dataset.n || '');
      S.items.push(it); save(); render();
      const input = $(`input[data-path="${it.id}.name"]`);
      input?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      input?.focus({ preventScroll: true });
      if (input && el.dataset.n) input.select();
      break;
    }
    case 'del-item': {
      const it = itemById(el.dataset.id);
      const hasText = it && ['title', 'why', 'process', 'problem', 'gain'].some((k) => it[k].trim());
      if (!hasText || confirm(`「${it.name || '這一項'}」已經寫了內容，確定刪除嗎？`)) { S.items = S.items.filter((i) => i.id !== el.dataset.id); save(); render(); }
      break;
    }
    case 'star': {
      const it = itemById(el.dataset.id);
      it.star = !it.star; save();
      el.setAttribute('aria-pressed', String(it.star));
      el.textContent = it.star ? '★ 要深入寫' : '☆ 選為重點';
      el.closest('.item').classList.toggle('starred', it.star);
      $('#balance').outerHTML = balance();
      $('#steps').innerHTML = stepNav();
      break;
    }
    case 'pick-h': S.hcur = el.dataset.id; ui.open = {}; save(); render(true); break;
    case 'opt': {
      const i = Number(el.dataset.i);
      ui.open[path] = ui.open[path] === i ? undefined : i;
      $$(`[data-act="opt"][data-path="${path}"]`).forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.i) === ui.open[path])));
      $(`[data-panel="${path}"]`).innerHTML = optPanel(path);
      break;
    }
    case 'insert': insertTemplate(path, Number(el.dataset.i)); break;
    case 'fill': fillText(path, el.dataset.text); break;
    case 'next-blank': { const area = $('textarea', el.closest('.q')); selectNextBlank(area, area.selectionEnd || 0); break; }
    case 'open-gotech': window.open(D1.links.gotech, '_blank', 'noopener'); break;
    case 'regen':
      if (confirm('用前面的答案重新產生這一段？你在這裡直接改的文字會被取代。')) { T().edited[el.dataset.k] = false; save(); render(); }
      break;
    case 'copy': { const ok = await copy(exportText()); $('#feedback').textContent = ok ? '已複製全文，可以貼到 Word、Google 簡報或 Canva 排版。' : '無法複製，請改用下載。'; break; }
    case 'download': {
      const t = T();
      const url = URL.createObjectURL(new Blob(['﻿' + exportText()], { type: 'text/plain;charset=utf-8' }));
      const a = Object.assign(document.createElement('a'), { href: url, download: `D1-${(t.school + t.dept) || '多元表現綜整心得'}.txt` });
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      $('#feedback').textContent = '已下載文字檔。';
      break;
    }
    case 'print': {
      const t = T();
      $('#print-copy').innerHTML = `<h1>D1 多元表現綜整心得</h1><p class="p-sub">${esc(targetName(t))}</p>${sectionsFor(t).map((s) => `<h2>${esc(s.title)}</h2>${s.sub ? `<p class="p-sub">${esc(s.sub)}</p>` : ''}${(t.drafts[s.key] ?? s.text).trim().split(/\n\n+/).map((p) => `<p${s.key === 'list' ? ' class="list"' : ''}>${esc(p).replace(/\n/g, '<br>')}</p>`).join('')}`).join('')}`;
      window.print();
      break;
    }
    case 'copy-ai': { const ok = await copy(aiPolishPrompt()); $('#feedback').textContent = ok ? '已複製 AI 潤稿指令，貼到 ChatGPT 或 Gemini 即可。' : '無法複製。'; break; }
    case 'copy-coach': { const ok = await copy(aiCoachPrompt()); $('#coach-feedback').textContent = ok ? '已複製，貼到 ChatGPT 或 Gemini。' : '無法複製。'; break; }
    case 'examples': showExamples(); break;
    case 'close-examples': $('#examples').close(); break;
    case 'demo': openDemo(); break;
    case 'exit-demo': exitDemo(); break;
    case 'reset':
      if (confirm('確定清除這台裝置上的所有草稿嗎？這個動作無法復原。')) {
        S = fresh(); demo = false; ui.open = {};
        try { localStorage.removeItem(KEY); } catch {}
        render(true);
      }
      break;
  }
});

document.addEventListener('change', (ev) => {
  const el = ev.target;
  if (el.dataset.change === 'switch-target') { S.cur = Number(el.value); ui.open = {}; save(); render(); return; }
  if (el.matches('select[data-path$=".kind"]')) {
    setPath(el.dataset.path, el.value);
    save();
    $('#balance').outerHTML = balance();
  }
});

document.addEventListener('input', (ev) => {
  const el = ev.target;
  if (el.matches('select')) return;
  if (el.dataset.path) {
    const path = el.dataset.path;
    setPath(path, el.value);
    if (path === 't.dept' && !T().catManual) {
      const guess = D1.guessCat(el.value);
      if (guess !== T().cat) { T().cat = guess; $('#cat-chips').innerHTML = catChips(); }
    }
    if (path === 't.dept' || path === 't.guide') $('#guide-preview').innerHTML = guidePreview();
    const note = $(`[data-blanks="${path}"]`);
    if (note) note.innerHTML = blankNote(el.value);
  } else if (el.dataset.draft !== undefined) {
    const k = el.dataset.draft;
    T().drafts[k] = el.value;
    T().edited[k] = true;
    const sec = sectionsFor().find((s) => s.key === k);
    if (sec) $(`[data-checks="${k}"]`).innerHTML = checkList(checks(T(), sec));
    $(`[data-count="${k}"]`).textContent = `${el.value.replace(/\s/g, '').length} 字`;
    refreshSummary();
  } else return;
  $('#steps').innerHTML = stepNav();
  save();
});

$('#examples').addEventListener('click', (ev) => { if (ev.target === $('#examples')) $('#examples').close(); });
render();

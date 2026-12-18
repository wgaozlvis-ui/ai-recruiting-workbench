'use strict';
const seed = JSON.parse(document.querySelector('#seed').textContent);
const STORE = seed.workspace?.storageKey || 'ai-recruiting-workbench.demo.v1';

function packOf(industryId) {
  if (industryId && industryId !== 'tech-ai' && seed.presets?.demoPacks?.[industryId]) {
    return seed.presets.demoPacks[industryId];
  }
  return {
    workspace: seed.workspace,
    asOf: seed.asOf,
    scope: seed.scope,
    sources: seed.sources,
    roles: seed.roles,
    business: seed.business,
    cases: seed.cases,
    actions: seed.actions,
    stats: seed.stats,
    initialChecks: seed.initialChecks || {}
  };
}

function activePack(state = ds) {
  return packOf(state?.activeIndustry || 'tech-ai');
}

function currentWorkspace(state = ds) {
  return activePack(state).workspace || {};
}

const emptyState = (industryId = 'tech-ai') => {
  const pack = packOf(industryId);
  return {
    version: 1,
    activeIndustry: industryId,
    revision: 'initial',
    roles: structuredClone(pack.roles),
    cases: structuredClone(pack.cases),
    actions: structuredClone(pack.actions),
    checks: structuredClone(pack.initialChecks || {}),
    history: []
  };
};

let ds = emptyState('tech-ai');
let storageError = '';

function syncChrome() {
  const ws = currentWorkspace();
  const ind = (seed.presets?.industries || []).find(i => i.id === (ds.activeIndustry || 'tech-ai'));
  document.title = [ws.ownerName, ws.productName || '招聘 BP 工作台'].filter(Boolean).join(' · ');
  document.querySelector('#brand-org').textContent = ws.org || '团队空间';
  document.querySelector('#brand-product').textContent = ws.productName || '招聘 BP 工作台';
  document.querySelector('#owner-avatar').textContent = ws.ownerAvatar || (ws.ownerName || 'HR').slice(0, 1);
  document.querySelector('#owner-name').textContent = ws.ownerName || '招聘负责人';
  document.querySelector('#owner-role').textContent = ws.ownerRole || '招聘 BP';
  const badge = document.querySelector('#industry-badge');
  if (badge && ind) badge.textContent = ind.name;
}

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

function day() {
  const ws = currentWorkspace();
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: ws.timeZone || 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());
}

function plain(v) {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function validState(v) {
  if (!plain(v) || v.version !== 1 || typeof v.revision !== 'string' || !plain(v.checks) || !Array.isArray(v.history)) return false;
  const pack = packOf(v.activeIndustry || 'tech-ai');
  const sourceIDs = new Set((pack.sources || []).map(s => s.id));
  for (const [key, name] of [['roles', 'title'], ['cases', 'name'], ['actions', 'title']]) {
    if (!Array.isArray(v[key]) || !v[key].every(r =>
      plain(r) && typeof r.id === 'string' && r.id.length > 0 && typeof r[name] === 'string' &&
      (!r.sources || (Array.isArray(r.sources) && r.sources.every(s => sourceIDs.has(s))))
    )) return false;
    const texts = ['track', 'stage', 'status', 'asOf', 'due', 'scope', 'priority', 'focus', 'role', 'notes', 'reason', 'owner', 'next', 'linkedRoleId', 'localEvidence'];
    if (v[key].some(r => texts.some(k => r[k] != null && typeof r[k] !== 'string'))) return false;
    const ids = new Set(v[key].map(r => r.id));
    if (ids.size !== v[key].length || pack[key].some(r => !ids.has(r.id))) return false;
  }
  for (const role of pack.roles.filter(r => r.key)) {
    const row = v.roles.find(r => r.id === role.id);
    if (!row || row.key !== role.key || row.target !== role.target || v.roles.filter(r => r.key === role.key).length !== 1) return false;
  }
  for (const [key, r] of Object.entries(v.checks)) {
    if (!pack.roles.some(role => role.key === key) || !plain(r) || typeof r.evidence !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(r.asOf) ||
      ['hired', 'issued', 'signed'].some(k => r[k] !== null && (!Number.isSafeInteger(r[k]) || r[k] < 0))) return false;
  }
  return v.history.every(h => plain(h) && typeof h.date === 'string' && typeof h.at === 'string' && typeof h.summary === 'string');
}

try {
  const saved = localStorage.getItem(STORE);
  if (saved) {
    const decoded = JSON.parse(saved);
    if (!validState(decoded)) throw Error();
    ds = decoded;
  }
} catch {
  storageError = '浏览器中的工作台数据暂时无法读取。可在「资料与备份」恢复备份或重置为示例数据。';
}

const dialog = document.querySelector('#dialog');
let dialogRevision = null;

function notify(msg) {
  const toast = document.querySelector('#toast');
  toast.textContent = msg;
  toast.classList.add('on');
  clearTimeout(notify.timer);
  notify.timer = setTimeout(() => toast.classList.remove('on'), 3400);
}

function openDialog(title, html) {
  document.querySelector('#dialog-body').innerHTML =
    '<div class="dialog-top"><h2 id="dlg-title">' + esc(title) + '</h2><button class="dismiss" data-cmd="close" aria-label="关闭">×</button></div>' + html;
  dialog.setAttribute('aria-labelledby', 'dlg-title');
  dialogRevision = ds.revision;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}

function closeDialog() {
  if (dialog.open) dialog.close();
  dialogRevision = null;
}

dialog.addEventListener('close', () => { dialogRevision = null; });
dialog.addEventListener('click', e => {
  if (e.target === dialog) {
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeDialog();
  }
});

function rowState(data, type, id) {
  if (type === 'check') return data.checks[id] ?? null;
  const arr = {role: 'roles', case: 'cases', action: 'actions'}[type];
  return arr ? data[arr].find(r => r.id === id) ?? null : null;
}

async function saveChange(mutator, summary, type, id) {
  const expected = dialog.open ? dialogRevision : ds.revision;
  async function commit() {
    try {
      const raw = localStorage.getItem(STORE);
      if (storageError && type !== 'restore' && type !== 'reset' && type !== 'switch-industry') {
        notify(storageError);
        return false;
      }
      let latest = ds;
      if (raw && !storageError) {
        latest = JSON.parse(raw);
        if (!validState(latest)) throw Error('无法读取当前版本，请先恢复备份或重置。');
      }
      if (latest.revision !== expected && type !== 'reset' && type !== 'switch-industry') {
        ds = latest;
        closeDialog();
        render();
        notify('另一页面已保存更新，请打开最新记录再编辑。');
        return false;
      }
      const draft = structuredClone(latest);
      const before = rowState(latest, type, id);
      mutator(draft);
      const after = rowState(draft, type, id);
      const at = new Date().toISOString();
      if (type !== 'reset' && type !== 'switch-industry') {
        draft.history.push({date: day(), at, type, id, summary, before, after: after ? structuredClone(after) : null});
      }
      draft.revision = crypto.randomUUID();
      if (!validState(draft)) throw Error('记录格式有误，请检查内容。');
      localStorage.setItem(STORE, JSON.stringify(draft));
      ds = draft;
      storageError = '';
      closeDialog();
      syncChrome();
      render();
      notify(type === 'reset' ? '已重置为示例数据' : type === 'switch-industry' ? summary : '已保存到本机');
      return true;
    } catch (e) {
      notify(e.name === 'QuotaExceededError' ? '浏览器存储空间不足，请先导出备份。' : (e.message || '保存失败，请检查本地存储权限。'));
      return false;
    }
  }
  return navigator.locks?.request ? navigator.locks.request(STORE, commit) : commit();
}

window.addEventListener('storage', e => {
  if (e.key !== STORE || !e.newValue) return;
  try {
    const incoming = JSON.parse(e.newValue);
    if (validState(incoming)) {
      ds = incoming;
      syncChrome();
      render();
      if (dialog.open) notify('另一页面已更新数据。');
    }
  } catch {}
});

function srcLinks(ids) {
  const sources = activePack().sources || [];
  const list = (ids || []).map(id => sources.find(s => s.id === id)).filter(Boolean);
  if (!list.length) return '';
  return '<div class="source-buttons">' + list.map(s =>
    s.url
      ? '<a class="source-btn" href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.title) + ' ↗</a>'
      : '<span class="source-btn static">' + esc(s.title) + '</span>'
  ).join('') + '</div>';
}

function downloadFile(name, content, type) {
  const u = URL.createObjectURL(new Blob([content], {type}));
  const a = document.createElement('a');
  a.href = u;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 3000);
}

async function copyText(text, okMsg = '已复制到剪贴板') {
  try {
    await navigator.clipboard.writeText(text);
    notify(okMsg);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.append(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    notify(okMsg);
  }
}

function exportBackup() {
  const ws = currentWorkspace();
  const prefix = (ws.ownerName || 'HR') + '_招聘BP工作台备份_';
  downloadFile(prefix + day() + '.json', JSON.stringify({format: STORE, exportedAt: new Date().toISOString(), state: ds}, null, 2), 'application/json;charset=utf-8');
  notify('已导出工作台备份');
}

let pendingBackup = null;
document.querySelector('#upload').addEventListener('change', async e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    if (file.size > 12e6) throw Error();
    const backup = JSON.parse(await file.text());
    if (backup.format !== STORE || !validState(backup.state)) throw Error();
    pendingBackup = backup.state;
    openDialog(
      '恢复本地备份',
      '<p>备份中有 ' + pendingBackup.cases.length + ' 条候选人记录、' + pendingBackup.actions.length + ' 件跟进事项和 ' + pendingBackup.history.length + ' 条变更。恢复前会自动下载当前工作台的备份。</p>' +
      '<div class="form-actions"><button class="btn" data-cmd="close">取消</button><button class="btn primary" data-cmd="restore-confirm">备份当前数据并恢复</button></div>'
    );
  } catch {
    notify('文件无法恢复，请选择本工作台导出的 JSON 备份。');
  }
});

const navPages = [
  ['home', '工作总览', '◫'],
  ['lifecycle', '全流程招聘', '✦'],
  ['roles', '岗位需求', '▤'],
  ['cases', '候选人跟进', '◎'],
  ['actions', '跟进事项', '☑'],
  ['business', '业务与面试', '◇'],
  ['report', '周报与对账', '▥'],
  ['sources', '资料与备份', '▧']
];

let page = 'home';
const filters = {
  roles: {tab: '全部', q: ''},
  cases: {tab: '全部', q: '', stage: '全部阶段'},
  actions: {tab: '待办', q: ''},
  business: {tab: '全部', q: ''},
  sources: {q: ''}
};

function goals() {
  const pack = activePack();
  const order = Array.isArray(pack.workspace?.goalOrder) ? pack.workspace.goalOrder : [];
  return ds.roles
    .filter(x => x.key && pack.roles.some(s => s.id === x.id && s.key === x.key))
    .sort((a, b) => {
      const ia = order.indexOf(a.key);
      const ib = order.indexOf(b.key);
      return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
    });
}

function goalLabel(role) {
  return role.shortLabel || role.title;
}

function command(cmd, id, label, cls = 'btn') {
  return '<button class="' + cls + '" data-cmd="' + esc(cmd) + '" data-id="' + esc(id) + '">' + esc(label) + '</button>';
}

function chip(text, color = '') {
  return '<span class="chip ' + color + '">' + esc(text || '待核实') + '</span>';
}

function head(title, sub, button = '') {
  return '<header class="page-head"><div><h1>' + esc(title) + '</h1><p>' + esc(sub) + '</p></div><div class="hgap">' + button + '</div></header>';
}

function pane(title, extra, body) {
  return '<section class="panel"><div class="panel-head"><h2>' + esc(title) + '</h2>' + extra + '</div>' + body + '</section>';
}

function isDone(action) {
  return ['已完成', '已闭环', '完成', '已核销'].includes(action.status);
}

function emptyRow(n, msg) {
  return '<tr><td class="empty" colspan="' + n + '">' + esc(msg) + '</td></tr>';
}

function table(headers, rows) {
  return '<div class="table-wrap"><table><thead><tr>' + headers.map(s => '<th>' + esc(s) + '</th>').join('') + '</tr></thead><tbody>' + rows + '</tbody></table></div>';
}

function tabs(items, value) {
  return '<div class="tabs">' + items.map(t =>
    '<button class="tab ' + (value === t ? 'selected' : '') + '" aria-pressed="' + (value === t) + '" data-cmd="tab" data-id="' + esc(t) + '">' + esc(t) + '</button>'
  ).join('') + '</div>';
}

function searchBox(ph, q) {
  return '<label class="search"><input data-search aria-label="' + esc(ph) + '" placeholder="' + esc(ph) + '" type="search" value="' + esc(q) + '"></label>';
}

function searchable(query, ...parts) {
  const s = parts.filter(Boolean).join(' ').toLocaleLowerCase();
  return query.trim().toLocaleLowerCase().split(/\s+/).every(p => s.includes(p));
}

function actionRow(a) {
  const done = isDone(a);
  return '<div class="list-row"><button class="check-box ' + (done ? 'yes' : '') + '" data-cmd="action-toggle" data-id="' + esc(a.id) + '" aria-label="' + esc((done ? '重新打开' : '完成') + '：' + a.title) + '">' + (done ? '✓' : '') + '</button>' +
    '<button class="copy" data-cmd="action-detail" data-id="' + esc(a.id) + '"><strong>' + esc(a.title) + '</strong><span class="meta">' + esc(a.role || '招聘跟进') + '　' + esc(a.due ? '截至 ' + a.due : a.status || '待跟进') + '</span></button></div>';
}

function actionOrder(actions) {
  return actions.slice().sort((a, b) => Number(isDone(a)) - Number(isDone(b)) || ((a.due || '9999').localeCompare(b.due || '9999')));
}

function dueLabel(date) {
  if (!date) return '';
  const now = day();
  if (date < now) return '跟进日已过 · ' + date;
  return date === now ? '今天跟进' : '计划 ' + date;
}

function openCase(c) {
  return !/未通过|淘汰|已退出|已入职|已关闭|已放弃|放弃入职/.test(c.stage || '');
}

function dueCases() {
  return ds.cases.filter(c => c.due && openCase(c)).sort((a, b) => a.due.localeCompare(b.due));
}

function followUpQueue(actions) {
  const items = [...actions.map(row => ({row, type: 'action'})), ...dueCases().map(row => ({row, type: 'case'}))];
  return items.sort((a, b) => (a.row.due || '9999').localeCompare(b.row.due || '9999'));
}

function followUpItem(item) {
  if (item.type === 'action') return actionRow(item.row);
  const c = item.row;
  return '<div class="list-row"><i class="dot" style="margin:8px 4px"></i><button class="copy" data-cmd="case-detail" data-id="' + esc(c.id) + '"><strong>' + esc(c.name) + ' · ' + esc(c.next || '联系候选人') + '</strong><span class="meta">' + esc(dueLabel(c.due)) + '　' + esc(c.role) + '</span></button></div>';
}

function funnelSnapshot() {
  const total = ds.cases.length;
  const count = re => ds.cases.filter(c => re.test(c.stage || '')).length;
  const interviewing = count(/一面|复试|二面|终面|录用|Offer|已入职/);
  const advanced = count(/复试|二面|终面|录用|Offer|已入职/);
  const offered = count(/录用审批|Offer|已入职/);
  const hired = count(/已入职|Offer 已签回/);
  const pct = (a, b) => b ? Math.round((a / b) * 100) + '%' : '—';
  return [
    {label: '在库候选人', num: total, sub: '全流程样本'},
    {label: '进入面试', num: interviewing, sub: '占比 ' + pct(interviewing, total)},
    {label: '推进至复/终面', num: advanced, sub: '面推比 ' + pct(advanced, interviewing)},
    {label: '审批 / Offer', num: offered, sub: '转化 ' + pct(offered, advanced)},
    {label: '签回 / 已入职', num: hired, sub: '闭环 ' + pct(hired, offered)}
  ];
}

function homeView() {
  const pack = activePack();
  const ws = pack.workspace || {};
  const g = goals();
  const total = g.reduce((s, r) => s + r.target, 0);
  const staff = g.map(r => ds.checks[r.key]?.hired);
  const complete = g.length > 0 && staff.every(n => Number.isInteger(n));
  const hiredSum = staff.reduce((s, x) => s + (Number.isInteger(x) ? x : 0), 0);
  const waiting = actionOrder(ds.actions.filter(a => !isDone(a)));
  const queue = followUpQueue(waiting);
  const periodLabel = ws.period?.label || '当前周期';

  const hero = '<section class="hero" aria-label="周期入职目标"><div class="hero-left">' +
    '<div class="hero-top">' + esc(ws.period?.title || '周期入职目标') + ' <span class="period">' + esc(periodLabel) + '</span></div>' +
    '<div class="hero-num"><strong>' + total + '</strong><span>人</span></div>' +
    '<div class="hero-meta">' + (complete ? '已核对到岗合计 ' + hiredSum + ' 人' : '已核对到岗 ' + hiredSum + ' 人 · 部分岗位待补核对') + '　' + command('nav', 'report', '查看对账', 'link-btn') + '</div></div>' +
    '<div class="hero-chart"><div class="chart-h">岗位目标分布 <small>每格 1 人</small></div>' +
    '<div class="segments" aria-hidden="true">' + g.map((r, i) => ('<i class="palette' + (i % 5) + '"></i>').repeat(r.target)).join('') + '</div>' +
    '<div class="legend">' + g.map((r, i) => '<button data-cmd="role-detail" data-id="' + esc(r.id) + '"><i class="swatch palette' + (i % 5) + '"></i>' + esc(goalLabel(r)) + ' ' + r.target + ' 人</button>').join('') + '</div></div></section>';

  const funnel = '<section class="panel stack"><div class="panel-head"><h2>实时招聘漏斗</h2>' + command('nav', 'lifecycle', '打开全流程招聘引擎 →', 'link-btn') + '</div><div class="funnel-bar">' +
    funnelSnapshot().map(s => '<div class="funnel-step"><small>' + esc(s.label) + '</small><strong>' + s.num + '</strong><span>' + esc(s.sub) + '</span></div>').join('') +
    '</div></section>';

  const highlights = Array.isArray(ws.highlights) ? ws.highlights : [];
  const changes = highlights.map(item =>
    '<button class="timeline-row" data-cmd="source-detail" data-id="' + esc(item.sourceId || '') + '"><time>' + esc(item.date) + '</time><span><strong>' + esc(item.title) + '</strong><small>' + esc(item.note) + '</small></span></button>'
  ).join('') || '<p class="empty">暂无业务动态记录</p>';

  const stats = '<section class="panel stack"><div class="panel-head"><h2>阶段招聘复盘</h2><span class="meta">按各期复盘口径统计</span></div><div class="history-stats">' +
    (pack.stats || []).map(s => '<div><span class="meta">' + esc(s.period) + '</span><div><strong>' + esc(s.value) + '</strong> ' + esc(s.unit) + ' · ' + esc(s.title) + '</div><p>' + esc(s.detail) + '</p>' +
      (s.sources?.[0] ? command('source-detail', s.sources[0], '复盘依据', 'link-btn') : '') + '</div>').join('') + '</div></section>';

  const subTitle = (ws.subtitle || '产研招聘跟进与交付记录') + '　/　资料核至 ' + esc(pack.asOf);
  return head(ws.productName || '招聘 BP 工作台', subTitle, command('nav', 'lifecycle', '✦ 全流程招聘', 'btn') + command('action-new', '', '＋ 记跟进', 'btn primary')) +
    hero + funnel +
    '<div class="overview-grid">' +
      pane('优先跟进', command('nav', 'actions', '全部 ' + queue.length + ' 件', 'link-btn'), queue.slice(0, 4).map(followUpItem).join('') || '<p class="empty">当前事项均已完成</p>') +
      pane('最近业务变化', command('nav', 'roles', '查看岗位', 'link-btn'), changes) +
    '</div>' +
    '<section class="panel stack"><div class="panel-head"><h2>个人岗位交付</h2><span class="meta">截至各岗位最近一次对账</span></div>' +
    table(['岗位', '周期目标', 'Offer 已发', 'Offer 签回', '实际入职', '入职缺口'], g.map(r => {
      const c = ds.checks[r.key] || {};
      return '<tr><td>' + command('role-detail', r.id, goalLabel(r), 'table-link') + '</td><td class="num">' + r.target + '</td>' +
        ['issued', 'signed', 'hired'].map(k => '<td>' + esc(c[k] ?? '待核') + '</td>').join('') +
        '<td>' + esc(c.hired == null ? '待核' : Math.max(0, r.target - c.hired)) + '</td></tr>';
    }).join('')) + '</section>' + stats;
}

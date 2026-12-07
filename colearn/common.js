// 精油側寫共學｜共用設定
// 後台網址（Google Apps Script 網頁應用程式）。空字串＝本機測試模式（資料只存在這台瀏覽器）。
const API_URL = 'https://script.google.com/macros/s/AKfycbwTRsSBmWgFqi-Bgve8_gPFLMWMtfEQ6Mcyo2pdlSXbAZ2M1fdGXLBYgln6gAAp4rzL/exec';

// 共學用的油名清單（管理頁輸入時的建議選項，跟培訓那 48 支同名；也可以自己打別的）
const OIL_NAMES = ['乳香', '大西洋雪松', '大馬士革玫瑰', '安息香', '完全依蘭', '小茴香', '小豆蔻', '山雞椒', '岩蘭草', '廣藿香', '德國洋甘菊', '快樂鼠尾草', '摩洛哥茉莉', '月桂', '杜松果', '橙花', '檸檬', '檸檬香茅', '歐洲赤松', '沒藥', '波旁天竺葵', '澳洲尤加利', '牛膝草', '玫瑰草', '甜橙', '甜茴香', '百里酚百里香', '真正薰衣草', '穗甘松', '絲柏', '維吉尼亞雪松', '義大利永久花', '肉豆蔻', '胡椒薄荷', '芫荽籽', '苦橙葉', '茶樹', '葡萄柚', '薑', '藏茴香', '西伯利亞冷杉', '西洋蓍草', '桉油醇迷迭香', '錫蘭肉桂', '香蜂草', '香檸檬', '甜馬鬱蘭', '黑雲杉'];

// 精油統計（成員頁「共學統計」與管理頁共用；done＝已經辦過的場次）
function oilStatsHtml(done) {
  const cnt = {};
  done.forEach(s => (s.cases || []).forEach(c => (c.oils || []).forEach(o => { if (o) cnt[o] = (cnt[o] || 0) + 1; })));
  const used = OIL_NAMES.filter(o => cnt[o]);
  const unused = OIL_NAMES.filter(o => !cnt[o]);
  const extra = Object.keys(cnt).filter(o => !OIL_NAMES.includes(o));
  const max = Math.max(1, ...Object.values(cnt));
  const rank = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a] || a.localeCompare(b, 'zh-Hant'));
  return `<h3>到目前為止</h3><p>一共辦了 <b>${done.length}</b> 場共學；48 支精油已經出場 <b>${used.length}</b> 支，還有 <b>${unused.length}</b> 支沒被抽到。</p>` +
    `<h3>還沒被抽到的油（${unused.length} 支）</h3><p>${unused.length ? unused.map(esc).join('、') : '全部都出場過了！'}</p>` +
    (extra.length ? `<h3>誤入歧途的新夥伴（不在 48 支清單裡，${extra.length} 支）</h3><p>${extra.map(o => `${esc(o)}（${cnt[o]} 次）`).join('、')}</p>` : '') +
    `<details><summary><b>每支油的出場次數</b>（點開看全部）</summary><ul class="dl">` +
    rank.map(o => `<li><span>${esc(o)}${OIL_NAMES.includes(o) ? '' : ' <small class="muted">清單外</small>'}</span><span style="display:flex;align-items:center;gap:8px;min-width:45%"><span style="flex:1;background:#E9E1D3;border-radius:4px;height:10px"><span style="display:block;height:10px;border-radius:4px;background:#A8442E;width:${Math.round(cnt[o] / max * 100)}%"></span></span>${cnt[o]} 次（${Math.round(cnt[o] / Math.max(1, done.length) * 100)}% 場次）</span></li>`).join('') +
    `</ul></details>`;
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function md(iso) { const [y, m, d] = iso.split('-'); return `${+m}/${+d}`; }
function ymd(iso) { const [y, m, d] = iso.split('-'); return `${y}/${+m}/${+d}`; }
function weekday(iso) { return '日一二三四五六'[new Date(iso + 'T12:00:00+08:00').getUTCDay()]; }
function hhmm(t) {
  const d = new Date(t + 8 * 3600 * 1000);
  return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0');
}
function safeUrl(u) { return /^https:\/\//.test(u || '') ? u : ''; }

async function api(body) {
  if (!API_URL) return mockApi(body);
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error('連線失敗（' + res.status + '）');
  return res.json();
}

// ---- 本機測試模式：模擬後台（規則用同一份 core.js），資料存在這台瀏覽器 ----
function mockApi(r) {
  const get = (k, d) => JSON.parse(localStorage.getItem(k) || d);
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const ACTIVE = ['小馨子', '寰兒', 'Irene', '玥泫', '欣妤', '復生', '寶妹', '孟含', '詩涵', '葵', '香君', 'Rosa', '南瓜'].concat(get('cl_mock_extra', '[]'));
  const LEFT = ['怡君', '妍晞', 'vina', '偲維', 'Rose'];
  const NAMES = ACTIVE.concat(LEFT);
  // 測試模式的輪值表（正式版在試算表「輪值」分頁）
  const ROSTER = get('cl_mock_roster', JSON.stringify([{ month: '2026-12', name: '復生' }, { month: '2027-01', name: '詩涵' }, { month: '2027-02', name: 'Rosa', line: 'Rui' }, { month: '2027-03', name: '孟含' }]));
  const dutyShow = x => x ? { month: x.month, name: x.name || x.line } : null;
  const pins = get('cl_mock_pins', '{}');
  const sessions = get('cl_mock_sessions', '[]');
  const signins = get('cl_mock_signins', '[]');
  const overrides = get('cl_mock_overrides', '[]');
  const homework = get('cl_mock_homework', '[]');
  const certs = get('cl_mock_certs', '{}');
  const hwOpen = localStorage.getItem('cl_mock_hwopen') !== 'no';
  const statusOf = () => { const o = {}; sessions.forEach(s => { o[s.id] = CL.sessionStatus(s, NAMES, signins, overrides, homework); }); return o; };
  const view = name => {
    const st = statusOf(); const sum = CL.memberSummary(name, sessions, st);
    return { ok: true, sessions, mine: Object.fromEntries(sessions.map(s => [s.id, st[s.id].people[name]])),
      summary: { start: sum.start, deadline: sum.deadline, count: sum.count, need: sum.need }, homework, hwOpen, now: Date.now(),
      certs: certs[name] ? { [name]: certs[name] } : {}, names: [name], counts: { [name]: { count: sum.count, start: sum.start, deadline: sum.deadline } }, duty: CL.dutyMonths(ROSTER, name, Date.now()) }; // 只給本人（同後台）
  };
  if (['stats', 'saveSession', 'override', 'photo', 'certSaveT', 'certConfirm', 'hwGetT', 'rosterSave', 'memberAdd'].includes(r.action)) {
    if (r.key !== 'test') return { ok: false, error: 'key' };
    if (r.action === 'rosterSave') { const rows = (r.roster || []).map(x => ({ month: x.month, name: x.name || '', line: x.line || '' })); if (rows.some(x => !/^\d{4}-\d{2}$/.test(x.month) || (x.name && !NAMES.includes(x.name)))) return { ok: false, error: 'roster' }; put('cl_mock_roster', rows); return { ok: true, roster: rows }; }
    if (r.action === 'memberAdd') { const n = String(r.name || '').trim(); if (!n) return { ok: false, error: 'name' }; if (NAMES.includes(n)) return { ok: false, error: 'exists' }; put('cl_mock_extra', get('cl_mock_extra', '[]').concat([n])); return { ok: true }; }
    if (r.action === 'saveSession') {
      const x = r.session; const id = x.id || ('S' + x.date.replace(/-/g, '') + x.start.replace(':', ''));
      const i = sessions.findIndex(s => s.id === id); const row = { ...(i >= 0 ? sessions[i] : {}), ...x, id, code: i >= 0 ? sessions[i].code : String(Math.floor(1000 + Math.random() * 9000)) };
      if (i >= 0) sessions[i] = row; else sessions.push(row);
      put('cl_mock_sessions', sessions); return { ok: true, id, code: row.code };
    }
    if (r.action === 'hwGetT') { const h = homework.find(x => x.id === r.id); return h ? { ok: true, filename: h.file, mime: h.mime, data: h.data } : { ok: false, error: 'file' }; }
    if (r.action === 'certSaveT' || r.action === 'certConfirm') { certs[r.name] = { data: r.action === 'certSaveT' ? r.data : (certs[r.name] || {}).data || {}, status: '已確認', time: '今天' }; put('cl_mock_certs', certs); return { ok: true, certs }; }
    if (r.action === 'photo') { const x = sessions.find(s => s.id === r.sid); x.photoDone = !r.clear; x.photoNames = r.clear ? [] : r.names; put('cl_mock_sessions', sessions); return { ok: true }; }
    if (r.action === 'override') { overrides.push({ sid: r.sid, name: r.name, result: r.result, reason: r.reason }); put('cl_mock_overrides', overrides); return { ok: true }; }
    return { ok: true, names: NAMES, members: NAMES.map(n => ({ name: n, term: LEFT.includes(n) ? '第一、二期' : '第四期', left: LEFT.includes(n) })), sessions, signins, overrides, homework, hwOpen, certs, roster: ROSTER };
  }
  const liveNow = () => sessions.filter(s => { const w = CL.window(s); return Date.now() >= w.open && Date.now() <= w.close; });
  if (r.action === 'today') {
    const next = sessions.filter(s => CL.window(s).open > Date.now()).sort((a, b) => (a.date + a.start < b.date + b.start ? -1 : 1))[0];
    return { ok: true, names: ACTIVE, live: liveNow().map(s => ({ id: s.id, date: s.date, start: s.start, lead: s.lead, cases: s.cases })), next: next || null };
  }
  if (r.action === 'quickSign') {
    if (!NAMES.includes(r.name)) return { ok: false, error: 'name' };
    const live = liveNow(); if (!live.length) return { ok: false, error: 'nolive' };
    const s = live.find(x => x.code === String(r.code)); if (!s) return { ok: false, error: 'code' };
    if (r.device && signins.some(x => x.sid === s.id && x.device === r.device && x.name !== r.name)) return { ok: false, error: 'device' };
    if (!signins.some(x => x.sid === s.id && x.name === r.name)) { signins.push({ sid: s.id, name: r.name, t: Date.now(), device: r.device }); put('cl_mock_signins', signins); }
    const st = statusOf(); const sum = CL.memberSummary(r.name, sessions, st);
    return { ok: true, session: s, status: st[s.id].people[r.name], summary: { start: sum.start, deadline: sum.deadline, count: sum.count, need: sum.need } };
  }
  if (r.action === 'overview') { const cur = CL.monthOf(Date.now()); return { ok: true, sessions: sessions.map(s => ({ date: s.date, start: s.start, lead: s.lead, cases: s.cases })), dutyNow: dutyShow(CL.dutyOf(ROSTER, cur)), dutyNext: dutyShow(CL.dutyOf(ROSTER, CL.nextMonth(cur))) }; }
  if (r.action === 'roster') return { ok: true, students: ACTIVE.map(n => ({ name: n, claimed: !!pins[n] })) };
  if (!NAMES.includes(r.name)) return { ok: false, error: 'name' };
  if (!/^\d{4}$/.test(r.pin || '')) return { ok: false, error: 'pinformat' };
  if (r.action === 'claim') { if (pins[r.name]) return { ok: false, error: 'claimed' }; pins[r.name] = r.pin; put('cl_mock_pins', pins); return { ok: true }; }
  if (!pins[r.name]) return { ok: false, error: 'unclaimed' };
  if (pins[r.name] !== r.pin) return { ok: false, error: 'pin' };
  if (r.action === 'login' || r.action === 'mine') return view(r.name);
  if (r.action === 'certSave') { const old = (certs[r.name] || {}).data || {}; certs[r.name] = { data: { ...r.data, cases: old.cases || 0, stories: old.stories || 0 }, status: '本人填寫', time: '今天' }; put('cl_mock_certs', certs); return view(r.name); }
  if (r.action === 'hostSave') { // 測試模式：主持人自己填（規則同後台）
    const x = r.session || {}; const today = new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
    if (x.date < today) return { ok: false, error: 'past' };
    if (!['10:00', '20:00'].includes(x.start)) return { ok: false, error: 'slot' };
    if (!CL.dutyMonths(ROSTER, r.name, Date.now()).includes(String(x.date).slice(0, 7))) return { ok: false, error: 'notduty' };
    const cases = (x.cases || []).filter(c => (c.oils || []).some(Boolean)).slice(0, 2); if (!cases.length) return { ok: false, error: 'nooil' };
    let old = x.id ? sessions.find(s => s.id === x.id) : null; if (x.id && (!old || old.old || old.lead !== r.name)) return { ok: false, error: 'notmine' };
    const id = old ? old.id : 'S' + x.date.replace(/-/g, '') + x.start.replace(':', '');
    const clash = sessions.find(s => s.id === id && s !== old); if (clash && clash.lead !== r.name) return { ok: false, error: 'taken' };
    const row = { ...(old || clash || {}), id, date: x.date, start: x.start, lead: r.name, cases, code: (old || clash || {}).code || String(Math.floor(1000 + Math.random() * 9000)) };
    const i = sessions.findIndex(s => s.id === id); if (i >= 0) sessions[i] = row; else sessions.push(row);
    put('cl_mock_sessions', sessions); return { ...view(r.name), saved: id };
  }
  if (r.action === 'signin') {
    const s = sessions.find(x => x.id === r.sid); if (!s) return { ok: false, error: 'session' };
    const w = CL.window(s), now = Date.now();
    if (now < w.open) return { ok: false, error: 'notyet' };
    if (now > w.close) return { ok: false, error: 'closed' };
    if (!signins.some(x => x.sid === s.id && x.name === r.name)) { signins.push({ sid: s.id, name: r.name, t: now }); put('cl_mock_signins', signins); }
    return view(r.name);
  }
  if (r.action === 'hwUpload') {
    if (!hwOpen) return { ok: false, error: 'hwclosed' };
    homework.push({ sid: r.sid, name: r.name, file: r.filename, id: 'f' + Date.now(), t: Date.now(), data: r.data, mime: r.mime });
    put('cl_mock_homework', homework); return view(r.name);
  }
  if (r.action === 'hwGet') { const h = homework.find(x => x.id === r.id); return h ? { ok: true, filename: h.file, mime: h.mime, data: h.data } : { ok: false, error: 'file' }; }
  return { ok: false, error: 'action' };
}

// 場次標題＝這場的主題＝三支油（根源｜過程｜現況），兩個個案就兩組（2026-12-06 Molly 決定）
function sessTitle(s) {
  const cs = (s.cases || []).filter(c => (c.oils || []).some(Boolean));
  return cs.length ? cs.map(c => ['根源', '過程', '現況'].map((t, k) => t + ' ' + (c.oils[k] || '－')).join('｜')).join('；') : '（還沒填這場的油）';
}
// 標題的畫面版：一個個案一行，兩個個案就上下兩行（2026-12-06 Molly 決定）
function sessTitleHtml(s) {
  const cs = (s.cases || []).filter(c => (c.oils || []).some(Boolean));
  if (!cs.length) return '（還沒填這場的油）';
  return cs.map((c, i) => (cs.length > 1 ? `<span class="case-no">個案 ${i + 1}</span>` : '') + esc(['根源', '過程', '現況'].map((t, k) => t + ' ' + (c.oils[k] || '－')).join('｜'))).join('<br>');
}

// 回放還有效嗎（有填截止日就看日期；沒填就一直顯示）
function replayOpen(s) { if (!s.replayUntil) return true; const today = new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10); return today <= s.replayUntil; }

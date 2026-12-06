// 2026 精油側寫培訓｜學員專區共用設定
// 後台網址（Google Apps Script 網頁應用程式）。空字串＝本機測試模式（資料只存在這台瀏覽器）。
const API_URL = 'https://script.google.com/macros/s/AKfycbzEkFLR0-CD8u9pTHLzwaxZSVYb9EQOGz3f7WTWS8RWsPzYDxv-wzIT-VrtSau0-kH3wg/exec';

const SESSIONS = [
  { key: '第1堂', wed: '2026-11-18', sat: '2026-11-21', modes: ['實體', '線上'] },
  { key: '第2堂', wed: '2026-11-25', sat: '2026-11-28', modes: ['實體', '線上'] },
  { key: '第3堂', wed: '2026-12-02', sat: '2026-12-05', modes: ['實體', '線上'] },
  { key: '第4堂', wed: '2026-12-09', sat: '2026-12-12', modes: ['實體', '線上'], suggest: '實體',
    note: '這堂會在現場抽精油，建議到教室上課；真的不方便到場，也可以選線上。',
    // 植物油 100ml 選擇（2026-12-06 Molly 決定；週三週六班一律 12/8（二）晚上 8 點截止，Molly 週三下午把油帶過去）
    oils: [
      { v: '自備', t: '自備', sub: '自己帶 100ml 植物油' },
      { v: '普羅芳頂級複方基底油', t: '普羅芳 頂級複方基底油', sub: '100ml 附壓頭・65 折 832 元', ing: '成分：杏桃核仁油、向日葵油、玫瑰果油（有機）', order: true, img: 'img/oil-massage-100ml.jpg' },
      { v: '普羅芳甜杏仁油', t: '普羅芳 有機甜杏仁油', sub: '100ml 附壓頭・65 折 767 元', order: true, img: 'img/oil-sweet-almond-100ml.jpg' },
      { v: '老師提供', t: '老師提供', sub: 'NewMood 甜杏仁油分裝・容器與耗材費另計' },
    ],
    oilOrderBy: '2026-12-08T20:00:00+08:00' },
  { key: '成果發表會', wed: '2027-01-06', sat: '2027-01-09', modes: ['實體'],
    noReplay: true, both: true,
    note: '週三、週六兩場，能來的話盡量來，也歡迎兩場都參加；到場的同學都會分享自己的精油側寫體驗。成果發表會有同學的個人分享，為了保護大家的隱私，只有實體，不開 Google Meet，也不錄影、沒有回放。無法到場的同學請選「請假」。' },
];

function md(iso) { const [, m, d] = iso.split('-'); return `${+m}/${+d}`; }
function todayISO() {
  const t = new Date(Date.now() + 8 * 3600 * 1000); // 台灣時間
  return t.toISOString().slice(0, 10);
}
// 這週對應的堂次：週六上課日還沒過的第一堂
function currentIndex() {
  const t = todayISO();
  const i = SESSIONS.findIndex(s => s.sat >= t);
  return i < 0 ? SESSIONS.length - 1 : i;
}
// 截止：上課前一天晚上 8 點（台灣時間）；兩場都參加照週三截止；請假跟週六同一個截止時間
function deadlineOf(s, day) {
  const iso = (day === '週三' || day === '兩場') ? s.wed : s.sat;
  return new Date(iso + 'T20:00:00+08:00').getTime() - 24 * 3600 * 1000;
}
function deadlineText(s, day) {
  const d = new Date(deadlineOf(s, day) + 8 * 3600 * 1000);
  const w = '日一二三四五六'[d.getUTCDay()];
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}（${w}）晚上 8 點`;
}
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// 學習保證書（改內容時，version 要跟後台 AGREE_VERSION 一起換，大家會被要求重新同意）
const AGREEMENT = {
  version: 'v1',
  title: '學習保證書',
  notice: ['課程內所有文字皆為張珮嫚講師本人撰寫／編輯，請勿隨意拷貝、側錄，請尊重作者的著作權。', '抄襲他人著作，可能構成著作財產權（重製、改作、編輯等權）之侵害，須負著作權法第6、7章之民、刑事責任。'],
  intro: '本人參加「2026 精油側寫培訓」（講師：張珮嫚老師），下載講義前承諾：',
  items: [
    '課程講義、投影片與上課內容，僅供本人學習使用。',
    '上課錄影回放僅供本人學習使用，不側錄、不公開，也不分享或傳閱給他人。',
    '不轉傳、不複製、不公開上傳，也不提供給沒有參加課程的人。',
    '不把講義內容改成自己的課程、文章或商品對外使用。',
    '課堂上同學分享的個案與個人故事，不對外透露。',
    '我了解講義印有我的名字，若外流可以追溯來源；如有違反，願意負相關責任。',
  ],
};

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

// ---- 本機測試模式：模擬後台，資料存在這台瀏覽器 ----
function mockApi(r) {
  const get = (k, d) => JSON.parse(localStorage.getItem(k) || d);
  const STUDENTS = ['測試學員A', '測試學員B', '測試學員C'];
  const rows = get('mock_rows', '[]');
  const pins = get('mock_pins', '{}');
  const handouts = n => [{ id: 'h1-' + n, session: '第1堂', title: '構面與單方精油', size: 1 }, { id: '', session: '第2堂', title: '精油側寫講義（二）', locked: true, opens: '11/24（二）早上 8 點' }];
  const latest = () => {
    const m = {};
    rows.forEach(x => { (m[x.name] = m[x.name] || {})[x.session] = { day: x.day, mode: x.mode, note: x.note, time: x.time }; });
    return m;
  };
  if (r.action === 'stats') return r.key === 'test' ? { ok: true, students: STUDENTS, latest: latest() } : { ok: false, error: 'key' };
  if (r.action === 'roster') return { ok: true, students: STUDENTS.map(n => ({ name: n, claimed: !!pins[n] })) };
  if (!STUDENTS.includes(r.name)) return { ok: false, error: 'name' };
  if (!/^\d{4}$/.test(r.pin || '')) return { ok: false, error: 'pinformat' };
  if (r.action === 'claim') {
    if (pins[r.name]) return { ok: false, error: 'claimed' };
    pins[r.name] = r.pin; localStorage.setItem('mock_pins', JSON.stringify(pins)); return { ok: true };
  }
  if (!pins[r.name]) return { ok: false, error: 'unclaimed' };
  if (pins[r.name] !== r.pin) return { ok: false, error: 'pin' };
  if (r.action === 'login' || r.action === 'mine') return { ok: true, latest: latest()[r.name] || {}, handouts: handouts(r.name), agreed: !!get('mock_agree', '{}')[r.name] };
  if (r.action === 'agree') { if (!/^data:image\/png;base64,/.test(r.sig || '')) return { ok: false, error: 'sig' }; const a = get('mock_agree', '{}'); a[r.name] = r.sign; localStorage.setItem('mock_agree', JSON.stringify(a)); return { ok: true, agreed: true }; }
  if (r.action === 'submit') {
    const d = new Date();
    rows.push({ ...r, mode: r.day === '請假' ? '' : r.mode, time: `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` });
    localStorage.setItem('mock_rows', JSON.stringify(rows));
    return { ok: true, latest: latest()[r.name] || {}, handouts: handouts(r.name) };
  }
  if (r.action === 'download' && !get('mock_agree', '{}')[r.name]) return { ok: false, error: 'agree' };
  if (r.action === 'download') return { ok: true, filename: 'test.txt', mime: 'text/plain', data: btoa('test') };
  return { ok: false, error: 'action' };
}

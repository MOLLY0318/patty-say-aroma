// 精油側寫共學｜簽到與累積的計算規則（網頁、後台、測試共用同一份）
// 後台 Apps Script 也要貼一份一模一樣的（檔名 core.gs），改這裡就要一起改。
// 規則（Molly 2026-11-16、2026-12-06 確認）：
// - 一場成立＝準時簽到＋結束合照裡有他；遲到、合照沒有、整場沒到，交了作業（看過回放）也成立（2026-12-06 Molly 確認）
// - 遲到＝開始時間後超過 15 分鐘（提早簽到算到）；實際開場比預定晚時，以第一位簽到為準往後延
// - 合照名單確認前顯示「待合照確認」
// - 老師可以改判：準時／算次數／不算
// - 累積：從第一次共學算起，3 年內參加 24 次
var CL = {
  LATE_MIN: 15,
  NEED: 24,
  YEARS: 3,
  // 待確認：資料還不齊（例如截圖看不到簽到、要交作業），先不算，原因寫在 reason 給本人看（2026-12-06）
  RESULTS: ['準時', '算次數', '不算', '待確認'],

  // 某一場每位成員的狀態
  // session: {id, date, start, photoDone, photoNames: []}; signins: [{sid, name, t}]; overrides: [{sid, name, result, reason}]; homework: [{sid, name}]
  sessionStatus: function (session, names, signins, overrides, homework) {
    var mine = signins.filter(function (x) { return x.sid === session.id; });
    var firstT = null;
    var byName = {};
    mine.forEach(function (x) {
      if (firstT === null || x.t < firstT) firstT = x.t;
      if (!byName[x.name] || x.t < byName[x.name]) byName[x.name] = x.t;
    });
    var ov = {};
    overrides.forEach(function (x) { if (x.sid === session.id) ov[x.name] = x; });
    var hw = {};
    homework.forEach(function (x) { if (x.sid === session.id) hw[x.name] = true; });
    var startT = session.date && session.start ? new Date(session.date + 'T' + session.start + ':00+08:00').getTime() : null;
    var base = firstT === null ? null : (startT !== null && startT > firstT ? startT : firstT);
    var limit = base === null ? null : base + CL.LATE_MIN * 60000;
    var photoDone = !!session.photoDone;
    var inPhoto = {};
    (session.photoNames || []).forEach(function (n) { inPhoto[n] = true; });
    var out = {};
    names.forEach(function (n) {
      var t = byName[n];
      var s = { t: t === undefined ? null : t, late: false, homework: !!hw[n], inPhoto: !!inPhoto[n], override: ov[n] ? ov[n].result : '', reason: ov[n] ? (ov[n].reason || '') : '' };
      if (t !== undefined) s.late = t > limit;
      // 舊紀錄匯入：原因以「舊紀錄」開頭，標籤直接顯示原因的前段（例：舊紀錄・出席、舊紀錄・交作業）
      var oldRec = s.reason.indexOf('舊紀錄') === 0;
      if (s.override === '準時' || s.override === '算次數') { s.counts = true; s.label = oldRec ? s.reason.split('（')[0] : s.override + '（老師改判）'; }
      else if (s.override === '不算') { s.counts = false; s.label = '不算（老師改判）'; }
      else if (s.override === '待確認') { s.counts = false; s.label = '待確認'; }
      else if (t !== undefined && !s.late && photoDone && inPhoto[n]) { s.counts = true; s.label = '準時'; }
      else {
        // 沒有「準時＋在合照」：交了作業（看過回放）就成立
        var why = t === undefined ? (inPhoto[n] ? '在合照但沒簽到' : '未出席')
          : !photoDone ? (s.late ? '遲到・待合照確認' : '待合照確認')
          : !inPhoto[n] ? (s.late ? '遲到・合照沒有' : '結束合照沒有在')
          : '遲到';
        if (s.homework) { s.counts = true; s.label = why === '待合照確認' ? '已交作業' : why.replace('・待合照確認', '') + '・已交作業'; }
        else if (why === '待合照確認' || why === '遲到・待合照確認') { s.counts = false; s.label = why; }
        else { s.counts = false; s.label = why + '・交作業才算'; }
      }
      s.attended = t !== undefined || s.counts;
      out[n] = s;
    });
    return { first: firstT, limit: limit, people: out };
  },

  // 一位成員的累積：起算日＝第一次有出席的那場；期限＝起算日＋3 年（不含當天）
  memberSummary: function (name, sessions, statusBySid) {
    var list = sessions.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : (a.start < b.start ? -1 : 1); })
      .map(function (s) { return { session: s, st: statusBySid[s.id].people[name] }; })
      .filter(function (x) { return x.st; });
    var firstAttended = list.filter(function (x) { return x.st.attended; })[0];
    if (!firstAttended) return { start: '', deadline: '', count: 0, need: CL.NEED, list: list };
    var start = firstAttended.session.date;
    var deadline = CL.addYears(start, CL.YEARS);
    var count = list.filter(function (x) { return x.st.counts && x.session.date < deadline; }).length;
    return { start: start, deadline: deadline, count: count, need: CL.NEED, list: list };
  },

  // ---- 證照考試門檻（老師 PDF 9 項；共學一項用 3 年 24 次，Molly 2026-12-06 決定）----
  HOME_UNITS: ['精油化學與毒性', '皮膚保養照護', '免疫與過敏', '消化系統專題', '女性專科', '睡眠探討', '臨終照護'],
  TALK_WAYS: ['老師開的心理師課程', '心理諮商與輔導學分班抵免', '其他'],
  CERT_ITEMS: [
    { key: 'basic', name: '芳香療法基石班' },
    { key: 'home', name: '居家應用實務（7 單元）' },
    { key: 'talk', name: '與人晤談的基礎技巧' },
    { key: 'initial', name: '精油側寫培訓・初訓' },
    { key: 'refresher', name: '精油側寫培訓・複訓' },
    { key: 'anatomy', name: '經驗解剖學（至少 2 單元）' },
    { key: 'colearn', name: '共學 3 年 24 次' },
    { key: 'cases', name: '個案報告（老師認可，30 個）' },
    { key: 'stories', name: '精油植物側寫故事（老師認可，20 個）' },
  ],
  // d：本人或老師填的資料；sum：這個人的共學累積（memberSummary 的結果）
  certProgress: function (d, sum) {
    d = d || {};
    var home = (d.home && d.home.units) || {};
    var homeN = CL.HOME_UNITS.filter(function (u) { return home[u]; }).length;
    var anat = (d.anatomy || []).filter(function (x) { return x && x.unit; });
    var cases = Number(d.cases) || 0, stories = Number(d.stories) || 0;
    var yr = function (x) { return x && x.year ? '（' + x.year + '）' : ''; };
    var items = {
      basic: { done: !!(d.basic && d.basic.done), text: d.basic && d.basic.done ? '✓' + yr(d.basic) : '－' },
      home: { done: homeN === CL.HOME_UNITS.length, text: homeN + ' / ' + CL.HOME_UNITS.length },
      talk: { done: !!(d.talk && d.talk.way), text: d.talk && d.talk.way ? '✓ ' + ({ '老師開的心理師課程': '心理師課', '心理諮商與輔導學分班抵免': '學分班抵免', '其他': '其他' }[d.talk.way] || d.talk.way) + yr(d.talk) : '－' },
      initial: { done: !!(d.initial && d.initial.done), text: d.initial && d.initial.done ? '✓' + yr(d.initial) : '－' },
      refresher: { done: !!(d.refresher && d.refresher.done), text: d.refresher && d.refresher.done ? '✓' + yr(d.refresher) : '－' },
      anatomy: { done: anat.length >= 2, text: anat.length + ' / 2' },
      colearn: { done: !!(sum && sum.count >= CL.NEED), text: sum ? sum.count + ' / ' + CL.NEED : '0 / ' + CL.NEED },
      cases: { done: cases >= 30, text: cases + ' / 30' },
      stories: { done: stories >= 20, text: stories + ' / 20' },
    };
    var doneN = CL.CERT_ITEMS.filter(function (it) { return items[it.key].done; }).length;
    return { items: items, doneN: doneN, all: doneN === CL.CERT_ITEMS.length };
  },

  // 期別與場次編號自動算（Molly 2026-12-06：期別不用填）：第一期從 2025 年 2 月開始，每半年一期（2～7 月、8～隔年 1 月）
  termOf: function (iso) {
    var p = iso.split('-'); var m = (Number(p[0]) - 2025) * 12 + (Number(p[1]) - 2);
    return m < 0 ? 0 : Math.floor(m / 6) + 1;
  },
  // 回傳 { 場次代號: '4-3' }：同一期照日期排第幾場
  sessionNos: function (sessions) {
    var out = {}, count = {};
    sessions.slice().sort(function (a, b) { return (a.date + a.start) < (b.date + b.start) ? -1 : 1; }).forEach(function (s) {
      var t = CL.termOf(s.date); count[t] = (count[t] || 0) + 1; out[s.id] = t + '-' + count[t];
    });
    return out;
  },

  // ---- 每月輪值（Molly 2026-12-07）：roster＝[{month:'2027-01', name:'詩涵', line:'LINE 名稱'}]
  // 輪值的人從前一個月 1 號起，到那個月結束，登入後看得到主領人區塊、可以填那個月的場次
  monthOf: function (ms) { return new Date(ms + 8 * 3600000).toISOString().slice(0, 7); },
  prevMonth: function (m) { var y = Number(m.slice(0, 4)), n = Number(m.slice(5, 7)) - 1; if (n < 1) { n = 12; y--; } return y + '-' + (n < 10 ? '0' : '') + n; },
  nextMonth: function (m) { var y = Number(m.slice(0, 4)), n = Number(m.slice(5, 7)) + 1; if (n > 12) { n = 1; y++; } return y + '-' + (n < 10 ? '0' : '') + n; },
  dutyMonths: function (roster, name, now) {
    var cur = CL.monthOf(now);
    return (roster || []).filter(function (r) { return r.name && r.name === name && (r.month === cur || CL.prevMonth(r.month) === cur); })
      .map(function (r) { return r.month; });
  },
  dutyOf: function (roster, month) { return (roster || []).filter(function (r) { return r.month === month; })[0] || null; },

  addYears: function (iso, y) {
    var p = iso.split('-');
    if (p[1] === '02' && p[2] === '29') return (Number(p[0]) + y) + '-03-01'; // 閏日起算，期限算到隔年 2/28 為止
    return (Number(p[0]) + y) + '-' + p[1] + '-' + p[2];
  },

  // 簽到開放時段：開始前 1 小時到開始後 4 小時（台灣時間）
  window: function (session) {
    var start = new Date(session.date + 'T' + session.start + ':00+08:00').getTime();
    return { open: start - 60 * 60000, close: start + 4 * 60 * 60000, start: start };
  },
};
if (typeof module !== 'undefined') module.exports = CL;

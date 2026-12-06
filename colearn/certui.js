// 精油側寫共學｜證照進度表（成員頁、管理頁共用的畫面）
// 個案報告、植物側寫故事由老師判定通過幾個，只有管理頁能填（Molly 2026-12-06）
var CERT_SHORT = { basic: '基石班', home: '居家應用', talk: '晤談技巧', initial: '初訓', refresher: '複訓', anatomy: '經驗解剖', colearn: '共學', cases: '個案報告', stories: '側寫故事' };

function certTable(names, certs, counts, opts) {
  opts = opts || {};
  var head = '<tr><th>成員</th>' + CL.CERT_ITEMS.map(function (it) { return '<th title="' + esc(it.name) + '">' + CERT_SHORT[it.key] + '</th>'; }).join('') + '<th>狀態</th>' + (opts.teacher ? '<th></th>' : '') + '</tr>';
  return '<table class="overview cert">' + head + names.map(function (n) {
    var c = certs[n] || {};
    var p = CL.certProgress(c.data, counts[n]);
    var mine = opts.me === n;
    var status = !c.status ? '<span class="muted">還沒填</span>' : c.status === '已確認' ? '<span class="badge" style="background:#E3EFE3;color:#24502A">已確認</span>' : '<span class="badge">本人填寫</span>';
    return '<tr class="' + (mine ? 'me' : '') + '"><td><b>' + esc(n) + '</b>' + (p.all ? '<small class="ready">可報考證照</small>' : '<small class="muted">' + p.doneN + ' / 9 項</small>') + '</td>' +
      CL.CERT_ITEMS.map(function (it) { var x = p.items[it.key]; return '<td class="' + (x.done ? 'done' : '') + '">' + esc(x.text) + '</td>'; }).join('') +
      '<td>' + status + '</td>' +
      (opts.teacher ? '<td><button type="button" class="btn ghost" data-certedit="' + esc(n) + '">代填</button>' + (c.status === '本人填寫' ? ' <button type="button" class="btn" data-certok="' + esc(n) + '">確認</button>' : '') + '</td>' : '') + '</tr>';
  }).join('') + '</table>';
}

function certForm(d, opts) {
  d = d || {}; opts = opts || {};
  var yr = function (id, v) { return '<input type="text" inputmode="numeric" maxlength="4" placeholder="年份" class="yr" data-f="' + id + '" value="' + esc(v || '') + '">'; };
  var chk = function (id, on) { return '<input type="checkbox" data-f="' + id + '"' + (on ? ' checked' : '') + '>'; };
  var units = (d.home && d.home.units) || {};
  var anat = (d.anatomy || []).slice();
  while (anat.length < 3) anat.push({ unit: '', year: '' });
  var t = d.talk || {};
  return '<div class="cert-form">' +
    '<fieldset><legend>芳香療法基石班</legend><label class="cf">' + chk('basic.done', d.basic && d.basic.done) + ' 已完成</label>' + yr('basic.year', d.basic && d.basic.year) + '</fieldset>' +
    '<fieldset><legend>居家應用實務（7 單元，每個單元記年份）</legend>' + CL.HOME_UNITS.map(function (u) {
      var v = units[u]; return '<div class="cf-row"><label class="cf">' + chk('home|' + u, !!v) + ' ' + esc(u) + '</label>' + yr('home.year|' + u, v && v !== '✓' ? v : '') + '</div>';
    }).join('') + '</fieldset>' +
    '<fieldset><legend>與人晤談的基礎技巧</legend><select data-f="talk.way"><option value="">還沒有</option>' + CL.TALK_WAYS.map(function (w) { return '<option' + (t.way === w ? ' selected' : '') + '>' + esc(w) + '</option>'; }).join('') + '</select>' + yr('talk.year', t.year) +
      '<input type="text" maxlength="100" placeholder="備註（例如學分班名稱）" data-f="talk.note" value="' + esc(t.note || '') + '"></fieldset>' +
    '<fieldset><legend>精油側寫培訓</legend><div class="cf-row"><label class="cf">' + chk('initial.done', d.initial && d.initial.done) + ' 初訓</label>' + yr('initial.year', d.initial && d.initial.year) + '</div>' +
      '<div class="cf-row"><label class="cf">' + chk('refresher.done', d.refresher && d.refresher.done) + ' 複訓</label>' + yr('refresher.year', d.refresher && d.refresher.year) + '</div></fieldset>' +
    '<fieldset><legend>經驗解剖學（寫單元名稱＋年份，至少 2 個）</legend>' + anat.map(function (a, i) {
      return '<div class="cf-row"><input type="text" maxlength="30" placeholder="單元名稱" data-f="anat.unit|' + i + '" value="' + esc(a.unit || '') + '">' + yr('anat.year|' + i, a.year) + '</div>';
    }).join('') + '</fieldset>' +
    '<fieldset><legend>老師認可的數量</legend>' + (opts.teacher
      ? '<div class="cf-row">個案報告 <input type="number" min="0" max="999" class="yr" data-f="cases" value="' + (Number(d.cases) || 0) + '"> / 30</div><div class="cf-row">植物側寫故事 <input type="number" min="0" max="999" class="yr" data-f="stories" value="' + (Number(d.stories) || 0) + '"> / 20</div>'
      : '<p class="muted">個案報告 ' + (Number(d.cases) || 0) + ' / 30、植物側寫故事 ' + (Number(d.stories) || 0) + ' / 20（由老師判定後填入，自己不能改）</p>') + '</fieldset>' +
    '</div>';
}

function readCertForm(box) {
  var q = function (f) { return box.querySelector('[data-f="' + f + '"]'); };
  var v = function (f) { var e = q(f); return e ? e.value.trim() : ''; };
  var c = function (f) { var e = q(f); return !!(e && e.checked); };
  var units = {};
  CL.HOME_UNITS.forEach(function (u) { if (c('home|' + u)) units[u] = v('home.year|' + u) || '✓'; });
  var anat = [];
  box.querySelectorAll('[data-f^="anat.unit|"]').forEach(function (e) { var i = e.dataset.f.split('|')[1]; if (e.value.trim()) anat.push({ unit: e.value.trim(), year: v('anat.year|' + i) }); });
  return {
    basic: { done: c('basic.done'), year: v('basic.year') }, home: { units: units },
    talk: { way: v('talk.way'), year: v('talk.year'), note: v('talk.note') },
    initial: { done: c('initial.done'), year: v('initial.year') }, refresher: { done: c('refresher.done'), year: v('refresher.year') },
    anatomy: anat, cases: Number(v('cases')) || 0, stories: Number(v('stories')) || 0,
  };
}

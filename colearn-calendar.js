/* 行事曆的「精油側寫師線上共學」：自動讀共學系統已登記的場次（2026-12-29 Molly 決定）。
   只顯示今天以後的日期、時段與三支油主題，不顯示主領人。
   讀不到時，保留 calendar.html 裡標 data-colearn 的手動備用內容。
   網址要跟 colearn/common.js 的 API_URL 一樣。 */
(function () {
  var API = 'https://script.google.com/macros/s/AKfycbwTRsSBmWgFqi-Bgve8_gPFLMWMtfEQ6Mcyo2pdlSXbAZ2M1fdGXLBYgln6gAAp4rzL/exec';
  var note = document.querySelector('.cal-note');
  if (!note) return;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text; // 一律當純文字，避免系統裡的字被當成網頁語法
    return n;
  }
  function pad(n) { return ('0' + n).slice(-2); }

  function render(s) {
    var p = s.date.split('-').map(Number);
    var item = el('div', 'cal-item');
    item.setAttribute('data-colearn', 'auto');
    var date = el('div', 'cal-date');
    date.appendChild(el('div', 'day', String(p[2])));
    date.appendChild(el('div', 'weekday', '日一二三四五六'[new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay()]));
    var body = el('div', 'cal-body');
    body.appendChild(el('span', 'cal-tag', '精油側寫師線上共學'));
    body.appendChild(document.createTextNode(' '));
    body.appendChild(el('span', 'cal-tag cal-tag-internal', '內部訓練'));
    body.appendChild(el('div', 'cal-title', p[1] + ' 月線上共學'));
    var t = /^(\d{1,2}):(\d{2})$/.exec(s.start || '');
    if (t) body.appendChild(el('div', 'cal-time', pad(t[1]) + ':' + t[2] + '–' + pad((+t[1] + 2) % 24) + ':' + t[2])); // 每場固定兩小時
    var cases = (Array.isArray(s.cases) ? s.cases : []).map(function (c) { return (c && c.oils) || []; })
      .filter(function (o) { return o.some(Boolean); });
    var theme = el('div', 'cal-time', cases.length ? '本月主題（根源｜過程｜現況）' : '本月主題尚未公布');
    cases.forEach(function (o, i) {
      theme.appendChild(document.createElement('br'));
      theme.appendChild(document.createTextNode((cases.length > 1 ? '第' + '一二三四五'[i] + '組：' : '') +
        [0, 1, 2].map(function (k) { return o[k] || '－'; }).join('｜')));
    });
    body.appendChild(theme);
    item.appendChild(date);
    item.appendChild(body);
    return item;
  }

  function monthOf(h) {
    var m = h.textContent.match(/(\d{4})\s*年\s*(\d{1,2})\s*月/);
    return m ? m[1] + '-' + pad(m[2]) : '';
  }

  function place(s) {
    var ym = s.date.slice(0, 7), day = +s.date.slice(8), head = null, later = null;
    document.querySelectorAll('.cal-month-heading').forEach(function (h) {
      var m = monthOf(h);
      if (m === ym) head = h;
      else if (m > ym && !later) later = h;
    });
    if (!head) {
      head = el('div', 'cal-month-heading', +ym.slice(0, 4) + ' 年 ' + +ym.slice(5) + ' 月');
      note.parentNode.insertBefore(head, later || note);
    }
    head.style.display = '';
    var at = head.nextElementSibling;
    while (at && at !== note && !at.classList.contains('cal-month-heading')) {
      var d = at.querySelector('.cal-date .day');
      if (d && parseInt(d.textContent, 10) > day) break;
      at = at.nextElementSibling;
    }
    note.parentNode.insertBefore(render(s), at || note);
  }

  // 備用內容拿掉後，如果那個月沒有別的場次，月份標題也收起來
  function hideEmptyMonths() {
    document.querySelectorAll('.cal-month-heading').forEach(function (h) {
      var n = h.nextElementSibling, shown = false;
      while (n && n !== note && !n.classList.contains('cal-month-heading')) {
        if (n.classList.contains('cal-item') && n.style.display !== 'none') shown = true;
        n = n.nextElementSibling;
      }
      if (!shown) h.style.display = 'none';
    });
  }

  fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'overview' }) })
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(function (d) {
      if (!d || !d.ok || !Array.isArray(d.sessions)) throw new Error('共學資料格式不對');
      var today = new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
      var next = d.sessions.filter(function (s) { return s && /^\d{4}-\d{2}-\d{2}$/.test(s.date) && s.date >= today; })
        .sort(function (a, b) { return (a.date + a.start).localeCompare(b.date + b.start); });
      document.querySelectorAll('[data-colearn]').forEach(function (n) { n.remove(); });
      next.forEach(place);
      hideEmptyMonths();
    })
    .catch(function (e) { console.warn('共學場次沒讀到，先顯示備用內容：', e); });
})();

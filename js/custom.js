(function () {
  function arrangeNav() {
    var menus = document.getElementById('menus');
    if (!menus) return;
    var search = menus.querySelector('#search-button');
    var items = menus.querySelectorAll('.menus_items > .menus_item');
    if (search && items.length >= 1 && items[0].nextElementSibling !== search) {
      items[0].after(search);
    }
  }

  var GB_KEY = 'soritor_guestbook';
  function getMessageCount() {
    try {
      var raw = localStorage.getItem(GB_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.list)) return parsed.list.length;
      }
    } catch (e) {}
    return 0;
  }

  function renderProfileStats() {
    var links = [
      { text: '文章', href: '/archives/', count: true, key: 0 },
      { text: '分类', href: '/categories/', count: true, key: 2 },
      { text: '留言', href: '/message/', msgCount: true }
    ];
    document.querySelectorAll('.site-data').forEach(function (data) {
      var old = data.querySelectorAll('a');
      var nums = [];
      old.forEach(function (a) {
        var n = a.querySelector('.length-num');
        nums.push(n ? n.textContent.trim() : '');
      });
      data.innerHTML = links.map(function (item) {
        var num = item.msgCount ? getMessageCount() : (item.count ? (nums[item.key] || '0') : '');
        return '<a href="' + item.href + '"><div class="headline">' + item.text + '</div><div class="length-num">' + num + '</div></a>';
      }).join('');
    });
  }

  function renderCalendar() {
    var box = document.getElementById('calendar-card-body');
    if (!box) return;

    var now = new Date();
    var year = now.getFullYear();
    var month = now.getMonth();
    var day = now.getDate();
    var weekNames = ['日', '一', '二', '三', '四', '五', '六'];
    var firstDay = new Date(year, month, 1).getDay();
    var totalDays = new Date(year, month + 1, 0).getDate();
    var dayOfYear = Math.floor((now - new Date(year, 0, 0)) / 86400000);
    var yearStart = new Date(year, 0, 1);
    var week = Math.ceil(((now - yearStart) / 86400000 + yearStart.getDay() + 1) / 7);
    var weekCn = '周' + weekNames[now.getDay()];

    var cells = weekNames.map(function (name) {
      return '<span class="cal-head">' + name + '</span>';
    }).join('');
    for (var i = 0; i < firstDay; i++) cells += '<span></span>';
    for (var d = 1; d <= totalDays; d++) {
      cells += '<span class="' + (d === day ? 'today' : '') + '">' + d + '</span>';
    }

    var lunar = '农历：请按年份更新';
    var foot = '日历';
    if (year === 2026 && month === 11 && day === 13) {
      lunar = '丙午年 冬月廿五';
      foot = '9天后是冬至　07:23　17:14';
    }

    box.innerHTML =
      '<div class="cal-main">' +
        '<div class="cal-info">' +
          '<div class="cal-week">第' + week + '周 ' + weekCn + '</div>' +
          '<div class="cal-day">' + day + '</div>' +
          '<div class="cal-month">' + year + '年' + (month + 1) + '月 第' + dayOfYear + '天</div>' +
          '<div class="cal-lunar">' + lunar + '</div>' +
        '</div>' +
        '<div class="cal-grid">' + cells + '</div>' +
      '</div>' +
      '<div class="cal-foot"><span>' + foot + '</span></div>';
  }

  function renderGuestbook() {
    var box = document.getElementById('guestbook');
    if (!box) return;
    var KEY = 'soritor_guestbook';
    var store = { list: [] };
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.list)) store = parsed;
      }
    } catch (e) {}

    function save() {
      try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {}
    }
    function pad(n) { return n < 10 ? '0' + n : '' + n; }
    function fmt(ts) {
      var d = new Date(ts);
      return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
        ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    }
    function esc(s) {
      return String(s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    }

    function draw() {
      var profileMsgNum = document.querySelector('.site-data a[href="/message/"] .length-num');
      if (profileMsgNum) profileMsgNum.textContent = getMessageCount();
      var items = store.list.slice().sort(function (a, b) { return b.ts - a.ts; });
      var count = document.getElementById('gb-count');
      if (count) count.textContent = items.length;
      var listBox = document.getElementById('gb-list');
      if (!listBox) return;
      if (!items.length) {
        listBox.innerHTML = '<div class="gb-empty">还没有留言，来说第一句吧 ~</div>';
        return;
      }
      listBox.innerHTML = items.map(function (item, i) {
        var initial = (item.name || '匿').trim().charAt(0).toUpperCase();
        return '<div class="gb-item">' +
          '<div class="gb-avatar">' + esc(initial) + '</div>' +
          '<div class="gb-body">' +
            '<div class="gb-meta"><span class="gb-name">' + esc(item.name) + '</span>' +
            '<time class="gb-time">' + fmt(item.ts) + '</time></div>' +
            '<div class="gb-text">' + esc(item.text).replace(/\n/g, '<br>') + '</div>' +
          '</div>' +
          '<button type="button" class="gb-del" data-ts="' + item.ts + '" title="删除">×</button>' +
        '</div>';
      }).join('');
      listBox.querySelectorAll('.gb-del').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var ts = Number(btn.getAttribute('data-ts'));
          store.list = store.list.filter(function (x) { return x.ts !== ts; });
          save();
          draw();
        });
      });
    }

    box.innerHTML =
      '<div class="gb-wrap">' +
        '<div class="gb-form">' +
          '<div class="gb-form-title"><i class="fas fa-pen"></i> 写下留言</div>' +
          '<div class="gb-row"><input id="gb-name" type="text" maxlength="20" placeholder="你的名字"></div>' +
          '<div class="gb-row"><textarea id="gb-text" rows="4" maxlength="500" placeholder="想说的话..."></textarea></div>' +
          '<div class="gb-row gb-submit-row"><span class="gb-tip">留言仅保存在当前浏览器</span>' +
          '<button type="button" id="gb-submit"><i class="fas fa-paper-plane"></i> 发表</button></div>' +
        '</div>' +
        '<div class="gb-list-head"><i class="fas fa-comments"></i> 留言墙 <span id="gb-count">0</span></div>' +
        '<div id="gb-list"></div>' +
      '</div>';

    document.getElementById('gb-submit').addEventListener('click', function () {
      var nameEl = document.getElementById('gb-name');
      var textEl = document.getElementById('gb-text');
      var name = nameEl.value.trim() || '匿名';
      var text = textEl.value.trim();
      if (!text) { textEl.focus(); return; }
      store.list.push({ name: name, text: text, ts: Date.now() });
      save();
      textEl.value = '';
      draw();
    });

    draw();
  }

  function init() {
    arrangeNav();
    renderProfileStats();
    renderCalendar();
    renderGuestbook();
  }

  document.addEventListener('DOMContentLoaded', init);
  document.addEventListener('pjax:complete', init);
})();

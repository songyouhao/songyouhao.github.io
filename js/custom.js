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

  /* 以置顶卡片（个人目标）的自然高度为参照，同步三列小卡片高度 */
  function findTopCard() {
    var cards = document.querySelectorAll('#recent-posts .recent-post-item');
    for (var i = 0; i < cards.length; i++) {
      if (cards[i].querySelector('a.article-title[title="个人目标"]')) return cards[i];
    }
    return null;
  }

  function measureCard() {
    var top = findTopCard();
    if (!top) return;
    var h = Math.round(top.getBoundingClientRect().height);
    if (h > 40) document.documentElement.style.setProperty('--card-h', h + 'px');
  }

  function syncCardHeight() {
    measureCard();
    var top = findTopCard();
    if (!top) return;
    top.querySelectorAll('img').forEach(function (img) {
      if (!img.complete) img.addEventListener('load', measureCard, { once: true });
    });
  }

  /* 分页页（/page/2/ 等）补回首页的置顶卡片，保证每页版式与卡片尺寸一致 */
  var STICKY_KEY = 'soritor_sticky_card';
  var STICKY_TITLE = '个人目标';

  function injectSticky(html) {
    var box = document.querySelector('#recent-posts .recent-post-items');
    if (!box) return;
    var tpl = document.createElement('template');
    tpl.innerHTML = html;
    var node = tpl.content.firstElementChild;
    if (!node) return;
    box.insertBefore(document.importNode(node, true), box.firstChild);
    try { sessionStorage.setItem(STICKY_KEY, html); } catch (e) {}
    syncCardHeight();
  }

  function ensureStickyCard() {
    var box = document.querySelector('#recent-posts .recent-post-items');
    if (!box) return;
    var path = location.pathname.replace(/index\.html$/, '');
    if (!/^\/(page\/\d+\/)?$/.test(path)) return;
    if (box.querySelector('a.article-title[title="' + STICKY_TITLE + '"]')) {
      syncCardHeight();
      return;
    }
    var cached = null;
    try { cached = sessionStorage.getItem(STICKY_KEY); } catch (e) {}
    if (cached) { injectSticky(cached); return; }
    fetch('/').then(function (r) { return r.text(); }).then(function (text) {
      var doc = new DOMParser().parseFromString(text, 'text/html');
      var cards = doc.querySelectorAll('#recent-posts .recent-post-items > .recent-post-item');
      for (var i = 0; i < cards.length; i++) {
        if (cards[i].querySelector('a.article-title[title="' + STICKY_TITLE + '"]')) {
          injectSticky(cards[i].outerHTML);
          return;
        }
      }
    }).catch(function () {});
  }

  /* ===== 实时留言（Twikoo）配置 =====
   * 开通云端后端后，把拿到的 envId / 地址填进 TWIKOO_ENV，即可启用「所有人共享」的实时留言。
   * 腾讯云 CloudBase：填环境 ID，形如 'soritor-1a2b3c'；若是广州环境，再把 TWIKOO_REGION 设为 'ap-guangzhou'
   * Netlify / Vercel ：填完整地址，形如 'https://xxx.netlify.app'；TWIKOO_REGION 留空
   * 留空 '' 时继续使用本地留言板（仅当前浏览器可见，仅作演示）
   */
  var TWIKOO_ENV = '';
  var TWIKOO_REGION = '';
  var TWIKOO_JS = 'https://registry.npmmirror.com/twikoo/2.0.19/files/dist/twikoo.all.min.js';
  var twikooLoading = false;

  function loadTwikoo(cb) {
    if (window.twikoo) { cb(); return; }
    if (twikooLoading) return;
    twikooLoading = true;
    var s = document.createElement('script');
    s.src = TWIKOO_JS;
    s.onload = function () { cb(); };
    s.onerror = function () { twikooLoading = false; };
    document.head.appendChild(s);
  }

  function refreshTwikooCount() {
    if (!TWIKOO_ENV || !window.twikoo || typeof window.twikoo.getCommentsCount !== 'function') return;
    var url = location.origin + '/message/';
    window.twikoo.getCommentsCount({
      envId: TWIKOO_ENV,
      urls: [url],
      region: TWIKOO_REGION || undefined
    }).then(function (res) {
      var n = 0;
      if (res && res.length) n = Number(res[0].count) || 0;
      document.querySelectorAll('.site-data a[href="/message/"] .length-num').forEach(function (el) {
        el.textContent = n;
      });
    }).catch(function () {});
  }

  var GB_KEY = 'soritor_guestbook';
  function getMessageCount() {
    if (TWIKOO_ENV) return 0; // 云端模式：占位，随后由 refreshTwikooCount() 异步填入真实数量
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

    // 已配置 Twikoo 后端 → 启用云端实时留言（自带昵称/邮箱/网址/内容表单，邮箱不公开）
    if (TWIKOO_ENV) {
      box.innerHTML = '<div id="twikoo" style="max-width:760px;margin:0 auto;"></div>';
      loadTwikoo(function () {
        window.twikoo.init({
          envId: TWIKOO_ENV,
          el: '#twikoo',
          region: TWIKOO_REGION || undefined
        });
        refreshTwikooCount();
      });
      return;
    }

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

  function initWechatModal() {
    var links = document.querySelectorAll('a.social-icon[href="/images/wechat.jpg"]');
    if (!links.length) return;
    var overlay = document.getElementById('wechat-modal');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'wechat-modal';
      overlay.className = 'wechat-modal-overlay';
      overlay.innerHTML = '<div class="wechat-modal-card">' +
        '<button class="wechat-modal-close" type="button" aria-label="close">&times;</button>' +
        '<img src="/images/wechat.jpg" alt="wechat qrcode">' +
        '<div class="wechat-modal-caption">微信 · 扫码添加好友</div>' +
        '</div>';
      document.body.appendChild(overlay);
      overlay.addEventListener('click', function (e) {
        if (e.target === overlay || (e.target.className || '').indexOf('wechat-modal-close') > -1) {
          overlay.classList.remove('show');
        }
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') overlay.classList.remove('show');
      });
    }
    Array.prototype.forEach.call(links, function (link) {
      if (link.getAttribute('data-wx-bound')) return;
      link.setAttribute('data-wx-bound', '1');
      link.removeAttribute('target');
      link.addEventListener('click', function (e) {
        e.preventDefault();
        overlay.classList.add('show');
      });
    });
  }

  function init() {
    initWechatModal();
    arrangeNav();
    syncCardHeight();
    ensureStickyCard();
    renderProfileStats();
    renderCalendar();
    renderGuestbook();
  }

  document.addEventListener('DOMContentLoaded', init);
  document.addEventListener('pjax:complete', init);
  window.addEventListener('load', measureCard);
  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(measureCard, 120);
  });
})();

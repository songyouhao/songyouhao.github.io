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

  function renderProfileStats() {
    var links = [
      { text: '文章', href: '/archives/', count: true, key: 0 },
      { text: '分类', href: '/categories/', count: true, key: 2 },
      { text: '关于', href: '/about/', count: false }
    ];
    document.querySelectorAll('.site-data').forEach(function (data) {
      var old = data.querySelectorAll('a');
      var nums = [];
      old.forEach(function (a) {
        var n = a.querySelector('.length-num');
        nums.push(n ? n.textContent.trim() : '');
      });
      data.innerHTML = links.map(function (item) {
        var num = item.count ? (nums[item.key] || '0') : '<i class="fas fa-heart"></i>';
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

  function init() {
    arrangeNav();
    renderProfileStats();
    renderCalendar();
  }

  document.addEventListener('DOMContentLoaded', init);
  document.addEventListener('pjax:complete', init);
})();

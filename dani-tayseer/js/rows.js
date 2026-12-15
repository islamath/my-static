// One row per riwaya: click a name to light every chain it is part of; switch the order of the rows.
(function () {
  'use strict';
  var lists = [document.querySelector('.t tbody'), document.getElementById('cards')];
  var clearBtn = document.getElementById('clear');
  var sortBtns = Array.from(document.querySelectorAll('[data-sort]'));
  var selected = null;   // the name that is lit, or null
  var mode = 'q';        // 'q': the qaris' traditional order; 's': grouped by Dani's sheikh

  function paint() {
    document.querySelectorAll('[data-row]').forEach(function (row) {
      var has = !selected || Array.from(row.querySelectorAll('[data-n]')).some(function (b) {
        return b.dataset.n === selected;
      });
      row.classList.toggle('dim', !has);
    });
    document.querySelectorAll('[data-n]').forEach(function (b) {
      var on = b.dataset.n === selected;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    clearBtn.hidden = !selected;
  }

  function sort() {
    lists.forEach(function (list) {
      var rows = Array.from(list.children).sort(function (a, b) {
        return Number(a.dataset[mode]) - Number(b.dataset[mode]);
      });
      var previous = null;
      rows.forEach(function (row) {
        var group = mode === 'q' ? row.dataset.gq : row.dataset.gs;
        row.classList.toggle('first', group !== previous);   // a heavier rule above each new group
        previous = group;
        list.appendChild(row);
      });
    });
    sortBtns.forEach(function (b) {
      var on = b.dataset.sort === mode;
      b.classList.toggle('primary', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  document.addEventListener('click', function (e) {
    var chip = e.target.closest('[data-n]');
    if (chip) {
      selected = selected === chip.dataset.n ? null : chip.dataset.n;
      paint();
      return;
    }
    var sorter = e.target.closest('[data-sort]');
    if (sorter) {
      mode = sorter.dataset.sort;
      sort();
      return;
    }
    if (e.target.closest('#clear')) {
      selected = null;
      paint();
    }
  });

  sort();
  paint();
})();

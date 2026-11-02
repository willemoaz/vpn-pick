/* ==========================================================================
   audits.js — progressive enhancement for the audit tracker.

   The table is rendered server-side as a real <table>, complete with every
   provider and every cited report. This script only adds filtering and
   sorting on top. With JavaScript disabled the full register stays readable,
   and the filter state lives in the URL so a view can be shared.
   ========================================================================== */
(function () {
  'use strict';

  var table = document.getElementById('audit-table');
  if (!table) return;

  var tbody = table.querySelector('tbody');
  var rows = Array.prototype.slice.call(tbody.querySelectorAll('tr'));
  var recency = document.getElementById('audit-recency');
  var sortSel = document.getElementById('audit-sort');
  var status = document.getElementById('audit-status');
  var empty = document.getElementById('audit-empty');
  var tableWrap = table.closest('.table-wrap');
  var params = new URLSearchParams(window.location.search);

  function numeric(tr, key) {
    var td = tr.querySelector('td[data-key="' + key + '"]');
    if (td) {
      var n = parseFloat(td.getAttribute('data-sort'));
      if (!isNaN(n)) return n;
    }
    var attr = parseFloat(tr.getAttribute('data-' + key));
    return isNaN(attr) ? 0 : attr;
  }

  function text(tr, key) {
    var td = tr.querySelector('td[data-key="' + key + '"]');
    var value = td ? td.textContent : tr.getAttribute('data-' + key);
    return (value || '').trim().toLowerCase();
  }

  function matches(tr) {
    return !recency || !recency.value ||
      tr.getAttribute('data-recency') === recency.value;
  }

  function apply() {
    var shown = 0;
    rows.forEach(function (tr) {
      var ok = matches(tr);
      tr.hidden = !ok;
      if (ok) shown++;
    });

    if (status) {
      var all = status.getAttribute('data-showing-all') || '';
      var some = status.getAttribute('data-showing') || '';
      status.textContent = (shown === rows.length ? all : some)
        .replace(/\{(\w+)\}/g, function (_, key) {
          return { a: String(shown), b: String(rows.length), n: String(rows.length) }[key] || '';
        });
    }
    if (empty) empty.hidden = shown !== 0;
    if (tableWrap) tableWrap.hidden = shown === 0;
    writeUrl();
  }

  function sortBy(key, dir) {
    var isText = key === 'name';
    var sorted = rows.slice().sort(function (a, b) {
      var av = isText ? text(a, key) : numeric(a, key);
      var bv = isText ? text(b, key) : numeric(b, key);
      if (av === bv) {
        return parseInt(a.getAttribute('data-rank'), 10) -
          parseInt(b.getAttribute('data-rank'), 10);
      }
      if (isText) return dir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
      return dir === 'asc' ? av - bv : bv - av;
    });
    sorted.forEach(function (tr) { tbody.appendChild(tr); });
    writeUrl();
  }

  function writeUrl() {
    if (!window.history || !window.history.replaceState) return;
    var q = new URLSearchParams(window.location.search);
    function set(key, value) { if (value) q.set(key, value); else q.delete(key); }
    set('recency', recency && recency.value);
    var sort = sortSel && sortSel.value;
    if (sort && sort !== 'rank:asc') set('sort', sort); else q.delete('sort');
    var s = q.toString();
    try {
      history.replaceState(null, '', window.location.pathname + (s ? '?' + s : '') + window.location.hash);
    } catch (e) {}
  }

  function readUrl() {
    if (recency && params.get('recency')) recency.value = params.get('recency');
    return params.get('sort');
  }

  if (recency) recency.addEventListener('change', apply);
  if (sortSel) {
    sortSel.addEventListener('change', function () {
      var parts = sortSel.value.split(':');
      sortBy(parts[0], parts[1]);
      apply();
    });
  }

  var urlSort = readUrl();
  if (urlSort && urlSort.indexOf(':') > 0) {
    var parts = urlSort.split(':');
    if (sortSel) sortSel.value = urlSort;
    sortBy(parts[0], parts[1]);
  }
  apply();
})();

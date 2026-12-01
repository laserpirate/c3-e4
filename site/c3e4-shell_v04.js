/* c3e4-shell_v04.js: behaviour of the C3-E4 top bar and left rail (UI v04). The menu itself is plain anchors in each page,
   so the site still works if this script is blocked. No browser storage, no network, no inline handlers.
   - measures the top bar so the rail and the content sit under it;
   - desktop: drag the rail's right edge (or arrow keys on it) to resize; "fold" hides the rail, "Side menu" brings it back;
   - phone (820 px and under): "Side menu" slides the rail in; Escape, a tap outside or a chosen link closes it;
   - framed page: if a link inside the one frame leaves the framed page, the whole window follows it, so no page ever
     opens inside a page. */
(function () {
  'use strict';
  var root = document.documentElement;
  root.classList.add('c4-js');
  var narrow = window.matchMedia('(max-width: 820px)');

  function ready(fn) { if (document.readyState !== 'loading') fn(); else document.addEventListener('DOMContentLoaded', fn); }

  ready(function () {
    var bar = document.querySelector('.c4-bar');
    var rail = document.querySelector('.c4-rail');
    var railBtn = document.querySelector('.c4-railbtn');
    var fold = document.querySelector('.c4-fold');
    var grip = document.querySelector('.c4-grip');
    var more = document.querySelector('.c4-more');

    function setBar() { if (bar) root.style.setProperty('--c4-bar', Math.ceil(bar.getBoundingClientRect().height) + 'px'); }
    setBar();
    if (bar && window.ResizeObserver) new ResizeObserver(setBar).observe(bar);
    window.addEventListener('resize', setBar);

    function sync() {
      var open = narrow.matches ? root.classList.contains('c4-rail-open') : !root.classList.contains('c4-folded');
      if (railBtn) railBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    function closePhone() { root.classList.remove('c4-rail-open'); sync(); }

    if (railBtn && rail) {
      railBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (narrow.matches) root.classList.toggle('c4-rail-open');
        else root.classList.toggle('c4-folded');
        sync();
        if (narrow.matches && root.classList.contains('c4-rail-open')) {
          var first = rail.querySelector('a'); if (first) first.focus();
        }
      });
    }
    if (fold) {
      fold.addEventListener('click', function () {
        if (narrow.matches) closePhone();
        else { root.classList.add('c4-folded'); sync(); if (railBtn) railBtn.focus(); }
      });
    }
    if (rail) {
      rail.addEventListener('click', function (e) { if (narrow.matches && e.target.closest('a')) closePhone(); });
    }
    document.addEventListener('click', function (e) {
      if (narrow.matches && root.classList.contains('c4-rail-open') && rail && !rail.contains(e.target)) closePhone();
      if (more && more.open && !more.contains(e.target)) more.open = false;
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (root.classList.contains('c4-rail-open')) { closePhone(); if (railBtn) railBtn.focus(); }
      if (more && more.open) { more.open = false; more.querySelector('summary').focus(); }
    });
    narrow.addEventListener('change', function () { root.classList.remove('c4-rail-open'); sync(); });
    sync();

    /* resize the rail on desktop */
    if (grip && rail) {
      var MIN = 180, MAX = 560;
      function setW(w) {
        w = Math.max(MIN, Math.min(MAX, Math.round(w)));
        root.style.setProperty('--c4-rail-w', w + 'px');
        grip.setAttribute('aria-valuenow', String(w));
      }
      grip.addEventListener('pointerdown', function (e) {
        if (narrow.matches) return;
        e.preventDefault();
        grip.setPointerCapture(e.pointerId);
        grip.classList.add('drag');
        var frames = document.querySelectorAll('iframe');
        frames.forEach(function (f) { f.style.pointerEvents = 'none'; });
        function move(ev) { setW(ev.clientX); }
        function up() {
          grip.classList.remove('drag');
          frames.forEach(function (f) { f.style.pointerEvents = ''; });
          grip.removeEventListener('pointermove', move);
          grip.removeEventListener('pointerup', up);
          grip.removeEventListener('pointercancel', up);
        }
        grip.addEventListener('pointermove', move);
        grip.addEventListener('pointerup', up);
        grip.addEventListener('pointercancel', up);
      });
      grip.addEventListener('keydown', function (e) {
        var w = rail.getBoundingClientRect().width;
        if (e.key === 'ArrowLeft') { setW(w - 16); e.preventDefault(); }
        if (e.key === 'ArrowRight') { setW(w + 16); e.preventDefault(); }
      });
    }

    /* the one frame: a link that leaves the framed page takes the whole window with it */
    var frame = document.querySelector('iframe.c4-frame');
    if (frame) {
      var want = new URL(frame.getAttribute('src'), location.href).pathname;
      frame.addEventListener('load', function () {
        try {
          var loc = frame.contentWindow.location;
          if (loc.href !== 'about:blank' && loc.pathname !== want) window.location.href = loc.href;
        } catch (err) { /* another origin: leave it */ }
      });
    }
  });
})();

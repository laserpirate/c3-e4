/* c3e4-view_v05.js: the framed view pages of C3-E4 (kodamas/*.html), beside c3e4-shell_v04.js, which is unchanged.
   - the one frame takes the keyboard focus on load and when the pointer enters it, so the keys of a kodama page work at once;
   - a key pressed while the focus is on the top bar or the rail (not in a field, not Tab, Enter, Space or Escape, not on the
     rail's resize grip) is passed to the framed page.
   No browser storage, no network, no inline handlers. */
(function () {
  'use strict';
  function ready(fn) { if (document.readyState !== 'loading') fn(); else document.addEventListener('DOMContentLoaded', fn); }
  ready(function () {
    var f = document.querySelector('iframe.c4-frame');
    if (!f) return;
    function foc() { try { f.contentWindow.focus(); } catch (err) { /* another origin: leave it */ } }
    f.addEventListener('load', function () { foc(); setTimeout(foc, 400); });
    f.addEventListener('pointerenter', foc);
    foc();
    function pass(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      var t = e.target, tn = t && t.tagName, k = e.key;
      if (tn === 'INPUT' || tn === 'TEXTAREA' || tn === 'SELECT') return;
      if (k === 'Tab' || k === 'Enter' || k === ' ' || k === 'Escape' || k === 'Shift') return;
      if (t && t.classList && t.classList.contains('c4-grip')) return;
      try {
        var w = f.contentWindow, d = w.document;
        (d.body || d).dispatchEvent(new w.KeyboardEvent(e.type, { key: e.key, code: e.code, shiftKey: e.shiftKey, bubbles: true, cancelable: true }));
        e.preventDefault();
        if (e.type === 'keyup') foc();
      } catch (err) { /* another origin: leave it */ }
    }
    document.addEventListener('keydown', pass);
    document.addEventListener('keyup', pass);
  });
})();

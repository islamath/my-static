// Pan and zoom for the flat tree: wheel or pinch to zoom, drag to pan, double-click to fit.
(function () {
  'use strict';
  var viewport = document.getElementById('viewport');
  var stage = document.getElementById('stage');
  var W = stage.offsetWidth, H = stage.offsetHeight;
  var MIN = 0.08, MAX = 4;
  var scale = 1, x = 0, y = 0, touched = false;
  var pointers = new Map();
  var pinch = null;

  function apply() {
    stage.style.transform = 'translate(' + x + 'px, ' + y + 'px) scale(' + scale + ')';
  }

  function fit() {
    var r = viewport.getBoundingClientRect();
    scale = Math.min(r.width / W, r.height / H);
    x = (r.width - W * scale) / 2;
    y = (r.height - H * scale) / 2;
    touched = false;
    apply();
  }

  // Zoom by a factor, keeping the point (cx, cy) of the viewport where it is.
  function zoomAt(cx, cy, factor) {
    var next = Math.max(MIN, Math.min(MAX, scale * factor));
    var k = next / scale;
    x = cx - (cx - x) * k;
    y = cy - (cy - y) * k;
    scale = next;
    touched = true;
    apply();
  }

  function local(e) {
    var r = viewport.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  function pinchState() {
    var p = Array.from(pointers.values());
    return {
      d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y),
      mx: (p[0].x + p[1].x) / 2,
      my: (p[0].y + p[1].y) / 2
    };
  }

  viewport.addEventListener('wheel', function (e) {
    e.preventDefault();
    var p = local(e);
    zoomAt(p.x, p.y, Math.exp(-e.deltaY * 0.0015));
  }, { passive: false });

  viewport.addEventListener('pointerdown', function (e) {
    viewport.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, local(e));
    pinch = pointers.size === 2 ? pinchState() : null;
    viewport.classList.add('dragging');
  });

  viewport.addEventListener('pointermove', function (e) {
    if (!pointers.has(e.pointerId)) { return; }
    var before = pointers.get(e.pointerId);
    var now = local(e);
    pointers.set(e.pointerId, now);
    if (pointers.size === 1) {
      x += now.x - before.x;
      y += now.y - before.y;
      touched = true;
      apply();
    } else if (pointers.size === 2 && pinch) {
      var s = pinchState();
      x += s.mx - pinch.mx;
      y += s.my - pinch.my;
      zoomAt(s.mx, s.my, s.d / (pinch.d || 1));
      pinch = s;
    }
  });

  function release(e) {
    pointers.delete(e.pointerId);
    pinch = pointers.size === 2 ? pinchState() : null;
    if (!pointers.size) { viewport.classList.remove('dragging'); }
  }
  viewport.addEventListener('pointerup', release);
  viewport.addEventListener('pointercancel', release);
  viewport.addEventListener('dblclick', fit);

  document.querySelectorAll('[data-zoom]').forEach(function (b) {
    b.addEventListener('click', function () {
      var r = viewport.getBoundingClientRect();
      if (b.dataset.zoom === 'fit') { fit(); return; }
      zoomAt(r.width / 2, r.height / 2, b.dataset.zoom === 'in' ? 1.25 : 0.8);
    });
  });

  window.addEventListener('resize', function () { if (!touched) { fit(); } });
  fit();
})();

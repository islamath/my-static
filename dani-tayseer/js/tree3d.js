// The 3D tree: drag to rotate, wheel or pinch to zoom, Shift+drag (or two fingers) to move,
// click a name to light every chain that passes through it.
(function () {
  'use strict';
  var scene = document.getElementById('scene');
  var world = document.getElementById('world');
  var W = world.offsetWidth, H = world.offsetHeight;
  var HOME = { rx: 8, ry: -10 };                       // the starting tilt, in degrees
  var LIMIT = { rx: [-24, 24], ry: [-20, 20] };        // beyond this the cards would overlap
  var PERSPECTIVE = 7000;                              // viewing distance, in drawing pixels
  var rx = HOME.rx, ry = HOME.ry;
  var base = 1, zoom = 1, panX = 0, panY = 0;
  var pointers = new Map();
  var drag = null, pinch = null, moved = false, quiet = false, frame = 0;

  function clamp(v, range) { return Math.max(range[0], Math.min(range[1], v)); }

  function apply(tiltX, tiltY) {
    var a = tiltX === undefined ? rx : tiltX;
    var b = tiltY === undefined ? ry : tiltY;
    var s = base * zoom;
    scene.style.perspective = (PERSPECTIVE * s) + 'px';
    world.style.setProperty('--rx', a + 'deg');
    world.style.setProperty('--ry', b + 'deg');
    world.style.transform = 'translate(' + panX + 'px, ' + panY + 'px) scale3d(' + s + ', ' + s + ', ' + s + ') ' +
      'rotateX(' + a + 'deg) rotateY(' + b + 'deg)';
  }

  function fit() {
    var r = scene.getBoundingClientRect();
    base = Math.min(r.width / (W + 300), r.height / (H + 260));
    apply();
  }

  function local(e) {
    var r = scene.getBoundingClientRect();
    return { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2 };
  }

  // Zoom by a factor, keeping the point (cx, cy), measured from the scene's centre, where it is.
  function zoomAt(cx, cy, factor) {
    var next = Math.max(0.5, Math.min(8, zoom * factor));
    var k = next / zoom;
    panX = cx - (cx - panX) * k;
    panY = cy - (cy - panY) * k;
    zoom = next;
    apply();
  }

  function pinchState() {
    var p = Array.from(pointers.values());
    return {
      d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y),
      mx: (p[0].x + p[1].x) / 2,
      my: (p[0].y + p[1].y) / 2
    };
  }

  // ---------- pointer: rotate, move, pinch ----------
  scene.addEventListener('pointerdown', function (e) {
    quiet = true;
    pointers.set(e.pointerId, local(e));
    moved = false;
    if (pointers.size === 1) {
      drag = { x: e.clientX, y: e.clientY, rx: rx, ry: ry, panX: panX, panY: panY,
               pan: e.shiftKey || e.button === 1 || e.button === 2 };
      pinch = null;
    } else if (pointers.size === 2) {
      drag = null;
      pinch = pinchState();
      moved = true;
    }
  });

  scene.addEventListener('pointermove', function (e) {
    if (!pointers.has(e.pointerId)) { return; }
    pointers.set(e.pointerId, local(e));
    if (pinch && pointers.size === 2) {
      var s = pinchState();
      panX += s.mx - pinch.mx;
      panY += s.my - pinch.my;
      zoomAt(s.mx, s.my, s.d / (pinch.d || 1));
      pinch = s;
      return;
    }
    if (!drag) { return; }
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!moved) {
      if (Math.abs(dx) + Math.abs(dy) < 6) { return; }   // a click, not a drag
      moved = true;
      scene.setPointerCapture(e.pointerId);
      scene.classList.add('dragging');
    }
    if (drag.pan) {
      panX = drag.panX + dx;
      panY = drag.panY + dy;
    } else {
      ry = clamp(Math.round((drag.ry + dx * 0.1) * 10) / 10, LIMIT.ry);
      rx = clamp(Math.round((drag.rx - dy * 0.1) * 10) / 10, LIMIT.rx);
    }
    apply();
  });

  function release(e) {
    pointers.delete(e.pointerId);
    drag = null;
    pinch = null;
    scene.classList.remove('dragging');
  }
  scene.addEventListener('pointerup', release);
  scene.addEventListener('pointercancel', release);
  scene.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  scene.addEventListener('wheel', function (e) {
    e.preventDefault();
    quiet = true;
    var p = local(e);
    zoomAt(p.x, p.y, Math.exp(-e.deltaY * 0.0015));
  }, { passive: false });

  // ---------- click a name: light its chains ----------
  scene.addEventListener('click', function (e) {
    quiet = true;
    if (moved) { moved = false; return; }
    var card = e.target.closest('[data-r]');
    var next = card ? card.getAttribute('data-r') : '';
    if (!next || next === world.getAttribute('data-on')) {
      world.removeAttribute('data-on');
    } else {
      world.setAttribute('data-on', next);
    }
  });

  // ---------- buttons ----------
  document.getElementById('reset').addEventListener('click', function () {
    quiet = true;
    rx = HOME.rx; ry = HOME.ry; zoom = 1; panX = 0; panY = 0;
    world.removeAttribute('data-on');
    apply();
  });
  document.getElementById('flat').addEventListener('click', function () {
    quiet = true;
    rx = 0; ry = 0;
    apply();
  });

  // ---------- a short sway on load, so it is plain that the tree has depth ----------
  function sway() {
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still) { return; }
    var start = 0;
    function step(t) {
      start = start || t;
      var s = (t - start) / 1000;
      if (quiet || s > 6) {
        if (!quiet) { apply(); }
        return;
      }
      apply(rx, Math.round((ry + Math.sin(s * Math.PI / 1.5) * 5 * (1 - s / 6)) * 100) / 100);
      frame = window.requestAnimationFrame(step);
    }
    frame = window.requestAnimationFrame(step);
  }

  window.addEventListener('resize', fit);
  fit();
  sway();
})();
